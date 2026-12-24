from comun import *
def paint(u,ss,sr,k): 
    p=cv2.copyMakeBorder(u,48,48,48,48,cv2.BORDER_WRAP); p=cv2.edgePreservingFilter(p,flags=1,sigma_s=ss,sigma_r=sr); p=cv2.addWeighted(p,1+k,cv2.GaussianBlur(p,(0,0),2),-k,0); return p[48:-48,48:-48]
for n,ss,sr in (('pasto',5,.14),('tierra',7,.17)):
    c=pfm(n+'.pfm'); u=(srgb(c[...,:3])*255).astype(np.uint8); u=paint(u,ss,sr,.35); h=c[...,3]; h=(h-np.percentile(h,1))/(np.percentile(h,99)-np.percentile(h,1))
    S=512 if n=='pasto' else 768; u2=cv2.resize(u,(S,S),interpolation=cv2.INTER_AREA)/255.
    save(n+'.webp',u2,74,None if n=='pasto' else (np.round(cv2.resize(cv2.GaussianBlur(h,(0,0),1.5),(S,S),interpolation=cv2.INTER_AREA).clip(0,1)*31)/31)); print(n,'media sRGB',(u.reshape(-1,3).mean(0)).round())
    cv2.imwrite(B+'v_'+n+'.jpg',u[...,::-1])
v=np.hstack([cv2.imread(B+'v_pasto.jpg'),cv2.imread(B+'v_tierra.jpg')]); cv2.imwrite(B+'v_suelo.jpg',v)
