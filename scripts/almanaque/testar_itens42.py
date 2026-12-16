"""Data coverage and reciprocal item graph checks."""
import json
from pathlib import Path
from itens42 import index_items
D=json.loads(Path('scripts/almanaque/dados.json').read_text())
I=index_items(D)
assert set(I)==set(D['items'])
for k,v in I.items():
    assert v['obtencao'] or any(r['title'].startswith(('Comprar','Primeira compra')) for r in v['comercio']),k
    for group,rows in v.items():
        for r in rows:
            assert all(i in I for i in r['inputs']|r['outputs']), (k,r)
            assert r['topic'],r
for r in D['recipes']:
    if not r.get('upgrade'):
        for out,n in r['output'].items():
            assert any(x['title']==r['name'] and x['inputs']==r['cost'] and x['outputs']==r['output'] for x in I[out]['obtencao']),r
            for i in r['cost']:
                assert any(x['title']==r['name'] and x['outputs']==r['output'] for x in I[i]['usos']),r
for r in D['machineRecipes']:
    assert any(x['outputs'].get(r['output'])==r['quantity'] and x['topic']=='maquinas' for x in I[r['output']]['obtencao']),r
for p in D['projects']:
    for k in p['items']:assert any(r['title']==p['name'] and r['inputs']==p['items'] for r in I[k]['obras']),p
assert any('Item legado' in r['title'] for r in I['fenceKit']['obtencao'])
assert any('Verão' in r['detail'] for r in I['pear']['obtencao'])
assert any('Colher uma melancia' in r['detail'] for r in I['watermelon']['missoes'])
assert len(D['itemMissions'])>100
print(f'{len(I)} itens; {sum(len(rows) for v in I.values() for rows in v.values())} relações; origem ou compra, reciprocidade, obras e missões verificadas.')
