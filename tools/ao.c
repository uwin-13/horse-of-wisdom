// per vertex ambient occlusion over a uniform grid
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef float f;static int nv,nf,nr;static f far_,*P,*N;static int*F;static f lo[3],cs;static int d[3],*st,*it;
static unsigned s=12345;static f rn(){s^=s<<13;s^=s>>17;s^=s<<5;return s*2.3283064e-10f;}
static int tri(int t,const f*o,const f*r,f mx,f*ht){f*a=P+3*F[3*t],*b=P+3*F[3*t+1],*c=P+3*F[3*t+2];f e[3],g[3],h[3],q[3],w[3];for(int i=0;i<3;i++){e[i]=b[i]-a[i];g[i]=c[i]-a[i];w[i]=o[i]-a[i];}
 h[0]=r[1]*g[2]-r[2]*g[1];h[1]=r[2]*g[0]-r[0]*g[2];h[2]=r[0]*g[1]-r[1]*g[0];f A=e[0]*h[0]+e[1]*h[1]+e[2]*h[2];if(fabsf(A)<1e-14f)return 0;f k=1/A,u=k*(w[0]*h[0]+w[1]*h[1]+w[2]*h[2]);if(u<0||u>1)return 0;
 q[0]=w[1]*e[2]-w[2]*e[1];q[1]=w[2]*e[0]-w[0]*e[2];q[2]=w[0]*e[1]-w[1]*e[0];f v=k*(r[0]*q[0]+r[1]*q[1]+r[2]*q[2]);if(v<0||u+v>1)return 0;f T=k*(g[0]*q[0]+g[1]*q[1]+g[2]*q[2]);if(T>2e-4f&&T<mx){*ht=T;return 1;}return 0;}
static int C(f v,int a){int i=(v-lo[a])/cs;return i<0?0:i>=d[a]?d[a]-1:i;}
static f trace(const f*o,const f*r){int c[3],sg[3];f tm[3],td[3];for(int a=0;a<3;a++){c[a]=C(o[a],a);sg[a]=r[a]>0?1:-1;f b=lo[a]+(c[a]+(r[a]>0))*cs;tm[a]=fabsf(r[a])<1e-9f?1e9f:(b-o[a])/r[a];td[a]=fabsf(r[a])<1e-9f?1e9f:cs/fabsf(r[a]);}
 f t=0,best=far_;for(;;){int k=(c[2]*d[1]+c[1])*d[0]+c[0];for(int i=st[k];i<st[k+1];i++){f h;if(tri(it[i],o,r,best,&h))best=h;}int a=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);t=tm[a];if(t>best)break;c[a]+=sg[a];if(c[a]<0||c[a]>=d[a])break;tm[a]+=td[a];}return best;}
int main(int n,char**v){FILE*g=fopen(v[1],"rb");int h[3];if(fread(h,4,3,g)!=3)return 1;nv=h[0];nf=h[1];nr=h[2];if(fread(&far_,4,1,g)!=1)return 1;P=malloc(12*nv);N=malloc(12*nv);F=malloc(12*nf);if(fread(P,12,nv,g)+fread(N,12,nv,g)+fread(F,12,nf,g)==0)return 1;fclose(g);
 f hi[3];for(int a=0;a<3;a++){lo[a]=1e9;hi[a]=-1e9;for(int i=0;i<nv;i++){f x=P[3*i+a];if(x<lo[a])lo[a]=x;if(x>hi[a])hi[a]=x;}lo[a]-=.01;hi[a]+=.01;}cs=.02;for(int a=0;a<3;a++)d[a]=(hi[a]-lo[a])/cs+1;int nc=d[0]*d[1]*d[2];st=calloc(nc+2,4);
 for(int ps=0;ps<2;ps++){if(ps){for(int i=0;i<nc;i++)st[i+1]+=st[i];it=malloc(4*(st[nc]+1));}static int*w;if(ps){w=malloc(4*nc);memcpy(w,st,4*nc);}for(int t=0;t<nf;t++){int a0[3],a1[3];for(int a=0;a<3;a++){f l=1e9,u=-1e9;for(int k=0;k<3;k++){f x=P[3*F[3*t+k]+a];if(x<l)l=x;if(x>u)u=x;}a0[a]=C(l,a);a1[a]=C(u,a);}
  for(int z=a0[2];z<=a1[2];z++)for(int y=a0[1];y<=a1[1];y++)for(int x=a0[0];x<=a1[0];x++){int k=(z*d[1]+y)*d[0]+x;if(ps)it[w[k]++]=t;else st[k+1]++;}}}
 f*o=malloc(4*nv);for(int i=0;i<nv;i++){f*nn=N+3*i,q[3],tx[3],ty[3];for(int a=0;a<3;a++)q[a]=P[3*i+a]+nn[a]*6e-4f;f up[3]={fabsf(nn[1])<.9f?0:1,fabsf(nn[1])<.9f?1:0,0};tx[0]=up[1]*nn[2]-up[2]*nn[1];tx[1]=up[2]*nn[0]-up[0]*nn[2];tx[2]=up[0]*nn[1]-up[1]*nn[0];f l=1/sqrtf(tx[0]*tx[0]+tx[1]*tx[1]+tx[2]*tx[2]+1e-12f);for(int a=0;a<3;a++)tx[a]*=l;ty[0]=nn[1]*tx[2]-nn[2]*tx[1];ty[1]=nn[2]*tx[0]-nn[0]*tx[2];ty[2]=nn[0]*tx[1]-nn[1]*tx[0];
  f sum=0;f j0=rn();for(int k=0;k<nr;k++){f u=(k+.5f)/nr,p=6.2831853f*(k*.61803399f+j0),R=sqrtf(u),Z=sqrtf(1-u),r[3];for(int a=0;a<3;a++)r[a]=tx[a]*R*cosf(p)+ty[a]*R*sinf(p)+nn[a]*Z;f t=trace(q,r);f e=t/far_;sum+=e>=1?1:e*e*(3-2*e)*.85f+.0f;}o[i]=sum/nr;}
 g=fopen(v[2],"wb");fwrite(o,4,nv,g);fclose(g);return 0;}
