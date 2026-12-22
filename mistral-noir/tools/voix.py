"""Voix françaises : scénario -> ogg + synchronisation labiale. Usage : voix.py k n (part k sur n) puis voix.py fin"""
import sys,re,json,os,glob,subprocess,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,resample_poly
SID=dict(elias=8,vasco=9,ines=1,castellan=6,roussel=4,sandro=7,vidal=5,police=0,dj=2,djb=9,dj3=3,goon=7,goon2=5); SPD=dict(castellan=.95,vidal=1.08,sandro=1.08,police=1.15,ines=1.06,vasco=1.04,elias=1.03,roussel=1.0,dj=1.0,djb=1.14,dj3=.95,goon=1.2,goon2=1.2)
NOM=dict(elias='Elias',vasco='Vasco',ines='Inès',castellan='Castellan',roussel='Commissaire Roussel',sandro='Sandro',vidal='Maître Vidal',police='Radio police')
def items():
    out=[]; g=None; n=0; R=np.random.default_rng(3)
    for l in open('tools/scenario.txt',encoding='utf8'):
        l=l.strip()
        if not l or l[0]=='#': continue
        if l[0]=='[': g=l[1:-1]; k=''; n=0; continue
        if l[0]=='!': g=l[1:]; k='bark'; n=0; continue
        q,t=l.split(':',1); q,_,fx=q.strip().partition('@'); t=t.strip(); n+=1; sid=SID.get(q); 
        if q=='pm': sid=int(R.choice([5,6,7,9]))
        if q=='pf': sid=int(R.choice([0,1,2,3,4]))
        out.append(dict(id=f'{g}_{n}',w=q,fx=fx,t=t,sid=sid,sp=SPD.get(q,1.08),k=k,g=g))
    E=[('aie_m',['Ah !','Aïe !','Ouh !'],[5,7,9,6]),('aie_f',['Ah !','Aïe !'],[0,1,4]),('mort_m',['Aaah…','Oh…','Argh…'],[5,7,9]),('mort_f',['Aaah…','Oh…'],[1,3]),('cri_m',['Aaah !','Au secours !','Appelez la police !','Il est armé !'],[5,6,9]),('cri_f',['Aaaah !','À l\'aide !','Au secours !','Il a une arme !'],[0,2,4])]
    for g,T,S in E:
        for i,t in enumerate(T):
            for s in S[:2 if len(T)>2 else 3]: out.append(dict(id=f'{g}_{i}{s}',w='',fx='',t=t,sid=s,sp=1.2,k='fx',g=g))
    return out
RU=[('eaux',[13]),('eau',[13]),('aux',[13]),('au',[13]),('oin',[14,11]),('ien',[12,11]),('oi',[14,10]),('ou',[14]),('œu',[13]),('eu',[13]),('ain',[11]),('ein',[11]),('ai',[11]),('ei',[11]),('ch',[6]),('ph',[2]),('gn',[8]),('qu',[5]),('ille',[12]),('an',[10]),('en',[10]),('am',[10,1]),('on',[13]),('om',[13,1]),('in',[11]),('un',[11])]
CH=dict(a=10,à=10,â=10,e=0,é=11,è=11,ê=11,ë=11,i=12,î=12,ï=12,y=12,o=13,ô=13,u=14,û=14,ù=14,p=1,b=1,m=1,f=2,v=2,t=4,d=4,n=8,l=8,k=5,c=5,q=5,g=5,j=6,s=7,z=7,ç=7,r=9,x=7)
def vis(t):
    o=[]
    for w in re.findall(r"[a-zà-ÿœ']+|[,.;:!?…]",t.lower()):
        if w in ',.;:!?…': o.append((0,2.2 if w!=',' else 1.5)); continue
        w=w.replace("'",''); 
        if len(w)>3: w=re.sub(r'(ent|es|e|s|t|d|x|p)$','',w) if not w.endswith(('ment','é')) else w
        i=0
        while i<len(w):
            for a,v in RU:
                if w.startswith(a,i): o+=[(x,1.5 if x>9 else .8) for x in v]; i+=len(a); break
            else:
                v=CH.get(w[i],0)
                if v and not(o and o[-1][0]==v and v<10): o.append((v,1.5 if v>9 else .8))
                i+=1
        o.append((-1,.15))
    return o
def track(x,sr,t):
    H=int(sr*.01); e=np.array([np.sqrt((x[i:i+H*2]**2).mean()) for i in range(0,len(x)-H*2,H)]); e/=np.percentile(e,95)+1e-9; on=e>.09; a=np.cumsum(on.astype(float)+.02); a/=a[-1]; q=vis(t); W=np.array([w for _,w in q]); c=np.cumsum(W)/W.sum(); o=[[0,0,0]]; p=0
    for (v,w),k in zip(q,c):
        t0=float(np.searchsorted(a,p)*.01); f=float(np.clip(e[min(len(e)-1,int(t0*100)+2)],0,1)); p=k
        if v>=0: o.append([round(max(0,t0-.03),2),v,round(.35+.6*f,2) if v else 0])
    o.append([round(len(x)/sr,2),0,0]); return o
def fx(x,sr,f):
    if f in('tel','rad'):
        lo,hi=(320,3300) if f=='tel' else (450,2700); x=sosfilt(butter(4,[lo/(sr/2),hi/(sr/2)],'band',output='sos'),x); x=np.tanh(x/np.abs(x).max()*(2.2 if f=='tel' else 5))
        if f=='rad':
            r=np.random.default_rng(len(x)); n=sosfilt(butter(2,[600/(sr/2),4000/(sr/2)],'band',output='sos'),r.standard_normal(len(x)+int(.36*sr))); y=n*.05; k=int(.16*sr); y[k:k+len(x)]+=x*.8; b=int(.05*sr); t=np.arange(b)/sr; y[:b]+=.3*np.sin(2*np.pi*1450*t); y[-b:]+=.22*np.sin(2*np.pi*980*t); x=y
    elif f=='radio': x=np.tanh(x/np.abs(x).max()*1.8)
    return x
def gen(k,n):
    import sherpa_onnx as so,pyloudnorm as pl
    d='/opt/tts/sherpa-onnx-supertonic-3-tts-int8-2026-05-11/'; t=so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(supertonic=so.OfflineTtsSupertonicModelConfig(duration_predictor=d+'duration_predictor.int8.onnx',text_encoder=d+'text_encoder.int8.onnx',vector_estimator=d+'vector_estimator.int8.onnx',vocoder=d+'vocoder.int8.onnx',tts_json=d+'tts.json',unicode_indexer=d+'unicode_indexer.bin',voice_style=d+'voice.bin'),num_threads=1))); out={}
    for i,L in enumerate(items()):
        if i%n!=k: continue
        g=so.GenerationConfig(); g.sid=L['sid']; g.speed=L['sp']; g.num_steps=12; g.extra={'lang':'fr'}; a=t.generate(L['t'],g); x=np.array(a.samples,np.float64); sr=a.sample_rate
        lv=np.abs(x)>.012*np.abs(x).max()+1e-4; w=np.flatnonzero(lv); x=x[max(0,w[0]-int(.03*sr)):w[-1]+int(.10*sr)]; f=int(.02*sr); x[-f:]*=np.linspace(1,0,f); tr=track(x,sr,L['t']); y=fx(x,sr,L['fx']); 
        try: l=pl.Meter(sr,block_size=min(.4,len(y)/sr*.8)).integrated_loudness(y); y=y*10**((-17-l)/20) if np.isfinite(l) else y
        except Exception: pass
        pk=np.abs(y).max(); y=y if pk<.95 else np.tanh(y/pk*1.5)/np.tanh(1.5)*.95; wv=f'tools/out/snd/v_{L["id"]}.wav'; sf.write(wv,y,sr); subprocess.run(['ffmpeg','-y','-loglevel','error','-i',wv,'-c:a','libvorbis','-q:a','5',f'assets/voice/{L["id"]}.ogg'],check=True); os.remove(wv)
        o=dict(w=NOM.get(L['w'],''),q=L['w'],t=L['t'],d=round(len(y)/sr,2))
        if L['k']: o['k']=L['k']; o['g']=L['g']
        if L['k']!='fx' and not L['fx']: o['v']=tr
        out[L['id']]=o
    json.dump(out,open(f'tools/out/snd/voix_{k}.json','w'),ensure_ascii=False)
if __name__=='__main__':
    if sys.argv[1]=='fin':
        R={}; [R.update(json.load(open(f))) for f in glob.glob('tools/out/snd/voix_*.json')]; I=[L['id'] for L in items()]; json.dump({i:R[i] for i in I if i in R},open('assets/voice/lignes.json','w'),ensure_ascii=False,separators=(',',':')); print(len(R),'répliques, manquantes',[i for i in I if i not in R],'durée',round(sum(r['d'] for r in R.values())),'s')
    else: gen(int(sys.argv[1]),int(sys.argv[2]))
