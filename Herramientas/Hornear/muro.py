from comun import *
def nrm(h,s,wy):
    p=np.pad(h,((2,2),(0,0)),'wrap' if wy else 'edge'); p=np.pad(p,((0,0),(2,2)),'wrap'); p=cv2.GaussianBlur(p,(0,0),.8)
    dx=(p[2:-2,3:-1]-p[2:-2,1:-3])*s; dy=(p[3:-1,2:-2]-p[1:-3,2:-2])*s; n=np.stack([-dx,dy,np.ones_like(dx)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True); return n*.5+.5
for n,ss,sr,s in (('muro',6,.12,3.),('piedra',5,.12,3.),('corteza',5,.12,3.)):
    c=pfm(n+'.pfm'); u=(srgb(c[...,:3])*255).astype(np.uint8); wy=n!='muro'
    p=cv2.copyMakeBorder(u,40,40,40,40,cv2.BORDER_WRAP); p=cv2.edgePreservingFilter(p,flags=1,sigma_s=ss,sigma_r=sr); p=cv2.addWeighted(p,1.3,cv2.GaussianBlur(p,(0,0),2),-.3,0); u=p[40:-40,40:-40]
    save(n+'.webp',u/255.,76); m=nrm(c[...,3],s,wy)
    if n=='muro': m=cv2.resize(m,(1024,512),interpolation=cv2.INTER_AREA); save('muro_n.webp',m,82)
    cv2.imwrite(B+'v_'+n+'.jpg',u[...,::-1])
