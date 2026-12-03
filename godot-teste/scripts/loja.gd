extends RefCounted
## Comércio da Vila (V51: src/data/village-commerce.ts e src/systems/commerce.ts).
## "buy": o jogador compra (preço da loja); "sell": a loja compra do jogador.
## Na venda, as melhores unidades saem primeiro e cada uma vale o preço × fator de qualidade.
const MAX_COINS:=999999999
const MAX_QUANTITY:=99
const MINERAL_DAY:=31
const NON_COMMERCIAL:=["sword","branch","stone","fiber","flakedStone","hatchet","pickaxe","hoe","hammer","handsaw","ironOre","goldOre","blackMetalOre"]
const TOOLS:=["hatchet","pickaxe","hoe","handsaw","hammer","sickle","shovel"]
const FIRST_TOOL_PRICE:={"sickle":80,"shovel":90}
const FIRST_TOOL_MATERIALS:={"ironIngot":3,"wood":2}
## Estoque limitado do Bento (a partir do dia 31): quantidade por ciclo e intervalo em dias.
const STOCK:={"ironShard":[4,2],"ironIngot":[3,3],"goldShard":[2,5],"goldIngot":[1,7],"blackMetalIngot":[1,15]}

static func _imul(a: int,b: int) -> int:
	var r:=(a*b)&0xFFFFFFFF
	return r-0x100000000 if r>=0x80000000 else r

## O armazém do Augusto mostra 4 ofertas sorteadas pelo dia (igual à V51: não muda ao recarregar).
static func _rotating(offers: Dictionary,count: int,day: int,salt: int) -> Dictionary:
	var entries:=offers.keys()
	var seed:=(_imul(day,salt)^0x9e3779b9)&0xFFFFFFFF
	for i in range(entries.size()-1,0,-1):
		seed=(_imul(seed,1664525)+1013904223)&0xFFFFFFFF
		var j:=seed%(i+1)
		var t=entries[i]
		entries[i]=entries[j]
		entries[j]=t
	var out:={}
	for k in entries.slice(0,count):
		out[k]=offers[k]
	return out

static func catalog(merchants: Dictionary,id: String,day: int) -> Dictionary:
	if not merchants.has(id):
		return {}
	var m: Dictionary=merchants[id].duplicate(true)
	if id=="general":
		m["buy"]=_rotating(m["buy"],4,day,73856093)
	elif id=="blacksmith" and day<MINERAL_DAY:
		m["buy"]=FIRST_TOOL_PRICE.duplicate()
	return m

static func stock_left(farm,item: String,day: int) -> Dictionary:
	if not STOCK.has(item) or day<MINERAL_DAY:
		return {"remaining":0,"next":MINERAL_DAY,"cycle":-1}
	var spec: Array=STOCK[item]
	var cycle:=int((day-MINERAL_DAY)/int(spec[1]))
	var stored: Dictionary=farm.shop_stock.get(item,{})
	var remaining:=int(stored.get("remaining",spec[0])) if int(stored.get("cycle",-1))==cycle else int(spec[0])
	return {"remaining":remaining,"next":MINERAL_DAY+(cycle+1)*int(spec[1]),"cycle":cycle}

static func trade(farm,merchants: Dictionary,id: String,side: String,item: String,quantity: int,day: int,names: Dictionary) -> Dictionary:
	var m:=catalog(merchants,id,day)
	if m.is_empty():
		return {"ok":false,"message":"Este comerciante não está disponível."}
	if item in NON_COMMERCIAL:
		return {"ok":false,"message":"Este recurso é exclusivo de coleta ou fabricação."}
	if id=="blacksmith" and side=="buy" and STOCK.has(item) and day<MINERAL_DAY:
		return {"ok":false,"message":"A venda de minerais será liberada no dia 31."}
	var prices: Dictionary=m[side]
	if not prices.has(item):
		return {"ok":false,"message":"Este item não faz parte do comércio desta loja."}
	if quantity<1 or quantity>MAX_QUANTITY:
		return {"ok":false,"message":"Escolha uma quantidade entre 1 e %d." % MAX_QUANTITY}
	var price:=int(prices[item])
	var name: String=str(names.get(item,item))
	if side=="buy":
		var total:=price*quantity
		if STOCK.has(item):
			var st:=stock_left(farm,item,day)
			if int(st["remaining"])<quantity:
				return {"ok":false,"message":"Estoque esgotado. Novas unidades no dia %d." % int(st["next"])}
		if item in TOOLS and (int(farm.stock.get(item,0))>0 or quantity!=1):
			return {"ok":false,"message":"Você já tem esta ferramenta." if int(farm.stock.get(item,0))>0 else "Compre uma ferramenta de cada vez."}
		var materials:={}
		if id=="blacksmith" and item in ["sickle","shovel"]:
			materials=FIRST_TOOL_MATERIALS.duplicate()
			for k in materials:
				if int(farm.stock.get(k,0))<int(materials[k]):
					return {"ok":false,"message":"Traga 3 lingotes de ferro e 2 madeiras para o Bento fazer a ferramenta."}
		if int(farm.coins)<total:
			return {"ok":false,"message":"Moedas insuficientes. Venda uma colheita ou recursos para juntar C."}
		if not farm.transact(materials,{item:quantity}):
			return {"ok":false,"message":"Não há espaço para esta compra no inventário."}
		farm.coins=int(farm.coins)-total
		if STOCK.has(item):
			var st:=stock_left(farm,item,day)
			farm.shop_stock[item]={"cycle":st["cycle"],"remaining":int(st["remaining"])-quantity}
		return {"ok":true,"message":"Compra concluída: %d × %s por %d C." % [quantity,name,total]}
	if int(farm.stock.get(item,0))<quantity:
		return {"ok":false,"message":"Você não tem essa quantidade para vender."}
	var qualities: Array=farm.peek_best(item,quantity)
	var total: int=farm.sale_value(item,quantity,price)
	if int(farm.coins)>MAX_COINS-total:
		return {"ok":false,"message":"Seu saldo atingiria o limite. A venda foi cancelada."}
	farm.take_best(item,quantity)
	if not farm.transact({item:quantity},{}):
		return {"ok":false,"message":"Não foi possível separar os itens desta venda."}
	farm.coins=int(farm.coins)+total
	var better: Array[String]=[]
	for q in [2,1]:
		var n:=qualities.count(q)
		if n>0:
			better.append("%d %s" % [n,(["comum","bom","excelente"] if n==1 else ["comuns","bons","excelentes"])[q]])
	return {"ok":true,"message":"Venda concluída: %d × %s por %d C.%s" % [quantity,name,total," Qualidade: "+" e ".join(better)+"." if not better.is_empty() else ""]}
