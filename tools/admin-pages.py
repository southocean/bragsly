"""Split the admin page into one page per tab, shots inlined, for the artifact
(one inlined page hit publish_files' 32 MiB file cap at 12 tabs; ~700 loose JPEGs means 3 heavy calls).
Usage: python tools/admin-pages.py <admin/pub dir> <out dir> [tv_width phone_width quality]
Writes <out>/index.html (the first tab) and <out>/<tab>.html for every other tab; tab buttons link between pages.
Publish: those pages plus video/*.mp4 (only new or changed videos need sending).
"""
import os, re, sys, io, base64, shutil
from PIL import Image

src, out = sys.argv[1], sys.argv[2]
w_tv, w_ph, q = (int(a) for a in (sys.argv[3:6] if len(sys.argv) > 5 else (900, 440, 62)))
html = open(os.path.join(src, 'index.html'), encoding='utf8').read()

start = html.index('<div class="pane" id="p-')
end = html.index('\n</div>\n<div class="lb"')
head, body, tail = html[:start], html[start:end], html[end:]
panes = ['<div class="pane" id="p-' + p for p in body.split('<div class="pane" id="p-')[1:]]
ids = [re.match(r'<div class="pane" id="p-([a-z0-9]+)"', p).group(1) for p in panes]
page = lambda t: 'index.html' if t == ids[0] else t + '.html'

def inline(m):
    im = Image.open(os.path.join(src, *m.group(1).split('/'))).convert('RGB')
    w = w_tv if im.width > im.height else w_ph
    if im.width > w:
        im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=q, optimize=True)
    return 'src="data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode() + '"'

shutil.rmtree(out, ignore_errors=True); os.makedirs(out)
for t, p in zip(ids, panes):
    p = re.sub(r'src="(shots/[^"]+)"', inline, p).replace(' hidden>', '>', 1)
    h = head + p + tail
    # every tab button goes to its page; this page's tab is the selected one
    h = h.replace("tabs.forEach(b=>b.onclick=()=>show(b.dataset.t));",
                  "tabs.forEach(b=>b.onclick=()=>{location.href=(b.dataset.t==='" + ids[0] + "'?'index':b.dataset.t)+'.html';});")
    h = re.sub(r"if\(location\.hash&&[^\n]*\n", "tabs.forEach(b=>b.setAttribute('aria-selected',b.dataset.t==='" + t + "'));\n", h)
    open(os.path.join(out, page(t)), 'w', encoding='utf8').write(h)
sizes = {page(t): os.path.getsize(os.path.join(out, page(t))) // 1048576 for t in ids}
print(len(ids), 'pages; largest', max(sizes.values()), 'MB;', sizes)
