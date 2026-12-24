// Cielo pintado: cúmulos volumétricos con luz de tarde. Panorama: u = azimut, v = elevación (curva, más detalle abajo)
#include "ruido.h"
#include <pthread.h>
#define W 2048
#define H 640
static float out[W*H*4]; static const float SX=-0.60f,SY=0.50f,SZ=-0.62f; static float sx,sy,sz;
#define R0 260000.f
#define B0 1100.f
#define T0 3300.f
static float dens(float x,float y,float z,int hi){
  float r=sqrtf(x*x+(y+R0)*(y+R0)+z*z)-R0; float h=(r-B0)/(T0-B0); if(h<0||h>1) return 0;
  float cov=fbm(x*.00030f+31.7f,z*.00030f+18.2f,5.4f,0,3)*1.75f-.045f; { float q=sqrtf(x*x+z*z), up=sat(1-q/4200); cov-=up*.30f; float ax=x-(-3600),az=z-(-3700); cov-=.55f*expf(-(ax*ax+az*az)/(2*2300.f*2300.f)); }
  float tall=sat(.35f+cov*1.5f);                                       // las densas crecen más
  float prof=sm(0,.06f,h)*(1-sm(tall*.55f,tall,h));
  float d=cov*1.25f+.10f-(1-prof)*.95f; if(d<-.35f) return 0;
  float w=1-wor3(x*.00125f,y*.00135f,z*.00125f); d+=(w-.52f)*.62f; if(d<-.12f) return 0;
  float w2=1-wor3(x*.0034f+5,y*.0036f,z*.0034f); d+=(w2-.55f)*.26f;
  if(hi){ d+=(1-wor3(x*.0095f,y*.0098f+3,z*.0095f)-.55f)*.17f; d+=fbm(x*.02f,y*.02f,z*.02f,0,2)*.06f; }
  return sat(d*2.6f); }
static void* run(void*a){ int id=(int)(intptr_t)a; for(int j=id;j<H;j+=2) for(int i=0;i<W;i++){
  float t=1-(j+.5f)/H, el=(-4+94*powf(t,1.35f))*M_PI/180, az=(i+.5f)/W*2*M_PI; float dx=sinf(az)*cosf(el),dy=sinf(el),dz=cosf(az)*cosf(el);
  float *o=out+(j*W+i)*4; o[0]=o[1]=o[2]=o[3]=0; if(dy<.004f) continue;
  float b=dy*R0; float t0=-b+sqrtf(b*b+2*R0*B0+B0*B0), t1=-b+sqrtf(b*b+2*R0*T0+T0*T0); if(t0>52000) continue; if(t1>60000)t1=60000;
  float mu=dx*sx+dy*sy+dz*sz; float g=.62f,hg=(1-g*g)/powf(1+g*g-2*g*mu,1.5f)*.25f+.42f; if(hg>2.6f)hg=2.6f;
  int N=(int)fminf(150,60+(t1-t0)/140); float st=(t1-t0)/N, tr=1, L=0,A=0,D=0; float jit=h01(i,j,9); 
  for(int s=0;s<N&&tr>.02f;s++){ float q=t0+(s+jit)*st; float x=dx*q,y=dy*q,z=dz*q; float d=dens(x,y,z,1); if(d<=.003f) continue;
    float od=0,ls=70; float lx=x,ly=y,lz=z; for(int k=0;k<6;k++){ lx+=sx*ls;ly+=sy*ls;lz+=sz*ls; od+=dens(lx,ly,lz,k<2)*ls; ls*=1.6f; }
    float sun=(expf(-od*.0062f)*.72f+expf(-od*.0014f)*.28f)*hg; float r=sqrtf(x*x+(y+R0)*(y+R0)+z*z)-R0; float h=(r-B0)/(T0-B0);
    float a=1-expf(-d*st*.0105f); L+=tr*a*sun; A+=tr*a*(.35f+.65f*sat(h*1.6f)); D+=tr*a*q; tr*=1-a; }
  o[3]=1-tr; if(o[3]>.001f){ o[0]=L/o[3]; o[1]=A/o[3]; o[2]=D/o[3]; } }
  return 0; }
int main(int c,char**v){ float l=sqrtf(SX*SX+SY*SY+SZ*SZ); sx=SX/l;sy=SY/l;sz=SZ/l; pthread_t p[2]; for(int i=0;i<2;i++)pthread_create(p+i,0,run,(void*)(intptr_t)i); for(int i=0;i<2;i++)pthread_join(p[i],0); wpfm(v[1],out,W,H,4); }
