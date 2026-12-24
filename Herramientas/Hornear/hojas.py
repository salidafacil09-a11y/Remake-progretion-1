# Láminas pintadas: ramilletes de hojas, hiedra, helecho (atlas 2x2) y plantas del suelo (tira de 4)
from comun import *
import cairocffi as C, random, math
def new(w,h): s=C.ImageSurface(C.FORMAT_ARGB32,w,h); c=C.Context(s); return s,c
def arr(s):
    a=np.frombuffer(s.get_data(),np.uint8).reshape(s.get_height(),s.get_stride()//4,4).astype(np.float32)/255; al=a[...,3:4]; return a[...,2::-1]/np.maximum(al,1e-4),al[...,0]
def mix(a,b,t): return tuple(a[i]+(b[i]-a[i])*t for i in range(3))
def hx(h): return ((h>>16&255)/255,(h>>8&255)/255,(h&255)/255)
def leaf(c,x,y,a,L,W,col,k,shape=0,rib=True):
    # hoja con dos mitades (una al sol y otra en sombra), nervio y borde
    lo=mix(col,(.10,.20,.10),.42); hi=mix(col,(.93,.96,.55),.34); c.save(); c.translate(x,y); c.rotate(a)
    def half(s):
        c.new_path(); c.move_to(0,0)
        if shape==0: c.curve_to(L*.18,s*W*.95,L*.62,s*W*1.0,L,0)
        elif shape==1: c.curve_to(L*.05,s*W*1.25,L*.75,s*W*1.05,L,0)
        else:
            c.line_to(L*.02,s*W*.30); c.curve_to(-L*.05,s*W*.9,L*.12,s*W*1.1,L*.24,s*W*1.0); c.line_to(L*.40,s*W*.52); c.curve_to(L*.52,s*W*.80,L*.66,s*W*.62,L*.68,s*W*.50); c.line_to(L*.74,s*W*.30); c.line_to(L,0)
        c.close_path()
    for s in (1,-1):
        half(s); g=C.LinearGradient(0,0,L,s*W*.5); A,B=(mix(lo,col,.55),col) if s*math.cos(a)>0 else (col,hi)
        A=tuple(v*k for v in A);B=tuple(v*k for v in B); g.add_color_stop_rgb(0,*A); g.add_color_stop_rgb(1,*B); c.set_source(g); c.fill_preserve(); c.set_line_width(max(.8,W*.05)); c.set_source_rgba(*tuple(v*k*.62 for v in lo),.55); c.stroke()
    if rib: c.move_to(0,0); c.line_to(L*.9,0); c.set_line_width(max(1,W*.07)); c.set_source_rgba(*tuple(min(1,v*k*1.1) for v in hi),.8); c.stroke()
    c.restore()
def cluster(seed,n,L,W,shape,cols,R=.46,twig=True):
    S=1024; s,c=new(S,S); r=random.Random(seed); cx=cy=S/2
    if twig:
        for i in range(9):
            a=i/9*6.283+r.uniform(-.3,.3); c.move_to(cx,cy); c.curve_to(cx+math.cos(a)*S*.12,cy+math.sin(a)*S*.12+10,cx+math.cos(a+.2)*S*.24,cy+math.sin(a+.2)*S*.24,cx+math.cos(a+.1)*S*R*.80,cy+math.sin(a+.1)*S*R*.80); c.set_line_width(7); c.set_source_rgb(.26,.19,.12); c.stroke()
    pts=[]
    for i in range(n):
        q=math.sqrt((i+.5)/n); a=i*2.39996+r.uniform(-.35,.35); pts.append((q*S*R*(.80+.12*r.random()),a))
    pts.sort(key=lambda p:-p[0]+r.uniform(-60,60)*1.6)
    for i,(d,a) in enumerate(pts):
        t=i/n; x=cx+math.cos(a)*d*.90; y=cy+math.sin(a)*d*.90; col=mix(hx(cols[0]),hx(cols[1]),min(1,max(0,t*.75+r.uniform(-.22,.3)))); 
        if r.random()<.10: col=mix(col,hx(cols[2]),.6)
        up=.10*(-math.sin(a))*(d/(S*R)); leaf(c,x,y,a+r.uniform(-.75,.75),L*r.uniform(.75,1.2),W*r.uniform(.8,1.15),col,.60+.46*t+up,shape)
    return arr(s)
def fern():
    S=1024; s,c=new(S,S); r=random.Random(5)
    for i in range(13):
        a=-math.pi/2+(i-6)*.235*(1 if i%2 else .92)+r.uniform(-.06,.06); ln=S*r.uniform(.56,.74)*(1-.30*abs(i-6)/6); x,y=S/2,S*.985; k=.62+.036*i if i<7 else 1.04-.036*i+.22; k=.70+.3*r.random(); pts=[]; aa=a; sgn=1 if a>-math.pi/2 else -1
        for j in range(30): pts.append((x,y,aa)); x+=math.cos(aa)*ln/30; y+=math.sin(aa)*ln/30; aa+=sgn*.032*(1+j/16)
        for j in range(3,30):
            px,py,pa=pts[j]; t=j/30; l=S*.092*math.sin(min(1,t*1.25+.12)*math.pi*.93)*(1-t*.25)+5
            for sd in (1,-1): leaf(c,px,py,pa+sd*(1.12-.35*t),l,l*.17,mix(hx(0x3f7030),hx(0x9cbc50),t*.8+.1*r.random()),k,0,False)
        c.move_to(*pts[0][:2]); [c.line_to(*p[:2]) for p in pts]; c.set_line_width(5); c.set_source_rgb(.34*k,.46*k,.20*k); c.stroke()
    return arr(s)
def bleed(rgb,al,it=24):
    # el color se extiende fuera de la silueta para que los bordes no salgan con halo
    c=rgb*al[...,None]; w=al.copy(); 
    out=rgb.copy(); known=al>.02; acc=c.copy(); ww=w.copy()
    for i in range(7): acc=cv2.GaussianBlur(acc,(0,0),2**i*.8); ww=cv2.GaussianBlur(ww,(0,0),2**i*.8); m=(~known)&(ww>1e-4); out[m]=acc[m]/ww[m][:,None]; known|=m
    return out
def pack(cells,S):
    o=[]; 
    for rgb,al in cells: rgb=bleed(rgb,al); rgb=cv2.resize(rgb,S,interpolation=cv2.INTER_AREA); al=cv2.resize(al,S,interpolation=cv2.INTER_AREA); o.append(np.dstack([rgb,al]))
    return o
a=pack([cluster(1,170,120,42,0,(0x3b6a2c,0x7fae3e,0xc9b84a)),cluster(2,300,78,34,1,(0x44752e,0x95bd48,0xd6c455)),cluster(3,130,128,66,2,(0x2f5a2c,0x6b9a40,0x9aa64a),.44,False),fern()],(512,512))
at=np.vstack([np.hstack(a[:2]),np.hstack(a[2:])]); save('hojas.webp',at[...,:3],80,at[...,3])
def stem(c,x,y,ang,ln,col,w,cur):
    pts=[]; a=ang
    for j in range(26): pts.append((x,y,a)); x+=math.cos(a)*ln/25; y+=math.sin(a)*ln/25; a+=cur/25
    for j in range(25): c.move_to(*pts[j][:2]); c.line_to(*pts[j+1][:2]); c.set_line_width(w*(1-.6*j/25)); c.set_line_cap(1); k=.62+.5*j/25; c.set_source_rgb(*(v*k for v in col)); c.stroke()
    return pts
def base(c,r,W,H,n,h):
    for i in range(n):
        a=-math.pi/2+r.uniform(-.55,.55); x=W/2+r.uniform(-.16,.16)*W; ln=H*h*r.uniform(.6,1.1); leaf(c,x,H*.995,a,ln,W*.030,mix(hx(0x3d6b2a),hx(0x8db046),r.random()),.75+.25*r.random(),0,False)
def flower(kind):
    W,H=768,1024; s,c=new(W,H); r=random.Random(20+kind)
    if kind==0: # espigas
        for i in range(17):
            p=stem(c,W/2+r.uniform(-.17,.17)*W,H*.995,-math.pi/2+r.uniform(-.22,.22),H*r.uniform(.66,.88),hx(0xa9ad5c),5,r.uniform(-.5,.5)); k=.82+.25*r.random()
            for j in range(15,26):
                x,y,a=p[j]
                for sd in (1,-1): leaf(c,x,y,a+sd*.42,34*(1-(j-15)/22),7.5,mix(hx(0xb99a55),hx(0xe9d391),r.random()),k,0,False)
        base(c,r,W,H,26,.52)
    else:
        n=(0,11,13,12)[kind]; hd=[]
        for i in range(n): p=stem(c,W/2+r.uniform(-.17,.17)*W,H*.995,-math.pi/2+r.uniform(-.27,.27),H*r.uniform(.46,.84),hx(0x6f9440),7,r.uniform(-.35,.35)); hd.append(p)
        base(c,r,W,H,24,.44)
        for p in hd:
            x,y,a=p[-1]; k=.90+.12*r.random()
            if kind==1: # margaritas
                R=r.uniform(50,66); f=r.uniform(.62,.95); c.save(); c.translate(x,y); c.rotate(a+math.pi/2); c.scale(1,f)
                for L in (0,1):
                    for q in range(13): leaf(c,0,0,q/13*6.283+L*.24+r.uniform(-.06,.06),R*(1-.12*L),R*.16,hx(0xf4efe0) if L else hx(0xd7d6d6),k*(.90+.12*L),1,False)
                g=C.RadialGradient(-4,-5,1,0,0,R*.30); g.add_color_stop_rgb(0,1,.86,.36); g.add_color_stop_rgb(1,.83,.52,.12); c.set_source(g); c.arc(0,0,R*.27,0,6.3); c.fill(); c.restore()
            elif kind==2: # lavanda
                for j in range(13,26):
                    x,y,a=p[j]
                    for sd in (1,-1,.2): leaf(c,x+r.uniform(-3,3),y,a+sd*r.uniform(.6,1.0),27*(1-(j-13)/24),11,mix(hx(0x6a56a8),hx(0xb79be0),r.random()),k,1,False)
            else: # amapolas / botones
                R=r.uniform(38,52); c.save(); c.translate(x,y); c.rotate(a+math.pi/2)
                for q in range(6): leaf(c,0,0,q/6*6.283+r.uniform(-.1,.1),R,R*.50,mix(hx(0xe8a02c),hx(0xffd75e),r.random()),k,1,False)
                c.set_source_rgb(.55,.33,.10); c.arc(0,0,R*.20,0,6.3); c.fill(); c.restore()
    return arr(s)
f=pack([flower(i) for i in range(4)],(256,341)); f=np.hstack(f); f=cv2.resize(f,(1024,384),interpolation=cv2.INTER_AREA); save('flores.webp',f[...,:3],82,f[...,3])
bg=np.array([.45,.55,.62])
def v(x): return (np.clip(x[...,:3]*x[...,3:]+bg*(1-x[...,3:]),0,1)*255).astype(np.uint8)[...,::-1]
cv2.imwrite(B+'v_hojas.jpg',np.vstack([v(at),v(f)]))
