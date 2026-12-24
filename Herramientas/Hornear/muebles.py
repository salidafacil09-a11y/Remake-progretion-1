from comun import *
for n in ('madera','chapa'):
    c=pfm(n+'.pfm'); u=(srgb(c[...,:3])*255).astype(np.uint8); p=cv2.copyMakeBorder(u,40,40,40,40,cv2.BORDER_WRAP); p=cv2.edgePreservingFilter(p,flags=1,sigma_s=5,sigma_r=.13); p=cv2.addWeighted(p,1.35,cv2.GaussianBlur(p,(0,0),2),-.35,0); u=p[40:-40,40:-40]; save(n+'.webp',u/255.,78); cv2.imwrite(B+'v_'+n+'.jpg',u[...,::-1])
