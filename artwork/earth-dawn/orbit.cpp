#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <string>
#include <vector>
#include <dispatch/dispatch.h>
using namespace std;
constexpr float pi=3.14159265358979f;
constexpr float tau=pi*2;
float sat(float x){return clamp(x,0.f,1.f);}
float sq(float x){return x*x;}
float smooth(float a,float b,float x){
    x=sat((x-a)/(b-a));
    return x*x*(3-2*x);
}
struct Color {
    float r=0,g=0,b=0;
    Color operator+(Color y)const{return {r+y.r,g+y.g,b+y.b};}
    Color operator-(Color y)const{return {r-y.r,g-y.g,b-y.b};}
    Color operator*(Color y)const{return {r*y.r,g*y.g,b*y.b};}
    Color operator*(float v)const{return {r*v,g*v,b*v};}
    Color &operator+=(Color x){return *this=*this+x;}
};
float dot(Color a,Color b){return a.r*b.r+a.g*b.g+a.b*b.b;}
Color mix(Color a,Color b,float k){return a+(b-a)*k;}
Color unit(Color a){return a*(1/sqrtf(dot(a,a)));}
struct Image{
    int w,h;
    vector<unsigned char> data;
    void load(string file){
        ifstream f(file,ios::binary);
        string type; int maxval;
        f>>type>>w>>h>>maxval;
        f.get();
        if(type!="P6" || maxval!=255){cerr<<"Texture missing: "<<file<<endl;exit(1);}
        data.resize(size_t(w)*h*3); f.read((char*)data.data(),data.size());
        if(!f) exit(1);
    }
    Color rgb(int i)const{return Color{float(data[i]),float(data[i+1]),float(data[i+2])};}
    Color uv(float u,float v)const{
        float i=(u-floorf(u))*w-0.5f, j=clamp(v*h-0.5f,0.f,float(h-1.01f));
        int x=floorf(i),y=int(j);float dx=i-x,dy=j-y;
        int a=(y*w+(x&(w-1)))*3, b=(y*w+((x+1)&(w-1)))*3;
        return mix(mix(rgb(a),rgb(b),dx),mix(rgb(a+w*3),rgb(b+w*3),dx),dy);
    }
};
Image day,night,cloud,relief,moon;
int width,height;
float radius,cx,cy;
vector<Color> sky;
float randomUnit(unsigned int n){
    n^=n>>16;n*=0x7feb352du;n^=n>>15;n*=0x846ca68bu;n^=n>>16;
    return float(n&0xffffff)/16777216.0f;
}
float noise(float x,float y){
    int i=floorf(x),j=floorf(y);
    float a=smooth(0,1,x-i),b=smooth(0,1,y-j);
    unsigned k=i+98711u*j;
    return (1-b)*((1-a)*randomUnit(k)+a*randomUnit(k+1))+b*((1-a)*randomUnit(k+98711)+a*randomUnit(k+98712));
}
void makeSky(){
    sky.resize(width*height);
    for(int y=0;y<height;y++)for(int x=0;x<width;x++){
        float u=float(x)/width,v=float(y)/height;
        float wisp=noise(u*13,v*6)*.55f+noise(u*36,v*18)*.25f+noise(u*96,v*45)*.2f;
        float band=expf(-sq((v-.5f+(u-.64f)*1.12f+.12f*wisp)/.29f));
        Color c=Color{5.6,9.0,14.5}+Color{1.9,3.6,6.7}*(smooth(.13,.8,u)*(.31f+1.5f*band*wisp));
        c+=Color{1.2,1.3,1.7}*(randomUnit(x+y*width)-.5f);
        sky[y*width+x]=c;
    }
    for(int star=0;star<1750;star++){
        float x=randomUnit(81992+star*13)*width,y=randomUnit(49173+star*17)*height;
        float t=randomUnit(51149+star*11);
        float brightness=(16+125*powf(t,8))*(.27f+.73f*smooth(.22,.78,x/width));
        float size=(.29f+.54f*powf(t,4))*(width/1728.f);
        Color hue=mix({.69,.81,1},{1,.91,.74},randomUnit(2142+star));
        for(int j=max(0,int(y)-4);j<=min(height-1,int(y)+4);j++)for(int i=max(0,int(x)-4);i<=min(width-1,int(x)+4);i++){
            float d=sq(i-x)+sq(j-y);
            sky[j*width+i]+=hue*(brightness*(expf(-d/(1.6f*size*size))+.062f*expf(-d/(10*size*size))));
        }
    }
}
struct Phase {
    float center,solarX,solarY;
    Color sun,halfway,north,east,equator;
    float morning;
    Phase(float t){
        // Screen coordinates: right, up, towards the observer. Fixed orthographic
        // view. Roll is a camera setting, not Earth's obliquity or solar declination.
        constexpr float roll=23.f*pi/180;
        constexpr float latitude=22.f*pi/180;
        constexpr float morningMeridian=18.f*pi/180;
        const float sRoll=sinf(roll), cRoll=cosf(roll);
        const float sLat=sinf(latitude), cLat=cosf(latitude);
        east={cRoll,sRoll,0};
        north={-sRoll*cLat,cRoll*cLat,sLat};
        equator={sRoll*sLat,-cRoll*sLat,cLat};
        // Equinox approximation: the direction to the Sun lies in the
        // equatorial plane and remains inertially fixed for one turn.
        sun=unit(east*cosf(morningMeridian)-equator*sinf(morningMeridian));
        float r=hypotf(sun.r,sun.g);
        solarX=sun.r/r;
        solarY=sun.g/r;
        halfway=unit(sun+Color{0,0,1});
        morning=morningMeridian;
        center=.5f+110.f/360-t;
    }
};
Color planet(float x,float y,float z,const Phase& p){
    Color n={x,y,z};
    float meridian=atan2f(dot(n,p.east),dot(n,p.equator));
    float u=p.center+meridian/tau;
    float sinLat=clamp(dot(n,p.north),-1.f,1.f);
    float v=.5f-asinf(sinLat)/pi;
    float mu=dot(n,p.sun);
    float bright=smooth(-.083f,.125f,mu);
    float nightLevel=1-smooth(-.172f,.023f,mu);
    float footprint=.000185f*(1+.40f*sq(1-z));
    Color alb=day.uv(u,v)*.5f+(day.uv(u+footprint,v)+day.uv(u-footprint,v))*.25f;
    Color terrain=relief.uv(u,v)*(1/255.f);
    float sea=terrain.b*(1-smooth(49,128,alb.r));
    float cloudU=u;
    float cloudH=cloud.uv(cloudU,v).r/255;
    float c=smooth(.009,.93,cloudH);
    float edge=1-z;
    float sunlight=sqrtf(max(0.f,mu));
    float dusk=expf(-abs(mu+.005f)*15);
    float reliefShade=(terrain.r-.502f)*.50f+(terrain.g-.502f)*.33f;
    float landShade=clamp(1+reliefShade*(2.2f-sunlight),.6f,1.35f);
    float spec=sat(dot(n,p.halfway));
    float reflection=(.82f*powf(spec,96)+.22f*powf(spec,19))*sea;
    // Project cloud shadows along the same sunlight in local east/north coordinates.
    float cloudHeight=.00115f/max(.12f,mu);
    float angle=meridian-p.morning;
    float du=cloudHeight*cosf(angle)/(tau*sqrtf(max(.02f,1.f-sinLat*sinLat)));
    float dv=cloudHeight*sinLat*sinf(angle)/pi;
    float shadow=cloud.uv(cloudU+du,v+dv).r/255;
    Color water=Color{5,24,61}+Color{11,39,80}*(sunlight*.49f);
    water+=Color{1,1,1}*((alb.g-59)*.56f);
    Color land=alb*Color{.72,.78,.76}*landShade;
    Color ground=mix(land,water,sea);
    Color dayIllum=mix(Color{1.02,.79,.63},Color{.98,1.01,1.08},smooth(-.048,.18,mu));
    Color surface=ground*dayIllum*((.36f+.88f*sunlight)*bright*(1-.47f*shadow));
    surface+=Color{177,157,106}*(reflection*(1-.48f*c));
    surface+=Color{8,33,68}*(bright*(.20f+edge*.40f));
    Color darkness=Color{4.6,8.5,16.2}+ground*Color{.035,.043,.056};
    surface+=darkness*(1-.88f*bright);
    if(nightLevel>0){
        float cityFootprint=.000215f;
        Color cities=night.uv(u,v)*.5f
                    +(night.uv(u+cityFootprint,v)+night.uv(u-cityFootprint,v))*.25f;
        float heat=sat((cities.r+max(0.f,cities.g-13)*.3f-14)/245);
        float signal=heat*(2.08f-1.02f*heat);
        surface+=Color{255,190,106}*(signal*nightLevel*(1-.44f*c));
        surface+=Color{0,39,54}*(heat*heat*nightLevel);
    }
    float twilight=smooth(-.102,.092,mu);
    Color cloudLight=mix(Color{242,143,72},Color{200,216,234},smooth(.01,.23,mu));
    Color clouds=cloudLight*((.34f+.76f*sunlight)*twilight);
    clouds+=Color{16,25,42}*(1-twilight);
    clouds+=Color{56,26,10}*dusk;
    surface=mix(surface,clouds,c*.91f);
    float haze=edge*edge;
    surface=mix(surface,Color{79,136,224},haze*.48f*smooth(-.14,.4,mu));
    surface+=Color{48,87,141}*(haze*haze*(.045f+.90f*smooth(-.18,.50,mu)));
    // At low solar elevation warm the cloud tops, fading at both poles.
    float nearDawn=expf(-abs(mu-.031f)*12)*sqrtf(max(0.f,1-sinLat*sinLat));
    surface+=Color{214,90,21}*(nearDawn*(.057f+.12f*c+.18f*haze));
    return surface;
}
Color scene(float x,float y,Color background,const Phase& p){
    float d2=x*x+y*y;
    if(d2>4.20f) return background;
    float d=sqrtf(d2);
    float alt=d-1;
    float towards=(x*p.solarX+y*p.solarY)/max(d,.001f);
    float dayRim=smooth(-.32f,.75f,towards);
    float hot=expf(min(0.f,(towards-1)*12.5f));
    float moonX=-.934f;
    float moonY=.827f;
    float mx=(x-moonX)/.062f,my=(y-moonY)/.062f;
    if(mx*mx+my*my<1){
        float mz=sqrtf(1-mx*mx-my*my);
        Color albedo=moon.uv(.5f+atan2f(mx,mz)/tau,.5f-asinf(my)/pi);
        float lit=dot({mx,my,mz},p.sun);
        background=Color{6,9,13}+albedo*Color{1,.945,.83}*(.033f+1.08f*sqrtf(max(0.f,lit)));
    }
    Color col=background;
    if(d2<1){
        float z=sqrtf(1-d2);
        col=planet(x,y,z,p);
    }
    float rimCore=expf(-abs(alt)*258);
    float rimOuter=expf(-abs(alt)*71);
    float rimWide=expf(-abs(alt)*15);
    float airIntensity=(.05f+.81f*dayRim);
    float lightYellow=hot*.8f;
    Color thin=mix(Color{72,150,238},Color{255,225,164},lightYellow);
    col+=thin*((.88f*rimCore+.22f*rimOuter)*airIntensity);
    if(alt>0){
        col+=Color{28,73,152}*((.6f*rimOuter+.205f*rimWide+.065f*expf(-alt*4))*airIntensity);
    }
    // The Sun is outside the frame. Only atmospheric scattering is visible
    // at the sunward limb, with a broader halo on the space-facing side.
    float halo=hot*(.99f*rimOuter+.52f*rimWide+.105f*expf(-abs(alt)*5));
    col+=Color{222,112,39}*(halo*(.32f+.68f*smooth(-.045f,.009f,alt)));
    if(d>1.61f) return mix(col,background,smooth(1.61f,2.04f,d));
    return col;
}
unsigned char encode(float c,float dith){
    if(c>194)c=194+61*(1-expf((194-c)/61));
    return (unsigned char)clamp(c+dith+.5f,0.f,255.f);
}
// Check the model actually used by the renderer. No texture files are needed.
int checkGeometry() {
    constexpr int frames=720;
    float maxDeclination=0;
    int dayCount=0, dawn=-1, sunset=-1;
    const Phase first(0);
    for(int i=0; i<frames; ++i) {
        Phase p(float(i)/frames);
        float dec=asinf(dot(p.sun,p.north))*180/pi;
        maxDeclination=max(maxDeclination,abs(dec));
        if(abs(dot(p.sun,p.sun)-1)>1e-6f || abs(dec)>1e-4f ||
           abs(dot(p.sun,first.sun)-1)>1e-6f ||
           abs(p.center-first.center+float(i)/frames)>1e-6f) return 1;
        // Local solar elevation at 120 E, including latitudes close to both poles.
        float lambda=(.5f+120.f/360-p.center)*tau;
        float equatorialMu=dot(p.sun,p.equator*cosf(lambda)+p.east*sinf(lambda));
        for(float degrees : {-89.f,-45.f,0.f,30.f,45.f,89.f}) {
            float phi=degrees*pi/180;
            Color n=(p.equator*cosf(lambda)+p.east*sinf(lambda))*cosf(phi)+p.north*sinf(phi);
            if(abs(dot(n,p.sun)-cosf(phi)*equatorialMu)>1e-6f) return 1;
        }
        if(equatorialMu>1e-5f) ++dayCount;
        if(abs(equatorialMu)<1e-5f) {
            if(cosf(lambda-p.morning)>0) dawn=i;
            else sunset=i;
        }
    }
    cout << frames << " frames; max absolute declination " << maxDeclination
         << " deg; 120E sunrise and sunset frames " << dawn << ", " << sunset
         << "; daylight arc " << (sunset-dawn)*360.f/frames << " degrees\n";
    // Endpoints with the Sun on the horizon are not counted as either day or night.
    return (dawn==16 && sunset==376 && dayCount==359) ? 0 : 1;
}
int main(int argc,char**argv){
    if(argc==2 && string(argv[1])=="--check") return checkGeometry();
    if(argc<6){cerr<<"width height frame-count start-frame frames-to-render"<<endl;return 1;}
    width=atoi(argv[1]);height=atoi(argv[2]);
    int frameCount=atoi(argv[3]), start=atoi(argv[4]),frames=atoi(argv[5]);
    radius=.445f*height;cx=.738f*width;cy=.554f*height;
    day.load("day.ppm");night.load("night-soft.ppm");cloud.load("cloud.ppm");moon.load("moon.ppm");relief.load("relief.ppm");
    makeSky();
    vector<unsigned char> buf(width*height*3);
    auto pix=buf.data();
    auto q=dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0);
    for(int f=start;f<start+frames;f++){
        Phase phase(float(f)/frameCount);
        dispatch_apply(height,q, ^(size_t row){
            int j=int(row);
            float y=(cy-j-.5f)/radius;
            for(int i=0;i<width;i++){
                float x=(i+.5f-cx)/radius;
                int k=j*width+i;
                Color c=scene(x,y,sky[k],phase);
                float dith=randomUnit(k+5013)-.5f;
                pix[3*k]=encode(c.r,dith);
                pix[3*k+1]=encode(c.g,dith);
                pix[3*k+2]=encode(c.b,dith);
            }
        });
        if(fwrite(pix,1,buf.size(),stdout)!=buf.size())return 1;
        if((f-start)%60==0)fprintf(stderr,"Rendered %d / %d\n",f-start+1,frames);
    }
}
