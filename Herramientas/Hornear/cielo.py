from comun import *
c=pfm('cielo.pfm'); H,W=c.shape[:2]
t=1-(np.arange(H)+.5)/H; el=np.radians(-4+94*np.maximum(t,0)**1.35); az=(np.arange(W)+.5)/W*2*np.pi
el=el[:,None]; az=az[None]; d=np.stack([np.sin(az)*np.cos(el),np.broadcast_to(np.sin(el),(H,W)),np.cos(az)*np.cos(el)],-1).astype(np.float32)
s=np.array([-.60,.50,-.62],np.float32); s/=np.linalg.norm(s); mu=(d@s); y=d[...,1]
def ss(a,b,x): q=np.clip((x-a)/(b-a),0,1); return (q*q*(3-2*q))[...,None]
zen,mid,low,hor,warm=[lin(h) for h in (0x3b7ab6,0x74b4d6,0xb4d6dc,0xe6e2c8,0xffe2a8)]
sky=zen*np.ones((H,W,3),np.float32)
k=ss(.75,.12,y); sky=sky*(1-k)+mid*k; k=ss(.36,.03,y); sky=sky*(1-k)+low*k; k=ss(.13,-.02,y); sky=sky*(1-k)+hor*k
g=np.clip(mu,0,1)[...,None]; sky=sky+warm*(g**6*.16+g**40*.28+g**400*.8)*(1-.3*ss(.0,.5,y))
# nubes: color por luz y por luz de ambiente; con la distancia se las come la bruma
L,Am,D,a=c[...,0:1],c[...,1:2],c[...,2:3],c[...,3:4]
lit=lin(0xfff1d2)*1.18; sh0,sh1=lin(0x7f95b8),lin(0xc3d3e2)
Lq=np.clip(L,0,2.2); Lq=Lq/(1+.35*Lq)*1.3
col=sh0*(1-Am)+sh1*Am; q=np.clip(Lq*1.15,0,1); q=q*q*(3-2*q); col=col*(1-q)+lit*q; col=col+warm*np.clip(Lq-.9,0,1)*.5
hz=1-np.exp(-(D/21000)**1.5); col=col*(1-hz)+(hor*.55+low*.45+warm*g**6*.15)*hz
a=np.clip(a*1.04,0,1)*(1-.55*hz)*ss(.004,.05,y); im=sky*(1-a)+col*a
# pincel: suavizado que respeta los bordes (dos pasadas) y algo de trazo
u=(srgb(im)*255).astype(np.uint8); u=cv2.resize(u,(4096,1280),interpolation=cv2.INTER_CUBIC)
p=np.hstack([u[:,-64:],u,u[:,:64]]); p=cv2.edgePreservingFilter(p,flags=1,sigma_s=6,sigma_r=.12); p=cv2.addWeighted(p,1.6,cv2.GaussianBlur(p,(0,0),3),-.6,0); u=p[:,64:-64]
u=cv2.resize(u,(4096,1024),interpolation=cv2.INTER_AREA)
save('cielo.webp',u.astype(np.float32)/255,80); cv2.imwrite(B+'v_cielo.jpg',cv2.resize(u[...,::-1],(2048,512)))
