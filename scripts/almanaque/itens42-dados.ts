/** Explicit, audited item references for mission objectives. Alternatives are related, not all required. */
import {CHAPTERS} from '../../src/data/missions';
import {ITEMS} from '../../src/data/items';
const ITEM_OBJECTIVES:Record<string,readonly string[]> = {
 "primeira-colheita/plant": [
  "beanSeeds",
  "cabbageSeeds",
  "carrotSeeds",
  "chamomileSeeds",
  "cornSeeds",
  "cottonSeeds",
  "daisySeeds",
  "kaleSeeds",
  "lettuceSeeds",
  "mintSeeds",
  "oatSeeds",
  "pumpkinSeeds",
  "seeds",
  "strawberrySeeds",
  "sunflowerSeeds",
  "sweetPotatoSeeds",
  "tomatoSeeds",
  "watermelonSeeds",
  "wheatSeeds"
 ],
 "maos-a-obra/collect": [
  "branch",
  "fiber",
  "stone"
 ],
 "maos-a-obra/tools": [
  "hammer",
  "hatchet",
  "pickaxe"
 ],
 "maos-a-obra/planks": [
  "log",
  "plank"
 ],
 "maos-a-obra/saw": [
  "board",
  "handsaw"
 ],
 "terra-nova/hoe": [
  "hoe"
 ],
 "terra-nova/prepare": [
  "hoe"
 ],
 "terra-nova/prepare5": [
  "hoe"
 ],
 "vizinhos/seeds": [
  "beanSeeds",
  "carrotSeeds",
  "cornSeeds",
  "daisySeeds",
  "lettuceSeeds",
  "strawberrySeeds",
  "tomatoSeeds",
  "wheatSeeds"
 ],
 "raizes/three": [
  "carrot",
  "lettuce",
  "turnip"
 ],
 "raizes/fert": [
  "fertilizer"
 ],
 "raizes/good": [
  "bean",
  "cabbage",
  "carrot",
  "chamomile",
  "corn",
  "cotton",
  "daisy",
  "kale",
  "lettuce",
  "mint",
  "oat",
  "pumpkin",
  "strawberry",
  "sunflower",
  "sweetPotato",
  "tomato",
  "turnip",
  "watermelon",
  "wheat"
 ],
 "primeiro-anzol/rod": [
  "fishingRod"
 ],
 "primeiro-anzol/fish1": [
  "fish",
  "rareFish"
 ],
 "primeiro-anzol/fish3": [
  "fish",
  "rareFish"
 ],
 "primeiro-anzol/roast": [
  "roastedFish"
 ],
 "a-corda/cord": [
  "cord"
 ],
 "a-corda/first": [
  "cord"
 ],
 "a-corda/egg": [
  "duckEgg",
  "egg"
 ],
 "curral/milk": [
  "milk",
  "milkPail"
 ],
 "curral/wool": [
  "shears",
  "wool"
 ],
 "coletor/shell": [
  "shell"
 ],
 "coletor/iris": [
  "blueIris"
 ],
 "coletor/fruit": [
  "apple",
  "orange",
  "pear"
 ],
 "coletor/mushroom": [
  "mushroom"
 ],
 "coletor/herb": [
  "rareHerb"
 ],
 "coletor/sand": [
  "sand"
 ],
 "coletor/fruits3": [
  "apple",
  "orange",
  "pear"
 ],
 "coletor/grass": [
  "freshGrass"
 ],
 "coletor/hardwood": [
  "hardwood"
 ],
 "coletor/tree": [
  "oakSeed",
  "pineSeed"
 ],
 "coletor/campfire": [
  "campfire"
 ],
 "cavalo/basket": [
  "harvestBasket"
 ],
 "estacoes/spring": [
  "carrot",
  "daisy",
  "lettuce",
  "strawberry",
  "turnip"
 ],
 "estacoes/summer": [
  "corn",
  "tomato",
  "watermelon"
 ],
 "estacoes/autumn": [
  "chamomile",
  "pumpkin",
  "sweetPotato"
 ],
 "estacoes/winter": [
  "cabbage",
  "kale"
 ],
 "estacoes/melon": [
  "watermelon"
 ],
 "bichos-felizes/hay": [
  "hay"
 ],
 "bichos-felizes/duck": [
  "duckEgg"
 ],
 "bichos-felizes/manure": [
  "manure"
 ],
 "oficina/cheesePress": [
  "cheesePress"
 ],
 "oficina/cheese": [
  "cheese",
  "goatCheese"
 ],
 "oficina/churn": [
  "butterChurn"
 ],
 "oficina/butter": [
  "butter"
 ],
 "oficina/mill": [
  "stoneMill"
 ],
 "oficina/flour": [
  "cornmeal",
  "flour",
  "oatFlakes"
 ],
 "oficio/boots": [
  "backpack",
  "boots"
 ],
 "oficio/medicine": [
  "bandage"
 ],
 "oficio/infusion": [
  "fungalInfusion"
 ],
 "oficio/basket": [
  "harvestBasket"
 ],
 "diario-cheio/task": [
  "rareFish"
 ],
 "diario-cheio/rod1": [
  "fishingRod"
 ],
 "diario-cheio/bait": [
  "bait"
 ],
 "diario-cheio/rod2": [
  "fishingRod"
 ],
 "rede/net": [
  "net"
 ],
 "rede/crab": [
  "crab",
  "net"
 ],
 "rede/stew": [
  "crabStew"
 ],
 "rede/glass": [
  "glass"
 ],
 "luz-no-escuro/lantern": [
  "lantern"
 ],
 "luz-no-escuro/shard": [
  "ironShard"
 ],
 "luz-no-escuro/ingot": [
  "ironIngot"
 ],
 "agua/pump": [
  "waterPump"
 ],
 "agua/lamp": [
  "lamp"
 ],
 "agua/pump4": [
  "waterPump"
 ],
 "agua/forge": [
  "forge"
 ],
 "colmeia/hive": [
  "beehive",
  "emptyHive"
 ],
 "colmeia/place": [
  "beehive"
 ],
 "colmeia/swarm": [
  "beehive"
 ],
 "colmeia/honey": [
  "daisyHoney",
  "honey",
  "sunflowerHoney"
 ],
 "colmeia/wax": [
  "beeswax"
 ],
 "colmeia/candle": [
  "candle"
 ],
 "colmeia/flowerHoney": [
  "daisyHoney",
  "sunflowerHoney"
 ],
 "lar/furniture": [
  "furniture"
 ],
 "ferro/pick": [
  "pickaxe"
 ],
 "ferro/axe": [
  "hatchet"
 ],
 "ferro/hoe": [
  "hoe"
 ],
 "ferro/sickle": [
  "sickle"
 ],
 "ferro/gold": [
  "goldShard"
 ],
 "ferro/shovel": [
  "shovel"
 ],
 "artesao/wheel": [
  "spinningWheel"
 ],
 "artesao/yarn": [
  "yarn"
 ],
 "artesao/loom": [
  "loom"
 ],
 "artesao/cloth": [
  "woolCloth"
 ],
 "artesao/keg": [
  "preserveKeg"
 ],
 "artesao/jam": [
  "strawberryJam",
  "watermelonJam"
 ],
 "artesao/oven": [
  "clayOven"
 ],
 "artesao/compost": [
  "composter"
 ],
 "receitas/bread": [
  "homemadeBread"
 ],
 "receitas/pie": [
  "applePie",
  "strawberryPie"
 ],
 "ruinas/seal": [
  "ruinSeal"
 ],
 "ruinas/nilo": [
  "ruinSeal"
 ],
 "ruinas/oldMap": [
  "oldMap"
 ],
 "sobreviventes/sword": [
  "sword"
 ],
 "horta-farta/flowers": [
  "daisy",
  "sunflower"
 ],
 "horta-farta/cotton": [
  "cotton"
 ],
 "horta-farta/excellent5": [
  "bean",
  "cabbage",
  "carrot",
  "chamomile",
  "corn",
  "cotton",
  "daisy",
  "kale",
  "lettuce",
  "mint",
  "oat",
  "pumpkin",
  "strawberry",
  "sunflower",
  "sweetPotato",
  "tomato",
  "turnip",
  "watermelon",
  "wheat"
 ],
 "horta-farta/all": [
  "bean",
  "cabbage",
  "carrot",
  "chamomile",
  "corn",
  "cotton",
  "daisy",
  "kale",
  "lettuce",
  "mint",
  "oat",
  "pumpkin",
  "strawberry",
  "sunflower",
  "sweetPotato",
  "tomato",
  "turnip",
  "watermelon",
  "wheat"
 ],
 "ouro/ingot": [
  "goldIngot"
 ],
 "ouro/pick": [
  "pickaxe"
 ],
 "ouro/axe": [
  "hatchet"
 ],
 "ouro/hoe": [
  "hoe"
 ],
 "escondidas/miner": [
  "minerBroth"
 ],
 "escondidas/survivor": [
  "fishStew"
 ],
 "escondidas/honeyCake": [
  "honeyCake"
 ],
 "metal-negro/shard": [
  "blackMetalShard"
 ],
 "metal-negro/ingot": [
  "blackMetalIngot"
 ],
 "metal-negro/tool": [
  "hatchet",
  "hoe",
  "pickaxe",
  "shovel",
  "sickle",
  "sword"
 ],
 "metal-negro/pick": [
  "pickaxe"
 ]
};
export function itemMissionLinks(){
 const missions=new Map(CHAPTERS.flatMap(c=>c.missions.map(m=>[c.id+'/'+m.id,{chapter:c.title,chapterId:c.id,mission:m.text}] as const)));
 return Object.entries(ITEM_OBJECTIVES).flatMap(([id,items])=>{const mission=missions.get(id);if(!mission)throw new Error('Unknown mission '+id);return items.map(item=>{if(!(item in ITEMS))throw new Error('Unknown item '+item);return {id,item,...mission}})});
}
