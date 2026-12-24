# El Purificador: lo que sale de adentro de un Bendito que se secó solo. Liso, blanco, demasiado largo. El cuello termina en un cáliz y la
# cabeza flota encima, sin tocarlo. Mismos huesos que todos, con otras medidas
import hueso
from hueso import *
def simx(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
def pliegue(t,k): return (1-tri(t))**k
def ang(p,cx=0,cz=0): return np.arctan2(p[...,0]-cx,p[...,2]-cz)
BP=dict(hips=(0,1.00,0),spine=(0,.078,-.008),spine2=(0,.090,-.008),chest=(0,.100,-.010),neck=(0,.128,-.012),head=(0,.168,.016),clavL=(.034,.088,-.012),armL=(.066,-.040,0),foreL=(0,-.232,0),handL=(0,-.222,0),fingL=(0,-.108,0),legL=(.058,-.046,0),shinL=(0,-.462,0),footL=(0,-.452,0),toeL=(0,-.075,.052))
QP={k:QO[k] for k in QO}; QP['footL']=Rq.from_euler('x',38,degrees=True).as_quat(); QP['footR']=QP['footL']
for k in list(BP):
    if k.endswith('L'): a=BP[k]; BP[k[:-1]+'R']=(-a[0],a[1],a[2])
WP={}
for n in NOM[:24]:
    p=np.array(BP[n],float); q=Rq.from_quat(QP[n]) if n in QP else Rq.identity()
    if n in PAD: a,b=WP[PAD[n]]; WP[n]=(a+b.apply(p),b*q)
    else: WP[n]=(p,q)
JP={k:WP[k][0] for k in WP}
def loc(n,p): return (p-JP[n].astype(F))@WP[n][1].as_matrix().astype(F)
Y=lambda n:JP[n][1]
def torso(p):
    q=simx(p); x,y,z=q[...,0],q[...,1],q[...,2]; c=JP['chest'][1]; s=JP['spine'][1]; h=JP['hips'][1]
    d=eli(q,(0,c-.012,-.018),(.092,.112,.062)); d=su(d,cad(q,[(0,c-.10,-.014),(0,s+.01,-.004),(0,h-.02,-.004)],[.060,.049,.064]),.045)       # cintura muy fina
    d=su(d,eli(q,(.030,h-.030,-.010),(.060,.066,.060)),.030); d=su(d,cad(q,[(0,c+.082,-.024),(.098,c+.046,-.026)],[.026,.031]),.028)
    d=su(d,cad(q,[(.006,c+.074,.018),(.050,c+.082,.010),(.090,c+.060,-.012)],[.0062,.0070,.0060]),.010)
    # costillas apenas y la costura del medio, cerrada como una vaina
    for i in range(6): t=i/5; d=su(d,cad(q,[(.010,c+.030-.027*i,.043-.004*i),(.050-.004*i,c+.022-.029*i,.030-.004*i),(.076-.006*i,c+.036-.029*i,-.014)],[.0040,.0050,.0040]),.012)
    d=sr(d,cad(q,[(0,c+.040,.052),(0,s,.054),(0,h-.010,.060)],[.0028,.0046,.0020]),.010)
    d=sr(d,cad(q,[(.030,c+.036,-.078),(.036,c-.060,-.074)],[.0040,.0030]),.010)                                                                # dos cicatrices en la espalda
    n=JP['neck'][1]; d=su(d,cad(q,[(0,c+.080,-.024),(0,n+.020,-.030),(0,n+.058,-.020)],[.030,.0225,.0205]),.024); return d
def caliz(p):
    # el cuello se abre en seis lenguas; la cabeza flota arriba
    n=JP['neck'][1]; q=p-v(0,n+.052,-.020); r=np.hypot(q[...,0],q[...,2]); a=np.arctan2(q[...,0],q[...,2]); y=q[...,1]; k=np.abs(np.cos(a*3)); al=.012+.040*k**1.4
    ra=.0200+.55*np.clip(y,0,1)+.9*np.clip(y,0,1)**2*8*.6; g=.0046-.0030*sm(0,.05,y); d=np.abs(r-ra)*.80-g; return np.maximum(np.maximum(d,(y-al)*.7),-.012-y)
def cabeza(p):
    c=JP['head']; q=simx(p-v(*c)); x,y,z=q[...,0],q[...,1],q[...,2]
    d=eli(q,(0,.062,-.006),(.0670,.0790,.0930),rot(-12,0,0)); d=su(d,cad(q,[(0,.008,.030),(0,-.058,.050)],[.0500,.0200]),.030)
    d=su(d,eli(q,(0,.076,.050),(.044,.040,.038)),.026)                                                    # la frente manda
    # del botón salen cinco pétalos en relieve, pegados al hueso
    w=(p-v(*c)-v(0,.0860,.0880))@rot(28,0,0).astype(F); r=np.hypot(w[...,0],w[...,1]); a=np.arctan2(w[...,0],w[...,1]); k=np.abs(((a/6.283*5)%1)-.5)*2; la=.056*(.35+.65*k**.7); d=d-.0042*sm(la,la-.006,r)*sm(.0,.02,w[...,2]+.045)*(.55+.45*sm(.86,.60,np.abs(k-.5)*2*0+k))
    d=sr(d,eli(q,(.0285,.0060,.0960),(.0210,.0100,.0240),rot(0,18,-10)),.012); d=su(d,eli(q,(.0285,.0025,.0600),(.0165,.0095,.0150),rot(0,14,-8)),.005)
    d=su(d,cad(q,[(0,.022,.0760),(0,-.0020,.0830),(0,-.0140,.0900)],[.0046,.0050,.0062]),.011); d=su(d,cad(q,[(0,-.0330,.0755),(.0100,-.0328,.0720),(.0195,-.0315,.0625)],[.0048,.0038,.0020]),.005); d=su(d,cad(q,[(0,-.0430,.0730),(.0110,-.0415,.0690)],[.0056,.0036]),.005)
    d=su(d,cono(q,(0,-.030,.010),(0,-.058,-.004),.030,.012),.026)                                          # abajo termina en punta, como una gota
    return d
def capullo(p):
    # el botón en la frente, cerrado
    c=JP['head']; q=(p-v(*c)-v(0,.0880,.0900))@rot(28,0,0).astype(F); r=np.hypot(q[...,0],q[...,1]); a=np.arctan2(q[...,0],q[...,1]); z=q[...,2]; R=.0150*(1-.10*pliegue(a/6.283*5+z*18,1.4)); d=eli(np.stack([q[...,0],q[...,1],z],-1)/F(1),(0,0,.004),(.0150,.0150,.0215)); return d+.0018*pliegue(a/6.283*5+z*16,1.6)
def brazo(l):
    s=1 if l=='L' else -1
    def f(p):
        a=loc('arm'+l,p); b=loc('fore'+l,p); q=loc('hand'+l,p)*v(s,1,1)
        d=cad(a,[(0,.012,0),(0,-.05,0),(0,-.14,0),(0,-.232,0)],[.0310,.0255,.0200,.0185]); d=su(d,cad(b,[(0,0,0),(0,-.055,0),(0,-.150,0),(0,-.222,0)],[.0185,.0200,.0150,.0120]),.008); d=su(d,esf(b,(0,.004,-.010),.0135),.008)
        tb=-b[...,1]; d=d-.0010*np.sin(tb*110)*sm(.04,.08,tb)*sm(.21,.17,tb)
        m=caja(q,(0,-.052,0),(.0088,.047,.0215),.0086); m=su(m,cono(q,(0,.014,0),(0,-.02,0),.0118,.0135),.012)
        for z,l1 in zip([.0192,.0066,-.0066,-.0190],(.108,.124,.117,.094)): m=su(m,cad(q,[(.001,-.098,z),(-.001,-.098-l1*.36,z*1.25),(-.007,-.098-l1*.72,z*1.5),(-.018,-.098-l1*1.08,z*1.6)],[.0066,.0054,.0042,.0012]),.003)
        m=su(m,cad(q,[(-.003,-.022,.016),(-.006,-.062,.042),(-.010,-.102,.058),(-.016,-.136,.063)],[.0094,.0070,.0052,.0014]),.006); return su(d,m,.008)
    return f
def pierna(l):
    def f(p):
        a=loc('leg'+l,p); b=loc('shin'+l,p); q=loc('foot'+l,p)
        d=cad(a,[(0,.02,-.006),(0,-.10,0),(0,-.28,.002),(0,-.462,.004)],[.0560,.0500,.0370,.0290]); d=su(d,cad(b,[(0,0,.004),(0,-.09,-.010),(0,-.25,-.006),(0,-.452,0)],[.0290,.0320,.0230,.0150]),.012); d=su(d,esf(b,(0,.004,.018),.0190),.012)
        pi=cad(q,[(0,.0,-.014),(0,-.030,.010),(0,-.085,.050),(0,-.150,.088)],[.0170,.0190,.0170,.0035]); return su(d,pi,.012)          # el pie termina en punta, como una raíz
    return f
# ---------------- lo que le puede salir de la espalda ----------------
def pluma(p):
    # un brazo larguísimo con la mano abierta: las alas son un abanico de estos. Nace en el origen y va hacia -y, apenas curvado
    P=[(0,0,0),(0,-.16,.012),(0,-.44,.004),(0,-.74,-.050),(0,-.94,-.120)]; d=cad(p,P,[.0300,.0260,.0170,.0145,.0110],.010); d=su(d,esf(p,(0,-.445,-.006),.0200),.012); d=su(d,esf(p,(0,-.02,0),.0360),.02)
    R=rot(20,0,0).astype(F); q=(p-v(0,-.94,-.120))@R; d=su(d,su(caja(q,(0,-.052,0),(.0235,.046,.0080),.0078),cono(q,(0,.02,0),(0,-.02,0),.0112,.0150),.012),.008)
    for x,l1,a in [(.0205,.120,.26),(.0070,.145,.09),(-.0070,.140,-.09),(-.0200,.112,-.27)]: d=su(d,cad(q,[(x,-.096,0),(x+a*l1*.45,-.096-l1*.45,.004),(x+a*l1*1.05,-.096-l1,-.010)],[.0066,.0052,.0012]),.003)
    return su(d,cad(q,[(.018,-.030,.002),(.048,-.062,.008),(.070,-.112,.004)],[.0088,.0066,.0014]),.006)
def femur(p):
    # pata: del origen hacia +y, un metro. Hueso de porcelana con la rodilla marcada
    x=p[...,1]; d=cad(p,[(0,0,0),(0,.10,.006),(0,.55,.030),(0,.92,.012),(0,1.0,0)],[.0300,.0220,.0165,.0190,.0240],.012); return d-.0016*np.sin(x*62)*sm(.1,.2,x)*sm(.92,.8,x)
def tibia(p):
    x=p[...,1]; d=cad(p,[(0,0,0),(0,.07,-.004),(0,.40,-.020),(0,.80,-.010),(0,1.0,.012)],[.0235,.0180,.0125,.0068,.0008],.010); d=su(d,cad(p,[(0,.02,-.016),(0,.10,-.060)],[.0120,.0010]),.010); return d-.0012*np.sin(x*70)*sm(.08,.2,x)*sm(.8,.6,x)
