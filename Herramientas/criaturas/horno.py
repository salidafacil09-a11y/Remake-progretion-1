# Horno: junta piezas de varios grupos en un solo atlas, calcula pesos, sombra propia y filos, y escribe el modelo del juego
import sys,os,time,json,base64; from formas import *
import numba as nb, cv2, xatlas
from scipy.ndimage import map_coordinates
from scipy.spatial import cKDTree
def dseg(p,a,b): h=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); return L(p-a-h[:,None]*(b-a))
class Pieza:
    # n nombre · g grupo · V,T malla · z zona (material pintado) · W pesos (nv x nh) · at datos sueltos para pintar (nv x 4) · t tinte 0-3 · esc cuánta textura le toca · f su distancia (para tapar y sombrear)
    def __init__(s,n,g,V,T,z,W=None,at=None,t=0,esc=1.,f=None,caja=None): s.n,s.g,s.V,s.T,s.z,s.W,s.at,s.t,s.esc,s.f,s.caja=n,g,np.asarray(V,float),np.asarray(T,np.int64),z,W,at,t,esc,f,caja
def tapadas(P,F_,m=.004):
    # saca las caras que quedan metidas adentro de otra pieza del mismo grupo
    S=P.V[P.T]; S=np.concatenate([S,S.mean(1,keepdims=True),(S+np.roll(S,1,1))/2],1).astype(F); d=np.full(S.shape[:2],1.,F)
    for f in F_: d=np.minimum(d,f(S))
    P.T=P.T[~(d<-m).all(1)]
def copiar(P,O):
    # pesos del punto más cercano de otras piezas
    V=np.concatenate([o.V for o in O]); W=np.concatenate([o.W for o in O]); _,i=cKDTree(V).query(P.V,k=3); d=np.linalg.norm(V[i]-P.V[:,None],axis=2)+1e-4; w=1/d; P.W=(W[i]*w[...,None]).sum(1); P.W/=P.W.sum(1,keepdims=True)
@nb.njit(cache=True)
def ras(uv,ix,P,A,NV,FI,S):
    G=np.zeros((S,S,3),np.float32);Id=-np.ones((S,S),np.int32);At=np.zeros((S,S,4),np.float32);Fi=np.zeros((S,S),np.float32);No=np.zeros((S,S,3),np.float32);Me=np.full((S,S),1e9,np.float32)
    for t in range(len(ix)):
        a,b,c=ix[t]; x0,y0=uv[a,0]*S-.5,uv[a,1]*S-.5; x1,y1=uv[b,0]*S-.5,uv[b,1]*S-.5; x2,y2=uv[c,0]*S-.5,uv[c,1]*S-.5; D=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
        if abs(D)<1e-9: continue
        pa,pb,pc=P[a],P[b],P[c]; ar=np.linalg.norm(np.cross(pb-pa,pc-pa)); l0=ar/max(np.linalg.norm(pb-pa),1e-9); l1=ar/max(np.linalg.norm(pc-pb),1e-9); l2=ar/max(np.linalg.norm(pa-pc),1e-9)
        for y in range(max(0,int(min(y0,y1,y2))-2),min(S,int(max(y0,y1,y2))+4)):
            for x in range(max(0,int(min(x0,x1,x2))-2),min(S,int(max(x0,x1,x2))+4)):
                w1=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/D; w2=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/D; w0=1-w1-w2; m=min(w0,w1,w2); fu=0. if m>=0 else -m
                if fu>0:
                    q=max(abs(x1-x0)+abs(y1-y0),abs(x2-x0)+abs(y2-y0))
                    if fu*q>7: continue
                if fu<Me[y,x]:
                    Me[y,x]=fu; Id[y,x]=t
                    for k in range(3): G[y,x,k]=w0*pa[k]+w1*pb[k]+w2*pc[k]; No[y,x,k]=w0*NV[a,k]+w1*NV[b,k]+w2*NV[c,k]
                    for k in range(4): At[y,x,k]=w0*A[a,k]+w1*A[b,k]+w2*A[c,k]
                    d0,d1,d2=max(w2,0)*l0,max(w0,0)*l1,max(w1,0)*l2; Fi[y,x]=FI[t,0]*max(0.,1-d0/.0035)+FI[t,1]*max(0.,1-d1/.0035)+FI[t,2]*max(0.,1-d2/.0035)
    return G,Id,At,Fi,No
def cocinar(PZ,TAM,grupos,sombras,nh,sal,log=print,lado=1.):
    # PZ piezas · grupos: orden · sombras: {grupo: [funciones de distancia que lo tapan]}
    P=[];T_=[];Pi=[];At=[];W_=[];E_=[];o=0; PZ=sorted(PZ,key=lambda q:grupos.index(q.g))
    for i,q in enumerate(PZ):
        u,inv=np.unique(q.T,return_inverse=True); P.append(q.V[u]);T_.append(inv.reshape(-1,3)+o);Pi+=[i]*len(q.T);W_.append(q.W[u]);At.append(q.at[u] if q.at is not None else np.zeros((len(u),4)));E_+=[q.esc]*len(u);o+=len(u)
    P=np.concatenate(P);T_=np.concatenate(T_);Pi=np.array(Pi);At=np.concatenate(At);W_=np.concatenate(W_);E_=np.array(E_); ar=L(np.cross(P[T_[:,1]]-P[T_[:,0]],P[T_[:,2]]-P[T_[:,0]])); ok=ar>1e-8; T_=T_[ok];Pi=Pi[ok]
    at=xatlas.Atlas(); at.add_mesh((P*E_[:,None]).astype(F),T_.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_iterations=4; co.normal_deviation_weight=1.2; co.max_cost=3.4; po=xatlas.PackOptions(); po.resolution=TAM; po.padding=3; po.bruteForce=True; at.generate(co,po); vm,ix,uv=at[0]; ix=ix.astype(np.int64); log('atlas',at.width,at.height,'usado',round(at.utilization,2),'piezas',at.chart_count,'vert',len(vm),'tri',len(ix))
    N=np.cross(P[T_[:,1]]-P[T_[:,0]],P[T_[:,2]]-P[T_[:,0]]); aa=N.copy(); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9); NV=np.zeros_like(P)
    for k in range(3): np.add.at(NV,T_[:,k],aa)
    NV/=np.maximum(np.linalg.norm(NV,axis=1,keepdims=True),1e-9)
    ed={}
    for i,t in enumerate(T_):
        for k in range(3): a,b=t[k],t[(k+1)%3]; ed.setdefault((min(a,b),max(a,b)),[]).append(i)
    FI=np.zeros((len(T_),3))
    for i,t in enumerate(T_):
        for k in range(3):
            a,b=t[k],t[(k+1)%3]; g=ed[(min(a,b),max(a,b))]
            if len(g)==2: o_=g[0] if g[1]==i else g[1]; c=N[i]@N[o_]; cv=(P[T_[o_]].mean(0)-P[t].mean(0))@N[i]; FI[i,k]=(1-c)*(-1 if cv>0 else 1)
    G,Id,A2,Fi,No=ras(uv.astype(np.float64),ix,P[vm].astype(np.float64),At[vm].astype(np.float64),NV[vm].astype(np.float64),FI,TAM); M=Id>=0; p=G[M]; tid=Id[M]; n=N[tid].astype(F); nv=No[M]; nv/=np.maximum(L(nv)[:,None],1e-6); pz=Pi[tid]; at_=A2[M]; fi=Fi[M]; log('dibujado',round(M.mean(),3))
    ao=np.ones(len(p),F)
    for g in grupos:
        FN=sombras.get(g); mg=np.isin(pz,[i for i,q in enumerate(PZ) if q.g==g])
        if not FN or not mg.any(): continue
        q=p[mg]; nn=n[mg]; h=.0065; mn=q.min(0)-.13; ns=np.ceil((q.max(0)+.13-mn)/h).astype(int)+1; U=np.full(ns,.08,F); ax=[mn[i]+h*np.arange(ns[i]) for i in range(3)]
        for i0 in range(0,ns[0],20):
            X=np.stack(np.meshgrid(ax[0][i0:i0+20],ax[1],ax[2],indexing='ij'),-1).astype(F)
            for f in FN: U[i0:i0+20]=np.minimum(U[i0:i0+20],f(X))
        dis=lambda x:map_coordinates(U,((x-mn)/h).T,order=1,mode='nearest'); ref=np.where(np.abs(nn[:,1:2])<.9,v(0,1,0),v(1,0,0)); ta=np.cross(nn,ref); ta/=L(ta)[:,None]; bi=np.cross(nn,ta); s=0;tw=0
        for dd in (nn,(nn+ta)/1.414,(nn-ta)/1.414,(nn+bi)/1.414,(nn-bi)/1.414):
            for r in (.010,.025,.055,.110): k=.5+.5*(r<.06); s=s+np.clip((r-np.maximum(dis(q+nn*.004+dd*r),0))/r,0,1)*k; tw+=k
        ao[mg]=1-s/tw; log('sombra',g,round(float(ao[mg].mean()),2))
    o4=np.argsort(-W_,1)[:,:4]; w4=np.take_along_axis(W_,o4,1); w4/=w4.sum(1,keepdims=True); tg=np.array([grupos.index(q.g) for q in PZ])[Pi]; vp=np.zeros(len(P),int); vp[T_.ravel()]=np.repeat(Pi,3)
    return dict(P=P,T=T_,Pi=Pi,vm=vm,ix=ix,uv=uv,o4=o4,w4=w4,p=p,n=n,nv=nv,pz=pz,at=at_,fi=fi,ao=ao,tid=tid,M=M,NV=NV,tg=tg,vp=vp,nom=[q.n for q in PZ],zona=np.array([q.z for q in PZ]),tin=np.array([q.t for q in PZ]),grupos=grupos)
def imagen(C,M,ruta,cal=84):
    S=M.shape[0]; im=np.zeros((S,S,3),F); im[M]=np.clip(C,0,1)*255; w=M.astype(F)
    for r in (3,7,15,31,63): b=cv2.blur(im*w[...,None],(r,r)); ww=cv2.blur(w,(r,r)); f_=(w<.5)&(ww>1e-4); im[f_]=(b/np.maximum(ww,1e-6)[...,None])[f_]; w=np.maximum(w,f_.astype(F))
    cv2.imwrite(ruta,im.astype(np.uint8)[...,::-1],[cv2.IMWRITE_JPEG_QUALITY,cal]); return os.path.getsize(ruta)//1024
def escribir(z,arte,ID,extra,blanco=None,normales=False):
    # P int16/16000 · uv u16 · huesos u8x4 · pesos u8x4 · normales i8x4 (si se piden) · índices u16 · zona u8 (2 bits tinte, 6 bits cuánto lo comió la luz)
    vm,ix=z['vm'],z['ix']; nv=len(vm); uv=z['uv'].copy(); uv[:,1]=1-uv[:,1]; w=np.round(z['w4'][vm]*255).astype(np.uint8); ti=z['tin'][z['vp'][vm]]; bl=np.zeros(nv) if blanco is None else blanco; zo=(ti.astype(int)|(np.round(np.clip(bl,0,1)*63).astype(int)<<2)).astype(np.uint8)
    b=np.round(z['P'][vm]*16000).astype('<i2').tobytes()+np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes()+z['o4'][vm].astype(np.uint8).tobytes()+w.tobytes()
    if normales: n=np.zeros((nv,4),np.int8); n[:,:3]=np.round(z['NV'][vm]*127); b+=n.tobytes()
    b+=ix.astype('<u2').tobytes()+zo.tobytes(); open(f'{arte}/{ID}.bin','wb').write(b); g={}
    for i,k in enumerate(z['grupos']): q=np.where(z['tg']==i)[0]; g[k]=[int(q[0])*3,int(len(q))*3]; assert (np.diff(q)==1).all()
    p=f'{arte}/personajes.json'; d=json.load(open(p)); d[ID]=dict(nv=nv,ni=int(ix.size),grupos=g,**({'nor':1} if normales else {}),**extra); json.dump(d,open(p,'w'),separators=(',',':')); print(ID,'vert',nv,'tri',ix.size//3,'bin',len(b)//1024,'KB',{k:v[1]//3 for k,v in g.items()})
