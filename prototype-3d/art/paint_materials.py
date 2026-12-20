"""Deterministic hand-painted-style tile material synthesis for After Rain 3D.
Original procedural artwork; colors selected from the active 2D sprites.
All coordinates wrap for seamless tiling. No image upscaling.
"""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, random, math
from pathlib import Path
N=256
OUT=Path(__file__).resolve().parent.parent/'textures'
rng=random.Random(402)
np_rng=np.random.default_rng(402)
Y,X=np.mgrid[:N,:N]
def noise(scale):
    a=np_rng.random((scale,scale))
    # periodic smooth interpolation across tile
    xx=X/N*scale; yy=Y/N*scale
    i=xx.astype(int);j=yy.astype(int)
    u=xx-i;v=yy-j;u=u*u*(3-2*u);v=v*v*(3-2*v)
    return ((1-v)*((1-u)*a[j,i]+u*a[j,(i+1)%scale])+v*((1-u)*a[(j+1)%scale,i]+u*a[(j+1)%scale,(i+1)%scale]))-.5
def base(rgb,amplitude=25):
    v=noise(3)*amplitude+noise(8)*amplitude*.6+noise(20)*amplitude*.25+noise(64)*amplitude*.10
    return Image.fromarray(np.uint8(np.clip(np.array(rgb)[None,None,:]+v[:,:,None]*np.array([1.0,1.05,.72]),0,255)))
def tint(rgb,amt): return tuple(max(0,min(255,round(c+amt))) for c in rgb)
def wrap(draw,func,x,y,*args):
    for dx in (-N,0,N):
        for dy in (-N,0,N):func(draw,x+dx,y+dy,*args)
def save(im,name):im.save(OUT/(name+'.png'),optimize=True)
def grass(name,rgb,density):
    im=base(rgb,30);d=ImageDraw.Draw(im)
    def blade(d,x,y,w,h,c):
        d.polygon([(x-w,y),(x+w,y),(x+w*.2,y-h),(x-w*.2,y-h*.56)],fill=c)
    for i in range(density):
        x=rng.randrange(N);y=rng.randrange(N);w=rng.uniform(.6,1.8);h=rng.uniform(2.5,7)
        c=tuple(int(v) for v in im.getpixel((x,y)))
        wrap(d,blade,x,y,w,h,tint(c,rng.choice([-9,-5,6,12,18])))
    save(im,name)
for n,r,d in [('grass',(107,146,69),460),('forest',(76,118,66),430),('meadow',(127,153,73),400),('moss',(89,130,72),380)]:grass(n,r,d)
for n,rgb,amount in [('path',(171,137,88),290),('shore',(155,157,105),160),('soil',(107,77,54),240)]:
    im=base(rgb,31);d=ImageDraw.Draw(im)
    def pebble(d,x,y,w,h,c):
        d.ellipse((x-w,y-h,x+w,y+h),fill=tint(c,-9))
        d.arc((x-w,y-h,x+w,y+h),175,320,fill=tint(c,16),width=1)
    for i in range(amount):
        x=rng.randrange(N);y=rng.randrange(N);w=rng.uniform(.5,2.8);h=w*rng.uniform(.35,.8)
        wrap(d,pebble,x,y,w,h,tint(rgb,rng.uniform(-20,18)))
    save(im,n)
# Warm wood grain: broad tonal ribbons, intermittent elongated grain strokes.
for n,rgb in [('wood',(121,82,49)),('cottage-door',(149,94,48))]:
    im=base(rgb,29); d=ImageDraw.Draw(im)
    for _ in range(135):
        x=rng.randrange(N);y=rng.randrange(N);h=rng.randint(12,64)
        c=tint(rgb,rng.randint(-21,20))
        def streak(d,x,y,h,c):
            d.line([(x,y),(x+math.sin(x)*1.6,y+h*.4),(x+math.cos(x)*1.5,y+h)],fill=c,width=rng.choice([1,1,2]))
        wrap(d,streak,x,y,h,c)
    save(im,n)
# Stone blocks read as individually shaped masses, not a high-frequency photo.
for n,rgb in [('cottage-stone',(168,160,135)),('chimney',(132,127,113)),('plaster',(185,173,142))]:
    im=base(rgb,32);d=ImageDraw.Draw(im)
    for row in range(4):
        for col in range(-1,5):
            x=col*64+(row%2)*32;y=row*64
            c=tint(rgb,rng.randint(-17,16))
            d.rounded_rectangle((x+2,y+2,x+61,y+61),radius=8,fill=c)
            d.line((x+10,y+5,x+54,y+5),fill=tint(c,17),width=3)
            d.line((x+8,y+58,x+56,y+58),fill=tint(c,-18),width=3)
    # subtly vary stone face
    arr=np.asarray(im).astype(float)+noise(18)[:,:,None]*8
    save(Image.fromarray(np.uint8(np.clip(arr,0,255))),n)
# Straw fibers are long, softly grouped and oriented down the roof.
im=base((192,147,72),26);d=ImageDraw.Draw(im)
for i in range(420):
    x=rng.randrange(N);y=rng.randrange(N);length=rng.randint(12,76)
    c=tint((192,147,72),rng.randint(-25,25))
    def fibre(d,x,y,l,c):
        d.line([(x,y),(x+math.sin(x*.1)*1.2,y+l*.5),(x+math.cos(x*.1)*1.4,y+l)],fill=c,width=1)
    wrap(d,fibre,x,y,length,c)
save(im,'straw');save(im,'roof')
# Muted foliage with clusters of painterly leaves, not noisy photo cutouts.
for n,rgb in [('leaves',(101,143,63)),('pine',(57,110,80))]:
    im=base(rgb,35);d=ImageDraw.Draw(im)
    def leaf(d,x,y,w,h,c):
        d.polygon([(x-w,y),(x-w*.2,y-h),(x+w,y-h*.2),(x+w*.2,y+h)],fill=c)
    for i in range(130):
        x=rng.randrange(N);y=rng.randrange(N);w=rng.randint(4,11);h=w*rng.uniform(.55,1)
        wrap(d,leaf,x,y,w,h,tint(rgb,rng.randint(-22,26)))
    save(im.filter(ImageFilter.GaussianBlur(.42)),n)
im=base((71,148,146),24);d=ImageDraw.Draw(im)
for i in range(38):
    x=rng.randrange(N);y=rng.randrange(N);w=rng.randint(10,35)
    def wave(d,x,y,w,c):
        d.arc((x-w,y-3,x+w,y+4),15,165,fill=c,width=1)
    wrap(d,wave,x,y,w,tint((83,159,157),rng.randint(-8,22)))
save(im,'water')
# World-space material compositing: texture blends follow the gameplay path/lake
# equations; soft irregular transition replaces the former tile-stepped outline.
import json
W=1536
layout=json.loads((OUT.parent/'layout.json').read_text())
yy,xx=np.mgrid[:W,:W]
wx=5+(xx+.5)/W*41
wz=3+(yy+.5)/W*37
def smooth(a,b,x):
    t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def sample(n):
    tex=np.asarray(Image.open(OUT/(n+'.png')).convert('RGB'))
    u=(wx/3*N).astype(int)%N;v=(wz/3*N).astype(int)%N
    return tex[v,u].astype(np.float32)
def blend(a,b,w):return a*(1-w[...,None])+b*w[...,None]
ground=sample('grass')
# Original region masks, gently feathered rather than hard tile boundaries.
tmap=layout['terrain']
for typ in ['forest','moss','meadow','path']:
    mask=np.zeros((W,W),np.uint8)
    for key,val in tmap.items():
        if val!=typ:continue
        x,z=map(int,key.split(','))
        a=max(0,int((x-5)/41*W));b=min(W,int((x+1-5)/41*W))
        c=max(0,int((z-3)/37*W));d=min(W,int((z+1-3)/37*W))
        if b>a and d>c:mask[c:d,a:b]=255
    weight=np.asarray(Image.fromarray(mask).filter(ImageFilter.GaussianBlur(W/150)))/255
    ground=blend(ground,sample(typ),weight*.85)
# Outer forest edge fades in over a metre.
outside=np.maximum.reduce([7-wx,wx-44,5-wz,wz-38])
ground=blend(ground,sample('forest'),smooth(-1,1,outside))
cx=24.5+np.sin((wz-16)*.31)*1.4
vd=np.hypot(wx-cx,wz-np.clip(wz,16,38))
cd=np.hypot(wx-np.clip(wx,10,35),wz-19)
dist=np.minimum(vd,cd)
jitter=.055*np.sin(wx*15+wz*8)+.038*np.cos(wz*21-wx*7)
road=1-smooth(.76,1.22,dist-.08*np.sin(wz*4.3)+jitter)
ground=blend(ground,sample('path'),road)
qx=(wx-36.5)/math.sqrt(33);qz=(wz-30.5)/math.sqrt(15)
pond=np.hypot(qx,qz)-(1+.055*np.sin(np.arctan2(qz,qx)*5))
shore=1-smooth(.075,.18,pond+jitter*.18)
ground=blend(ground,sample('shore'),shore)
# Macro variation makes the meadow feel painted, not tiled.
macro=1+.055*np.sin(wx*.43+np.cos(wz*.32))+.04*np.cos(wz*.29)
ground*=macro[...,None]
Image.fromarray(np.uint8(np.clip(ground,0,255))).save(OUT/'ground-painted.jpg',quality=91,subsampling=0,optimize=True)
