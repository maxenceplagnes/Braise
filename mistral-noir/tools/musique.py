"""Bande originale : mini-studio numpy + FluidSynth. Usage : musique.py morceau…"""
import numpy as np,sys,subprocess,os,mido,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,sosfiltfilt
SR=44100; R=np.random.default_rng
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def m(n): # 'F#4' -> midi
    if not isinstance(n,str): return n
    k=NN[n[0]]; i=1
    if n[1] in '#b': k+=1 if n[1]=='#' else -1; i=2
    return k+12*(int(n[i:])+1)
hz=lambda n:440*2**((m(n)-69)/12)
def chord(c): # 'Dm7' -> demi-tons depuis C + fondamentale
    r=NN[c[0]]; i=1
    if len(c)>1 and c[1] in '#b': r+=1 if c[1]=='#' else -1; i=2
    q=c[i:]; return r%12,{'':(0,4,7),'m':(0,3,7),'m7':(0,3,7,10),'7':(0,4,7,10),'M7':(0,4,7,11),'m9':(0,3,7,10,14),'M9':(0,4,7,11,14),'sus':(0,5,7),'dim':(0,3,6),'m6':(0,3,7,9),'add9':(0,4,7,14),'m7b5':(0,3,6,10),'7b9':(0,4,7,10,13)}[q]
def voicing(c,lo=55): r,t=chord(c); return [lo+((r+x-lo)%12)+(12 if x>12 else 0) for x in t]
def env(n,a,d,s,r,L): # n échantillons tenus, L total
    t=np.arange(L)/SR; e=np.where(t<a,t/max(a,1e-4),s+(1-s)*np.exp(-(t-a)/max(d,1e-4))); h=n/SR; return e*np.where(t<h,1,np.exp(-(t-h)/max(r,1e-3)))
def lp(x,f,o=2): return sosfilt(butter(o,min(f/(SR/2),.98),'low',output='sos'),x,axis=-1)
def hp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x,axis=-1)
def bp(x,a,b): return sosfilt(butter(2,[a/(SR/2),min(b/(SR/2),.98)],'band',output='sos'),x,axis=-1)
def svf(x,cut,q=.7): # passe-bas à fréquence variable, par blocs
    y=np.empty_like(x); B=256; zi=None; from scipy.signal import iirfilter
    lo=hi=bd=0.; f=2*np.sin(np.pi*np.minimum(cut,SR/6)/SR); 
    import numba as _n # noqa
    return _svf(x,f,1/q)
try:
    import numba
    @numba.njit(cache=True)
    def _svf(x,f,dq):
        lo=0.;bd=0.;y=np.empty_like(x)
        for i in range(len(x)):
            for _ in range(2): lo+=f[i]*.5*bd; h=x[i]-lo-dq*bd; bd+=f[i]*.5*h
            y[i]=lo
        return y
except ImportError: _svf=None
def saw(f,L,ph=0.): p=(np.cumsum(f)/SR if np.ndim(f) else f*np.arange(L)/SR)+ph; w=p%1; x=2*w-1; dt=(f if np.ndim(f)==0 else f)/SR; a=w<dt; b=w>1-dt; u=np.where(a,w/dt,0); x-=np.where(a,2*u-u*u-1,0); u=np.where(b,(w-1)/dt,0); x-=np.where(b,u*u+2*u+1,0); return x
class Mix:
    def __init__(s,bpm,bars,sig=4): s.bpm=bpm; s.b=60/bpm; s.bars=bars; s.sig=sig; s.n=int((bars*sig*s.b+4)*SR); s.t={}; s.kick=[]
    def tr(s,k): 
        if k not in s.t: s.t[k]=np.zeros((2,s.n),np.float32)
        return s.t[k]
    def put(s,k,beat,x,g=1.,pan=0.):
        T=s.tr(k); i=int(beat*s.b*SR); x=np.atleast_2d(x)
        if x.shape[0]==1: x=np.vstack([x*np.sqrt(.5*(1-pan)),x*np.sqrt(.5*(1+pan))])*1.2
        L=min(x.shape[1],s.n-i); 
        if L>0 and i>=0: T[:,i:i+L]+=(x[:,:L]*g).astype(np.float32)
    def duck(s,ks,depth=.6,rel=.22):
        e=np.ones(s.n); 
        for b in s.kick: i=int(b*s.b*SR); L=min(int(rel*2.2*SR),s.n-i); 
        for b in s.kick:
            i=int(b*s.b*SR); L=min(int(rel*2.2*SR),s.n-i); t=np.arange(L)/SR; e[i:i+L]=np.minimum(e[i:i+L],1-depth*np.exp(-t/rel*1.6))
        for k in ks: 
            if k in s.t: s.t[k]*=e
    def delay(s,k,beats=.75,fb=.4,g=.35):
        x=s.tr(k); d=int(beats*s.b*SR); y=np.zeros_like(x); src=x.copy(); 
        for r in range(1,6): 
            if d*r<s.n: q=src[:,:s.n-d*r]*(fb**(r-1)); y[:,d*r:]+=q if r%2==0 else q[::-1]
        s.t[k]=x+g*lp(y,3800)
    def out(s,name,gains,rev=(),tail=False,loop=True,revt=2.2,lufs=-15.):
        o=np.zeros((2,s.n)); w=np.zeros((2,s.n)); 
        for k,g in gains.items():
            if k in s.t: o+=s.t[k]*g
        for k,g in dict(rev).items():
            if k in s.t: w+=s.t[k]*g
        r=R(5); n=int(revt*SR); ir=r.standard_normal((2,n))*np.exp(-np.arange(n)/SR/(revt*.28)); ir=lp(hp(ir,220),5200); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); W=np.stack([fftconvolve(w[i],ir[i])[:s.n] for i in(0,1)]); x=o+W*1.3; L=int(s.bars*s.sig*s.b*SR)
        if loop: y=x[:,:L].copy(); tl=x[:,L:]; y[:,:tl.shape[1]]+=tl; x=y
        x=hp(x,28); import pyloudnorm as pl; ref=pl.Meter(SR).integrated_loudness(x.T); x*=10**((lufs-ref)/20); x=np.tanh(x*1.05)/1.02; pk=np.abs(x).max(); x*=min(1,.97/pk); p=f'tools/out/snd/m_{name}.wav'; sf.write(p,x.T,SR); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',p,'-c:a','libvorbis','-q:a','5',f'assets/audio/music/{name}.ogg'],check=True); print(name,round(x.shape[1]/SR),'s, crête',round(float(pk),2),'niveau',round(float(ref),1),flush=True)
# --- instruments synthétiques ---
def supersaw(n,beats,b,v=7,det=.11,a=.02,d=.6,s_=.7,r=.35,cut=(600,4500),fe=.5,seed=0):
    H=int(beats*b*SR); L=H+int(r*4*SR); rg=R(seed+int(m(n)*7)); f=hz(n); o=[]
    for ch in(0,1): x=sum(saw(f*2**(dd/12),L,rg.random()) for dd in np.linspace(-det,det,v)*(1+.15*ch))/np.sqrt(v); o.append(x)
    t=np.arange(L)/SR; c=cut[0]+(cut[1]-cut[0])*np.exp(-t/fe); e=env(H,a,d,s_,r,L); return np.stack([_svf(x*e,2*np.sin(np.pi*np.minimum(c,SR/6)/SR),1.3) for x in o])*.5
def bass(n,beats,b,cut=(140,1500),fe=.12,sub=.7,drive=1.6,r=.05):
    H=int(beats*b*SR*.95); L=H+int(r*5*SR); f=hz(n); t=np.arange(L)/SR; x=saw(f,L)+.6*saw(f*1.004,L,.3); c=cut[0]+(cut[1]-cut[0])*np.exp(-t/fe); y=_svf(x,2*np.sin(np.pi*np.minimum(c,SR/6)/SR),.8); return np.tanh((y+sub*np.sin(2*np.pi*f*t))*drive)*env(H,.004,.5,.8,r,L)*.6
def pluck(n,beats,b,cut=(300,5200),fe=.09,r=.12,sq=False):
    H=int(beats*b*SR); L=H+int(r*5*SR); f=hz(n); t=np.arange(L)/SR; x=saw(f,L)-(saw(f,L,.5) if sq else -.8*saw(f*1.007,L,.2)); c=cut[0]+(cut[1]-cut[0])*np.exp(-t/fe); return _svf(x,2*np.sin(np.pi*np.minimum(c,SR/6)/SR),.9)*env(H,.003,.22,.25,r,L)*.4
def lead(ns,b,cut=3200,vib=.006): # ns : [(note,temps)] ; portamento
    L=int((sum(q[1] for q in ns)*b+.6)*SR); f=np.empty(L); a=np.zeros(L); i=0; pf=None
    for n,q in ns:
        k=int(q*b*SR)
        if n is None: f[i:i+k]=pf or 440; i+=k; continue
        h=hz(n); t=np.arange(k)/SR; f[i:i+k]=h+((pf or h)-h)*np.exp(-t/.022); a[i:i+k]=np.minimum(1,t/.012)*(.82+.18*np.exp(-t/.25))*np.minimum(1,np.maximum(0,(k/SR-t)/.03)); pf=h; i+=k
    f[i:]=pf or 440; a=lp(a,60); t=np.arange(L)/SR; f=f*(1+vib*np.sin(2*np.pi*5.3*t)); x=saw(f,L)*.6+saw(f*1.005,L,.4)*.6+.4*np.sign(saw(f*.5,L)); return lp(x*a,cut)*.35
def bell(n,beats,b,I=2.2,r=.9): L=int((beats*b+r*3)*SR); t=np.arange(L)/SR; f=hz(n); return np.sin(2*np.pi*f*t+I*np.exp(-t/.35)*np.sin(2*np.pi*f*3.5*t))*np.exp(-t/r)*.35
def ep(n,beats,b): H=int(beats*b*SR); L=H+int(.5*SR); t=np.arange(L)/SR; f=hz(n); x=np.sin(2*np.pi*f*t+1.1*np.exp(-t/.7)*np.sin(2*np.pi*f*t)+.35*np.exp(-t/.05)*np.sin(2*np.pi*f*14*t)); e=env(H,.003,1.3,.15,.12,L); tr=.18*np.sin(2*np.pi*4.6*t); return np.stack([x*e*(1+tr),x*e*(1-tr)])*.34
def kick(d=.42,f=48,p=170,c=.04,dr=1.8): t=np.arange(int(d*SR))/SR; x=np.sin(2*np.pi*(f*t+p*c*(1-np.exp(-t/c)))); return np.tanh(x*np.exp(-t/(d*.36))*dr)+.25*hp(R(1).standard_normal(len(t)),2500)*np.exp(-t/.004)
def snare(d=.32,tone=185,nz=.9,seed=2): t=np.arange(int(d*SR))/SR; x=bp(R(seed).standard_normal(len(t)),700,9000)*np.exp(-t/.085)*nz+np.sin(2*np.pi*(tone*t+3*(1-np.exp(-t/.02))))*np.exp(-t/.05)*.8; return np.tanh(x*1.4)
def gsnare(): s=snare(.6,175,1.1); n=int(.34*SR); r=bp(R(3).standard_normal((2,n)),400,6500)*np.linspace(1,.55,n)*.42; o=np.vstack([s,s]); o[:,:n]+=r; return o
def hat(d=.05,seed=4,o=False): n=int((.30 if o else d*3)*SR); t=np.arange(n)/SR; return hp(R(seed).standard_normal(n),7500)*np.exp(-t/(.09 if o else d*.45))*.5
def clap(): n=int(.3*SR); t=np.arange(n)/SR; x=bp(R(9).standard_normal(n),900,5500); e=sum(np.where(t>=q,np.exp(-(t-q)/.008),0) for q in(0,.011,.022))+np.where(t>=.03,np.exp(-(t-.03)/.09),0); return x*e*.7
def tom(f): t=np.arange(int(.5*SR))/SR; return np.tanh((np.sin(2*np.pi*(f*t+f*.05*(1-np.exp(-t/.05))))*np.exp(-t/.16)+.1*R(6).standard_normal(len(t))*np.exp(-t/.02))*1.6)
def e808(n,beats,b): H=int(beats*b*SR); L=H+int(.12*SR); t=np.arange(L)/SR; f=hz(n); return np.tanh(np.sin(2*np.pi*(f*t+f*.9*.03*(1-np.exp(-t/.03))))*env(H,.002,1.1,.35,.06,L)*2.4)*.8
def riser(beats,b): n=int(beats*b*SR); x=R(8).standard_normal((2,n)); f=np.linspace(300,9000,n); return np.stack([_svf(q,2*np.sin(np.pi*np.minimum(f,SR/6)/SR),.5) for q in x])*np.linspace(0,1,n)**2*.4
def boom(d=3.): t=np.arange(int(d*SR))/SR; return np.tanh((np.sin(2*np.pi*(33*t+26*.12*(1-np.exp(-t/.12))))*np.exp(-t/.7)+lp(R(11).standard_normal(len(t)),220)*np.exp(-t/.4)*1.4)*1.7)
# --- instruments échantillonnés (FluidSynth) ---
def midi(M,k,prog,ev,vol=100,drum=False): # ev : [(temps,note,durée,vélocité)]
    f=mido.MidiFile(ticks_per_beat=480); tr=mido.MidiTrack(); f.tracks.append(tr); ch=9 if drum else 0; tr.append(mido.MetaMessage('set_tempo',tempo=int(60e6/M.bpm))); tr.append(mido.Message('program_change',program=prog,channel=ch)); tr.append(mido.Message('control_change',control=7,value=vol,channel=ch)); L=[]
    for t,n,d,v in ev: L+=[(t,1,m(n),int(np.clip(v,1,127))),(t+d,0,m(n),0)]
    L.sort(key=lambda q:(q[0],q[1])); p=0
    for t,o,n,v in L: k_=max(0,round(t*480)); tr.append(mido.Message('note_on' if o else 'note_off',note=n,velocity=v,channel=ch,time=max(0,k_-p))); p=max(p,k_)
    b=f'tools/out/snd/{os.getpid()}_{k}'; f.save(b+'.mid'); subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','0.8','-r',str(SR),'-F',b+'.wav','/usr/share/sounds/sf2/FluidR3_GM.sf2',b+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); x,_=sf.read(b+'.wav'); x=x.T[:,:M.n]; M.tr(k)[:,:x.shape[1]]+=x.astype(np.float32); os.remove(b+'.mid'); os.remove(b+'.wav')
def hum(ev,s=1,t=.012,v=8): r=R(s); return [(max(0,a+r.normal(0,t)),n,d,q+r.normal(0,v)) for a,n,d,q in ev]
TH=[('A4',1),('D5',1),('F5',1.5),('E5',.5),('D5',1),('C5',1),('A4',2)]            # thème « Mistral »
TH2=[('A4',1),('D5',1),('F5',1.5),('G5',.5),('A5',2),('G5',1),('E5',1)]
# --- morceaux ---
def synthwave(name,bpm,prog,mel,seed,arpo=(0,1,2,1),dr=1,leadcut=3400):
    A=8; M=Mix(bpm,56); b=M.b; K,S,H,HO=kick(),gsnare(),hat(),hat(o=True); rg=R(seed)
    sec=lambda bar:('intro' if bar<8 else 'v1' if bar<16 else 'c1' if bar<24 else 'v2' if bar<32 else 'pont' if bar<40 else 'c2')
    for bar in range(56):
        c=prog[bar%len(prog)]; z=sec(bar); t=bar*4; r,_=chord(c); root=36+((r-36)%12) if r<8 else 24+r; V=voicing(c,57)
        for i,n in enumerate(V): M.put('pad',t,supersaw(n,4,b,seed=seed+i,cut=(500,1400 if z in('intro','pont') else 2600),fe=1.2,a=.15,r=.5),.5)
        if z!='intro' or bar>=4:
            for q in range(8): M.put('basse',t+q*.5,bass(root+(12 if (q%4==3 and dr) else 0),.45,b,cut=(130,900 if z!='c1' and z!='c2' else 1700)),.9)
        if z!='pont':
            for q in range(16):
                n=V[arpo[q%len(arpo)]%len(V)]+12*(1+(q//4)%2); M.put('arp',t+q*.25,pluck(n,.2,b,cut=(300,1800+(bar%8)*350),sq=True),.42,pan=.5*np.sin(q*.8))
        if z not in('intro','pont') or (z=='pont' and bar>=36):
            for q in range(4): M.put('kick',t+q,K); M.kick.append(t+q)
            if z!='pont': [M.put('snare',t+q,S,.85) for q in(1,3)]; [M.put('hat',t+q*.5+.0,H if q%2==0 else HO,.30 if q%2==0 else .22,pan=.2) for q in range(8)]; [M.put('hat',t+q*.25,H,.13,pan=-.3) for q in range(16)]
            if bar%8==7: [M.put('tom',t+2+q*.25,tom([190,190,150,150,120,120,95,95][q]),.6,pan=.5-q*.14) for q in range(8)]
        if z in('c1','c2'):
            for i,n in enumerate(V): M.put('stab',t,supersaw(n+12,3.6,b,seed=seed+20+i,cut=(900,5200),fe=.8,a=.01),.42)
        if z in('v2','c1','c2') and bar%4==0: 
            ph=mel[(bar//4)%len(mel)]; M.put('lead',t,lead(ph,b,leadcut),.8)
        if z=='pont' and bar%2==0: [M.put('bell',t+q*1.0,bell(V[q%len(V)]+12,1,b),.5,pan=(-1)**q*.4) for q in range(8)]
        if bar in(15,39): M.put('fx',t,riser(4,b),.8)
        if bar in(16,40): M.put('fx',t,boom(),.6)
    M.delay('lead',.75,.42,.45); M.delay('arp',.75,.35,.35); M.duck(['pad','basse','stab','arp'],.55); M.out(name,dict(kick=.95,snare=.62,hat=.42,tom=.6,basse=.62,pad=.36,stab=.32,arp=.36,lead=.46,bell=.4,fx=.4),dict(pad=.18,stab=.15,lead=.25,arp=.14,snare=.14,bell=.4,tom=.2))
def phr(*a): return [(n if n!='-' else None,d) for n,d in a]
def neon(): synthwave('neon',104,['Am','F','C','G','Am','F','Dm','E'],[phr(('E5',1.5),('D5',.5),('C5',1),('A4',1),('C5',1.5),('D5',.5),('E5',2),('G5',1.5),('E5',.5),('D5',2),('-',4)),phr(('A5',1.5),('G5',.5),('E5',1),('C5',1),('F5',2),('E5',1),('D5',1),('E5',3),('-',5))],3)
def minuit(): synthwave('minuit',88,['Dm','Bb','F','C','Dm','Gm','Bb','A'],[TH+[('C5',1),('Bb4',1),('A4',1),('G4',1),('A4',3),(None,1)],TH2+[('F5',1.5),('E5',.5),('D5',2),('C#5',2),(None,2)]],11,(0,2,1,2),0,2600)
def horizon(): synthwave('horizon',118,['F#m','D','A','E','F#m','D','Bm','E'],[phr(('C#5',.5),('E5',.5),('F#5',1),('E5',.5),('C#5',.5),('B4',1),('A4',1.5),('B4',.5),('C#5',2),('E5',1),('C#5',1),('B4',2),('-',4)),phr(('F#5',1),('A5',1),('G#5',1),('E5',1),('F#5',2),('C#5',2),('D5',1),('C#5',1),('B4',2),('-',4))],23,(0,1,2,3))
def rap(name,bpm,prog,seed,ins,melo,swing=.0,lofi=False):
    M=Mix(bpm,48); b=M.b; rg=R(seed); K,S,C,H,HO=kick(.38,46,150,.05,2.4),snare(.28,200,1),clap(),hat(.045),hat(o=True); pat=[(0,1.75),(1.75,.75),(2.5,1.),(3.5,.5)] if seed%2 else [(0,1.5),(1.5,1.),(2.75,.5),(3.25,.75)]; ev=[]
    for bar in range(48):
        c=prog[bar%len(prog)]; t=bar*4; r,_=chord(c); root=24+r if r>4 else 36+r; V=voicing(c,60); full=8<=bar<24 or bar>=28
        ev+=[(t+x,n,y,v) for i,n in enumerate(V) for x,y,v in ((0,3.6,62),)] if melo=='nappe' else [(t+q*.5,V[[0,2,1,2,0,2,1,3][q]%len(V)]+(12 if q in(3,7) else 0),.6,64+10*(q%4==0)) for q in range(8)]
        if full:
            for x,d in pat: M.put('808',t+x,e808(root+(12 if x>3 and bar%4==3 else 0),d,b)); 
            for x in ((0,1.75,2.5) if seed%2 else (0,1.5,2.75)): M.put('kick',t+x,K); M.kick.append(t+x)
            M.put('snare',t+(2 if bpm>120 else 1),S); M.put('snare',t+(2 if bpm>120 else 1),C,.7); 
            if bpm<=120: M.put('snare',t+3,S); M.put('snare',t+3,C,.7)
            for q in range(16):
                sw=swing*.25*(q%2); 
                if q%2==0 or rg.random()<.45: M.put('hat',t+q*.25+sw,H,.32+.2*(q%4==0),pan=.25)
            if bar%2==1: [M.put('hat',t+3+q/12,H,.12+.02*q,pan=-.3) for q in range(12)]
            if bar%4==2: M.put('hat',t+1.5,HO,.25)
        elif bar%2==0: M.put('hat',t+3.5,HO,.2)
        if bar%8 in(4,6) and full: V2=voicing(c,72); [M.put('cloche',t+q*.75,bell(V2[[2,1,0,2,1][q]%len(V2)],.5,b),.42,pan=(-1)**q*.35) for q in range(5)]
        if bar in(7,27): M.put('fx',t+1,riser(3,b),.6)
    midi(M,'inst',ins,hum(ev,seed)); 
    if lofi: M.t['inst']=lp(M.t['inst'],2600).astype(np.float32); M.put('craq',0,hp(R(4).standard_normal(M.n)*(R(5).random(M.n)>.9994),900)*.6+.004*R(6).standard_normal(M.n))
    M.duck(['808','inst'],.35,.16); M.delay('cloche',.75,.4,.4); M.out(name,dict(kick=.8,**{'808':.75},snare=.55,hat=.4,inst=1.5,cloche=.45,fx=.3,craq=.4),dict(inst=.3,cloche=.4,snare=.1))
def bitume(): rap('bitume',142,['Dm','Dm','Bb','A','Dm','Gm','Bb','A'],3,0,'arp')
def calanque(): rap('calanque',86,['Am9' if 0 else 'Am7','FM7','Dm7','E7'],8,24,'arp',.35,True)
def quartier(): rap('quartier',96,['Gm','Eb','Cm','D'],13,48,'nappe',.15)
def valse(): # java-jazz : accordéon, guitare, contrebasse
    M=Mix(168,96,3); pr=['Dm','Dm','A7','A7','A7','A7','Dm','Dm','Gm','Gm','Dm','Dm','E7','E7','A7','A7']*6; g=[];bs=[];ac=[];dr=[]; mel=[('A5',1),('G#5',.5),('A5',.5),('F5',1),('D5',2),('A4',1),('C#5',1),('E5',1),('G5',1),('F5',.5),('E5',.5),('C#5',2),('E5',1),('D#5',.5),('E5',.5),('G5',1),('Bb5',1.5),('A5',.5),('G5',1),('F5',1),('E5',1),('F5',1),('D5',3)]; mel2=[('Bb5',1),('A5',.5),('Bb5',.5),('D6',1),('Bb5',1),('G5',1),('D5',1),('A5',1),('G5',.5),('F5',.5),('E5',1),('F5',3),('G#5',1),('F5',.5),('G#5',.5),('B5',1),('D6',1),('B5',1),('G#5',1),('A5',1),('G5',.5),('F5',.5),('E5',1),('C#5',1),('B4',.5),('A4',1.5)]
    for bar,c in enumerate(pr):
        t=bar*3; r,_=chord(c); V=voicing(c,57); bs+=[(t,(36+r if r>3 else 48+r)-(5 if bar%2 and r>5 else 0),1.1,92)]; g+=[(t+q+i*.015,n,.32,62) for q in(1,2) for i,n in enumerate(V)]; dr+=[(t,36,.2,48)]+[(t+q,38,.2,34) for q in(1,2)]+[(t+q,51,.2,40) for q in(0,1,2)]
    for rep in range(6):
        t=rep*48
        if rep==3: continue
        for ph in(mel,mel2):
            for n,d in ph: ac.append((t,m(n)+(12 if rep==5 else 0)-(12 if rep==1 else 0),d*.93,84)); t+=d
    solo=[]; rg=R(4); t=3*48
    for bar in range(48,64): 
        V=voicing(pr[bar],69); solo+=[(bar*3+q*.5,V[rg.integers(len(V))]+rg.choice([0,0,12,-1]),.45,78) for q in range(6) if rg.random()<.8]
    midi(M,'acc',21,hum(ac,1,.01),104); midi(M,'gtr',25,hum(g,2),92); midi(M,'cb',32,hum(bs,3),112); midi(M,'bat',0,hum(dr,4),84,True); midi(M,'solo',25,hum(solo,5),108); M.out('valse',dict(acc=.9,gtr=1.,cb=1.3,bat=.7,solo=1.1),dict(acc=.2,gtr=.15,solo=.2,bat=.1),revt=1.4)
def ressac(): # piano, contrebasse, balais
    M=Mix(66,40); pr=['Dm9','G7','CM9','FM7','Bm7b5','E7b9','Am9','A7b9']; p=[];bs=[];dr=[];rg=R(12); sc=[62,64,65,67,69,71,72,74,76,77,79,81]; last=6
    for bar in range(40):
        c=pr[bar%8]; t=bar*4; r,_=chord(c); V=voicing(c,55); p+=[(t+i*.03,n,3.4,50) for i,n in enumerate(V)]+[(t+2.5,n,1.2,40) for n in V[1:]]; bs+=[(t,36+r if r<9 else 24+r,1.8,84),(t+2,(36+r+7) if r<5 else 24+r+7,1.7,74)]+([(t+3.66,36+chord(pr[(bar+1)%8])[0]-1 if chord(pr[(bar+1)%8])[0]<9 else 24+chord(pr[(bar+1)%8])[0]-1,.3,64)] if bar%2 else [])
        if bar>=4: dr+=[(t+q,51,.2,46) for q in range(4)]+[(t+q+.66,51,.2,30) for q in(1,3)]+[(t+q,44,.2,44) for q in(1,3)]
        q=0.
        if bar%8!=7 and bar>=2:
            while q<3.5:
                d=rg.choice([.33,.67,1.,1.5,.5]); 
                if rg.random()<.72: last=int(np.clip(last+rg.integers(-2,3),0,len(sc)-1)); p.append((t+q,sc[last]+(12 if rg.random()<.12 else 0),d*.95,66+rg.integers(0,18)))
                q+=d
    midi(M,'pno',0,hum(p,1,.02),110); midi(M,'cb',32,hum(bs,2),112); midi(M,'bat',0,hum(dr,3),70,True); M.out('ressac',dict(pno=1.3,cb=1.3,bat=.6),dict(pno=.35,bat=.15),lufs=-17)
def orch(M,pr,seed,low=True,hi=0,vel=70,bars=None): # cordes tenues
    ev=[]
    for i,c in enumerate(pr): 
        V=voicing(c,55); ev+=[(i*4*1.0,n,4.05,vel) for n in V]; r=chord(c)[0]; ev+=[(i*4,36+r if r<8 else 24+r,4.05,vel+6)] if low else []
        if hi: ev+=[(i*4,max(V)+12,4.05,hi)]
    return ev
def theme(): # menu : piano, cordes, nappes, le thème entier
    M=Mix(72,32); b=M.b; pr=['Dm','Bb','F','C','Dm','Gm','Bb','A']*4; p=[]; 
    for i,c in enumerate(pr): V=voicing(c,50); p+=[(i*4+q*.5,V[[0,1,2,1][q%4]%len(V)]+(12 if q%8>3 else 0),1.2,46+6*(q==0)) for q in range(8)]
    for rep in range(4):
        t=rep*32
        for ph in (TH+[('C5',1),('Bb4',1),('A4',1),('G4',1),('A4',4)],TH2+[('F5',1.5),('E5',.5),('D5',2),('C#5',4)]):
            for n,d in ph: 
                if rep!=0: p.append((t,m(n)+(12 if rep==3 else 0),d,74)); 
                t+=d
    midi(M,'pno',0,hum(p,2,.012)); midi(M,'str',48,orch(M,['Dm']*0+pr,1,True,40,58)[len(pr)*0:],104); vc=[]; t=64
    for ph in (TH+[('C5',1),('Bb4',1),('A4',1),('G4',1),('A4',4)],TH2+[('F5',1.5),('E5',.5),('D5',2),('C#5',4)]):
        for n,d in ph*1: vc.append((t,m(n)-12,d,86)); t+=d
    midi(M,'vcl',42,vc+[(a+32,n,d,v) for a,n,d,v in vc],110)
    for i,c in enumerate(pr): 
        for j,n in enumerate(voicing(c,57)): M.put('pad',i*4,supersaw(n,4,b,seed=j,cut=(300,900),fe=2.,a=.8,r=.9),.35)
        if i>=16 and i%2==0: M.put('perc',i*4,boom(),.5); [M.put('perc',i*4+q,tom(70),.22) for q in(5,6.5,7)]
    M.out('theme',dict(pno=1.1,str=.85,vcl=.85,pad=.3,perc=.55),dict(pno=.4,str=.35,vcl=.35,perc=.3),revt=3.2,lufs=-17)
def emotion():
    M=Mix(58,24); pr=['Dm','Bb','Gm','A','Dm','F','Gm','A','Bb','C','Dm','Dm','Gm','A','Dm','Dm','Bb','C','Am','Dm','Gm','A','Dm','Dm']; p=[]
    for i,c in enumerate(pr): V=voicing(c,50); p+=[(i*4+q,V[[0,2,1,2][q]%len(V)],1.8,44) for q in range(4)]
    t=0
    for ph in (TH,TH2,[('F5',2),('E5',1),('D5',1),('E5',4)],[('D5',2),('C5',1),('Bb4',1),('A4',4)],TH,[('G4',1),('Bb4',1),('A4',2),('E4',2),('A4',2)]):
        for n,d in ph: p.append((t,n,d,70)); t+=d
        t+=0
    midi(M,'pno',0,hum(p,3,.02)); s=orch(M,pr,1,True,0,46); midi(M,'str',48,[e for e in s if e[0]>=16],100); midi(M,'vcl',42,[(a+48,m(n)-12,d,78) for a,n,d in (lambda o:[(sum(x[1] for x in o[:i]),n,d) for i,(n,d) in enumerate(o)])(TH+TH2+[('F5',2),('E5',1),('D5',1),('E5',4),('D5',4),('C#5',4),('D5',8)])],108); M.out('emotion',dict(pno=1.2,str=.75,vcl=.8),dict(pno=.45,str=.4,vcl=.4),revt=3.4,lufs=-19)
def tension():
    M=Mix(96,32); b=M.b; rg=R(3); pr=['Dm','Dm','Eb','Dm','Dm','Gm','Eb','A']*4
    for i,c in enumerate(pr):
        r=chord(c)[0]; root=38 if r==2 else (39 if r==3 else (43 if r==7 else 33)); t=i*4
        for q in range(16): M.put('pul',t+q*.25,bass(root,.18,b,cut=(90,380+260*np.sin(i*.4+q*.2)**2),sub=.5,drive=1.2),.55 if q%4==0 else .32)
        [M.put('pad',t,supersaw(n,4,b,seed=j,cut=(250,700),fe=2.5,a=1.2,r=1.),.4) for j,n in enumerate(voicing(c,50))]
        if i%2==0: M.put('perc',t,boom(2.5),.5)
        if i>=8: [M.put('perc',t+q,tom(rg.choice([80,95,120])),.18+.1*rg.random(),pan=rg.uniform(-.6,.6)) for q in(1.5,2.75,3.5) if rg.random()<.7]
        if i>=4: [M.put('hat',t+q*.5,hat(.03),.2,pan=.4) for q in range(8)]
        if i%4==3: M.put('cl',t+2,bell(voicing(c,74)[1]+rg.choice([0,1]),2,b,3.2,1.4),.35,pan=.3)
    midi(M,'str',44,[(i*4+q*.5,n,.45,40+3*(i%8)) for i,c in enumerate(pr) if i>=8 for n in voicing(c,62)[:2] for q in range(8)],92); M.delay('cl',.75,.5,.6); M.out('tension',dict(pul=.6,pad=.42,perc=.6,hat=.3,cl=.4,str=.6),dict(pad=.3,perc=.35,cl=.5,str=.4),revt=2.8,lufs=-18)
def action(name,bpm,seed,pr,mel):
    M=Mix(bpm,32); b=M.b; rg=R(seed); K,S,H=kick(.32,50,190,.035,2.6),snare(.3,190,1.1),hat(.04)
    for i,c in enumerate(pr*(32//len(pr))):
        r=chord(c)[0]; root=36+r if r<6 else 24+r; t=i*4; V=voicing(c,57)
        for q in range(16): M.put('basse',t+q*.25,bass(root+(12 if q in(6,14) else 0)+(7 if q==11 else 0),.2,b,cut=(160,1500+700*(i%8)/8),drive=2.4),.8 if q%4==0 else .55)
        for q in range(4): M.put('kick',t+q,K); M.kick.append(t+q)
        M.put('kick',t+2.75,K,.7); [M.put('snare',t+q,S) for q in(1,3)]; [M.put('hat',t+q*.25,H,.3 if q%2==0 else .16,pan=.3*(-1)**q) for q in range(16)]
        if i%4==3: [M.put('tom',t+2+q*.25,tom([170,170,140,140,115,115,90,90][q]),.7,pan=.6-q*.17) for q in range(8)]
        if i%8==0: M.put('fx',t,boom(),.6)
        if i%8==7: M.put('fx',t,riser(4,b),.7)
        for q in(0,1.5,3): [M.put('stab',t+q,supersaw(n,.4,b,seed=j,cut=(800,5200),fe=.15,r=.12),.5) for j,n in enumerate(V)]
        if i>=8 and i%4==0: M.put('lead',t,lead(mel[(i//4)%len(mel)],b,3800),.8)
    midi(M,'str',48,[(i*4+q*.5,n+12,.42,78+8*(q%4==0)) for i,c in enumerate(pr*(32//len(pr))) for n in voicing(c,57)[:3] for q in range(8)],100); midi(M,'cuiv',61,[(i*4+x,n-0,y,88) for i,c in enumerate(pr*(32//len(pr))) if i%2==0 and i>=8 for n in voicing(c,50) for x,y in((0,1.2),(2.5,1.2))],104)
    M.duck(['basse','stab','str'],.4,.14); M.delay('lead',.75,.35,.3); M.out(name,dict(kick=.9,snare=.6,hat=.4,tom=.6,basse=.55,stab=.34,lead=.42,str=.65,cuiv=.65,fx=.5),dict(stab=.12,lead=.2,str=.25,cuiv=.25,snare=.1,tom=.2),lufs=-14.5)
def poursuite(): action('poursuite',138,5,['Dm','Dm','Bb','C','Dm','F','Gm','A'],[[(n,d) for n,d in TH],TH2])
def combat(): action('combat',124,9,['Em','Em','C','D','Em','G','Am','B'],[phr(('E5',1.5),('G5',.5),('F#5',1),('E5',1),('D5',1),('E5',3)),phr(('B4',1),('E5',1),('G5',1),('A5',1),('B5',2),('A5',1),('F#5',1))])
def final():
    M=Mix(84,40); b=M.b; pr=['Dm','Bb','F','C','Gm','Dm','Bb','A']*5; midi(M,'str',48,orch(M,pr,1,True,62,72),112); osti=[(i*4+q*.5,voicing(c,50)[[0,2,1,2,0,2,1,2][q]%3],.42,70+(16 if q%4==0 else 0)) for i,c in enumerate(pr) for q in range(8)]; midi(M,'vcl',42,osti,108); mel=[]; t=32
    for rep in range(4):
        for ph in (TH+[('C5',1),('Bb4',1),('A4',1),('G4',1),('A4',4)],TH2+[('F5',1.5),('E5',.5),('D5',2),('C#5',4)]):
            for n,d in ph: mel.append((t,m(n),d,92)); t+=d
    midi(M,'cor',60,[(a,n-12,d,v) for a,n,d,v in mel],112); midi(M,'vln',48,[(a,n+12,d,v-8) for a,n,d,v in mel if a>=64],110); midi(M,'choe',52,orch(M,pr,2,False,0,74)[:],96); midi(M,'timb',47,[(i*4+q,38 if chord(c)[0] in(2,10,5) else 33,.4,100 if q==0 else 74) for i,c in enumerate(pr) if i>=8 for q in(0,1.5,2.5,3,3.5)],112)
    for i in range(40):
        if i%2==0 and i>=8: M.put('perc',i*4,boom(),.6)
        if i>=16: [M.put('perc',i*4+q,tom(75 if q%1==0 else 100),.35,pan=.4*(-1)**int(q*2)) for q in(0,.75,1.5,2,2.75,3.5)]; M.put('sn',i*4+1,snare(.4,150,1),.35); M.put('sn',i*4+3,snare(.4,150,1),.35)
        if i%8==7: M.put('fx',i*4,riser(4,b),.6)
    M.out('final',dict(str=.9,vcl=.8,cor=.8,vln=.7,choe=.6,timb=.7,perc=.6,sn=.45,fx=.4),dict(str=.35,cor=.35,vln=.35,choe=.45,timb=.3,perc=.3,sn=.25),revt=3.2,lufs=-15)
if __name__=='__main__':
    for k in sys.argv[1:]: globals()[k]()
