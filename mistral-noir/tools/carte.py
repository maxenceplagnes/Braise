"""Dessine la carte de Port-Sauveur (minicarte et plan plein écran) : 1,5 px/m."""
import json,numpy as np
from PIL import Image,ImageDraw
S=1.5*2; X0,Z0,X1,Z1=-760,-760,1640,840; W,H=int((X1-X0)*S),int((Z1-Z0)*S)
c=json.load(open('assets/world/city.json')); im=Image.new('RGB',(W,H),(17,30,42)); d=ImageDraw.Draw(im); P=lambda x,z:((x-X0)*S,(z-Z0)*S)
# relief : teintes par altitude avec ombrage
TN,TX,TZ,TS=int(c['terrain'][0]),*c['terrain'][1:]; h=np.fromfile('assets/world/terrain.bin',np.float32).reshape(TN,TN); cs=TS/TN
gx=(np.arange(W//4)*4/S+X0-TX)/cs-.5; gz=(np.arange(H//4)*4/S+Z0-TZ)/cs-.5; GX,GZ=np.meshgrid(gx,gz); from scipy.ndimage import map_coordinates
hh=map_coordinates(h,[GZ,GX],order=1,mode='nearest'); sh=np.clip(.5+(np.roll(hh,1,1)-np.roll(hh,-1,1)+np.roll(hh,1,0)-np.roll(hh,-1,0))*.035,0,1)
lo=np.array([38,44,42.]); hi=np.array([62,66,58.]); k=np.clip(hh/110,0,1)[...,None]; land=(lo*(1-k)+hi*k)*(.62+.76*sh[...,None]); sea=np.array([17,30,42.])*(1+np.clip(hh/60,-.45,0))[...,None]; col=np.where((hh>-1.9)[...,None],land,sea)
im.paste(Image.fromarray(col.clip(0,255).astype('uint8')).resize((W,H),Image.BICUBIC)); d=ImageDraw.Draw(im)
R=lambda x0,z0,x1,z1,f:d.rectangle([*P(x0,z0),*P(x1,z1)],fill=f)
R(-700,-660,560,-627,(40,44,48)); R(-664,-24,-341,290,(44,48,52)); R(-343,272,529,284,(58,60,62)); R(-83.5,-24,-77.5,248,(58,60,62)); R(37.5,-24,43.5,248,(58,60,62)); R(-83.5,-24,43.5,-15,(58,60,62)); R(-77.5,-15,37.5,248,(17,30,42))
C={'parc':(38,58,42),'place':(66,66,64),'villas':(44,54,46)}
for b in c['blocks']:
    if b['d'] in('bassin','docks'): continue
    R(b['x0'],b['z0'],b['x1'],b['z1'],C.get(b['d'],(47,51,56)))
B=np.fromfile('assets/world/colliders.bin',np.float32).reshape(-1,7)
for q in B:
    if q[4]>3 and q[6]>3 and q[5]>2.4: R(q[1]-q[4]/2,q[3]-q[6]/2,q[1]+q[4]/2,q[3]+q[6]/2,(66,71,78) if q[0]>=0 else (74,74,76))
for w,col in ((1.0,(98,104,112)),):
    for s in c['segs']:
        m=(s['p0']+s['p1'])/2; mx,mz=(m,s['c']) if s['kind']=='h' else (s['c'],m)
        if any(b['x0']<mx<b['x1'] and b['z0']<mz<b['z1'] for b in c['blocks']): print('rue supprimée',s['name'],mx,mz); continue
        h=s['w']/2-.6; a,b=s['p0']-8,s['p1']+8
        (R(a,s['c']-h,b,s['c']+h,(150,140,112) if s['lanes']==4 else col) if s['kind']=='h' else R(s['c']-h,a,s['c']+h,b,(150,140,112) if s['lanes']==4 else col))
for n in c['nodes']: R(n['x']-n['hx']+.6,n['z']-n['hz']+.6,n['x']+n['hx']-.6,n['z']+n['hz']-.6,(150,140,112) if n['hx']>10 or n['hz']>10 else (98,104,112))
for L in (c['corniche'],c['crete']): d.line([P(p[0],p[2]) for p in L],fill=(150,140,112),width=int(9*S),joint='curve')
im=im.resize((W//2,H//2),Image.LANCZOS); im.save('assets/tex/carte.png'); print(im.size)
