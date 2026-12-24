import sys,pickle; from purificador import *; from horno import *
z=pickle.load(open(sys.argv[1],'rb')); p,n,nv,pz,at,fi,ao,tid,M=[z[k] for k in ('p','n','nv','pz','at','fi','ao','tid','M')]; zo=z['zona'][pz]; rgb=lambda *a:np.array(a,F)/255
def mz(c,d,w): w=np.clip(w,0,1)[:,None]; return c*(1-w)+np.asarray(d,F)*w
def venas(q,f,an): a=np.abs(ruido(q+fbm(q,f*.8,2)[:,None]*.35/f*1.4,f)); return sm(an,0,a)
C=np.tile(rgb(252,250,250),(len(p),1)); g=fbm(p,11,3); C=mz(C,rgb(226,222,240),sm(-.05,.6,g)*.55); C=mz(C,rgb(204,196,224),venas(p*v(1,.6,1),13,.030)*sm(-.2,.4,fbm(p+3,5,2))*.40)
Z0=zo==0; c=JP['chest']; x=np.abs(p[:,0]); C=mz(C,rgb(214,176,196),sm(.0070,.0010,x)*sm(.02,.035,p[:,2])*sm(c[1]+.06,c[1]+.02,p[:,1])*sm(JP['hips'][1]-.03,JP['hips'][1]+.03,p[:,1])*Z0*.62)      # la vaina del pecho
for l in 'LR':
    s=1 if l=='L' else -1; la=(p[:,0]*s>.1)*Z0; q=loc('hand'+l,p); C=mz(C,rgb(222,186,206),sm(-.11,-.22,q[:,1])*la*(L(q)<.27)*.70); q=loc('foot'+l,p); C=mz(C,rgb(214,184,208),sm(-.05,-.14,q[:,1])*(p[:,0]*s>0)*(p[:,1]<JP['footL'][1])*Z0*.60)
    C=mz(C,rgb(216,176,198),sm(.010,.002,L((p-v(s*.033,c[1]-.012,-.076))*v(1,.10,1)))*(p[:,2]<-.04)*Z0*.8)
m=zo==1; q=p[m]-v(0,JP['neck'][1]+.052,-.020); r=np.hypot(q[:,0],q[:,2]); den=(n[m]*np.stack([q[:,0],0*r,q[:,2]],-1)).sum(1)<0; c1=np.tile(rgb(250,247,248),(m.sum(),1)); c1=mz(c1,rgb(226,120,152),sm(.034,.0,q[:,1])*den*.9); c1=mz(c1,rgb(236,196,212),sm(.0,.05,q[:,1])*(~den)*.35); C[m]=c1
m=zo==2; q=p[m]-v(*JP['head']); ax=np.abs(q[:,0]); fr=sm(.02,.045,q[:,2]); c2=C[m]; ex,ey=ax-.0285,q[:,1]-.0025; ti=-.16; u=ex*np.cos(ti)+ey*np.sin(ti); w=-ex*np.sin(ti)+ey*np.cos(ti)
c2=mz(c2,rgb(216,184,210),sm(.024,.005,np.hypot(u*.85,w*1.3))*.55*fr); y0=-.0042+.0050*(u/.0170)**2; c2=mz(c2,rgb(150,104,136),sm(.0016,.0005,np.abs(w-y0)-.0006*np.clip(1-(np.abs(u)/.019)**3,0,1))*(np.abs(u)<.0185)*fr*.85); c2=mz(c2,rgb(226,170,188),sm(.0095,.0030,np.hypot(ax*.42,q[:,1]+.0385))*fr*.55); c2=mz(c2,rgb(170,110,140),sm(.0013,.0004,np.abs(q[:,1]+.0382-.0030*(ax/.018)**2))*(ax<.0190)*fr*.75)
w5=(q-v(0,.0860,.0880))@rot(28,0,0).astype(F); r5=np.hypot(w5[:,0],w5[:,1]); a5=np.arctan2(w5[:,0],w5[:,1]); k5=np.abs(((a5/6.283*5)%1)-.5)*2; la5=.056*(.35+.65*k5**.7); fr5=sm(-.05,-.03,w5[:,2]); c2=mz(c2,rgb(206,160,190),sm(.0030,.0006,np.abs(r5-la5+.003))*fr5*.55); c2=mz(c2,rgb(232,190,210),sm(.10,.0,np.abs(k5-1))*sm(.054,.012,r5)*fr5*.45); b=L((q-v(0,.088,.090))); c2=mz(c2,rgb(236,196,214),sm(.036,.014,b)*.55); c2=mz(c2,rgb(206,170,204),venas(q,26,.05)*sm(.075,.02,b)*.55); C[m]=c2
m=zo==3; q=(p[m]-v(*JP['head'])-v(0,.0880,.0900))@rot(28,0,0).astype(F); a=np.arctan2(q[:,0],q[:,1]); c3=np.tile(rgb(254,250,250),(m.sum(),1)); c3=mz(c3,rgb(222,132,166),pliegue(a/6.283*5+q[:,2]*16,3)*.75); C[m]=c3
m=zo==4; C[m]=mz(C[m],rgb(220,182,204),sm(-1.0,-1.2,p[m][:,1])*.7); m=zo==5; C[m]=mz(mz(C[m],rgb(214,200,226),sm(.3,-.9,np.sin(p[m][:,1]*66))*.45),rgb(206,160,190),sm(.7,1.,p[m][:,1])*.45); ao=np.clip(ao/.90,0,1); C*=(.80+.20*ao)[:,None]; C=mz(C,C*rgb(236,230,250),(1-ao)*.8); C*=(1+.02*fbm(p,90,2))[:,None]
print('jpg',imagen(C,M,sys.argv[2],86),'KB'); z['blanco']=np.zeros(len(z['vm'])); pickle.dump(z,open(sys.argv[1],'wb'))
