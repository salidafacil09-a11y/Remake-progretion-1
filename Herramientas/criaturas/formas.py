# Formas por distancia: se suman, se restan y se redondean; después salen como malla de caras planas
import numpy as np
from skimage.measure import marching_cubes
F=np.float32
def v(*a): return np.array(a,F)
def L(p): return np.sqrt((p*p).sum(-1))
def esf(p,c,r): return L(p-v(*c))-r
def eli(p,c,r,R=None):
    q=p-v(*c); r=v(*r)
    if R is not None: q=q@R.astype(F)
    k0=L(q/r); k1=L(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-5)
def caja(p,c,h,r=0.,R=None):
    q=p-v(*c)
    if R is not None: q=q@R.astype(F)
    q=np.abs(q)-(v(*h)-F(r)); return L(np.maximum(q,0))+np.minimum(q.max(-1),0)-F(r)
def cono(p,a,b,ra,rb):
    a=v(*a);b=v(*b); q=p-a; d=b-a
    h=np.clip((q@d)/(d@d),0,1); return L(q-h[...,None]*d)-(F(ra)+F(rb-ra)*h)
def cad(p,pts,rs,k=.004):
    d=None
    for i in range(len(pts)-1):
        e=cono(p,pts[i],pts[i+1],rs[i],rs[i+1]); d=e if d is None else su(d,e,k)
    return d
def su(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def sr(a,b,k): return -su(-a,b,k)   # a menos b
def si(a,b,k): return -su(-a,-b,k)
def rot(x=0,y=0,z=0):
    cx,sx,cy,sy,cz,sz=[f(np.radians(a)) for a in (x,y,z) for f in (np.cos,np.sin)]
    X=np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]);Y=np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]);Z=np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]]); return Z@Y@X
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def tri(x): return np.abs((x%1)-.5)*2
_r=np.random.RandomState(7).rand(64,64,64).astype(F)
def ruido(p,f):
    q=p*F(f); i=np.floor(q).astype(np.int32); t=q-i; t=t*t*(3-2*t); i&=63; j=(i+1)&63; x,y,z=t[...,0],t[...,1],t[...,2]
    g=lambda a,b,c:_r[a,b,c]
    a=g(i[...,0],i[...,1],i[...,2])*(1-x)+g(j[...,0],i[...,1],i[...,2])*x; b=g(i[...,0],j[...,1],i[...,2])*(1-x)+g(j[...,0],j[...,1],i[...,2])*x
    c=g(i[...,0],i[...,1],j[...,2])*(1-x)+g(j[...,0],i[...,1],j[...,2])*x; d=g(i[...,0],j[...,1],j[...,2])*(1-x)+g(j[...,0],j[...,1],j[...,2])*x
    return ((a*(1-y)+b*y)*(1-z)+(c*(1-y)+d*y)*z)*2-1
def fbm(p,f,n=3):
    s=0;a=1;t=0
    for i in range(n): s=s+a*ruido(p+F(i*3.7),f*2.03**i); t+=a; a*=.5
    return s/t
def vol(V,T): a,b,c=V[T[:,0]],V[T[:,1]],V[T[:,2]]; return (a*np.cross(b,c)).sum()/6
def malla(f,mn,mx,h):
    mn=np.array(mn,float);mx=np.array(mx,float); n=np.ceil((mx-mn)/h).astype(int)+1
    ax=[mn[i]+h*np.arange(n[i]) for i in range(3)]; D=np.empty(n,F)
    for i0 in range(0,n[0],24): D[i0:i0+24]=f(np.stack(np.meshgrid(ax[0][i0:i0+24],ax[1],ax[2],indexing='ij'),-1).astype(F))
    V,T,_,_=marching_cubes(D,0,spacing=(h,)*3); V=V+mn; T=T[:,::-1] if vol(V,T)<0 else T; return V,T
def reducir(V,T,n,q=.3,suave=3,peso=None):
    import pymeshlab as ml
    s=ml.MeshSet(verbose=False); kw={} if peso is None else dict(v_scalar_array=peso.astype(float))
    s.add_mesh(ml.Mesh(vertex_matrix=V.astype(float),face_matrix=T.astype(np.int32),**kw))
    if suave: s.apply_coord_taubin_smoothing(stepsmoothnum=suave)
    s.meshing_decimation_quadric_edge_collapse(targetfacenum=int(n),qualitythr=q,preserveboundary=True,boundaryweight=1.,preservenormal=True,optimalplacement=True,qualityweight=peso is not None)
    m=s.current_mesh(); return m.vertex_matrix().copy(),m.face_matrix().copy()
def espejo(V,T,tol=.0035):
    # corta en x=0, se queda con x>0 y lo refleja (la costura queda soldada)
    V=V.copy(); V[np.abs(V[:,0])<tol,0]=0; W=[tuple(p) for p in V]; ix={}; N=[]
    def cor(a,b):
        k=(min(a,b),max(a,b))
        if k not in ix: pa,pb=V[k[0]],V[k[1]]; t=pa[0]/(pa[0]-pb[0]); q=pa+(pb-pa)*t; q[0]=0; ix[k]=len(W); W.append(tuple(q))
        return ix[k]
    for t in T:
        P=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]; xa,xb=V[a,0],V[b,0]
            if xa>=0: P.append(a)
            if xa*xb<0: P.append(cor(a,b))
        for i in range(1,len(P)-1): N.append((P[0],P[i],P[i+1]))
    W=np.array(W); N=np.array(N); N=N[~((W[N][:,:,0]==0).all(1))]
    # soldar puntos de la costura muy juntos
    c=np.where(W[:,0]==0)[0]; c=c[np.isin(c,N)]; mp=np.arange(len(W))
    for i,a in enumerate(c):
        if mp[a]!=a: continue
        for b in c[i+1:]:
            if mp[b]==b and np.linalg.norm(W[a]-W[b])<.0032: mp[b]=a
    N=mp[N]; N=N[(N[:,0]!=N[:,1])&(N[:,1]!=N[:,2])&(N[:,0]!=N[:,2])]
    M=W*[-1,1,1]; k=np.where(W[:,0]==0,np.arange(len(W)),np.arange(len(W))+len(W)); V2=np.concatenate([W,M]); T2=np.concatenate([N,k[N][:,::-1]]); u,inv=np.unique(T2,return_inverse=True); return V2[u],inv.reshape(-1,3)
