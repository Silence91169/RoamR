# Draws the website's Manali to Rohtang map and works out the road's path.
# Run fetch_overture.py first, for: transportation segment, base water, base land.
# Needs numpy, pillow, scipy, matplotlib, shapely. Change A to your assets folder.
import math,io,json,heapq,numpy as np,urllib.request
from concurrent.futures import ThreadPoolExecutor as T
from PIL import Image,ImageDraw,ImageFilter
from scipy.ndimage import zoom,gaussian_filter,map_coordinates
from matplotlib import pyplot as plt
Z=13;n=2**Z*256
P=lambda lo,la:((lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n)
# frame: portrait 4:5, Manali at the bottom, Rohtang at the top
cx=77.2045;y0=P(cx,32.393)[1];y1=P(cx,32.232)[1];Hh=y1-y0;Wd=Hh*.8;x0=P(cx,32.3)[0]-Wd/2;x1=x0+Wd
W,H=1600,2000;S=2;k=W*S/Wd   # draw at 2x, reduce once
tx=range(int(x0//256),int(x1//256)+1);ty=range(int(y0//256),int(y1//256)+1)
def g(t):
    d=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{t[0]}/{t[1]}.png',timeout=30).read()
    a=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype('f4');return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
try: D=np.load('dem13.npy')
except: 
    D=np.zeros((len(ty)*256,len(tx)*256),'f4')
    for t,a in T(8).map(g,[(x,y) for x in tx for y in ty]):i=(t[1]-ty[0])*256;j=(t[0]-tx[0])*256;D[i:i+256,j:j+256]=a
    np.save('dem13.npy',D)
ox,oy=x0-tx[0]*256,y0-ty[0]*256
yy,xx=np.mgrid[0:H,0:W].astype('f4');s=Wd/W
E_=map_coordinates(gaussian_filter(D,.8),[oy+yy*s,ox+xx*s],order=3).astype('f4')
m=40075016*math.cos(math.radians(32.3))/n*s
sm=gaussian_filter(E_,1.6);gy,gx=np.gradient(sm,m)
def shade(ax,ay,az,e):
    l=math.sqrt(ax*ax+ay*ay+az*az);return (-gx*e*ax-gy*e*ay+az)/np.sqrt((e*gx)**2+(e*gy)**2+1)/l
h=.65*shade(-1,-1,1.1,1.0)+.35*shade(0,-1,1.6,1.0)
stops=[(1900,(196,212,176)),(2500,(214,222,192)),(3100,(231,230,211)),(3600,(236,235,228)),(4200,(243,246,248)),(6000,(255,255,255))]
e=[a for a,_ in stops];rgb=np.stack([np.interp(sm,e,[c[i] for _,c in stops]) for i in range(3)],-1)
L=lambda t:json.load(open(t+'.json'))
PX=lambda c,q=1:[((P(a[0],a[1])[0]-x0)*W/Wd*q,(P(a[0],a[1])[1]-y0)*W/Wd*q) for a in c]
def poly(fs):
    im=Image.new('L',(W,H));d=ImageDraw.Draw(im)
    for f in fs:
        gs=f['g']['coordinates'] if f['g']['type']=='MultiPolygon' else [f['g']['coordinates']] if f['g']['type']=='Polygon' else []
        for r in gs:
            d.polygon(PX(r[0]),fill=255)
            for q in r[1:]: d.polygon(PX(q),fill=0)
    return np.asarray(im.filter(ImageFilter.GaussianBlur(1.2))).astype('f4')[...,None]/255
land=L('land');wood=poly([f for f in land if f['p'].get('class') in('wood','forest')]);gl=poly([f for f in land if f['p'].get('class')=='glacier'])
rgb=rgb*(1-.55*wood)+np.array([160,190,146])*.55*wood;rgb=rgb*(1-.7*gl)+np.array([232,244,251])*.7*gl
t=np.clip((h-.18)/.62,0,1)[...,None];sh=np.array([112,134,158.]);rgb=rgb*(t**.7)+(rgb*.42+sh*.5)*(1-t**.7)
hi=np.clip((h-.82)/.18,0,1)[...,None];rgb=rgb+(255-rgb)*hi*.55
img=Image.fromarray(np.clip(rgb,0,255).astype('u1'))
fig=plt.figure(figsize=(W/100,H/100),dpi=100);ax=fig.add_axes([0,0,1,1]);ax.set_xlim(0,W);ax.set_ylim(H,0);ax.axis('off')
ax.imshow(img,extent=(0,W,H,0),interpolation='nearest')
ax.contour(sm,levels=range(1800,6200,100),colors='#7d5a3c',linewidths=.45,alpha=.42);ax.contour(sm,levels=range(2000,6200,500),colors='#7d5a3c',linewidths=.95,alpha=.55)
ls=lambda g:[g['coordinates']] if g['type']=='LineString' else g['coordinates'] if g['type']=='MultiLineString' else []
for f in L('water'):
    c=f['p'].get('class')
    for l in ls(f['g']):
        a=np.array(PX(l));ax.plot(a[:,0],a[:,1],color='#4f9fcb',lw=3 if c=='river' else .8,alpha=1 if c=='river' else .7,solid_capstyle='round')
    if f['g']['type']=='Polygon':
        a=np.array(PX(f['g']['coordinates'][0]));ax.fill(a[:,0],a[:,1],color='#4f9fcb')
seg=L('segment');big=('trunk','primary','secondary','tertiary')
for w,col,cl in [(1.6,'#6d6257',('unclassified','residential','living_street')),(.7,'#6d6257',('track','path'))]:
    for f in seg:
        if f['p'].get('class') in cl:
            for l in ls(f['g']): a=np.array(PX(l));ax.plot(a[:,0],a[:,1],color=col,lw=w*.8,alpha=.65 if w>1 else .4,ls='-' if w>1 else (0,(3,2)))
for w,col in [(4.4,'#5b5148'),(2.8,'#ffffff')]:
    for f in seg:
        if f['p'].get('class') in big:
            for l in ls(f['g']): a=np.array(PX(l));ax.plot(a[:,0],a[:,1],color=col,lw=w,solid_capstyle='round')
fig.savefig('base.png');im=Image.open('base.png').convert('RGB');print(im.size)
A='/home/user/roamr/apps/website/public/assets/'
im.save(A+'manali-rohtang.webp',quality=72,method=6);im.resize((1000,1250),Image.LANCZOS).save(A+'manali-rohtang-small.webp',quality=68,method=6)
# route over the real road network
G={};R=lambda c:(round(c[0],6),round(c[1],6))
def hav(a,b):
    la=math.radians((a[1]+b[1])/2);return math.hypot((a[0]-b[0])*111320*math.cos(la),(a[1]-b[1])*110850)
for f in seg:
    if f['p'].get('class') in big+('unclassified',):
        pen=1 if f['p']['class']=='trunk' else 1.6
        for l in ls(f['g']):
            for a,b in zip(l,l[1:]):a,b=R(a),R(b);d=hav(a,b);G.setdefault(a,[]).append((b,d,pen));G.setdefault(b,[]).append((a,d,pen))
for u in list(G):
    if not(32.24<u[1]<32.3725 and 77.165<u[0]<77.26): G.pop(u)
for u in G: G[u]=[e for e in G[u] if e[0] in G]
K=list(G);KA=np.array(K)
for u in K:
    if len(G[u])==1:
        dd=np.hypot((KA[:,0]-u[0])*94000,(KA[:,1]-u[1])*110850)
        for i in np.where((dd>0)&(dd<60))[0]: G[u].append((K[i],float(dd[i]),3));G[K[i]].append((u,float(dd[i]),3))
near=lambda lo,la:min(G,key=lambda q:hav(q,(lo,la)))
A0,B0=near(77.1890,32.2475),near(77.2463,32.371)
q=[(0,A0)];ds={A0:0};pv={}
while q:
    d,u=heapq.heappop(q)
    if u==B0:break
    if d>ds[u]:continue
    for v,w,p in G[u]:
        if d+w*p<ds.get(v,1e18):ds[v]=d+w*p;pv[v]=u;heapq.heappush(q,(ds[v],v))
r=[B0]
while r[-1]!=A0:r.append(pv[r[-1]])
r=r[::-1];cum=np.cumsum([0]+[hav(a,b) for a,b in zip(r,r[1:])]);px=np.array(PX(r))
print('km',cum[-1]/1000)
def info(name,lo,la):
    i=min(range(len(r)),key=lambda i:hav(r[i],(lo,la)));x,y=px[i];return dict(name=name,km=round(cum[i]/1000,1),x=round(float(x)),y=round(float(y)),elev=int(E_[int(min(y,H-1)),int(x)]),off=round(hav(r[i],(lo,la))))
for a in [('Manali',77.189,32.2475),('Vashisht',77.1876,32.2669),('Bahang',77.1811,32.2756),('Palchan',77.1758,32.3095),('Kothi',77.1857,32.3144),('Gulaba',77.201,32.3223),('Marhi',77.2183,32.3493),('Rohtang',77.2463,32.371)]:print(info(*a))
from shapely.geometry import LineString
sl=LineString(px).simplify(.9);c=list(sl.coords);print(len(px),len(c));
d='M'+'L'.join(f'{x:.0f} {y:.0f}' for x,y in c);open('route.txt','w').write(d);print(len(d),'pxlen',LineString(c).length)
json.dump({'px':px.tolist(),'cum':cum.tolist()},open('route.json','w'))
for nme,lo,la,el in [('Friendship Peak',77.1093,32.3967,5289),('Patalsu',77.1909,32.354,4230),('Solang',77.1566,32.3161,0),('Bhrigu',77.2448,32.2968,4270),('Hanuman',77.0415,32.3421,5860),('Indar Kila',77.3075,32.3334,0),('Khrei Ra Jot',77.2629,32.3269,4680),('Old',77.1755,32.2535,0)]:print(nme,el,[round(v) for v in PX([(lo,la)])[0]])
