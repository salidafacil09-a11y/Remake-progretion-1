# El Bendito, pieza por pieza. Una persona común a la que la luz le fue comiendo el color; el hongo le cose las juntas con pelusa blanca.
# Tres cabezas, ninguna con cara: la primera lisa y con pelo, la segunda pelada y rajada, la tercera se abre como una flor
from hueso import *
def simx(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
def pliegue(t,k): return (1-tri(t))**k
def ang(p,cx=0,cz=0): return np.arctan2(p[...,0]-cx,p[...,2]-cz)
# ---------------- primera cabeza ----------------
def cara(p,k=1.):
    p=simx(p)
    d=eli(p,(0,1.449,-.014),(.0745,.0815,.0945))
    d=su(d,eli(p,(0,1.408,.020),(.0605,.076,.0665)),.028)
    d=su(d,cad(p,[(0,1.374,.036),(0,1.3185,.0575)],[.041,.0165]),.022)                              # mentón
    d=su(d,cad(p,[(.0515,1.386,-.006),(.040,1.345,.018),(.013,1.3165,.056)],[.0150,.0120,.0115]),.018)   # mandíbula
    # la piel le creció encima de la cara: se adivina dónde estaban las cosas, como debajo de una tela estirada. No tiene ojos ni boca
    d=su(d,eli(p,(.0350,1.383,.0500),(.0235,.0225,.0215)),.030)                                     # pómulo
    d=su(d,cad(p,[(.004,1.4370,.0800),(.030,1.4420,.0755),(.053,1.4320,.050)],[.0085,.0085,.0070]),.024) # la frente cae sobre los ojos
    d=sr(d,eli(p,(.0310,1.4145,.1010),(.0245,.0165,.0225),rot(0,18,-6)),.020)                       # los dos hundimientos
    d=su(d,cad(p,[(0,1.4340,.0760),(0,1.3980,.0840)],[.0100,.0125]),.028)                             # donde estaba la nariz queda una loma
    d=su(d,cad(p,[(0,1.290,-.030),(0,1.365,-.014)],[.0345,.0405]),.018)                              # cuello
    d=su(d,cad(p,[(.010,1.268,.004),(.045,1.375,-.022)],[.0085,.0115]),.010)
    o=eli(p,(.0780,1.406,-.012),(.0080,.0265,.0160),rot(-12,-22,-12)); o=sr(o,eli(p,(.0860,1.408,-.006),(.006,.016,.009),rot(-12,-22,-12)),.004)
    d=su(d,o,.006); return d
def cabeza1(p): return np.maximum(cara(p),1.300-p[...,1])
def pelo1(p):
    # melena corta partida al medio: cae a los costados de la cara y se junta en la nuca
    q=simx(p); s=np.sign(p[...,0]); x,y,z=q[...,0],q[...,1],q[...,2]
    d=eli(q,(0,1.4500,-.018),(.0785,.0865,.1000))
    d=np.maximum(d,(1.420+.066*sm(-.055,.030,z)+.018*sm(.03,.07,z)-y)*.8)
    d=sr(d,eli(q,(0,1.440,.125),(.050,.074,.060)),.010)
    M=[ # mechones: raíz, medio, punta (en el lado derecho cambian un poco)
      ([(.006,1.535,.018),(.052,1.500,.058),(.0700,1.432,.051),(.0680,1.372,.040),(.0545,1.334,.032)],[.012,.0165,.0165,.0125,.003]),
      ([(.006,1.540,-.002),(.066,1.500,.022),(.0800,1.432,.018),(.0765,1.362,.010),(.0620,1.316,.004)],[.014,.020,.0205,.0165,.004]),
      ([(.006,1.540,-.030),(.070,1.500,-.022),(.0830,1.428,-.028),(.0760,1.356,-.034),(.0600,1.308,-.034)],[.014,.021,.0215,.0175,.004]),
      ([(.004,1.538,-.050),(.056,1.498,-.072),(.0690,1.424,-.082),(.0600,1.350,-.080),(.0480,1.300,-.070)],[.014,.0215,.0220,.0180,.004]),
      ([(.000,1.536,-.056),(.022,1.488,-.104),(.0270,1.416,-.113),(.0230,1.344,-.100),(.0180,1.296,-.084)],[.014,.0215,.0230,.0190,.004])]
    for pts,r in M: d=su(d,cad(q,pts,r,.006),.0045)
    # mechón suelto que cruza la frente
    d=su(d,cad(p,[(.010,1.530,.040),(-.026,1.500,.080),(-.044,1.452,.086),(-.050,1.410,.076)],[.008,.0085,.0065,.002]),.003)
    return d
# ---------------- segunda cabeza: lisa como un huevo; ya se le marca por dónde se va a abrir ----------------
def cabeza2(p):
    q=simx(p)
    d=eli(q,(0,1.462,-.022),(.0800,.0960,.1060),rot(-14,0,0)); d=su(d,cad(q,[(0,1.402,.018),(0,1.345,.030)],[.0610,.0400]),.036)
    d=sr(d,eli(q,(.0310,1.4180,.1080),(.0230,.0130,.0270),rot(0,18,-6)),.016)                       # dos hundimientos donde iban los ojos
    d=su(d,cad(q,[(0,1.436,.0740),(0,1.396,.0790)],[.0110,.0140]),.030)
    d=su(d,cad(q,[(0,1.290,-.030),(0,1.365,-.014)],[.0330,.0400]),.020)
    return np.maximum(d,1.300-p[...,1])
# ---------------- tercera cabeza: la cara, partida en cinco pétalos ----------------
PET=[0.5,-0.5,1.5,-1.5,2.5]   # centro de cada pétalo en quintos de vuelta: los dos de adelante parten la cara al medio
def caraF(p):
    # la cara agrandada y afinada hacia arriba, como un capullo
    c=v(0,1.330,0); q=p-c; h=q[...,1]; e=1.17; r=1+.10*sm(.05,.13,h)-.0*h; q=np.stack([q[...,0]/(e*r),h/1.24,(q[...,2]+.010)/(e*r)-.010],-1)+c
    d=cara(q)*1.05; pu=cono(p,(0,1.560,-.018),(0,1.660,-.004),.040,.004); return su(d,pu,.035)
def petalo(i):
    a0=PET[i]*2*np.pi/5
    def f(p):
        d=caraF(p); a=ang(p,0,-.004); da=np.abs((a-a0+np.pi)%(2*np.pi)-np.pi); rr=np.hypot(p[...,0],p[...,2]+.004); y=p[...,1]
        # el borde ondula y se angosta hacia la punta y hacia la base
        me=np.pi/5+.05*np.sin(y*70+i*2.1)+.03*np.sin(y*150+i)-.10*sm(1.40,1.34,y)
        bo=(da-me)*np.maximum(rr,.018)
        g=.0072-.0030*sm(-.030,.0,bo)
        return np.maximum(np.maximum(np.maximum(d,-(d+2*g)),bo),(1.338-.030*sm(-.01,.045,p[...,2])-y)*.8)
    return f
def base3(p):
    # el cáliz: cuello, un pozo con el borde de perlas y el fondo de donde salen los estambres
    q=simx(p); d=cad(q,[(0,1.290,-.030),(0,1.340,-.010)],[.0340,.0440]); d=su(d,eli(q,(0,1.358,.000),(.0560,.0260,.0560)),.012); d=sr(d,eli(q,(0,1.392,.000),(.0410,.0390,.0410)),.006)
    return np.maximum(d,1.300-p[...,1])
# ---------------- cuerpo ----------------
def cuello(p):
    # el muñón: queda a la vista cuando no hay cabeza
    q=simx(p); d=cad(q,[(0,1.225,-.030),(0,1.302,-.026)],[.045,.0325]); return np.maximum(d,p[...,1]-(1.306+.006*ruido(p,60)))
def pecho(p):
    q=simx(p); d=eli(q,(0,1.165,-.016),(.104,.112,.068)); d=su(d,cad(q,[(.0,1.243,-.018),(.100,1.234,-.036)],[.032,.036]),.022); d=su(d,cad(q,[(.008,1.232,.026),(.080,1.240,-.004)],[.0075,.0075]),.010)   # clavículas
    return d
def camisa(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; q=simx(p); an=ang(p,0,-.006)
    d=eli(q,(0,1.170,-.018),(.1130,.1130,.0800)); d=su(d,cad(q,[(0,1.12,-.010),(0,1.00,-.004),(0,.90,-.004),(0,.79,.000),(0,.68,.002)],[.086,.094,.110,.126,.137]),.035)
    d=su(d,cad(q,[(.020,1.240,-.030),(.108,1.219,-.038)],[.036,.046]),.026)
    d=np.maximum(d,(np.abs(z+.004)-(.084+.026*sm(1.0,.75,y)))*.92)
    for l in 'LR': a=loc('arm'+l,p); d=su(d,cad(a,[(0,.012,0),(0,-.030,0)],[.047,.046]),.020)
    # caída de la tela: pliegues largos que nacen en los hombros y se abren abajo
    ab=sm(1.16,.80,y); d=d-(.004+.019*ab)*pliegue(an/6.283*9+.10*np.sin(y*13+an*2),1.7)*sm(1.21,1.12,y)
    d=d-.007*pliegue((y*.9+np.abs(x)*.9)/.070,2)*sm(1.06,1.12,y)*sm(1.215,1.18,y)
    # abierta en el pecho, sin cuello
    d=sr(d,cad(p,[(0,1.335,-.012),(0,1.262,.020),(.004,1.135,.110)],[.066,.047,.012]),.008)
    hem=.712-.040*sm(.02,-.08,z)+.020*tri(an/6.283*11)+.014*np.sin(an*3+1)+.110*sm(.50,.02,np.abs(np.abs(an)-1.57))
    d=np.maximum(d,(hem-y)*.85)
    return d
def pantalon(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; q=simx(p); d=eli(q,(0,.905,-.012),(.108,.090,.090))
    for l,s in (('L',1),('R',-1)):
        a=loc('leg'+l,p); b=loc('shin'+l,p); t=-b[...,1]; an=np.arctan2(b[...,0],b[...,2]); ta=-a[...,1]; aa=np.arctan2(a[...,0],a[...,2])
        g=cad(a,[(0,.0,-.006),(0,-.20,.002),(0,-.41,.004)],[.077,.066,.0575]); h=cad(b,[(0,0,.004),(0,-.15,-.010),(0,-.30,-.006),(0,-.352,.002)],[.0575,.0585,.0635,.0670])
        g=g-.009*pliegue(aa/6.283*5+.9*ta+.1*s,1.8)*sm(.06,.20,ta); h=h-.010*pliegue(an/6.283*5+1.1*t+.1*s,1.8)*sm(.0,.10,t)-.006*pliegue(t/.115+.22*np.sin(an*2+s),2)*sm(.10,.20,t)
        c=.332+.026*tri(an/6.283*7+.2*s)+.018*np.sin(an*2+s); h=np.maximum(h,(t-c)*.85); g=su(g,h,.014); d=su(d,g,.020)
    return np.maximum(d,y-.985)
def pie(l):
    s=1 if l=='L' else -1
    def f(p):
        b=loc('shin'+l,p); d=cad(b,[(0,-.25,-.008),(0,-.372,0)],[.0330,.0225]); d=su(d,cad(b,[(0,-.25,.014),(0,-.36,.010)],[.012,.010]),.012)
        q=(p-J['foot'+l].astype(F))*v(s,1,1); pi=cad(q,[(0,-.054,-.028),(0,-.050,.02),(.003,-.080,.095)],[.0310,.0330,.0220]); pi=su(pi,eli(q,(.003,-.083,.090),(.038,.0215,.036)),.02); pi=su(pi,cono(q,(0,.02,0),(0,-.05,-.004),.0225,.032),.02)
        for dx,dz,r in [(-.026,.138,.0135),(-.006,.143,.0105),(.011,.138,.0098),(.026,.128,.0092),(.038,.114,.0086)]: pi=su(pi,cono(q,(dx*.8,-.088,.10),(dx,-.0945,dz),r*.95,r),.004)
        return su(d,np.maximum(pi,-(q[...,1]+.107)),.012)
    return f
# ---------------- brazos (van aparte: se pueden perder) ----------------
def brazo(l):
    def f(p):
        a=loc('arm'+l,p); b=loc('fore'+l,p); d=cad(b,[(0,-.02,0),(0,-.060,0),(0,-.166,0)],[.0235,.0250,.0158]); return su(d,cad(a,[(0,-.08,0),(0,-.182,0)],[.028,.0225]),.01)
    return f
def manga(l):
    s=1 if l=='L' else -1
    def f(p):
        a=loc('arm'+l,p); b=loc('fore'+l,p); t=-b[...,1]; an=np.arctan2(b[...,0]*s,b[...,2]); ta=-a[...,1]; aa=np.arctan2(a[...,0]*s,a[...,2])
        g=cad(a,[(0,.012,0),(0,-.09,0),(0,-.182,0)],[.0465,.0445,.0470]); g=g-.007*pliegue(ta/.050+.16*np.sin(aa*2+s),2)*sm(.03,.07,ta)
        c=.050+.016*tri(an/6.283*6)+.014*np.sin(an*2+s); h=cad(b,[(0,0,0),(0,-.085,0)],[.0470,.0520]); h=np.maximum(h,(t-c)*.85); return su(g,h,.012)
    return f
def mano(l,g=1.,la=(.054,.062,.057,.046)):
    s=1 if l=='L' else -1
    def f(p):
        q=loc('hand'+l,p)*v(s,1,1); d=caja(q,(0,-.050,.002),(.0120,.042,.0290),.0115); d=su(d,cono(q,(0,.018,0),(0,-.02,0),.0155,.0175),.012)
        for z,l1 in zip([.0250,.0084,-.0086,-.0245],la):
            d=su(d,cad(q,[(.001,-.090,z),(-.003,-.090-l1*.52,z*1.20),(-.010,-.090-l1*1.0,z*1.32),(-.015,-.090-l1*1.26,z*1.36)],[.0088,.0078,.0064,.0032]),.003)
        return su(d,cad(q,[(-.004,-.022,.022),(-.008,-.056,.046),(-.012,-.086,.056),(-.015,-.104,.057)],[.0125,.0098,.0078,.0036]),.006)
    return f
# ---------------- pelusa blanca de las juntas ----------------
_g=np.random.RandomState(4)
def mota(c,r,R,k=.0,esc=(1,1,1),n=0):
    # un rollo de algodón alrededor de una junta: c centro, R radio del anillo, r grosor, k: eje (matriz)
    def f(p):
        q=(p-v(*c)); q=q@(np.eye(3) if k is None or isinstance(k,float) else k).astype(F); q=q/v(*esc); a=np.arctan2(q[...,0],q[...,2]); ra=np.hypot(q[...,0],q[...,2]); 
        rr=r*(1+.34*np.sin(a*3+n*1.7)+.22*np.sin(a*5+n)); d=np.hypot(ra-R,q[...,1]+.25*r*np.sin(a*2+n))-rr; return d-.30*r*ruido(p+n,1.1/r)-.15*r*ruido(p+n+3,2.3/r)
    return f
# ---------------- brazo largo: crece donde faltaba uno. Huesos propios, más largos ----------------
LAR=dict(armL=(.074,-.041,-.001),foreL=(0,-.262,0),handL=(0,-.268,0),fingL=(0,-.118,0))
WL=dict(W); 
for l in 'LR':
    pa='clav'+l
    for n in ('arm','fore','hand','fing'):
        o=np.array(LAR[n+'L'],float)*([1,1,1] if l=='L' else [-1,1,1]); a,b=WL[pa]; q=Rq.from_quat(QO[n+l]) if n+l in QO else Rq.identity(); WL[n+l]=(a+b.apply(o),b*q); pa=n+l
def locL(n,p): return (p-WL[n][0].astype(F))@WL[n][1].as_matrix().astype(F)
def largo(l):
    s=1 if l=='L' else -1
    def f(p):
        a=locL('arm'+l,p); b=locL('fore'+l,p); q=locL('hand'+l,p)*v(s,1,1)
        d=cad(a,[(0,.018,0),(0,-.05,0),(0,-.15,0),(0,-.262,0)],[.034,.0255,.0190,.0205]); d=su(d,cad(b,[(0,0,0),(0,-.07,0),(0,-.17,0),(0,-.268,0)],[.0205,.0215,.0160,.0135]),.008); d=su(d,esf(b,(0,.004,-.012),.0150),.008)
        ta=-a[...,1]; tb=-b[...,1]; d=d-.0022*np.sin(ta*95)*sm(.02,.06,ta)*sm(.26,.22,ta)-.0020*np.sin(tb*105)*sm(.03,.07,tb)*sm(.26,.22,tb)      # anillos de crecimiento
        m=caja(q,(0,-.056,.000),(.0098,.050,.0250),.0095); m=su(m,cono(q,(0,.016,0),(0,-.02,0),.0130,.0150),.012)
        for z,l1 in zip([.0225,.0076,-.0076,-.0220],(.098,.112,.106,.086)):
            m=su(m,cad(q,[(.001,-.104,z),(-.002,-.104-l1*.38,z*1.45),(-.010,-.104-l1*.74,z*1.95),(-.024,-.104-l1*1.08,z*2.25)],[.0076,.0064,.0050,.0016]),.003)
        m=su(m,cad(q,[(-.003,-.024,.018),(-.008,-.066,.050),(-.014,-.108,.072),(-.022,-.142,.080)],[.0108,.0082,.0062,.0018]),.006)
        return su(d,m,.008)
    return f
# ---------------- láminas sueltas (no salen de la distancia: se arman a mano) ----------------
def cinta(pts,an,up,gr=.0045,rot_=0.):
    # tira que se angosta, con dos caras: puntos del eje, ancho en cada uno, hacia dónde mira
    pts=np.array(pts,float); n=len(pts); V=[];T=[]
    for i in range(n):
        d=pts[min(i+1,n-1)]-pts[max(i-1,0)]; d/=np.linalg.norm(d); s=np.cross(d,up); s/=np.linalg.norm(s); u=np.cross(s,d); w=an[i]
        V+= [pts[i]-s*w/2,pts[i]+u*gr*(1 if w>.004 else .2),pts[i]+s*w/2,pts[i]-u*gr*.4]
    for i in range(n-1):
        for k in range(4): a,b=i*4+k,i*4+(k+1)%4; T+=[(a,b,b+4),(a,b+4,a+4)]
    return np.array(V),np.array(T)
def cose(L):
    V=[];T=[];o=0
    for a,b in L: V.append(a);T.append(b+o);o+=len(a)
    return np.concatenate(V),np.concatenate(T)
def choca(f,o,d,mx=.4):
    o=np.array(o,float);d=np.array(d,float);d/=np.linalg.norm(d);t=0
    for i in range(70):
        s=float(f((o+d*t)[None].astype(F))[0])
        if s<.0008: return o+d*t
        t+=max(s*.7,.0008)
        if t>mx: return None
def manto():
    # jirones de micelio que caen de la gola por la espalda y los hombros, como un manto deshecho
    R=np.random.RandomState(9); out=[]; cu=lambda p:np.minimum(camisa(p),np.minimum(manga('L')(p),manga('R')(p)))
    for az,la,an in [(180,.40,.050),(158,.33,.040),(203,.36,.042),(134,.24,.036),(226,.27,.036),(112,.15,.030),(250,.18,.030),(170,.22,.030),(192,.25,.028),(33,.47,.034),(-33,.43,.036),(52,.24,.026),(-55,.28,.024)]:
        a=np.radians(az); n=np.array([np.sin(a),0,np.cos(a)]); P=[]; N=6
        for i in range(N):
            t=i/(N-1); y=1.272-la*t**1.05; o=np.array([n[0]*.40,y,-.02+n[2]*.40]); q=choca(cu,o,-n); 
            if q is None: q=P[-1]-[0,la/(N-1),0] if P else np.array([n[0]*.085,y,-.02+n[2]*.085])
            P.append(q+n*(.007+.016*t+.010*np.sin(t*5+az))+np.array([R.randn()*.004,0,0]))
        P[0]=np.array([n[0]*.050,1.288,-.022+n[2]*.052]); w=[an*.6,an,an*1.05,an*.9,an*.62,.001]; w=[x*(1+R.randn()*.14) for x in w]; out.append(cinta(P,w,n))
    return cose(out)
def pelitos(semillas,largo_,n,R,ancho=.0030):
    # agujitas de pelusa que asoman de cada mota
    out=[]
    for c,ra,k in semillas:
        c=np.array(c,float); k=np.eye(3) if k is None else k
        for i in range(n):
            a=(i+R.rand()*.8)/n*6.283; e=np.array([np.sin(a),R.randn()*.55,np.cos(a)]); e=k@(e/np.linalg.norm(e)); b=c+k@np.array([np.sin(a)*ra,R.randn()*.25*ra,np.cos(a)*ra]); l=largo_*(.6+R.rand()*.8); s=np.cross(e,[0,1,.2]); s/=np.linalg.norm(s); q=e*l+np.array([0,-.15*l,0]); out.append((np.array([b-s*ancho,b+s*ancho,b+q]),np.array([(0,1,2),(1,0,2)])))
    return cose(out)
