// Ruido repetible (tileable) y utilidades para hornear las texturas de NONE REMAIN
#include <math.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <stdint.h>
typedef struct { float x, y, z; } v3;
static inline float sat(float x){ return x<0?0:x>1?1:x; }
static inline float mixf(float a,float b,float t){ return a+(b-a)*t; }
static inline float sm(float a,float b,float x){ float t=sat((x-a)/(b-a)); return t*t*(3-2*t); }
static inline v3 mix3(v3 a,v3 b,float t){ v3 r={mixf(a.x,b.x,t),mixf(a.y,b.y,t),mixf(a.z,b.z,t)}; return r; }
static inline v3 mul3(v3 a,float k){ v3 r={a.x*k,a.y*k,a.z*k}; return r; }
static inline uint32_t hsh(int x,int y,int z){ uint32_t h=(uint32_t)x*374761393u+(uint32_t)y*668265263u+(uint32_t)z*2147483647u*3u; h=(h^(h>>13))*1274126177u; h^=h>>16; h*=2246822519u; return h^(h>>13); }
static inline float h01(int x,int y,int z){ return (hsh(x,y,z)&0xffffff)/16777216.0f; }
static inline int md(int a,int m){ if(m<=0) return a; a%=m; return a<0?a+m:a; }
static inline float grad3(uint32_t h,float x,float y,float z){ h&=15; float u=h<8?x:y, v=h<4?y:(h==12||h==14?x:z); return ((h&1)?-u:u)+((h&2)?-v:v); }
static inline float fade(float t){ return t*t*t*(t*(t*6-15)+10); }
// perlin 3D con periodo p en x,y (0 = sin repetir)
static float pn(float x,float y,float z,int p){
  int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z); x-=X;y-=Y;z-=Z;
  float u=fade(x),v=fade(y),w=fade(z); int X0=md(X,p),X1=md(X+1,p),Y0=md(Y,p),Y1=md(Y+1,p);
#define G(a,b,c,dx,dy,dz) grad3(hsh(a,b,c),x-dx,y-dy,z-dz)
  float r=mixf(mixf(mixf(G(X0,Y0,Z,0,0,0),G(X1,Y0,Z,1,0,0),u),mixf(G(X0,Y1,Z,0,1,0),G(X1,Y1,Z,1,1,0),u),v),
               mixf(mixf(G(X0,Y0,Z+1,0,0,1),G(X1,Y0,Z+1,1,0,1),u),mixf(G(X0,Y1,Z+1,0,1,1),G(X1,Y1,Z+1,1,1,1),u),v),w);
#undef G
  return r; }
static float fbm(float x,float y,float z,int p,int o){ float a=.5,s=0; for(int i=0;i<o;i++){ s+=a*pn(x,y,z+i*17,p); x*=2;y*=2;z*=2;p*=2;a*=.5; } return s; }
// worley: distancia al punto más cercano (d1), al segundo (d2) e identidad
static float wor(float x,float y,int p,int seed,float*d2,uint32_t*id){ int X=(int)floorf(x),Y=(int)floorf(y); float a=9,b=9; uint32_t w=0;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ int cx=md(X+i,p),cy=md(Y+j,p); uint32_t h=hsh(cx,cy,seed); float px=X+i+(h&1023)/1023.f,py=Y+j+((h>>10)&1023)/1023.f; float d=hypotf(px-x,py-y); if(d<a){b=a;a=d;w=h;}else if(d<b)b=d; }
  if(d2)*d2=b; if(id)*id=w; return a; }
static float wor3(float x,float y,float z){ int X=(int)floorf(x),Y=(int)floorf(y),Z=(int)floorf(z); float a=9;
  for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ uint32_t h=hsh(X+i,Y+j,Z+k); float px=X+i+(h&1023)/1023.f-x,py=Y+j+((h>>10)&1023)/1023.f-y,pz=Z+k+((h>>20)&1023)/1023.f-z; float d=px*px+py*py+pz*pz; if(d<a)a=d; } return sqrtf(a); }
static void wpfm(const char*fn,const float*b,int w,int h,int c){ FILE*f=fopen(fn,"wb"); int hd[3]={w,h,c}; fwrite(hd,4,3,f); fwrite(b,4,(size_t)w*h*c,f); fclose(f); }
