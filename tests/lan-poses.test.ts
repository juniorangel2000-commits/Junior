import {describe,expect,it,vi} from 'vitest';
import {createRequire} from 'node:module';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
import {AvatarMotion} from '../src/lan/avatar-motion';
import type {LanEvent,LanPose} from '../src/lan/contract';
import {captureLanNpcs,LanNpcMotion,lanFisherPose,setLanNpcMotion} from '../src/lan/npc-motion';
import {advanceFisherTravel,beginFisherLakeTrip} from '../src/systems/fisher-travel';
import {prepareVillageRoutines} from '../src/systems/village-background';

const require = createRequire(import.meta.url);
const {createLanServer} = require('../desktop/lan-server.cjs');
const {createLanService} = require('../desktop/lan-service.cjs');
const save = (name: string) => createNewSave(createCharacterProfile(name));
const pose = {area:'Vale:outside',x:400,y:300,frame:13,running:false} satisfies LanPose;

describe('animação cooperativa', () => {
  it('acompanha Wener entre mapas sem reiniciar cenas nem transferir o progresso dos jogadores',async()=>{
    const root=mkdtempSync(path.join(tmpdir(),'afterrain-npcs-'));
    const hostSave=save('Casa'),guestSave=save('Amigo'),events:LanEvent[]=[];
    hostSave.damiaoIntroduction=true;hostSave.time=480;
    prepareVillageRoutines(hostSave);beginFisherLakeTrip(hostSave);
    const server=await createLanServer(hostSave,{port:0,host:'127.0.0.1'});
    const guest=createLanService({directory:root,emit:(event:LanEvent)=>events.push(event)});
    try{
      const road=captureLanNpcs(hostSave)!;
      server.npcs(road);
      const entered=await guest.join({address:`127.0.0.1:${server.port}`,code:server.state.code,save:guestSave});
      await vi.waitFor(()=>expect(events.find(e=>e.kind==='world')?.npcs).toEqual(road));
      const moved={...road,fisher:{...road.fisher,x:road.fisher.x+8,moving:true,distance:8}};
      server.npcs(moved);
      await vi.waitFor(()=>expect(events.find(e=>e.kind==='npcs')?.npcs).toEqual(moved));
      const motion=new LanNpcMotion(),clock=vi.spyOn(performance,'now').mockReturnValue(0);
      try{
        motion.receive(road,0);motion.receive(moved,100);
        clock.mockReturnValue(150);
        expect(motion.fisherPose()?.x).toBeCloseTo(road.fisher.x+4);
        for(let i=0;i<3000&&hostSave.fisherTravel!.area==='cityForest';i++)advanceFisherTravel(hostSave,.1);
        const lake=captureLanNpcs(hostSave,moved)!;
        server.npcs(lake);
        await vi.waitFor(()=>expect(events.at(-1)?.npcs?.fisher.area).toBe('fishingLake'));
        motion.receive(events.at(-1)!.npcs!,200);clock.mockReturnValue(200);
        setLanNpcMotion(motion);
        expect(lanFisherPose({damiaoIntroduction:true})).toEqual(lake.fisher);
        expect(lanFisherPose(entered.save)).toBeUndefined();
        expect(events.filter(e=>e.kind==='world')).toHaveLength(1);
        expect(server.state.revision).toBe(0);
        expect(guest.status().save.inventory).toEqual(guestSave.inventory);
        expect(guest.status().save.damiaoIntroduction).toBe(false);
      }finally{clock.mockRestore();setLanNpcMotion(undefined);}
    }finally{await guest.leave();await server.close();rmSync(root,{recursive:true,force:true});}
  });
  it('suaviza posições sem saltar nem extrapolar após o último pacote', () => {
    const motion = new AvatarMotion(pose, 0);
    motion.receive({...pose,x:410}, 40);
    expect(motion.position(60)).toEqual({x:405,y:300});
    motion.receive({...pose,x:420}, 60);
    expect(motion.position(60)).toEqual({x:405,y:300});
    expect(motion.position(500)).toEqual({x:420,y:300});
    motion.receive({...pose,x:600}, 520);
    expect(motion.position(520)).toEqual({x:600,y:300});
  });

  it('entrega poses nos dois sentidos sem copiar o mundo nem enfileirar quadros obsoletos', async () => {
    const root = mkdtempSync(path.join(tmpdir(),'afterrain-poses-'));
    const events: LanEvent[] = [], guestEvents: LanEvent[] = [];
    const server = await createLanServer(save('Casa'),{port:0,host:'127.0.0.1',onEvent:(event:LanEvent)=>events.push(event)});
    const guest = createLanService({directory:root,emit:(event:LanEvent)=>guestEvents.push(event)});
    try {
      const joined = await guest.join({address:`127.0.0.1:${server.port}`,code:server.state.code,save:save('Amigo')});
      await vi.waitFor(()=>expect(guestEvents.some(event=>event.kind==='world')).toBe(true));
      const fullState = vi.spyOn(server.state,'publicState');
      server.pose({...pose,running:true});
      guest.pose(pose);
      for (let frame=0;frame<9;frame++) {
        guest.pose({...pose,frame});
      }
      const readGuestPose = (event:LanEvent) => event.players?.find(player=>player.id===joined.playerId)?.pose;
      await vi.waitFor(()=>{
        expect(events.map(readGuestPose).at(-1)?.frame).toBe(8);
        expect(guestEvents.at(-1)?.players?.find(player=>player.role==='host')?.pose?.running).toBe(true);
      });
      expect(events.map(readGuestPose).filter(Boolean).map(value=>value?.frame)).toEqual([13,8]);
      expect(events.filter(event=>event.kind==='presence').every(event=>!event.world)).toBe(true);
      const personal = structuredClone(joined.save);
      personal.inventory.wood = 6;
      expect((await guest.commit({save:personal,changes:[]})).ok).toBe(true);
      expect(fullState).not.toHaveBeenCalled();
      expect(server.state.revision).toBe(0);
    } finally {
      await guest.leave();
      await server.close();
      rmSync(root,{recursive:true,force:true});
    }
  });
});
