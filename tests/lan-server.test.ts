import {describe,it,expect} from 'vitest';
import {createRequire} from 'node:module';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
const {createLanServer,post,lanAddress}=createRequire(import.meta.url)('../desktop/lan-server.cjs');
const fresh=(name:string)=>createNewSave(createCharacterProfile(name));
describe('transporte LAN entre dois computadores',()=>{
 it('entra pelo código, confirma a mochila separada e recusa acesso sem credenciais',async()=>{
  const server=await createLanServer(fresh('Anfitrião'),{port:0,host:'127.0.0.1'}),origin=`http://127.0.0.1:${server.port}`;
  try{
   await expect(post(origin,'/join',{code:'errado',save:fresh('Amigo')})).rejects.toThrow('Código');
   const guest=await post(origin,'/join',{code:server.state.code,save:fresh('Amigo')});
   guest.save.inventory.wood=12;
   const result=await post(origin,'/commit',{sequence:1,save:guest.save,changes:[]},guest.token);
   expect(result.ok).toBe(true);expect(result.save.inventory.wood).toBe(12);expect(server.state.snapshot(server.state.host).inventory.wood).toBe(0);
   await expect(post(origin,'/commit',{},'inválido')).rejects.toThrow('código');
  }finally{await server.close();}
 });
 it('aceita endereços locais e rejeita URLs, destinos externos e portas inválidas',()=>{
  expect(lanAddress('192.168.0.5:28765')).toBe('http://192.168.0.5:28765');expect(lanAddress('10.0.0.4')).toBe('http://10.0.0.4:28765');
  for(const address of ['https://example.com','8.8.8.8','192.168.1.999','192.168.1.2:80','127.0.0.1:65536','192.168.1.2/path'])expect(()=>lanAddress(address)).toThrow();
 });
});
