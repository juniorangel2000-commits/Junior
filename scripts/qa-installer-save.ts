// Partida v4 usada para conferir preservação pelo instalador Windows.
import {writeFileSync} from 'node:fs';
import {createNewSave} from '../src/systems/save';
import {createCharacterProfile} from '../src/data/characters';
const destination=process.argv.at(-1);
if(!destination?.endsWith('.json'))throw Error('Informe o arquivo de saída do save de QA.');
const save=createNewSave(createCharacterProfile('Instalação QA'));
save.day=8;save.inventory.wood=17;save.villageEconomy.coins=777;save.damiaoIntroduction=true;
writeFileSync(destination,JSON.stringify(save));
