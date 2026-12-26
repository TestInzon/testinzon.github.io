// rain.c: water that carves land. rivers(): whole valleys, by how much country drains through each point. drops(): single drops with earth in them.
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct { float h; int i; } Q; static Q *q; static int nq;
static void push(float h,int i){ int k=nq++; while(k){ int p=(k-1)/2; if(q[p].h<=h) break; q[k]=q[p]; k=p; } q[k].h=h; q[k].i=i; }
static Q pop(void){ Q r=q[0],l=q[--nq]; int k=0; for(;;){ int c=2*k+1; if(c>=nq) break; if(c+1<nq&&q[c+1].h<q[c].h) c++; if(q[c].h>=l.h) break; q[k]=q[c]; k=c; } q[k]=l; return r; }
// h heights, U how fast the land rises, base: 1 where the water stays (lakes, edge), hold: 1 where nothing changes
void rivers(float*h,const float*U,const unsigned char*base,const unsigned char*hold,int n,float dx,int it,float K,float m,float D,float*area){
  int N=n*n; q=malloc(sizeof(Q)*(N+8)*2); int*rec=malloc(4*N),*ord=malloc(4*N); unsigned char*seen=malloc(N); float*A=malloc(4*N),*f=malloc(4*N),*t=malloc(4*N),*dl=malloc(4*N);
  static const int X[8]={1,-1,0,0,1,1,-1,-1},Y[8]={0,0,1,-1,1,-1,1,-1};
  for(int k=0;k<it;k++){ nq=0; memset(seen,0,N); int no=0;
    for(int i=0;i<N;i++){ int x=i%n,y=i/n; if(base[i]||x==0||y==0||x==n-1||y==n-1){ seen[i]=1; rec[i]=i; dl[i]=dx; push(h[i],i); f[i]=h[i]; } }
    while(nq){ Q p=pop(); int i=p.i,x=i%n,y=i/n; ord[no++]=i; for(int d=0;d<8;d++){ int a=x+X[d],b=y+Y[d]; if(a<0||b<0||a>=n||b>=n) continue; int j=b*n+a; if(seen[j]) continue; seen[j]=1; rec[j]=i; dl[j]=d<4?dx:dx*1.41421f; f[j]=h[j]>p.h?h[j]:p.h+1e-4f; push(f[j],j); } }
    // steepest way down on the filled land
    for(int i=0;i<N;i++) if(rec[i]!=i){ int x=i%n,y=i/n; float best=0; for(int d=0;d<8;d++){ int a=x+X[d],b=y+Y[d]; if(a<0||b<0||a>=n||b>=n) continue; int j=b*n+a; float L=d<4?dx:dx*1.41421f,s=(f[i]-f[j])/L; if(s>best){ best=s; rec[i]=j; dl[i]=L; } } }
    for(int i=0;i<N;i++) A[i]=dx*dx; for(int o=N-1;o>=0;o--){ int i=ord[o]; if(rec[i]!=i) A[rec[i]]+=A[i]; }
    for(int o=0;o<N;o++){ int i=ord[o]; if(rec[i]==i||hold[i]) continue; float c=K*powf(A[i],m)/dl[i],b=h[rec[i]]; h[i]+=U[i]; if(h[i]>b) h[i]=(h[i]+c*b)/(1+c); }
    if(D>0){ memcpy(t,h,4*N); for(int y=1;y<n-1;y++) for(int x=1;x<n-1;x++){ int i=y*n+x; if(hold[i]||base[i]) continue; h[i]+=D*(t[i-1]+t[i+1]+t[i-n]+t[i+n]-4*t[i]); } }
  }
  if(area) memcpy(area,A,4*N); free(q);free(rec);free(ord);free(seen);free(A);free(f);free(t);free(dl);
}
static float rn(unsigned*s){ *s^=*s<<13; *s^=*s>>17; *s^=*s<<5; return (*s%16777216)/16777216.f; }
void drops(float*h,const float*soft,int n,long count,int life,float cap,float ero,float dep,float evap,int rad,unsigned seed,float*flow){
  int R=rad; float bw[1024]; int bx[1024],by[1024],nb=0; float sum=0; for(int y=-R;y<=R;y++) for(int x=-R;x<=R;x++){ float d=sqrtf(x*x+y*y); if(d<R){ bx[nb]=x;by[nb]=y;bw[nb]=1-d/R; sum+=bw[nb++]; } } for(int i=0;i<nb;i++) bw[i]/=sum;
  for(long c=0;c<count;c++){ float px=rn(&seed)*(n-3)+1,py=rn(&seed)*(n-3)+1,dx=0,dy=0,v=1,w=1,s=0;
    for(int k=0;k<life;k++){ int x=px,y=py; float u=px-x,z=py-y; int i=y*n+x; float a=h[i],b=h[i+1],d=h[i+n],e=h[i+n+1]; float gx=(b-a)*(1-z)+(e-d)*z,gy=(d-a)*(1-u)+(e-b)*u,H=a*(1-u)*(1-z)+b*u*(1-z)+d*(1-u)*z+e*u*z;
      dx=dx*.06f-gx*.94f; dy=dy*.06f-gy*.94f; float L=sqrtf(dx*dx+dy*dy); if(L<1e-6f) break; dx/=L; dy/=L; px+=dx; py+=dy; if(px<R+1||py<R+1||px>=n-R-2||py>=n-R-2) break; if(flow) flow[i]+=w;
      int X=px,Y=py; float U=px-X,Z=py-Y; int j=Y*n+X; float H2=h[j]*(1-U)*(1-Z)+h[j+1]*U*(1-Z)+h[j+n]*(1-U)*Z+h[j+n+1]*U*Z,dh=H2-H; float C=(-dh>.01f?-dh:.01f)*v*w*cap;
      if(s>C||dh>0){ float q=dh>0?(dh<s?dh:s):(s-C)*dep; s-=q; q*=soft[i]; h[i]+=q*(1-u)*(1-z); h[i+1]+=q*u*(1-z); h[i+n]+=q*(1-u)*z; h[i+n+1]+=q*u*z; }
      else { float q=(C-s)*ero; if(q>-dh) q=-dh; for(int t=0;t<nb;t++){ int g=(y+by[t])*n+x+bx[t]; float r=q*bw[t]*soft[g]; h[g]-=r; s+=r; } }
      v=sqrtf(fmaxf(0,v*v-dh*4)); if(v>6) v=6; w*=1-evap; } }
}
