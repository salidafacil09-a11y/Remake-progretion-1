# Pinta al Bendito. Uso: pintar_bendito.py <horno.pkl> <salida.jpg>  (deja también los datos para la vista previa)
import sys,pickle; from bendito import *; from horno import *
z=pickle.load(open(sys.argv[1],'rb')); p,n,nv,pz,at,fi,ao,tid,M=[z[k] for k in ('p','n','nv','pz','at','fi','ao','tid','M')]; zo=z['zona'][pz]; nom=z['nom']
PIEL,CARA,PELO,CAMISA,PANT,PEL,MANTO,CARNE,LISA,PETALO,CALIZ,PERLA,LARGO=range(13)
C=np.zeros((len(p),3),F); es=lambda k:zo==k; parte=lambda k:pz==nom.index(k); rgb=lambda *a:np.array(a,F)/255
def mz(c,d,w): w=np.clip(w,0,1)[:,None]; return c*(1-w)+np.asarray(d,F)*w
def lis(q,c): return np.tile(np.asarray(c,F),(len(q),1))
def venas(q,f,an): a=np.abs(ruido(q+fbm(q,f*.8,2)[:,None]*.35/f*1.4,f)); return sm(an,0,a)
gran=fbm(p,38,3); fino=fbm(p,120,2); mancha=fbm(p+9,13,3); cara_t=np.random.RandomState(3).rand(int(tid.max())+1)[tid]*2-1
# ---- distancia a las juntas donde crece la pelusa (en la malla de pie) ----
FO=[(J['neck'],.045),(mun('foreL',0,-.058,0),.02),(mun('foreR',0,-.058,0),.02),(J['handL'],.012),(J['handR'],.012),(J['shinL'],.035),(J['shinR'],.035),(J['footL'],.018),(J['footR'],.018),(J['armL'],.02),(J['armR'],.02)]
dh=np.min(np.stack([L(p-c.astype(F))-r for c,r in FO]),0)
# ---------- piel ----------
def piel(q):
    c=lis(q,rgb(226,205,186)); g=fbm(q,14,3); c=mz(c,rgb(206,186,186),sm(.0,.6,g)*.55); c=mz(c,rgb(238,224,206),sm(.1,.6,-g)*.5); return mz(c,rgb(168,152,176),venas(q,17,.045)*sm(-.2,.4,fbm(q+2,7,2))*.38)
m=es(PIEL); C[m]=piel(p[m])
for l in 'LR':
    mm=parte('mano'+l); a=loc('hand'+l,p[mm]); t=-a[:,1]; g=fbm(p[mm],45,3); c=C[mm]; c=mz(c,rgb(206,140,136),(sm(.112,.150,t)*.55+.45*np.exp(-((t-.092)/.007)**2))*(.8+.4*g)); c=mz(c,rgb(238,216,206),sm(.1635,.166,t)*.7); c=mz(c,rgb(120,96,96),sm(.016,.004,np.abs(np.abs(a[:,2]/np.maximum(sm(.09,.14,t)*.35+1,1))-.0085)*1.2)*sm(.086,.096,t)*.18); C[mm]=c
    mm=parte('pie'+l); q=p[mm]-J['foot'+l].astype(F); c=C[mm]; c=mz(c,rgb(202,142,136),sm(.10,.135,q[:,2])*.42); c=mz(c,rgb(120,98,80),sm(-.080,-.104,q[:,1]+.006*gran[mm])*.72); c=mz(c,rgb(150,124,100),sm(.0,.5,mancha[mm])*sm(.03,-.09,q[:,1])*.35); C[mm]=c
mm=parte('pecho'); q=p[mm]; c=C[mm]; c=mz(c,rgb(196,160,156),sm(.018,.004,np.abs(q[:,0]))*sm(1.22,1.10,q[:,1])*.25); C[mm]=c
# ---------- cara ----------
# sin rasgos: la piel más pálida cuanto más al frente, dos sombras donde iban los ojos y lágrimas blancas que bajan de ahí
def pintacara(q,c,fuerza=1.):
    X,Y,Zz=q[:,0],q[:,1],q[:,2]; ax=np.abs(X); s=np.sign(X); fr=sm(.012,.045,Zz); g=fbm(q,34,3); g2=fbm(q+4,90,2)
    c=mz(c,rgb(240,228,217),fr*(.62+.25*g)*fuerza)
    c=mz(c,rgb(224,176,168),sm(.034,.006,np.hypot((ax-.041)*.85,(Y-1.384)*1.1))*.26*fr*fuerza)                  # queda un poco de sangre abajo
    ho=np.hypot((ax-.0305)*.80,(Y-1.4150)*1.18); c=mz(c,rgb(176,138,154),sm(.0215,.0040,ho+.0022*g)*.62*fr); c=mz(c,rgb(120,84,104),sm(.0105,.0015,ho+.0016*g2)*.42*fr)
    c=mz(c,rgb(206,176,188),venas(q,30,.05)*sm(.050,.012,ho)*.40*fr)                                            # venitas alrededor
    for k,(x0,an_,lar,de) in enumerate([(.0300,.0030,1.318,0.),(.0365,.0017,1.352,2.1),(.0245,.0013,1.372,4.0)]):
        for sg in (1,-1):
            fin=lar+(.012 if sg>0 else -.004)*(1 if k else .6); x=x0+.0030*np.sin((1.415-Y)*62+de+sg)+(1.413-Y)*.035*(1 if k<2 else -1); w=an_*(.72+.28*sm(1.40,1.36,Y))*np.where(Y<fin+.007,1.25,1); d=np.abs(ax-x)-w; lim=sm(1.4175,1.4120,Y)*sm(fin-.0008,fin+.0014,Y)*(s==sg)*fr
            c=mz(c,rgb(150,116,136),sm(.0022,.0,d)*lim*.55); c=mz(c,rgb(255,254,250),sm(.0004,-.0006,d)*lim*.97)
    return c
m=es(CARA); q=p[m]; c=piel(q); c=pintacara(q,c); c=mz(c,rgb(214,184,178),sm(.03,-.02,q[:,2])*.35); C[m]=c
# ---------- pelo: base clara, lo tiñe cada variante ----------
m=es(PELO); q=p[m]; s=ruido(q*v(1,.16,1)+fbm(q,14,2)[:,None]*.05,240)*.5+ruido(q*v(1,.20,1),110)*.5; c=lis(q,rgb(178,168,160)); c=mz(c,rgb(110,98,96),sm(-.1,.7,-s)*.8); c=mz(c,rgb(232,222,212),sm(.15,.8,s)*.55); c=mz(c,rgb(96,86,88),sm(1.44,1.34,q[:,1])*.30); C[m]=c
# ---------- ropa ----------
def tela(q,b,hilo): c=lis(q,b); c*=(.95+.08*(ruido(q*v(1,.10,1),hilo)*.5+.5))[:,None]; return c
m=es(CAMISA); q=p[m]; c=tela(q,rgb(222,218,212),420); c=mz(c,rgb(192,188,190),sm(-.05,.6,mancha[m])*.55)
# estampa de florcitas casi borrada: era la ropa de alguien
an=np.arctan2(q[:,0],q[:,2]); gx=np.where(np.abs(q[:,0])>.13,q[:,2]*1.0,an*.115); gy=q[:,1]; pa=.030; fila=np.floor(gy/pa); ux=((gx/pa+.5*(fila%2))%1-.5)*pa; uy=((gy/pa)%1-.5)*pa; rr=np.hypot(ux,uy); aa=np.arctan2(uy,ux); bo=.0062*(.72+.28*np.cos(aa*5)); fl=sm(.0012,-.0008,rr-bo)*(1-sm(.0022,.0012,rr)); c=mz(c,rgb(122,112,128),fl*.50*sm(-.6,.2,mancha[m]+gran[m]*.6)); C[m]=c
m=es(PANT); q=p[m]; c=tela(q,rgb(212,210,208),420); c=mz(c,rgb(176,174,180),sm(-.05,.6,mancha[m])*.5)
for l,s in(('L',1),('R',-1)):
    a=loc('leg'+l,q); la=(q[:,0]*s>0); c=mz(c,rgb(238,236,230),sm(.03,.07,a[:,2])*sm(-.46,-.30,a[:,1])*sm(-.04,-.14,a[:,1])*la*.55)
c=mz(c,rgb(150,132,112),sm(.32,.12,q[:,1]+.08*mancha[m])*.42); C[m]=c
# ---------- el hongo ----------
BL=rgb(250,249,246); LI=rgb(196,192,214)
m=es(PEL); q=p[m]; g=fbm(q,80,3); c=lis(q,BL); c=mz(c,LI,sm(.0,.5,-g)*.55); c=mz(c,rgb(255,252,244),sm(.1,.5,g)); C[m]=c
m=es(MANTO); q=p[m]; t=at[m][:,0]; g=ruido(q*v(1,.10,1),260); c=lis(q,BL); c=mz(c,LI,sm(-.1,.6,g)*.50); c=mz(c,rgb(206,198,204),sm(.55,1.,t+.10*gran[m])*.55); C[m]=c
m=es(CARNE); q=p[m]; ce=np.minimum(L((q-J['neck'].astype(F)-v(0,.02,.0))*v(1,.4,1)),np.minimum(L(q-J['armL'].astype(F)-v(.034,0,0)),L(q-J['armR'].astype(F)+v(.034,0,0)))); g=fbm(q,70,3); c=lis(q,rgb(176,70,70)); c=mz(c,rgb(112,26,34),sm(-.1,.5,g)*.8); c=mz(c,rgb(236,206,190),sm(.016,.008,ce+.004*g)*.9); c=mz(c,BL,np.maximum(venas(q,60,.11),venas(q+5,110,.10)*.8)*.92); C[m]=c
m=es(LARGO); q=p[m]; g=gran[m]; c=lis(q,rgb(244,241,238)); 
for l,s in(('L',1),('R',-1)):
    la=q[:,0]*s>0; a=locL('arm'+l,q); b=locL('fore'+l,q); h=locL('hand'+l,q); t=np.where(b[:,1]>0,-a[:,1]*95,-b[:,1]*105); en=(h[:,1]>-.01)|0; c=mz(c,rgb(186,178,206),sm(.35,-.9,np.sin(t))*la*.42*(h[:,1]>.01)); c=mz(c,rgb(222,176,178),sm(-.10,-.24,h[:,1])*la*.75); c=mz(c,rgb(170,120,134),sm(-.205,-.235,h[:,1])*la*.6)
c=mz(c,rgb(198,190,214),venas(q,24,.05)*.30); C[m]=c
# ---------- cabeza lisa ----------
m=es(LISA); q=p[m]; X,Y,Zz=q[:,0],q[:,1],q[:,2]; ax=np.abs(X); fr=sm(.02,.05,Zz); g=fbm(q,16,3); c=lis(q,rgb(247,244,240)); c=mz(c,rgb(222,216,228),sm(0,.6,g)*.45); c=mz(c,rgb(226,184,190),sm(.030,.006,np.hypot((ax-.031)*.95,(Y-1.416)*1.4))*.55*fr); c=mz(c,rgb(204,196,218),venas(q,15,.04)*.35)
ho=np.hypot((ax-.0310)*.80,(Y-1.4160)*1.18); c=mz(c,rgb(188,160,182),sm(.022,.004,ho+.002*g)*.50*fr); a=ang(q,0,-.004); ra=np.hypot(X,Zz+.004); n1=ruido(q,46); n2=ruido(q+3,150); ra_=np.zeros(len(q),F)
for i in range(5):
    lim=(PET[i]+.5)*2*np.pi/5; d=np.abs((a-lim+.10*n1+.05*n2+np.pi)%(2*np.pi)-np.pi)*np.maximum(ra,.012); gr=.0021*sm(1.345,1.43,Y)*(1+.4*n2); ra_=np.maximum(ra_,sm(.0007,-.0005,d-gr)*sm(1.340,1.352,Y)); ra_=np.maximum(ra_,sm(.0010,.0002,np.abs(ruido(q+i*7,30+6*i))*.030)*sm(.030,.004,d)*sm(1.35,1.40,Y)*.85)
c=mz(c,rgb(150,40,66),ra_*.92); c=mz(c,rgb(70,8,26),sm(.75,1.,ra_)*.70)
C[m]=c
# ---------- la flor ----------
m=es(PETALO); q=p[m]; ra=np.stack([q[:,0],0*q[:,0],q[:,2]+.004],-1); ra/=np.maximum(L(ra)[:,None],1e-6); suel=at[m][:,0]>1; de=((n[m]*ra).sum(1)<.12); de=np.where(suel,(n[m]*ra).sum(1)<0,de); h=q[:,1]
co=v(0,1.330,0); q0=np.stack([q[:,0]/(1.17*(1+.10*sm(.05,.13,h-1.330))),(h-1.330)/1.24+1.330,(q[:,2]+.010)/(1.17*(1+.10*sm(.05,.13,h-1.330)))-.010],-1).astype(F)
fu=lis(q,rgb(246,241,236)); fu=mz(fu,rgb(224,214,226),sm(0,.6,fbm(q,15,3))*.45); fu=pintacara(q0,fu,.25); fu=mz(fu,rgb(226,196,206),venas(q*v(1,.45,1),26,.05)*.35)
t=np.clip((h-1.345)/.30,0,1); az=np.arctan2(q[:,0],q[:,2]); ner=np.abs(np.sin(az*2.5*4+.6*np.sin(h*30)))**6
den=lis(q,rgb(252,248,246)); den=mz(den,rgb(238,180,192),sm(.62,.05,t)*.85); den=mz(den,rgb(196,62,86),sm(.34,.02,t)*.88); den=mz(den,rgb(118,18,42),sm(.14,.0,t)*.85); den=mz(den,rgb(206,96,120),ner*sm(.78,.10,t)*.55); den=mz(den,rgb(255,253,250),sm(.80,1.,t)*.6)
c=np.where(de[:,None],den,fu); C[m]=c
m=es(CALIZ); q=p[m]; r=np.hypot(q[:,0],q[:,2]); den=(n[m][:,1]>.15)|((n[m]*np.stack([q[:,0],0*r,q[:,2]],-1)).sum(1)<0); g=fbm(q,70,3); c=lis(q,rgb(242,232,230)); c=mz(c,rgb(206,170,178),sm(0,.5,g)*.4); di=lis(q,rgb(168,34,58)); di=mz(di,rgb(66,6,22),sm(.036,.008,r+.004*g)); di=mz(di,rgb(226,120,140),sm(.030,.044,r)*.5); C[m]=np.where((den&(q[:,1]>1.352))[:,None],di,c)
m=es(PERLA); a=at[m]; q=p[m]; c=lis(q,rgb(246,236,214)); es_=a[:,0]>0; c=np.where(es_[:,None],mz(lis(q,rgb(214,120,140)),rgb(252,246,240),sm(.05,.6,a[:,0])),c); c=mz(c,rgb(250,228,186),a[:,1]); C[m]=c
# hilos del hongo sobre la piel y la ropa, más tupidos cerca de las juntas
m=es(PIEL)|es(CARA)|es(CAMISA)|es(PANT)|es(PELO); q=p[m]; hi=np.maximum(venas(q,34,.085),venas(q+5,70,.10)*.8)*sm(.10,.018,dh[m]+.035*mancha[m]); hi=np.maximum(hi,sm(.022,.004,dh[m]+.012*gran[m])*.9); se=venas(q+11,6.5,.012)*sm(-.1,.25,mancha[m]); hi=np.maximum(hi,se*.85); k=es(CARA)[m]; hi=np.where(k,hi*sm(1.350,1.322,q[:,1]-.02*sm(.04,-.02,q[:,2])),hi); C[m]=mz(C[m],BL,hi*.94)
# ---------- luz de arriba, sombra propia y filos ----------
BLA=es(PEL)|es(MANTO)|es(LISA)|es(LARGO)|es(PETALO); ao=np.clip(ao/.765,0,1); aa=.42+.58*ao**1.1; aa=np.where(BLA,.62+.38*ao,aa); aa=np.where(es(CARA)|es(PIEL),.58+.42*ao**.9,aa); aa=np.where(es(PETALO),1,aa); C*=aa[:,None]*(1+(1-ao[:,None])*np.array([.02,-.03,.05])*(~es(PETALO))[:,None])
C*=(1+.08*np.clip(n[:,1],-1,1)+.045*cara_t+.04*fino)[:,None]; f=np.clip(fi,-1,1); C=mz(C,C*1.30+.05,np.clip(f*1.1,0,.38)*(~es(CARA))); C*=(1-.28*np.clip(-f*1.4,0,1))[:,None]
print('jpg',imagen(C,M,sys.argv[2],84),'KB')
# lo que la luz ya se comió: hombros, coronilla, frente de los muslos (por punto; ahí el tinte de la ropa se va a blanco)
V=z['P'][z['vm']]; NN=z['NV'][z['vm']]; bl=np.clip(.10+.75*sm(.0,.9,NN[:,1])+.35*sm(.95,1.25,V[:,1])*sm(-.2,.6,NN[:,1])+.22*fbm(V.astype(F),7,2),0,1); z['blanco']=bl; pickle.dump(z,open(sys.argv[1],'wb'))
