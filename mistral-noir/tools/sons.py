"""Bruitages synthétisés (numpy) : armes, voitures, météo, interface."""
import numpy as np,sys,subprocess,os
from scipy.signal import butter,sosfilt,fftconvolve,lfilter
SR=44100; rng=np.random.default_rng(7)
def T(d): return np.arange(int(SR*d))/SR
def N(d): return rng.standard_normal(int(SR*d))
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo/(SR/2),min(hi/(SR/2),.99)],'band',output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,min(f/(SR/2),.99),'low',output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x)
def ex(d,tau): return np.exp(-T(d)/tau)
def sat(x,g=1.): return np.tanh(x*g)/np.tanh(g)
def norm(x,p=.9): return x*(p/(np.abs(x).max()+1e-9))
def ir(d,tau,lo=200,hi=5000,pre=.0): x=bp(N(d),lo,hi)*ex(d,tau); k=int(pre*SR); return np.concatenate([np.zeros(k),x])[:len(x)]
ST=ir(1.6,.30,180,4200,.025)+.5*np.roll(ir(1.6,.18,300,3000),int(.11*SR))    # rue : murs proches puis écho
def rev(x,w=.25,i=None): i=ST if i is None else i; y=fftconvolve(x,i/np.sqrt((i**2).sum())); x=np.pad(x,(0,len(y)-len(x))); return x+w*y
def fit(x,d): n=int(d*SR); x=x[:n] if len(x)>=n else np.pad(x,(0,n-len(x))); f=int(.03*SR); x=x.copy(); x[-f:]*=np.linspace(1,0,f); return x
def mix(*a): n=max(map(len,a)); return sum(np.pad(x,(0,n-len(x))) for x in a)
def at(x,t): return np.concatenate([np.zeros(int(t*SR)),x])
def save(name,x,q=5,st=None):
    p=f'tools/out/snd/{name.replace("/","_")}.wav'; import soundfile as sf; x=np.asarray(x); sf.write(p,x.T if x.ndim==2 else x,SR); o=f'assets/audio/{name}.ogg'; subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-c:a','libvorbis','-q:a',str(q),o],check=True)
def loop(x,f=.25): # boucle sans couture : fondu enchaîné fin/début
    k=int(f*SR); a=x[:-k].copy(); r=np.sqrt(np.linspace(0,1,k)); a[:k]=a[:k]*r+x[-k:]*r[::-1]; return a
def shot(crack,body,f0,tail,w,gain=3.,d=1.5):
    t=T(d); c=hp(N(d),1400)*ex(d,crack); b=np.sin(2*np.pi*(f0*t+f0*1.6*.02*(1-np.exp(-t/.02))))*ex(d,body); m=bp(N(d),250,3200)*ex(d,.045); tl=lp(N(d),900)*ex(d,tail)*.35; x=sat(1.0*c+1.5*b+1.25*m+tl,gain); return norm(fit(rev(x,w),d),.95)
def sfx():
    S={}
    S['pistolet']=shot(.012,.05,95,.16,.55,3.2,1.3); S['smg']=shot(.009,.035,120,.10,.40,3.0,.8); S['pompe']=norm(mix(shot(.02,.09,62,.30,.75,4.,2.0),at(bp(N(.07),900,3500)*ex(.07,.02)*.22,.42),at(bp(N(.07),700,3000)*ex(.07,.02)*.25,.56))); S['fusil']=shot(.014,.06,82,.22,.62,3.6,1.5)
    t=T(4.); e=lp(N(4.),1500)*ex(4.,.35)+2.2*lp(N(4.),160)*ex(4.,.9)+1.6*np.sin(2*np.pi*(38*t+30*.12*(1-np.exp(-t/.12))))*ex(4.,.6)+.5*bp(N(4.),1500,7000)*ex(4.,.12); deb=sum(at(bp(N(.05),1500,8000)*ex(.05,.01)*rng.uniform(.05,.25),rng.uniform(.4,2.4)) [:len(t)] if 0 else np.pad(at(bp(N(.05),1500,8000)*ex(.05,.01)*rng.uniform(.05,.25),rng.uniform(.4,2.4)),(0,len(t)))[:len(t)] for _ in range(40)); S['explosion']=norm(fit(rev(sat(e,2.5)+deb*.5,.5),4.))
    def metal(fs,d,tau): return sum(np.sin(2*np.pi*f*T(d)+rng.uniform(0,6))*ex(d,tau*rng.uniform(.4,1.2)) for f in fs)
    c=sat(2*lp(N(1.6),500)*ex(1.6,.09)+bp(N(1.6),600,4500)*ex(1.6,.16)+.35*metal([211,347,523,811,1290,2010],1.6,.16),2.5); gl=sum(np.pad(at(np.sin(2*np.pi*rng.uniform(3500,9000)*T(.08))*ex(.08,.015)*rng.uniform(.03,.14),rng.uniform(.05,1.1)),(0,SR*2))[:len(c)] for _ in range(60)); S['choc']=norm(fit(rev(c+gl,.3),1.8))
    S['tole']=norm(fit(rev(sat(bp(N(.5),300,2600)*ex(.5,.05)+.5*metal([310,470,905,1410],.5,.07)+1.2*lp(N(.5),260)*ex(.5,.05),2),.2),.7),.8)
    S['corps']=norm(fit(lp(N(.4),420)*ex(.4,.05)*2+np.sin(2*np.pi*58*T(.4))*ex(.4,.09)+.2*bp(N(.4),800,2500)*ex(.4,.02),.4)); S['coup']=norm(fit(sat(lp(N(.25),700)*ex(.25,.028)*2+bp(N(.25),900,3500)*ex(.25,.012)+np.sin(2*np.pi*90*T(.25))*ex(.25,.04),2),.25))
    w=T(.3); S['souffle']=norm(bp(N(.3),500,2600)*np.exp(-((w-.11)/.05)**2),.6); S['impact_metal']=norm(fit(metal([1830,2890,4170,5600],.35,.05)+bp(N(.35),2000,8000)*ex(.35,.012)*2,.35),.7)
    clk=lambda f,tau=.012:bp(N(.06),f,f*2.6)*ex(.06,tau)+.4*metal([f*1.1,f*1.7],.06,.015)
    S['recharge']=norm(mix(clk(900),at(clk(600,.02)*.9,.38),at(clk(1200)*1.2,.95),at(clk(1500)*.9,1.06)),.7); S['vide']=norm(clk(1700),.5); S['arme']=norm(mix(clk(800)*.7,at(clk(1300),.09)),.45)
    S['portiere']=norm(fit(rev(mix(clk(500,.02)*.5,at(sat(lp(N(.3),300)*ex(.3,.045)*2.4+bp(N(.3),400,1800)*ex(.3,.02),2),.12)),.12),.7),.8)
    st=T(1.1); cr=(np.sin(2*np.pi*9.5*st)>0)*bp(N(1.1),120,900)*.8; f=np.cumsum(np.interp(st,[0,.7,.78,1.1],[0,0,60,34]))/SR; vr=sat(sum(np.sin(2*np.pi*f*k)/k for k in range(1,9)),2)*np.interp(st,[0,.7,.76,1.1],[0,0,1,.25]); S['demarrage']=norm(cr*(st<.72)+vr*.9+lp(N(1.1),400)*np.interp(st,[0,.7,.76,1.1],[0,0,.6,0]),.8)
    k=T(.55); S['klaxon']=norm(lp(sat(sum(np.sign(np.sin(2*np.pi*f*k)) for f in(415,522)),1.4),3600)*np.minimum(1,np.minimum(k/.01,(.55-k)/.04)),.6)
    for i in range(4): a=bp(N(.16),180,1500+i*250)*ex(.16,.018); S[f'pas{i+1}']=norm(mix(a,at(bp(N(.1),900,5000)*ex(.1,.02)*.35,.035+.006*i)),.55)
    S['plouf']=norm(fit(rev(bp(N(1.2),200,3500)*np.exp(-((T(1.2)-.12)/.16)**2)+lp(N(1.2),250)*ex(1.2,.1)*2,.25),1.6)); u=T(.8); S['frole']=norm(bp(N(.8),300,2200)*np.exp(-((u-.32)/.13)**2)+.6*lp(N(.8),220)*np.exp(-((u-.36)/.16)**2)*2,.7)
    for i in range(2): d=6.; x=lp(N(d),[420,220][i],3)*np.interp(T(d),[0,.03,.4,1.2,2.2,6],[0,[1,.4][i],.7,.95,.5,0])*(1+.7*lp(N(d),7)*18); x+=bp(N(d),900,6000)*ex(d,.10)*(.5 if i==0 else 0); S[f'tonnerre{i+1}']=norm(fit(rev(x,.4,ir(3,.9,60,700)),6.5))
    # interface
    ton=lambda f,d,tau,h=.25:(np.sin(2*np.pi*f*T(d))+h*np.sin(4*np.pi*f*T(d)))*ex(d,tau)
    S['menu']=norm(ton(1150,.06,.010),.22); S['valide']=norm(mix(ton(740,.16,.04),at(ton(1110,.18,.05),.05)),.35); S['objectif']=norm(fit(rev(mix(ton(587,.5,.16),at(ton(880,.6,.2),.11)),.3),1.2),.4); S['touche']=norm(bp(N(.05),2500,8000)*ex(.05,.006)+ton(1900,.05,.01),.4); S['touche_mort']=norm(mix(ton(1500,.12,.03),at(ton(760,.2,.05),.05)),.5); S['ramasse']=norm(mix(ton(660,.12,.04),at(ton(990,.2,.06),.07)),.4)
    z=T(.9); S['focus']=norm(np.sin(2*np.pi*np.cumsum(np.interp(z,[0,.9],[420,60]))/SR)*np.interp(z,[0,.05,.9],[0,1,0])+lp(N(.9),500)*np.interp(z,[0,.2,.9],[0,.5,0]),.7); S['focus_fin']=norm(np.sin(2*np.pi*np.cumsum(np.interp(z,[0,.9],[70,380]))/SR)*np.interp(z,[0,.5,.9],[0,1,0]),.5)
    ch=lambda fs,d,tau:sum(ton(f,d,tau,.35)*rng.uniform(.8,1) for f in fs); S['reussite']=norm(fit(rev(mix(ch([146.8,220,293.7],2.5,.7),at(ch([174.6,261.6,349.2],2.5,.7),.28),at(ch([220,293.7,440,587.3],3.2,1.1),.56)),.6,ir(2.5,.8,200,5000)),4.5),.7); S['echec']=norm(fit(rev(mix(np.sin(2*np.pi*np.cumsum(np.interp(T(2.5),[0,2.5],[92,46]))/SR)*ex(2.5,.9)*1.5,ch([155.6,164.8,220],2.5,.6)*.5),.6,ir(2.5,.8,100,2500)),4.),.75)
    for k,x in S.items(): save('sfx/'+k,x)
    print(len(S),'bruitages')
def engine(cyl,f,d=2.0,rough=.05,grit=.3,exh=(90,230,520),seed=1):
    """f : fréquence d'allumage ; impulsions d'échappement filtrées par des résonances"""
    r=np.random.default_rng(seed); n=int(SR*d); cyc=round(d*f/cyl)*cyl; per=np.full(cyc,1.)+r.standard_normal(cyc)*rough*.10; per*=n/per.sum(); amp=np.tile(1+r.standard_normal(cyl)*rough*3,cyc//cyl)*(1+r.standard_normal(cyc)*rough); x=np.zeros(n*2); p=0.
    for i in range(cyc): x[int(p)]+=amp[i]; p+=per[i]
    x[n:]=x[:n]; pl=np.exp(-np.arange(400)/ (SR/f*.10+6)); y=fftconvolve(x,pl)[:2*n]; o=.55*lp(y,exh[0]*3)
    for q,e in enumerate(exh): b,a=[1],[1,-2*.992*np.cos(2*np.pi*e/SR),.992**2]; o+=lfilter(b,a,y)*[.020,.016,.012][q]
    ns=bp(r.standard_normal(2*n),300,3800)*lp(y,200)*grit; ns[n:]=ns[:n]*1; o=sat(norm(o,1)+ns*.35,1.9); return norm(o[n:],.85)
def loops():
    for nm,cyl,mult,ex_ in (('normal',4,2,(95,260,600)),('heros',10,5,(140,420,980)),('diesel',4,2,(70,190,420))):
        for i,rpm in enumerate((950,2600,4600,7000)): save(f'loops/moteur_{nm}_{i}',engine(cyl,rpm/60*mult,2.,.10 if nm=='diesel' else .05,.6 if nm=='diesel' else .3,ex_,i+3),6)
    d=3.25; t=T(d); sq=bp(N(d),700,1500,3)*(1+.5*np.sin(2*np.pi*7*t))+.6*sum(np.sin(2*np.pi*f*t+3*np.cumsum(lp(N(d),30))*.02) for f in(870,1130)); save('loops/pneus',norm(loop(sat(sq,1.6)),.7)); save('loops/roule',norm(loop(lp(N(4.25),520)+.35*bp(N(4.25),500,1400)),.7)); save('loops/air',norm(loop(bp(N(4.25),250,2600)*(1+.25*lp(N(4.25),2)*25)),.6))
    s=T(1.2); f=np.where((s%1.2)<.6,435,580.); ph=np.cumsum(f)/SR; x=lp(np.sign(np.sin(2*np.pi*ph))+.5*np.sin(2*np.pi*ph*2),2800)*np.minimum(1,np.minimum((s%.6)/.012,(.6-s%.6)/.012)); save('loops/sirene',norm(x,.6))
    d=2.; t=T(d); ch=np.maximum(0,np.sin(2*np.pi*11*t))**3; save('loops/helico',norm(lp(N(d),380)*ch*2+.35*bp(N(d),300,1800)*ch+.25*np.sin(2*np.pi*22*t)*ch+.10*bp(N(d),2000,5000),.85))
    d=8.25; rn=bp(N(d),900,9000)*.6+.25*lp(N(d),600); 
    dr=np.zeros(int(SR*d)); 
    for _ in range(1500): i=rng.integers(0,len(dr)-600); dr[i:i+500]+=np.sin(2*np.pi*rng.uniform(1200,4200)*np.arange(500)/SR)*np.exp(-np.arange(500)/rng.uniform(30,110))*rng.uniform(.1,.9)
    save('loops/pluie',norm(loop(rn+dr*.6,.25),.6)); save('loops/vent',norm(loop(bp(N(10.5),160,900)*(1+.8*lp(N(10.5),.6)*60).clip(.1,3),.5),.6))
    d=12.5; t=T(d); sw=(.5+.5*np.sin(2*np.pi*t/6.)**3); save('loops/mer',norm(loop(lp(N(d),900)*(.35+sw)+bp(N(d),1200,6000)*.35*sw**2,.5),.6)); save('loops/ville',norm(loop(lp(N(d),240)*1.6+bp(N(d),240,1100)*.35*(1+.6*lp(N(d),.4)*70).clip(.2,3),.5),.6))
    d=6.25; t=T(d); cg=sum(bp(N(d),fc,fc*1.35)*(.5+.5*np.sign(np.sin(2*np.pi*r*t+p)))*(1+.5*np.sin(2*np.pi*.3*t+p)) for fc,r,p in((4200,13,0),(5100,17.5,1),(4600,11,2))); save('loops/cigales',norm(loop(cg),.4)); cr=sum(np.sin(2*np.pi*fc*t)*(np.sin(2*np.pi*r*t)>.2)*(np.sin(2*np.pi*rr*t+p)>.1) for fc,r,rr,p in((4300,32,1.1,0),(4650,29,.8,2),(3950,35,.6,4))); save('loops/grillons',norm(loop(lp(cr,7000)),.25))
    d=4.25; save('loops/feu',norm(loop(lp(N(d),420)+.5*bp(N(d),800,4000)*(rng.random(int(SR*d))>.9985).astype(float).cumsum()%2*.2+.8*fftconvolve((rng.random(int(SR*d))>.9994)*rng.uniform(.3,1,int(SR*d)),bp(N(.03),800,6000)*ex(.03,.005))[:int(SR*d)]*6),.6))
    for i in range(3): d=1.3; t=T(d); f0=[950,1100,820][i]; x=sum(np.sin(2*np.pi*np.cumsum(f0*h*np.interp((t*[3.1,4,2.4][i])%1,[0,.15,.5,1],[.8,1.25,1.05,.7]))/SR)/h for h in(1,2,3))*np.interp((t*[3.1,4,2.4][i])%1,[0,.1,.6,1],[0,1,.7,0]); save(f'sfx/mouette{i+1}',norm(fit(rev(x*np.interp(t,[0,.1,1,1.3],[0,1,.7,0]),.5),1.8),.35))
    print('boucles ok')
if __name__=='__main__': {'sfx':sfx,'loops':loops}[sys.argv[1]]()
