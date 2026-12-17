// The passing cloud and its clearing are in the same coordinates as the rain.
// Work on light reaching the silk, without moving any of its painted geometry.
export const daylight=/* glsl */`
uniform vec2 skyTime;
vec3 illumination(vec2 p,vec3 ink) {
  // Exclude mount, seals, tail papers and the poem above the opening village.
  if(p.x<870. || p.x>15940. || p.y<98.) return ink;
  float mask=smoothstep(870.,1190.,p.x)*(1.-smoothstep(15500.,15940.,p.x))
    *smoothstep(98.,290.,p.y)*(1.-smoothstep(14800.,15110.,p.x)*(1.-smoothstep(210.,310.,p.y)));
  float t=skyTime.x;
  vec2 valley=(p-shower.xy)/max(shower.z,1.);
  float reach=1.-smoothstep(.36,1.38,length(valley*vec2(1.,.82)));
  // One broad shadow crosses the slope, with a softer reflected component.
  // No moving highlights on dark roof lines or on densely inked recesses.
  float x=p.x*.009+t*.127;
  float y=p.y*.017;
  float edge=x+.59*sin(y*.69+x*.28)+.14*sin(1.87*y-.52*x);
  float deck=.64*sin(edge)+.31*sin(.56*edge+.71*y)+.13*cos(1.82*edge-y*.68);
  float sun=smoothstep(-.75,.73,deck)-.5;
  float reflectance=smoothstep(.161,.464,dot(ink,vec3(.25,.6,.15)));
  float light=sun*.042;
  if(reach>.0 && (shower.w>.0 || abs(skyTime.y)<23.)) {
    vec2 waterMask=zone(p).rg;
    float water=smoothstep(.015,.48,max(waterMask.x,waterMask.y));
    // The break reaches the water before it crosses the lower foothills.
    float pass=skyTime.y + 4.6*valley.x -1.5*valley.y + .77*deck;
    float arrival=pass+water*4.6;
    float openSky=smoothstep(-1.6,5.,arrival);
    float clearing=openSky*(1.-smoothstep(5.8,15.,arrival));
    float shadow=(1.-openSky)*max(shower.w,smoothstep(-10.,-3.,skyTime.y));
    float returnToSun=clearing*(.058+.052*water);
    light+=reach*(returnToSun-.105*shadow);
  }
  // Warm the lit paper slightly. A passing cloud only filters the warm light.
  return ink*(1.+mask*(.19+.81*reflectance)*light*vec3(1.13,1.,.78));
}
`;
