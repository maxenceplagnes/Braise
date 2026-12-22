"""Signale les « else/elif » qui suivent une ligne où un second « if … : » est imbriqué (GDScript les rattache au plus proche)."""
import re,glob,sys
def ncond(l):
    s=re.sub(r'"(?:\\.|[^"\\])*"','""',l); s=s.split(' #')[0]; st=re.split(r';|(?<=:) ',s); return sum(1 for q in st if re.match(r'\s*(if|for|while|elif)\b.*:$',q.rstrip()) )
def split(l): # coupe après la condition du premier « if » de la ligne
    t=re.match(r'\t*',l)[0]; i=0; d=0; q=False; st=None
    m=re.search(r'(?:^\t*|; )(if|elif)\b',l); k=m.end()
    while k<len(l):
        c=l[k]
        if c=='"': q=not q
        elif not q:
            if c in '([{': d+=1
            elif c in ')]}': d-=1
            elif c==':' and d==0 and l[k+1]==' ': return [l[:k+1], t+'\t'+l[k+2:]]
        k+=1
n=0; FIX='--fix' in sys.argv
for p in sorted(glob.glob('src/**/*.gd',recursive=True)):
    L=open(p).read().split('\n')
    for i in range(1,len(L)):
        m=re.match(r'(\t*)(else|elif)\b',L[i])
        if not m: continue
        j=i-1
        while j>=0 and (not L[j].strip() or L[j].startswith(m[1]+'\t')): j-=1
        if j!=i-1 or not L[j].startswith(m[1]): continue
        if ncond(L[j])>1:
            n+=1
            if FIX: a=split(L[j]); L[j]=a[0]+'\n'+a[1]
            else: print(f'{p}:{j+1}: {L[j].strip()[:230]}\n      {L[i].strip()[:120]}')
    if FIX: open(p,'w').write('\n'.join(L))
print(n,'cas')
