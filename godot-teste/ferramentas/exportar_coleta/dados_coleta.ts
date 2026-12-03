// Exporta da V51 (branch main) os pontos de coleta e os animais soltos de cada cenário:
// conchas, areia e íris (forage.ts), frutas do Pomar, moitas e ipês dos Campos, animais
// soltos (wild-animals.ts) e o caminho da corda até a propriedade.
import {FORAGE_SPOTS} from '/home/user/v51/src/systems/forage';
import {createOrchardLayout,ORCHARD_REGROW_DAYS,ORCHARD_FRUIT_SEASONS} from '/home/user/v51/src/data/orchard';
import {MEADOW_PATCHES,FIELDS_IPES,IPE_HITS,IPE_REGROW_DAYS,IPE_REACH,FIELDS_ANIMALS} from '/home/user/v51/src/data/open-fields';
import {WILD_GROUPS,WILD_SPOTS,TILE_SPOTS,ROPE_HOME_PATH,ROPE_PLACE} from '/home/user/v51/src/data/wild-animals';
const orchard=createOrchardLayout();
console.log(JSON.stringify({
 forage:FORAGE_SPOTS,
 fruit:orchard.fruit,orchard_regrow:ORCHARD_REGROW_DAYS,fruit_seasons:ORCHARD_FRUIT_SEASONS,
 meadow:MEADOW_PATCHES.map(p=>({...p,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,size:Math.round(p.size*10)/10})),
 ipes:FIELDS_IPES.map(p=>({id:p.id,x:p.x,y:p.y})),ipe_hits:IPE_HITS,ipe_regrow:IPE_REGROW_DAYS,ipe_reach:IPE_REACH,
 fields_animals:FIELDS_ANIMALS,
 wild_groups:WILD_GROUPS,wild_spots:WILD_SPOTS,tile_spots:TILE_SPOTS,rope_path:ROPE_HOME_PATH,rope_place:ROPE_PLACE,
}));
