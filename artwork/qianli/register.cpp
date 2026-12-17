// Sample the fine scan through a locally affine registration lattice. Preserve
// the exhibition JPEG's colours and use the other scan for spatial details.
#include <cassert>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <vector>
#include <algorithm>
#include <thread>
#include <atomic>
#include <fcntl.h>
#include <unistd.h>
#include <sys/mman.h>
#include <sys/stat.h>
#include <webp/encode.h>
using namespace std;
using byte_t = unsigned char;
constexpr int W=153767, H=6110, rw=39974, rh=1600, ow=131072, oh=5248;
constexpr int tileW=1024,tileH=1312, bleed=4, radius=6;
float field[26][626][2];
const byte_t *hi,*baseRGB;
const byte_t* plane(const char* name, long n) {
 int fd=open(name,O_RDONLY); assert(fd>=0);
 if(lseek(fd,0,SEEK_END)<n) std::abort();
 auto ptr=(byte_t*)mmap(nullptr,n,PROT_READ,MAP_PRIVATE,fd,0);
 assert(ptr!=MAP_FAILED);close(fd);return ptr;
}
inline float blend(float p,float q,float t){return p+(q-p)*t;}
inline float sample(const byte_t* s,int stride,float fx,float fy) {
 return blend(blend(*s,s[3],fx),blend(s[stride],s[stride+3],fx),fy);
}
inline float clip(float a){return clamp(a,0.f,1.f);}
inline float offset(float x,float y,int ch){
 int i=x/64,j=y/64;float a=x/64-i,b=y/64-j;
 return blend(blend(field[j][i][ch],field[j][i+1][ch],a),
  blend(field[j+1][i][ch],field[j+1][i+1][ch],a),b);
}
void tile(int a,int b,float quality){
 int w=tileW+2*bleed,h=tileH+2*bleed,ww=w+2*radius,hh=h+2*radius;
 int x0=a*tileW-bleed-radius,y0=b*tileH-bleed-radius;
 vector<float> native(ww*hh*3),tmp(w*hh*3);
 vector<byte_t> out(w*h*3);
 for(int j=0;j<hh;j++){
  float y=clamp((y0+j+.5)*rh/oh-.5,0.,rh-1.01);
  for(int i=0;i<ww;i++) {
   float x=clamp((x0+i+.5)*rw/ow-.5,0.,rw-1.01);
   float u=clamp(3.756f*x+2903+offset(x,y,0),0.f,W-1.03f);
   float v=clamp(3.756f*y+offset(x,y,1),0.f,H-1.03f);
   const auto* src=hi+3L*(int(u)+int(v)*W);
   for(int ch=0;ch<3;ch++)native[(j*ww+i)*3+ch]=sample(src+ch,W*3,u-int(u),v-int(v));
  }
 }
 // Binomial lowpass with identical overlap on each side of every tile.
 auto low=[](const float* s,int k){
   return (924*s[0]+792*(s[-k]+s[k])+495*(s[-k*2]+s[k*2])+220*(s[-k*3]+s[k*3])+
      66*(s[-k*4]+s[k*4])+12*(s[-k*5]+s[k*5])+s[-k*6]+s[k*6])*(1.f/4096);
 };
 for(int j=0;j<hh;j++)for(int i=0;i<w*3;i++)
    tmp[j*w*3+i]=low(&native[(j*ww+radius)*3+i],3);
 for(int j=0;j<h;j++) {
  float y=clamp((y0+j+radius+.5)*rh/oh-.5,0.,rh-1.01);
  for(int i=0;i<w;i++) {
   int k=(j*w+i)*3;
   float x=clamp((x0+i+radius+.5)*rw/ow-.5,0.,rw-1.01);
   const auto* src=baseRGB+3L*(int(x)+int(y)*rw);
   float y0hi=3.756f*y+offset(x,y,1);
   float edge=clip(min(y0hi,H-y0hi-1)/18.f);
   for(int ch=0;ch<3;ch++) {
    float base=sample(src+ch,rw*3,x-int(x),y-int(y));
    float blurred=low(&tmp[k+ch+radius*w*3],w*3);
    float detail=native[((j+radius)*ww+i+radius)*3+ch]-blurred;
    float gain=1.02f-.62f*clip((abs(blurred-base)-20.f)/48.f);
    out[k+ch]=clamp(base+detail*gain*edge+.5f,0.f,255.f);
   }
  }
 }
 byte_t* encoded=nullptr;
 size_t size=WebPEncodeRGB(out.data(),w,h,w*3,quality,&encoded);
 char path[128];snprintf(path,sizeof path,"fine/%d-%d.webp",a,b);
 auto fp=fopen(path,"wb");if(!fp || !size || fwrite(encoded,1,size,fp)!=size) std::abort();fclose(fp);WebPFree(encoded);
}
int main(int argc,char** argv){
 if(argc!=4 || atoi(argv[1])<0 || atoi(argv[2])>512) return 1;
 auto fp=fopen("field.bin","rb");if(!fp || fread(field,1,sizeof field,fp)!=sizeof field) return 1;fclose(fp);
 baseRGB=plane("ref.rgb",3L*rw*rh);hi=plane("scan.rgb",3L*W*H);
 mkdir("fine",0755);atomic<int> index{atoi(argv[1])};
 vector<thread> workers;
 for(int i=0;i<6;i++)workers.emplace_back([&](){
  for(int n=index++;n<atoi(argv[2]);n=index++)tile(n%128,n/128,atof(argv[3]));
 });
 for(auto& t:workers)t.join();
}
