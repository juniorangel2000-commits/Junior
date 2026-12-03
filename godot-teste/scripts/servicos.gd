extends RefCounted
## Serviços dos moradores (V51: src/systems/village-services.ts e src/systems/economy.ts),
## com os valores exportados em dados/moradores.json ("services_data").
## Cada serviço: npc, título, descrição e run(farm, day, minute) -> mensagem ("" = falhou com
## erro em last_error). Ficam de fora os que dependem de sistemas que o jogo em C++ ainda não
## tem (pesca registrada do Damião, obras, sobreviventes, Lúcia, Jonas, moinho da vila).
const Tools=preload("res://scripts/ferramentas_estado.gd")
const METALS:=["iron","gold","blackMetal"]
const SCRAP_SORT_FEE:=5
const SCRAP_SORT_MAX:=10
const SCRAP_CHANCES:=[["nails",0.35],["hinge",0.2],["spring",0.18],["gear",0.12]]
const TOOL_NAMES:={"hatchet":"machadinha","pickaxe":"picareta","hoe":"enxada","sickle":"foice","shovel":"pá"}
const METAL_NAMES:={"iron":"ferro","gold":"ouro","blackMetal":"metal negro"}

var d: Dictionary
var names: Dictionary
var last_error:=""

func _init(data: Dictionary) -> void:
	d=data["services_data"]
	names=data["item_names"]

func _n(item: String) -> String:
	return str(names.get(item,item))

func _items(c: Dictionary) -> String:
	var parts: Array[String]=[]
	for k in c:
		parts.append("%d %s" % [int(c[k]),_n(k).to_lower()])
	return " e ".join(parts)

func _fail(msg: String) -> String:
	last_error=msg
	return ""

## Paga coroas e materiais juntos (nada muda se faltar algo).
func _pay(farm,coins: int,items: Dictionary={},gain: Dictionary={}) -> bool:
	if int(farm.coins)<coins:
		last_error="Coroas insuficientes."
		return false
	var cost:={}
	for k in items:
		cost[str(k)]=int(items[k])
	var g:={}
	for k in gain:
		g[str(k)]=int(gain[k])
	if not farm.transact(cost,g):
		last_error="Faltam os materiais pedidos." if not _has(farm,cost) else "Libere espaço na mochila."
		return false
	farm.coins=int(farm.coins)-coins
	return true

func _has(farm,cost: Dictionary) -> bool:
	for k in cost:
		if int(farm.stock.get(k,0))<int(cost[k]):
			return false
	return true

func _learn(farm,ids: Array) -> void:
	for id in ids:
		if not id in farm.recipes:
			farm.recipes.append(id)

## Lista de serviços disponíveis para o morador (id -> {label, desc}).
func offers(farm,npc: String,day: int,minute: float) -> Array:
	var out: Array=[]
	match npc:
		"amelia":
			if not "herbalTonic" in farm.recipes:
				out.append(["learn-medicine","Aprender preparados medicinais","Entregue 1 erva rara para aprender curativos e tônicos."])
			if not "fungalInfusion" in farm.recipes:
				out.append(["learn-infusion","Aprender infusão de cogumelos","Entregue 3 ervas e 2 cogumelos para aprender uma infusão que recupera 50 de vigor."])
			out.append(["brew-infusion","Encomendar infusão","Traga 3 ervas e 2 cogumelos e pague 8 Coroas pelo preparo de uma infusão."])
		"rosa":
			if not "fertilizer" in farm.recipes:
				out.append(["learn-fertilizer","Aprender adubo","20 Coroas e 4 fibras. Libera a receita de fertilizante."])
			var c: Dictionary=farm.contract
			if c.is_empty() or (int(c["day"])<day and (bool(c["completed"]) or day>int(c["due"]))):
				out.append(["contract-accept","Aceitar contrato de colheita","Entregue 10 nabos em até 3 dias e receba 220 Coroas. Um contrato por dia."])
			elif not bool(c["completed"]) and day<=int(c["due"]):
				out.append(["contract-deliver","Entregar colheita (%d/10, até o dia %d)" % [int(c["delivered"]),int(c["due"])],"Aceita entregas parciais. A recompensa é paga uma única vez ao completar."])
		"celina":
			if not "backpack" in farm.recipes:
				out.append(["learn-tailoring","Aprender costura","30 Coroas e 6 fibras. Libera botas, acessórios e mochilas."])
			out.append(["shelter-textiles","Preparar tecidos para os pets","20 C e 8 fibras: recebe 4 tecidos e 2 cordas."])
		"tobias":
			out.append(["shelter-carpentry","Preparar peças para a casinha","30 C, 2 troncos e 6 madeiras: recebe 6 tábuas regulares e 6 cavilhas."])
		"icaro":
			if not "lamp" in farm.recipes:
				out.append(["learn-lamps","Aprender luminárias","40 Coroas, 3 sucatas e 1 componente eletrônico. Libera a luminária exterior."])
			if not "waterPump" in farm.recipes:
				out.append(["learn-pump","Aprender aspersor automático","50 Coroas, 4 sucatas e 2 componentes eletrônicos. Libera o aspersor, que rega sozinho os canteiros perto dele."])
			out.append(["scrap-sort","Separar sucata","Entregue até 10 sucatas por dia (5 C cada). Na manhã seguinte, busque pregos, dobradiças, molas e engrenagens."])
			out.append(["shelter-fittings","Preparar fixadores para a casinha","12 C e 4 sucatas: recebe 2 peças metálicas."])
		"augusto":
			out.append(["buy-empty-hive","Colmeia vazia","120 Coroas. Coloque nos Campos Abertos, junto a um ipê: a cada 5 dias um enxame pode ocupá-la."])
		"helena":
			out.append(["inn-rumor","Ouvir os rumores","Conheça pistas sobre a floresta e o acampamento de sobreviventes."])
			out.append(["inn-rest","Hospedar até as 08:00","40 Coroas. Recupera todo o vigor e avança até a manhã seguinte."])
			var dish: String=dish_of_day(day)
			out.append(["dish-of-day","Prato do dia: "+_n(dish),"A Helena paga o dobro por 1 unidade do prato do dia, uma vez por dia."])
			var next:=next_dish(farm)
			if not next.is_empty():
				out.append(["learn-dish","Aprender receita: %s (%d C)" % [next["name"],int(next["learnFee"])],"Helena ensina uma receita por vez, para cozinhar no fogão a lenha de casa."])
			out.append(["create-harvest-basket","Preparar cesta de colheita",str(d["basket"]["desc"])])
		"damiao":
			if int(farm.fishing_skill)<2:
				out.append(["fishing-lesson","Aprender pesca","Primeira aula: 30 Coroas. Segunda: 60 Coroas e 3 peixes. Melhora capturas raras."])
		"bento":
			for metal in METALS:
				if int(farm.stock.get(metal+"Shard",0))>=int(d["fragments"]) or int(farm.stock.get(metal+"Ore",0))>0:
					out.append(["smelt:"+metal,"Fundir lingote de %s (%d C)" % [METAL_NAMES[metal],int(d["smelt_fee"][metal])],"Nove fragmentos ou um minério inteiro por lingote. Fica pronto em %d min." % int(d["smelt_minutes"][metal])])
			for tool in TOOL_NAMES:
				if int(farm.stock.get(tool,0))<1:
					continue
				var s: Dictionary=Tools.state(farm,tool)
				var tier:=int(s["tier"])
				if tier<3 and not _order_for(farm,tool):
					var cost:=upgrade_cost(tool,tier+1)
					out.append(["upgrade:"+tool,"Melhorar %s para %s (%d C + %s)" % [TOOL_NAMES[tool],Tools.TIER_NAMES[tier+1],int(d["labor"][tool][tier+1]),_items(cost)],"O Bento faz em %d dia(s). Depois disso você também sabe fazer na bancada de trabalho." % int(d["work_days"][tier+1])])
				if int(s["durability"])<Tools.DURABILITY[tier]:
					out.append(["repair:"+tool,"Reparar %s (20 C)" % TOOL_NAMES[tool],"20 C. Restaura a durabilidade do material atual."])
			for o in farm.orders:
				var ready: bool=float(o["ready"])<=float(day-1)*1440.0+minute
				var label:="Retirar: "+(("lingote de %s ×%d" % [METAL_NAMES[o["metal"]],int(o["qty"])]) if o["kind"]=="smelt" else ("%s %s" % [TOOL_NAMES[o["tool"]],Tools.TIER_NAMES[int(o["tier"])]]))
				out.append(["collect:%d" % int(o["id"]),label if ready else label+" (ainda trabalhando)","Encomenda paga."])
	# Máquinas: cada morador ensina os seus projetos.
	for id in d["machines"]:
		var m: Dictionary=d["machines"][id]
		if m["npc"]==npc and not id in farm.recipes:
			out.append(["learn-machine:"+id,"Aprender %s (%d C)" % [str(m["name"]).to_lower(),int(m["learnFee"])],"%d C. Aprenda o projeto para montar na bancada e instalar na fazenda." % int(m["learnFee"])])
	# Quadro de pedidos (renova a cada N dias).
	for c in d["contracts"]:
		if c["npc"]==npc:
			var cycle:=int((day-1)/int(c["interval"]))
			var done: bool=int(farm.requests.get(npc,-1))==cycle
			out.append(["request","Quadro de pedidos: %d × %s → %d C%s" % [int(c["quantity"]),_n(c["item"]),int(c["reward"])," (feito)" if done else ""],"Renova a cada %d dias." % int(c["interval"])])
	return out

func upgrade_cost(tool: String,tier: int) -> Dictionary:
	if tier==3:
		return d["black_tool"].duplicate()
	return {METALS[tier-1]+"Ingot":int(d["ingots"][tool][tier]),("board" if tier==2 else "wood"):2}

func _order_for(farm,tool: String) -> bool:
	for o in farm.orders:
		if o["kind"]=="tool" and o["tool"]==tool:
			return true
	return false

func dish_of_day(day: int) -> String:
	var dod: Dictionary=d["dish_of_day"]
	return str(dod.get(str(((day-1)%336)+1),"kaleOmelette"))

func next_dish(farm) -> Dictionary:
	for r in d["helena_dishes"]:
		if not r["id"] in farm.recipes:
			return r
	return {}

## Sorteio da separação de sucata (o mesmo da V51 para o mesmo dia e quantidade).
static func sort_scrap(day: int,count: int) -> Dictionary:
	var state:=[(day*7919+count*104729+17)&0xFFFFFFFF]
	var out:={}
	for i in count:
		var r:=_rand(state)
		for pair in SCRAP_CHANCES:
			if r<float(pair[1]):
				var add:=1+int(_rand(state)*3.0) if pair[0]=="nails" else 1
				out[pair[0]]=int(out.get(pair[0],0))+add
				break
			r-=float(pair[1])
	return out

## mulberry32 da V51 em aritmética de 32 bits sem sinal.
static func _rand(state: Array) -> float:
	var t: int=(int(state[0])+0x6D2B79F5)&0xFFFFFFFF
	state[0]=t
	var r:=_imul(t^(t>>15),1|t)
	r=((r+_imul(r^(r>>7),61|r))&0xFFFFFFFF)^r
	return float((r^(r>>14))&0xFFFFFFFF)/4294967296.0

static func _imul(a: int,b: int) -> int:
	var lo:=(a&0xFFFF)*b
	var hi:=((a>>16)*b)&0xFFFF
	return (lo+(hi<<16))&0xFFFFFFFF

## Executa. Devolve a mensagem de sucesso, ou "" com last_error.
func run(farm,id: String,npc: String,day: int,minute: float,sim: Node=null) -> String:
	last_error=""
	var now:=float(day-1)*1440.0+minute
	if id.begins_with("learn-machine:"):
		var mid:=id.get_slice(":",1)
		if not _pay(farm,int(d["machines"][mid]["learnFee"])):
			return ""
		_learn(farm,[mid])
		return "Projeto aprendido: %s. Monte na bancada de trabalho." % d["machines"][mid]["name"]
	if id.begins_with("smelt:"):
		var metal:=id.get_slice(":",1)
		var ore:=mini(int(farm.stock.get(metal+"Ore",0)),1)
		var cost:={metal+"Ore":1} if ore>0 else {metal+"Shard":int(d["fragments"])}
		if not _pay(farm,int(d["smelt_fee"][metal]),cost):
			return ""
		farm.order_seq=int(farm.order_seq)+1
		farm.orders.append({"id":farm.order_seq,"kind":"smelt","metal":metal,"qty":1,"ready":now+float(d["smelt_minutes"][metal])})
		return "O Bento está fundindo o lingote. Volte em %d minutos." % int(d["smelt_minutes"][metal])
	if id.begins_with("upgrade:"):
		var tool:=id.get_slice(":",1)
		var tier:=int(Tools.state(farm,tool)["tier"])+1
		if not _pay(farm,int(d["labor"][tool][tier]),upgrade_cost(tool,tier)):
			return ""
		farm.order_seq=int(farm.order_seq)+1
		farm.orders.append({"id":farm.order_seq,"kind":"tool","tool":tool,"tier":tier,"ready":now+float(d["work_days"][tier])*1440.0})
		return "Encomenda feita: %s %s. Fica pronta em %d dia(s)." % [TOOL_NAMES[tool],Tools.TIER_NAMES[tier],int(d["work_days"][tier])]
	if id.begins_with("repair:"):
		var tool:=id.get_slice(":",1)
		var s: Dictionary=Tools.state(farm,tool)
		if int(s["durability"])>=Tools.DURABILITY[int(s["tier"])]:
			return _fail("A ferramenta já está em bom estado.")
		if not _pay(farm,20):
			return ""
		s["durability"]=Tools.DURABILITY[int(s["tier"])]
		s["work"]=0.0
		return "%s reparada." % TOOL_NAMES[tool].capitalize()
	if id.begins_with("collect:"):
		var oid:=int(id.get_slice(":",1))
		for o in farm.orders:
			if int(o["id"])!=oid:
				continue
			if float(o["ready"])>now:
				return _fail("Bento ainda está trabalhando nesta encomenda.")
			if o["kind"]=="smelt":
				if not farm.transact({},{o["metal"]+"Ingot":int(o["qty"])}):
					return _fail("Sem espaço na mochila.")
			else:
				if int(farm.stock.get(o["tool"],0))<1:
					return _fail("Traga a ferramenta original para receber o aprimoramento.")
				var s: Dictionary=Tools.state(farm,o["tool"])
				s["tier"]=int(o["tier"])
				s["durability"]=Tools.DURABILITY[int(o["tier"])]
				s["work"]=0.0
				_learn(farm,["upgrade:%s:%d" % [o["tool"],int(o["tier"])]])
			farm.orders.erase(o)
			return "Encomenda retirada."
		return _fail("Encomenda desconhecida.")
	match id:
		"learn-medicine":
			if not _pay(farm,0,{"rareHerb":1}): return ""
			_learn(farm,["bandage","herbalTonic"])
			return "Você aprendeu curativos e tônicos."
		"learn-infusion":
			if not _pay(farm,0,d["infusion"]["learnCost"]): return ""
			_learn(farm,["fungalInfusion"])
			return "Você aprendeu a infusão de cogumelos."
		"brew-infusion":
			if not _pay(farm,int(d["infusion"]["serviceFee"]),d["infusion"]["cost"],d["infusion"]["output"]): return ""
			return "A Amélia preparou uma infusão de cogumelos."
		"learn-fertilizer":
			if not _pay(farm,20,{"fiber":4}): return ""
			_learn(farm,["fertilizer"])
			return "Receita de adubo aprendida."
		"contract-accept":
			farm.contract={"day":day,"due":day+3,"delivered":0,"completed":false}
			return "Contrato aceito: 10 nabos até o dia %d." % (day+3)
		"contract-deliver":
			var c: Dictionary=farm.contract
			var amount:=mini(10-int(c["delivered"]),int(farm.stock.get("turnip",0)))
			if amount<=0:
				return _fail("Traga nabos para entregar.")
			farm.transact({"turnip":amount},{})
			c["delivered"]=int(c["delivered"])+amount
			if int(c["delivered"])>=10:
				farm.coins=int(farm.coins)+220
				c["completed"]=true
				return "Contrato concluído! Você recebeu 220 Coroas."
			return "Você entregou %d nabos (%d/10)." % [amount,int(c["delivered"])]
		"learn-tailoring":
			if not _pay(farm,30,{"fiber":6}): return ""
			_learn(farm,["boots","accessory","backpack"])
			return "Você aprendeu a costura."
		"shelter-textiles":
			if not _pay(farm,20,{"fiber":8},{"cloth":4,"cord":2}): return ""
			return "A Celina preparou 4 tecidos e 2 cordas."
		"shelter-carpentry":
			if not _pay(farm,30,{"log":2,"wood":6},{"board":6,"peg":6}): return ""
			return "O Tobias preparou 6 tábuas regulares e 6 cavilhas."
		"shelter-fittings":
			if not _pay(farm,12,{"scrap":4},{"metalPart":2}): return ""
			return "O Ícaro preparou 2 peças metálicas."
		"learn-lamps":
			if not _pay(farm,40,{"scrap":3,"electronicPart":1}): return ""
			_learn(farm,["lamp"])
			return "Projeto aprendido: luminária exterior."
		"learn-pump":
			if not _pay(farm,50,{"scrap":4,"electronicPart":2}): return ""
			_learn(farm,["waterPump"])
			return "Projeto aprendido: aspersor automático."
		"scrap-sort":
			var job: Dictionary=farm.scrap_job
			if not job.is_empty() and day>int(job["day"]):
				var parts:=sort_scrap(int(job["day"]),int(job["count"]))
				if not farm.transact({},parts):
					return _fail("Libere espaço na mochila para as peças.")
				farm.scrap_job={}
				return "O Ícaro separou %d sucatas: %s." % [int(job["count"]),_items(parts)] if not parts.is_empty() else "O Ícaro separou a sucata, mas era tudo ferrugem."
			if not job.is_empty():
				return _fail("O Ícaro ainda está separando a sucata de hoje. Volte amanhã.")
			var n:=mini(SCRAP_SORT_MAX,int(farm.stock.get("scrap",0)))
			if n<=0:
				return _fail("Traga sucata para o Ícaro separar.")
			if not _pay(farm,n*SCRAP_SORT_FEE,{"scrap":n}): return ""
			farm.scrap_job={"day":day,"count":n}
			return "Você entregou %d sucatas e pagou %d C. O Ícaro separa durante a noite: volte amanhã." % [n,n*SCRAP_SORT_FEE]
		"buy-empty-hive":
			if not _pay(farm,120,{},{"emptyHive":1}): return ""
			return "Você comprou uma colmeia vazia."
		"inn-rumor":
			return "Helena conta, baixinho: na Floresta Antiga há uma clareira com um lago escondido, e gente que fugiu da cidade montou um acampamento de sobreviventes a noroeste, depois da floresta."
		"inn-rest":
			if not _pay(farm,40): return ""
			farm.nutrition.restore()
			if sim!=null:
				sim.call("restore_clock",day+1,480.0)
			return "Você descansou na pousada até as 08:00."
		"dish-of-day":
			var dish:=dish_of_day(day)
			if int(farm.dish_day)==day:
				return _fail("A Helena já comprou o prato do dia de hoje.")
			if int(farm.stock.get(dish,0))<1:
				return _fail("Traga 1 %s." % _n(dish).to_lower())
			var price:=0
			for r in d["helena_dishes"]:
				if r["id"]==dish:
					price=int(r["price"])
			var q: Array=farm.take_best(dish,1)
			farm.transact({dish:1},{})
			var total:=int(round(float(price)*[1.0,1.25,1.5][int(q[0]) if not q.is_empty() else 0]))*2
			farm.coins=int(farm.coins)+total
			farm.dish_day=day
			return "A Helena pagou %d C pelo prato do dia." % total
		"learn-dish":
			var next:=next_dish(farm)
			if next.is_empty():
				return _fail("Você já aprendeu todas as receitas da pousada.")
			if not _pay(farm,int(next["learnFee"])): return ""
			_learn(farm,[next["id"]])
			return "Receita aprendida: %s." % next["name"]
		"create-harvest-basket":
			if not _pay(farm,int(d["basket"]["fee"]),d["basket"]["cost"],{"harvestBasket":1}): return ""
			return "A Helena preparou uma cesta de colheita."
		"fishing-lesson":
			var lvl:=int(farm.fishing_skill)
			if not _pay(farm,60 if lvl>0 else 30,{"fish":3} if lvl>0 else {}): return ""
			farm.fishing_skill=lvl+1
			return "Aula de pesca concluída (técnica %d de 2)." % (lvl+1)
		"request":
			for c in d["contracts"]:
				if c["npc"]!=npc:
					continue
				var cycle:=int((day-1)/int(c["interval"]))
				if int(farm.requests.get(npc,-1))==cycle:
					return _fail("Este pedido já foi concluído. Aguarde a renovação.")
				if not _pay(farm,0,{c["item"]:int(c["quantity"])}): return ""
				farm.coins=int(farm.coins)+int(c["reward"])
				farm.requests[npc]=cycle
				return "Pedido entregue: +%d C." % int(c["reward"])
	return _fail("Serviço indisponível.")
