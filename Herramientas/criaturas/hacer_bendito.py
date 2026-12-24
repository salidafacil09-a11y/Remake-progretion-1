# Modela al Bendito, reparte los huesos y lo hornea. Uso: hacer_bendito.py <salida.npz>
import sys,time,pickle; from bendito import *; from horno import *
t0=time.time(); log=lambda *a:print(*a,round(time.time()-t0,1),flush=True)
NH=26+10+2; HU=NOM+[f'p{i}{k}' for i in range(5) for k in 'ab']+['e0','e1']; bi=HU.index
PIEL,CARA,PELO,CAMISA,PANT,PEL,MANTO,CARNE,LISA,PETALO,CALIZ,PERLA,LARGO=range(13)
SEG=dict(hips=('hips','spine',.09),spine=('spine','spine2',.08),spine2=('spine2','chest',.08),chest=('chest','neck',.085),neck=('neck','head',.04),clavL=('clavL','armL',.045),armL=('armL','foreL',.035),foreL=('foreL','handL',.028),legL=('legL','shinL',.07),shinL=('shinL','footL',.06))
for k in list(SEG):
    if k.endswith('L'): a,b,c=SEG[k]; SEG[k[:-1]+'R']=(a[:-1]+'R',b[:-1]+'R',c)
def pesos(V,bs,e=7,WW=W):
    D=np.stack([dseg(V,WW[SEG[b][0]][0],WW[SEG[b][1]][0])-SEG[b][2]*.55 for b in bs],1); D=np.maximum(D,.004)+.004; w=(D.min(1,keepdims=True)/D)**e; R=np.zeros((len(V),NH)); R[:,[bi(b) for b in bs]]=w; return R/R.sum(1,keepdims=True)
def solo(V,**k):
    R=np.zeros((len(V),NH))
    for b,w in k.items(): R[:,bi(b)]=w
    return R/R.sum(1,keepdims=True)
j=lambda n:J[n]; mM=lambda a,b,e:(np.minimum(j(a),j(b))-e,np.maximum(j(a),j(b))+e); PZ=[]; FN={}
def pon(n,g,f,cj,h,nt,z,w,t=0,esc=1.,q=.3,peso=None,esp=False,suave=3):
    V,T=malla(f,*cj,h); pe=None if peso is None else peso(V); V,T=reducir(V,T,nt*(1.05 if esp else 1),q=q,peso=pe,suave=suave)
    if esp: V,T=espejo(V,T)
    P=Pieza(n,g,V,T,z,None,t=t,esc=esc,f=f); P.W=w(V); PZ.append(P); FN[n]=f; return P
def cab(V): t=sm(1.300,1.352,V[:,1]); return solo(V,head=t,neck=1-t+1e-6)
# ---- cabezas ----
pon('cara1','cab1',cabeza1,((-.12,1.29,-.13),(.12,1.55,.135)),.0024,560,CARA,cab,esc=2.2,esp=True,peso=lambda V:.30+.9*sm(.0,.05,V[:,2])*sm(1.305,1.32,V[:,1]))
pon('pelo1','cab1',pelo1,((-.14,1.26,-.17),(.14,1.58,.14)),.0032,430,PELO,lambda V:solo(V,head=1),t=1,esc=1.1)
pon('lisa','cab2',cabeza2,((-.12,1.29,-.15),(.12,1.58,.13)),.003,560,LISA,cab,esc=1.6,esp=True,peso=lambda V:.6+.5*sm(.0,.05,V[:,2]))
PIV=[]
for i in range(5):
    a=PET[i]*2*np.pi/5; pa=np.array([np.sin(a)*.046,1.352,np.cos(a)*.046]); pb=np.array([np.sin(a)*.070,1.462,np.cos(a)*.074-.006]); PIV.append((a,pa,pb))
    def wp(V,i=i): t=sm(1.336,1.372,V[:,1]); u=sm(1.425,1.500,V[:,1]); R=np.zeros((len(V),NH)); R[:,bi('head')]=1-t; R[:,bi(f'p{i}a')]=t*(1-u); R[:,bi(f'p{i}b')]=t*u; return R
    pon(f'pet{i}','cab3',petalo(i),((-.16,1.32,-.17),(.16,1.69,.17)),.0026,230 if i<2 else 185,PETALO,wp,esc=1.25,q=.2)
pon('caliz','cab3',base3,((-.09,1.29,-.09),(.09,1.42,.09)),.003,170,CALIZ,lambda V:solo(V,head=sm(1.300,1.33,V[:,1]),neck=1-sm(1.300,1.33,V[:,1])+1e-6),esc=1.1)
# pétalos de adentro, perlas y estambres
R=np.random.RandomState(12); L_=[];WL_=[]
for i in range(5):
    a=(PET[i]+.5)*2*np.pi/5; n=np.array([np.sin(a),0,np.cos(a)]); P=[n*.040+[0,1.372,0],n*.058+[0,1.420,0],n*.064+[0,1.475,0],n*.050+[0,1.530,0],n*.026+[0,1.572,0]]; V,T=cinta(P,[.030,.056,.062,.040,.002],n,.006); L_.append((V,T)); k=[q for q in range(5) if abs(((PET[q]-PET[i]-1+2.5)%5)-2.5)<.01][0]
    t=sm(1.37,1.41,V[:,1]); u=sm(1.44,1.52,V[:,1]); W1=np.zeros((len(V),NH)); W1[:,bi('head')]=1-.62*t; 
    for q in (i,k): W1[:,bi(f'p{q}a')]=.31*t*(1-u*.8); W1[:,bi(f'p{q}b')]=.31*t*u*.8
    WL_.append(W1/W1.sum(1,keepdims=True))
V,T=cose(L_); PZ.append(Pieza('interiores','cab3',V,T,PETALO,np.concatenate(WL_),at=np.tile([2.,0,0,0],(len(V),1)),esc=1.))
L_=[]
for i in range(13):
    a=i/13*6.283; r=.0415; c=np.array([np.sin(a)*r,1.3835+.002*R.randn(),np.cos(a)*r]); n=np.array([np.sin(a),0,np.cos(a)]); s=np.cross([0,1,0],n); l=.017+.006*R.rand(); b=[c-s*.0058+n*.004,c+s*.0058+n*.004,c-n*.0035]; ap=c+np.array([0,l,0])-n*.012; L_.append((np.array(b+[ap]),np.array([(0,1,3),(1,2,3),(2,0,3)])))
V,T=cose(L_); c=V[T].mean(1)-np.array([0,1.385,0]); PZ.append(Pieza('perlas','cab3',V,T,PERLA,solo(V,head=1),esc=1.2))
L_=[];Wq=[];Aq=[]
for i in range(9):
    a=i/9*6.283*2.02; r=.006+.012*(i%3)/2; n=np.array([np.sin(a),0,np.cos(a)]); la=.135+.055*R.rand(); inc=.18+.34*(i%3)/2; ej=[]; N=5
    for k in range(N): t=k/(N-1); ej.append(n*(r+la*t*np.sin(inc)*(1+.6*t))+np.array([0,1.352+la*t*np.cos(inc)*(1-.12*t),0]))
    V=[];T=[]; ra=[.0034,.0028,.0024,.0022,.0020]; s=np.cross(n,[0,1,0])
    for k in range(N):
        for q in range(3): b=q/3*6.283; V.append(ej[k]+(s*np.cos(b)+n*np.sin(b))*ra[k])
    for k in range(N-1):
        for q in range(3): A,B_=k*3+q,k*3+(q+1)%3; T+=[(A,B_,B_+3),(A,B_+3,A+3)]
    o=len(V); c=ej[-1]; rb=.0088; V+=[c+[0,rb*1.5,0],c+s*rb,c+n*rb,c-s*rb,c-n*rb,c-[0,rb,0]]; T+=[(o,o+1,o+2),(o,o+2,o+3),(o,o+3,o+4),(o,o+4,o+1),(o+5,o+2,o+1),(o+5,o+3,o+2),(o+5,o+4,o+3),(o+5,o+1,o+4)]
    V=np.array(V);T=np.array(T); T=T[:,::-1] if vol(V,T)<0 else T; t=sm(1.36,1.47,V[:,1]); W1=np.zeros((len(V),NH)); W1[:,bi('head')]=1-t; W1[:,bi('e0' if i%2 else 'e1')]=t; L_.append((V,T)); Wq.append(W1); A1=np.zeros((len(V),4)); A1[:,0]=t; A1[o:,1]=1; Aq.append(A1)
V,T=cose(L_); PZ.append(Pieza('estambres','cab3',V,T,PERLA,np.concatenate(Wq),at=np.concatenate(Aq),esc=1.3))
# hilos blancos: lágrimas de los párpados y de las comisuras
L_=[]
def hilo(P,w): 
    Q=[]
    for q in P:
        o=np.array([q[0],q[1],.20]); c=choca(cabeza1,o,(0,0,-1)); Q.append(c+[0,0,.0014])
    L_.append(cinta(Q,w,np.array([0,0,1.]),.0010))
for s in (1,-1): 
    hilo([(s*.0250,1.4085),(s*.0275,1.396),(s*.0262,1.380),(s*.0300,1.362),(s*.0285,1.344)][:4 if s>0 else 5],[.0044,.0030,.0024,.0018,.0008][:4 if s>0 else 5]); hilo([(s*.0355,1.4085),(s*.0390,1.398),(s*.0400,1.386)],[.0036,.0024,.0008])
hilo([(.0225,1.3575),(.0262,1.345),(.0245,1.332)],[.0036,.0026,.0008]); hilo([(-.0205,1.3560),(-.0222,1.343),(-.0190,1.329),(-.0205,1.319)],[.0036,.0028,.0020,.0008])
V,T=cose(L_); PZ.append(Pieza('hilos','cab1',V,T,PEL,cab(V),esc=1.))
# ---- cuerpo ----
pon('cuello','cuerpo',cuello,((-.08,1.20,-.10),(.08,1.33,.06)),.003,70,CARNE,lambda V:solo(V,neck=sm(1.255,1.29,V[:,1])+1e-6,chest=1-sm(1.255,1.29,V[:,1])))
pon('pecho','cuerpo',pecho,((-.16,1.02,-.12),(.16,1.30,.10)),.004,170,PIEL,lambda V:pesos(V,['spine2','chest'],5))
def wcam(V):
    R=pesos(V,['spine','spine2','chest','clavL','clavR','armL','armR','hips']); y=V[:,1]; ab=sm(.935,.76,y)*.80
    for l,s in (('L',1),('R',-1)):
        den=sm(.115,.085,V[:,0]*s)*sm(1.215,1.175,y); R[:,bi('arm'+l)]*=(1-den)
    R/=R.sum(1,keepdims=True); R*=(1-ab)[:,None]
    for l,s in (('L',1),('R',-1)): R[:,bi('leg'+l)]+=ab*sm(-.045,.045,V[:,0]*s)
    return R/R.sum(1,keepdims=True)
cam=pon('camisa','cuerpo',camisa,((-.23,.58,-.18),(.23,1.31,.18)),.004,640,CAMISA,wcam,t=2)
def wpan(V):
    R=pesos(V,['hips','legL','legR','shinL','shinR'],6)
    for l,s in (('L',1),('R',-1)):
        f=sm(-.018,.018,V[:,0]*s)
        for b in ('leg','shin'): R[:,bi(b+l)]*=f
        k=sm(.07,-.02,loc('foot'+l,V.astype(F))[:,1])*(V[:,0]*s>0); R[:,bi('foot'+l)]=k*.35
    R[:,bi('hips')]=np.maximum(R[:,bi('hips')],sm(.86,.955,V[:,1])*3); return R/R.sum(1,keepdims=True)
pan=pon('pantalon','cuerpo',pantalon,((-.26,.10,-.14),(.26,1.0,.13)),.0045,480,PANT,wpan,t=3)
def wpie(l):
    def f(V): b=V-J['foot'+l]; t=sm(-.030,.030,b[:,1]); d=sm(.055,.085,b[:,2])*sm(.0,-.03,b[:,1]); return solo(V,**{'shin'+l:t,'foot'+l:(1-t)*(1-d),'toe'+l:(1-t)*d+1e-9})
    return f
for l in 'LR': pon('pie'+l,'cuerpo',pie(l),(j('foot'+l)-[.09,.115,.09],j('foot'+l)+[.09,.19,.17]),.003,165,PIEL,wpie(l))
Rk=np.random.RandomState(6); SEM={}
def motas(n,g,L__,nt,wf,pel=12,la=.028):
    fs=[mota(c,r,Ra,k,e,i) for i,(c,r,Ra,k,e) in enumerate(L__)]; f=lambda p:np.minimum.reduce([q(p) for q in fs]); C=np.array([c for c,*_ in L__]); m=max(Ra+2.2*r for _,r,Ra,_,_ in L__); P=pon(n,g,f,(C.min(0)-m,C.max(0)+m),.003,nt,PEL,wf,esc=.7)
    if pel: V,T=pelitos([(c,Ra+r*.7,k) for c,r,Ra,k,_ in L__],la,pel,Rk); q=Pieza('pel_'+n,g,V,T,PEL,None,esc=.8); copiar(q,[P]); PZ.append(q)
eje=lambda n,WW=W: WW[n][1].as_matrix()
motas('gola','cuerpo',[((0,1.284,-.022),.0185,.052,None,(1,1,1.08)),((0,1.262,-.030),.0170,.070,rot(-6,0,0),(1.15,1,.95))],330,lambda V:solo(V,chest=.55+.45*sm(1.29,1.25,V[:,1]),neck=.45*sm(1.25,1.29,V[:,1])+1e-6),26,.034)
for l in 'LR':
    motas('rod'+l,'cuerpo',[(J['shin'+l]+[0,.004,.010],.0180,.056,eje('shin'+l),(1,1,1))],100,lambda V,l=l:pesos(V,['leg'+l,'shin'+l],6),13)
    motas('tob'+l,'cuerpo',[(J['foot'+l]+[0,.010,-.004],.0120,.024,eje('foot'+l),(1,1,1.25))],72,lambda V,l=l:solo(V,**{'shin'+l:.5,'foot'+l:.5}),11,.024)
    # muñón del hombro: carne con pelusa alrededor, queda a la vista si pierde el brazo
    s=1 if l=='L' else -1; c=J['arm'+l]; f=lambda p,c=c,s=s: eli(p,c+[s*.004,.002,0],(.0330,.0390,.0390)); pon('mun'+l,'cuerpo',f,(c-.06,c+.06),.004,46,CARNE,lambda V,l=l:solo(V,**{'clav'+l:1}))
mt=Pieza('manto','cuerpo',*manto(),MANTO,None,esc=1.); copiar(mt,[cam]); mt.at=np.zeros((len(mt.V),4)); mt.at[:,0]=sm(1.28,.90,mt.V[:,1]); PZ.append(mt)
# ---- brazos ----
for l in 'LR':
    g='braz'+l; pon('brazo'+l,g,brazo(l),mM('hand'+l,'arm'+l,.07),.004,64,PIEL,lambda V,l=l:pesos(V,['arm'+l,'fore'+l],8)); pon('manga'+l,g,manga(l),mM('hand'+l,'arm'+l,.07),.004,160,CAMISA,lambda V,l=l:pesos(V,['clav'+l,'arm'+l,'fore'+l],7),t=2)
    s=1 if l=='L' else -1
    def wm(V,l=l,s=s): a=loc('hand'+l,V.astype(F)); t=sm(-.012,.014,a[:,1]); d=sm(-.090,-.112,a[:,1])*sm(.044,.034,a[:,2]); return solo(V,**{'fore'+l:t,'hand'+l:(1-t)*(1-d),'fing'+l:(1-t)*d+1e-9})
    pon('mano'+l,g,mano(l),(j('hand'+l)-[.08,.20,.06],j('hand'+l)+[.08,.03,.10]),.0022,180,PIEL,wm,esc=1.15)
    motas('codo'+l,g,[(mun('fore'+l,0,-.058,0),.0125,.030,eje('fore'+l),(1,1,1))],66,lambda V,l=l:solo(V,**{'fore'+l:1}),10,.022); motas('mun_'+l,g,[(mun('hand'+l,0,.010,0),.0098,.0165,eje('hand'+l),(1,1,1.2))],54,lambda V,l=l:solo(V,**{'fore'+l:.6,'hand'+l:.4}),9,.020)
    # ---- brazo largo ----
    g='largo'+l; a,b=np.minimum(WL['arm'+l][0],WL['hand'+l][0]),np.maximum(WL['arm'+l][0],WL['hand'+l][0])
    def wl(V,l=l):
        R=pesos(V,['clav'+l,'arm'+l,'fore'+l],8,WL); q=locL('hand'+l,V.astype(F)); t=sm(-.010,.016,q[:,1]); d=sm(-.100,-.128,q[:,1])*sm(.050,.036,q[:,2]); R*=t[:,None]; R[:,bi('hand'+l)]=(1-t)*(1-d); R[:,bi('fing'+l)]=(1-t)*d; return R/R.sum(1,keepdims=True)
    pon('largo'+l,g,largo(l),(a-[.09,.32,.10],b+[.10,.06,.12]),.003,430,LARGO,wl,esc=.8,q=.25)
    motas('bro'+l,g,[(WL['arm'+l][0]+[0,-.004,0],.0190,.030,eje('arm'+l,WL),(1,1,1))],96,lambda V,l=l:solo(V,**{'clav'+l:.5,'arm'+l:.5}),14,.040)
log('mallas',sum(len(p.T) for p in PZ))
BY={p.n:p for p in PZ}
for n,L__ in [('cara1',['pelo1']),('pecho',['camisa']),('cuello',['golaX']),('camisa',['pantalonX']),('pantalon',['camisa']),('pieL',['pantalon']),('pieR',['pantalon']),('brazoL',['mangaL']),('brazoR',['mangaR']),('gola',['camisa','cuello']),('rodL',['pantalon']),('rodR',['pantalon']),('codoL',['mangaL','brazoL']),('codoR',['mangaR','brazoR']),('mun_L',['brazoL','manoL']),('mun_R',['brazoR','manoR']),('tobL',['pieL']),('tobR',['pieR']),('manoL',['brazoL']),('manoR',['brazoR']),('munL',['camisa']),('munR',['camisa'])]:
    fs=[FN[k] for k in L__ if k in FN]
    if fs: tapadas(BY[n],fs,.003)
CUE=[FN[k] for k in ('cuello','pecho','camisa','pantalon','pieL','pieR','gola')]; BR=[FN[k+l] for k in ('brazo','manga','mano') for l in 'LR']
SO={'cuerpo':CUE+BR+[FN['cara1'],FN['pelo1']],'brazL':CUE[:5]+BR,'brazR':CUE[:5]+BR,'cab1':[FN['cara1'],FN['pelo1'],FN['gola'],FN['camisa']],'cab2':[FN['lisa'],FN['gola'],FN['camisa']],'cab3':[FN['caliz']],'largoL':[FN['largoL'],FN['broL']],'largoR':[FN['largoR'],FN['broR']]}
z=cocinar(PZ,1024,['cuerpo','brazL','brazR','cab1','cab2','cab3','largoL','largoR'],SO,NH,None,log)
z['piv']=PIV; pickle.dump(z,open(sys.argv[1],'wb')); log('listo')
