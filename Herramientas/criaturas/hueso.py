# Esqueleto en pose A (el mismo de los personajes) y cuentas para trabajar en el espacio de cada hueso. x>0 es su izquierda; mira hacia +z
import json
from formas import *
from scipy.spatial.transform import Rotation as Rq
NOM=['hips','spine','spine2','chest','neck','head','clavL','armL','foreL','handL','clavR','armR','foreR','handR','legL','shinL','footL','toeL','legR','shinR','footR','toeR','fingL','fingR','hairA','hairB']
PAD=dict(spine='hips',spine2='spine',chest='spine2',neck='chest',head='neck',clavL='chest',armL='clavL',foreL='armL',handL='foreL',clavR='chest',armR='clavR',foreR='armR',handR='foreR',legL='hips',shinL='legL',footL='shinL',toeL='footL',legR='hips',shinR='legR',footR='shinR',toeR='footR',fingL='handL',fingR='handR')
# esqueleto simétrico: proporciones de los corredores del juego, un poco más de brazo y de cuello
BO=dict(hips=(0,.95,0),spine=(0,.066,-.009),spine2=(0,.074,-.009),chest=(0,.086,-.011),neck=(0,.107,-.012),head=(0,.074,.024),clavL=(.038,.083,-.012),armL=(.074,-.041,-.001),foreL=(0,-.182,0),handL=(0,-.172,0),fingL=(0,-.108,0),legL=(.071,-.043,-.001),shinL=(0,-.410,0),footL=(0,-.389,0),toeL=(0,-.107,.093))
def nq(*a): q=np.array(a,float); return q/np.linalg.norm(q)
QO=dict(armL=nq(.058,0,.225,.973),foreL=nq(-.150,.031,-.032,.988),handL=nq(-.018,.016,-.134,.990),legL=nq(.0115,0,.055,.9984),shinL=nq(.014,0,-.006,.9998),footL=nq(-.0256,0,-.0487,.9985))
for k in list(BO):
    if k.endswith('L'): a=BO[k]; BO[k[:-1]+'R']=(-a[0],a[1],a[2])
for k in list(QO): a=QO[k]; QO[k[:-1]+'R']=np.array([a[0],-a[1],-a[2],a[3]])
W={}
for n in NOM[:24]:
    p=np.array(BO[n],float); q=Rq.from_quat(QO[n]) if n in QO else Rq.identity()
    if n in PAD: a,b=W[PAD[n]]; W[n]=(a+b.apply(p),b*q)
    else: W[n]=(p,q)
J={k:W[k][0] for k in W}
def loc(n,p): return ((p-J[n].astype(F))@W[n][1].as_matrix().astype(F))
def mun(n,*p): return J[n]+W[n][1].apply(p)

