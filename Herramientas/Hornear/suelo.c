// Suelo: base de pasto, tierra con piedritas y piedra de camino. Salida: color lineal + altura (4 canales), se repite
#include "ruido.h"
#define N 1024
static float buf[N*N*4];
static inline v3 H(int h){ v3 c={(h>>16&255)/255.f,(h>>8&255)/255.f,(h&255)/255.f}; c.x=powf(c.x,2.2f);c.y=powf(c.y,2.2f);c.z=powf(c.z,2.2f); return c; }
#define PX(x,y) (buf+(md(y,N)*N+md(x,N))*4)
// brizna pintada de arriba: trazo curvo que se afina, más claro hacia la punta
static void blade(float x,float y,float a,float len,float w,v3 c0,v3 c1,float h0){
  float cx=x,cy=y,cur=(h01((int)(x*7),(int)(y*7),5)-.5f)*2.2f/len; int n=(int)(len*1.6f);
  for(int i=0;i<n;i++){ float t=i/(float)n; a+=cur*.62f; cx+=cosf(a)*.625f; cy+=sinf(a)*.625f; float r=w*(1-t*t)*(.45f+.55f*sm(0,.2f,t))+.25f; int R=(int)ceilf(r+1);
    float nx=-sinf(a),ny=cosf(a);
    for(int j=-R;j<=R;j++)for(int k=-R;k<=R;k++){ float fx=floorf(cx)+k+.5f-cx,fy=floorf(cy)+j+.5f-cy; float d=sqrtf(fx*fx+fy*fy); float al=sat(r-d+.5f); if(al<=0) continue; float*p=PX((int)floorf(cx)+k,(int)floorf(cy)+j); float h=h0+t*.5f; if(h<p[3]-.12f) continue;
      float side=(fx*nx+fy*ny)/fmaxf(r,.5f); v3 c=mix3(c0,c1,t); float s=1+side*.16f; al*=.85f; p[0]=mixf(p[0],c.x*s,al);p[1]=mixf(p[1],c.y*s,al);p[2]=mixf(p[2],c.z*s,al);p[3]=mixf(p[3],h,al); } } }
static void grass(){
  v3 d0=H(0x2c4a1e),d1=H(0x3a5c25); for(int y=0;y<N;y++)for(int x=0;x<N;x++){ float n=fbm(x/128.f,y/128.f,1,8,5)+.5f; v3 c=mix3(d0,d1,sat(n)); float*p=PX(x,y); p[0]=c.x;p[1]=c.y;p[2]=c.z;p[3]=n*.2f; }
  v3 a0=H(0x35571f),b0=H(0x5e8a2f),a1=H(0x40652a),b1=H(0x7ba03c),a2=H(0x4f6d2a),b2=H(0xa3b04d);
  for(int L=0;L<3;L++) for(int i=0;i<15000;i++){ float x=h01(i,L,1)*N,y=h01(i,L,2)*N; float n=fbm(x/256.f,y/256.f,4,4,3); float hue=h01(i,L,3)+n*.9f; v3 c0=hue<.45f?a0:hue<.8f?a1:a2,c1=hue<.45f?b0:hue<.8f?b1:b2; float k=.72f+.16f*L+.22f*h01(i,L,4); float an=h01(i,L,6)*6.283f; an=mixf(an,pn(x/170.7f,y/170.7f,8,6)*5+.8f,.45f);
      blade(x,y,an,12+16*h01(i,L,7),1.2f+1.5f*h01(i,L,8),mul3(c0,k*.85f),mul3(c1,k*.92f),.15f+.22f*L); } }
static void dirt(){
  static float hh[N*N]; static uint8_t st[N*N]; static uint32_t ids[N*N];
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){ float u=x/(float)N,v=y/(float)N; float n=fbm(u*6,v*6,2,6,6); float n2=fbm(u*22,v*22,9,22,4); float cr; float c1=wor(u*13+pn(u*30,v*30,5,30)*.35f,v*13+pn(u*30,v*30,8,30)*.35f,13,77,&cr,0); float crack=sm(.055f,.0f,cr-c1)*sm(.0f,.25f,fbm(u*4,v*4,50,4,2)+.08f); float h=.35f+n*.42f+n2*.26f-crack*.16f; st[y*N+x]=0;
    float wx=u+pn(u*24,v*24,3,24)*.006f,wy=v+pn(u*24,v*24,7,24)*.006f;
    for(int k=0;k<3;k++){ int pr=k==0?9:k==1?21:46; float d2;uint32_t id; float d=wor(wx*pr,wy*pr,pr,40+k,&d2,&id); float pres=(id>>20&255)/255.f; float dens=fbm(u*3,v*3,20+k,3,2)*.8f; if(pres<(k==0?.05f:k==1?.10f:.20f)+dens*1.1f){ float R=(k==0?.36f:.40f)*(.6f+.4f*((id>>8&255)/255.f)); float e=(d2-d); float q=sat((R-d)/R)*sat(e*3); if(q>0){ float dome=sqrtf(sat(q*1.7f)); float hs=h*.5f+dome*(k==0?.42f:k==1?.27f:.15f)+.12f; if(hs>h){ h=hs; st[y*N+x]=k+1; ids[y*N+x]=id; } } } }
    hh[y*N+x]=h; }
  v3 a=H(0x755639),b=H(0x9d7a50),c=H(0xbd9c70),s0=H(0x85765f),s1=H(0xb09f80),s2=H(0x94795a);
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){ int i=y*N+x; float h=hh[i]; float u=x/(float)N,v=y/(float)N; float hx=hh[y*N+md(x+2,N)]-hh[y*N+md(x-2,N)],hy=hh[md(y+2,N)*N+x]-hh[md(y-2,N)*N+x]; float li=1+(-hx*.8f-hy*1.0f)*3.4f; float ao=0; for(int k=0;k<8;k++){ float an=k*.785f; ao+=fmaxf(0,hh[md(y+(int)(sinf(an)*7),N)*N+md(x+(int)(cosf(an)*7),N)]-h); } li*=1-sat(ao*.55f)*.55f;
    v3 q; if(st[i]){ float r=(ids[i]>>12&255)/255.f; q=r<.5f?mix3(s0,s1,r*2):mix3(s1,s2,r*2-1); q=mul3(q,.80f+.12f*pn(u*90,v*90,3,90)); } else { float n=fbm(u*5,v*5,33,5,4)+.5f; q=mix3(mix3(a,b,sat(n*1.3f)),c,sat((h-.42f)*2.2f)); }
    li=mixf(li,li*.5f+.5f,.15f); if(li<.35f)li=.35f; if(li>1.55f)li=1.55f; float*p=buf+i*4; p[0]=q.x*li;p[1]=q.y*li;p[2]=q.z*(li*.93f+.07f);p[3]=h; } }
int main(int c,char**v){ grass(); wpfm("horneado/pasto.pfm",buf,N,N,4); dirt(); wpfm("horneado/tierra.pfm",buf,N,N,4); }
