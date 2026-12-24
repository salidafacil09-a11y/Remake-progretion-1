import sys,time,pickle; from purificador import *; from horno import *
t0=time.time(); log=lambda *a:print(*a,round(time.time()-t0,1),flush=True)
bi=NOM.index; j=lambda n:JP[n]; PZ=[]; FN={}; NH=26
SEG=dict(hips=('hips','spine',.07),spine=('spine','spine2',.06),spine2=('spine2','chest',.07),chest=('chest','neck',.08),neck=('neck','head',.03),clavL=('clavL','armL',.040),armL=('armL','foreL',.026),foreL=('foreL','handL',.020),legL=('legL','shinL',.050),shinL=('shinL','footL',.028),footL=('footL','toeL',.02))
for k in list(SEG):
    if k.endswith('L'): a,b,c=SEG[k]; SEG[k[:-1]+'R']=(a[:-1]+'R',b[:-1]+'R',c)
def pesos(V,bs,e=6):
    D=np.stack([dseg(V,JP[SEG[b][0]],JP[SEG[b][1]])-SEG[b][2]*.55 for b in bs],1); D=np.maximum(D,.004)+.004; w=(D.min(1,keepdims=True)/D)**e; R=np.zeros((len(V),NH)); R[:,[bi(b) for b in bs]]=w; return R/R.sum(1,keepdims=True)
def solo(V,**k):
    R=np.zeros((len(V),NH))
    for b,w in k.items(): R[:,bi(b)]=w
    return R/R.sum(1,keepdims=True)
def pon(n,g,f,cj,h,nt,z,w,esc=1.,esp=False,q=.35,peso=None):
    V,T=malla(f,*cj,h); V,T=reducir(V,T,nt*(1.04 if esp else 1),q=q,suave=2,peso=None if peso is None else peso(V))
    if esp: V,T=espejo(V,T)
    P=Pieza(n,g,V,T,z,None,esc=esc,f=f); P.W=w(V); PZ.append(P); FN[n]=f; return P
def wt(V): R=pesos(V,['hips','spine','spine2','chest','clavL','clavR','neck'],5); return R
CUE=lambda p:np.minimum.reduce([torso(p),brazo('L')(p),brazo('R')(p),pierna('L')(p),pierna('R')(p)])
# el cuerpo va de una sola pieza: sin una costura
def todo(p):
    d=torso(p)
    for l in 'LR': d=su(d,brazo(l)(p),.016); d=su(d,pierna(l)(p),.022)
    return d
def wc(V):
    R=pesos(V,['hips','spine','spine2','chest','clavL','clavR','neck','armL','armR','foreL','foreR','legL','legR','shinL','shinR'],6)
    for l,s in (('L',1),('R',-1)):
        x=V[:,0]*s; f=sm(-.012,.020,x)
        for b in ('leg','shin'): R[:,bi(b+l)]*=f
        den=sm(.100,.072,x)*sm(JP['armL'][1]+.03,JP['armL'][1]-.02,V[:,1]); 
        for b in ('arm','fore'): R[:,bi(b+l)]*=(1-den)*(x>0)
    R/=np.maximum(R.sum(1,keepdims=True),1e-9)
    for l,s in (('L',1),('R',-1)):
        a=loc('hand'+l,V.astype(F)); on=(V[:,0]*s>.1)*(a[:,1]<.02)*(a[:,1]>-.30)*(np.abs(a[:,0])<.060)*(np.abs(a[:,2])<.095); t=sm(-.010,.014,a[:,1]); d=sm(-.092,-.118,a[:,1])*sm(.044,.032,a[:,2]); m=on*(1-t); R*=(1-m)[:,None]; R[:,bi('hand'+l)]+=m*(1-d); R[:,bi('fing'+l)]+=m*d
        b=loc('foot'+l,V.astype(F)); on=(V[:,0]*s>0)*(V[:,1]<JP['footL'][1]+.04); t=sm(-.008,.030,b[:,1]); d=sm(-.045,-.080,b[:,1]); m=on*(1-t); R*=(1-m)[:,None]; R[:,bi('foot'+l)]+=m*(1-d); R[:,bi('toe'+l)]+=m*d
    return R/R.sum(1,keepdims=True)
def pe(V): # más detalle en manos, pecho y cuello
    a=np.minimum(L(loc('handL',V.astype(F))-v(0,-.10,0)),L(loc('handR',V.astype(F))-v(0,-.10,0))); return .55+1.5*sm(.17,.10,a)+.35*sm(1.22,1.28,V[:,1])*sm(.02,.05,V[:,2])
mn=np.minimum.reduce([JP['handL'],JP['handR'],JP['toeL'],JP['toeR']])-[.09,.26,.10]; mx=np.maximum.reduce([JP['handL'],JP['neck']])+[.10,.12,.12]
pon('cuerpo','cuerpo',todo,(mn,mx),.0030,3300,0,wc,esc=1.,peso=pe); log('cuerpo')
c=JP['neck']; pon('caliz','cuerpo',caliz,(c+[-.10,.02,-.12],c+[.10,.13,.08]),.0020,420,1,lambda V:solo(V,neck=1),esc=1.2)
c=JP['head']; pon('cabeza','cabeza',cabeza,(c-[.11,.10,.13],c+[.11,.18,.13]),.0026,820,2,lambda V:solo(V,head=1),esc=1.7,esp=True,peso=lambda V:.7+.9*sm(c[2]+.02,c[2]+.07,V[:,2])*sm(c[1]+.05,c[1]+.01,V[:,1]))
pon('capullo','cabeza',capullo,(c+[-.03,.05,.05],c+[.03,.13,.14]),.0014,130,3,lambda V:solo(V,head=1),esc=2.)
pon('pluma','pluma',pluma,((-.10,-1.28,-.26),(.12,.06,.06)),.0032,230,4,lambda V:solo(V,chest=1),esc=.55)
pon('femur','femur',femur,((-.05,-.05,-.05),(.05,1.05,.08)),.0045,72,5,lambda V:solo(V,chest=1),esc=.45); pon('tibia','tibia',tibia,((-.05,-.05,-.09),(.05,1.03,.05)),.0032,84,5,lambda V:solo(V,chest=1),esc=.45)
SO={'cuerpo':[todo,caliz],'cabeza':[cabeza,capullo],'pluma':[pluma],'femur':[femur],'tibia':[tibia]}; log('mallas',{p.n:len(p.T) for p in PZ}); z=cocinar(PZ,512,['cuerpo','cabeza','pluma','femur','tibia'],SO,NH,None,log)
# normales sacadas de la forma, no de la malla: con pocas caras se ve liso
Vv=z['P'].astype(F); e=.0022; NN=np.zeros_like(Vv); vp=z['vp']
for i,n in enumerate(z['nom']):
    m=vp==i; f=FN[n]; q=Vv[m]; NN[m]=np.stack([f(q+v(*(np.eye(3)[k]*e)))-f(q-v(*(np.eye(3)[k]*e))) for k in range(3)],1)
z['NV']=NN/np.maximum(L(NN)[:,None],1e-6); z['JP']=JP; pickle.dump(z,open(sys.argv[1],'wb')); log('listo')
