extends RefCounted
## Pontos fixos da Propriedade (mapa original da V51, dados/propriedade.json).
## A fazenda refeita (ferramentas/refazer_fazenda.py) foi desfeita a pedido do Junior; se um dia
## voltar a ser usada, estes valores precisam acompanhar o script.
const HOUSE:=Vector2(784,516)              # base da arte da casa
const ENTRANCE:=Vector2(784,546)           # porta (base + 30)
const WELL:=Vector2(1008,512)              # base do poço
const PLAYER_START:=Vector2(816,592)
## Canteiros já preparados no começo da partida (os mesmos da V51 e de saves antigos).
const START_PLOTS:=Rect2i(21,20,9,5)
