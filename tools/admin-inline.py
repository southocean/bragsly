import os,re,base64,io,sys
from PIL import Image
W_TV,W_PH,Q=int(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3])
src=os.path.join('adminone','index.html'); h=open(src,encoding='utf8').read()
cache={}
def rep(m):
    p=os.path.join('adminone',*m.group(1).split('/'))
    im=Image.open(p).convert('RGB'); w=W_TV if im.width>im.height else W_PH
    if im.width>w: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    b=io.BytesIO(); im.save(b,'JPEG',quality=Q,optimize=True)
    return 'src="data:image/jpeg;base64,'+base64.b64encode(b.getvalue()).decode()+'"'
h=re.sub(r'src="(shots/[^"]+)"',rep,h)
os.makedirs('admininl',exist_ok=True)
open(os.path.join('admininl','index.html'),'w',encoding='utf8').write(h)
print(os.path.getsize(os.path.join('admininl','index.html'))//1048576,'MB')
