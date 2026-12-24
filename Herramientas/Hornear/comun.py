import numpy as np, cv2, os
B='horneado/'; A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../arte/')
def pfm(n):
    f=open(B+n,'rb'); w,h,c=np.frombuffer(f.read(12),np.int32); return np.frombuffer(f.read(),np.float32).reshape(h,w,c).copy()
def srgb(x): x=np.clip(x,0,1); return np.where(x<.0031308,x*12.92,1.055*np.power(np.maximum(x,1e-6),1/2.4)-.055)
def lin(h): c=np.array([(h>>16&255),(h>>8&255),h&255],np.float32)/255; return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def save(n,rgb,q=82,alpha=None):
    im=(np.clip(rgb[...,::-1],0,1)*255+.5).astype(np.uint8)
    if alpha is not None: im=np.dstack([im,(np.clip(alpha,0,1)*255+.5).astype(np.uint8)])
    cv2.imwrite(A+n,im,[cv2.IMWRITE_WEBP_QUALITY,q]); print(n,im.shape,os.path.getsize(A+n)//1024,'KB')
