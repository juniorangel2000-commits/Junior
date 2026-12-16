from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import re

root=Path('docs/wiki')
class Page(HTMLParser):
    def __init__(self):
        super().__init__(); self.ids=[]; self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        for key in ('href','src'):
            if key in a:self.links.append(a[key])

errors=[]
pages={}
for path in root.rglob('*.html'):
    raw=path.read_text(encoding='utf-8')
    page=Page();page.feed(raw);pages[path.resolve()]=page
    if len(page.ids)!=len(set(page.ids)):errors.append(f'{path}: IDs duplicados')
    if re.search(r'\{\{[A-Z]+\}\}',raw):errors.append(f'{path}: template incompleto')
for path,page in pages.items():
    for link in page.links:
        u=urlsplit(link)
        if u.scheme or u.netloc or not link:continue
        target=(path.parent/unquote(u.path)).resolve() if u.path else path
        if not target.exists():errors.append(f'{path.name}: arquivo ausente {link}')
        elif u.fragment and target in pages and unquote(u.fragment) not in pages[target].ids:
            errors.append(f'{path.name}: âncora ausente {link}')
main=pages[(root/'almanaque.html').resolve()]
for id in ('inicio','atlas','drawer-open','drawer-shade','busca','toc','poi-filters','bestiario','rotinas-moradores'):
    if id not in main.ids:errors.append(f'Interface ausente: {id}')
if errors:raise SystemExit('\n'.join(sorted(set(errors))))
print(f'{len(pages)} páginas verificadas: links, sprites, âncoras e IDs válidos.')
