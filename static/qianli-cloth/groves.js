import {riverMask} from './water.js?v=4';
import {protect} from './shelters.js?v=4';

// Only wave phase is accelerated. Wind and rain still sample the scene clock.
const WAVE_SPEED = 1.35;

// Vegetation in the 16384 × 656 reference. From the opening across the river
// to the inscriptions at the end: [crown x, crown y, radius, root y, root dx].
// Bands of little trees share a support; the wind still travels through them.
const banks = [
  // The hillside by the opening titles and the two inlets.
  [16078,530,13,560],[16063,517,12,566],[16044,511,17,575],
  [16014,524,16,571],[15991,551,13,586],[15975,549,14,595],
  [15957,558,14,600,5],[15919,562,16,596,-4],
  [15207,484,12,509,5],
  [15183,484,9,520,9],[15158,494,12,515,6],[15079,523,14,549],
  [14947,570,19,587],[14925,568,15,596],[14904,574,13,602],
  [14879,571,14,595,5],[14851,560,16,582,3],[14832,563,11,579,4],
  [14785,559,12,594,-9],[14762,538,11,579],[14737,574,16,593],
  [14715,539,20,565],[14620,547,13,579,-3],[14608,550,10,586],
  [14567,529,9,563],[14542,531,16,577,-4],[14517,535,12,573,7],
  [14463,529,10,575,-8],[14453,522,13,577],[14437,523,10,570,3],
  [14423,536,10,565],[14486,430,14,462,-3],[14466,447,12,490],
  [14453,453,12,477],[14434,424,17,460,-8],[14417,433,15,459],
  [14389,420,15,459],[14306,514,12,553,-7],[14289,478,20,552,-10],
  [14284,501,14,557],[14263,486,16,563,9],[14246,494,14,556,10],
  [14185,477,18,554,-6],[14176,498,14,568,9],[14156,509,11,561],
  [14129,475,22,567,12],[14117,514,17,566,20],
  [13176,521,9,535],[13150,511,11,531],[13123,520,19,537],
  // Waterfalls, the wooded slope, and both banks of the long bridge.
  [13077,464,15,481],[13064,484,9,500],[13015,472,10,493],
  [12990,466,16,487],[12969,458,13,479],[12952,479,14,497],
  [12923,478,17,500,6],[12899,473,16,493,6],[12677,525,14,546,-6],
  [12654,504,15,527],[12635,512,17,539],[12613,513,15,534],
  [12596,526,10,541,7],[12544,500,19,521],[12512,491,23,519],
  [12480,484,17,514],[12448,480,20,500],[12421,473,12,494],
  [12371,508,25,520],[12321,443,13,459],[12258,451,15,466],
  [12213,486,10,500],[12201,477,12,508],[12160,472,14,492],
  [12137,482,11,501],[12099,484,9,512],[12087,482,15,520,3],
  [12046,520,10,560,-4],[12016,520,13,542],[11971,505,13,535],
  [11690,529,10,552,-3],[11673,511,14,556,-4],[11651,526,12,554],
  [11637,516,13,550,9],[11526,533,7,544],[11486,501,12,527],
  // Central peaks, reed beds and the broad lake.
  [11325,477,16,502],[11306,481,10,501],[11254,477,15,500],
  [11236,489,12,517],[11192,481,12,505],[11170,490,15,516],
  [10969,390,10,410],[10882,575,12,610],[10868,580,13,606],
  [10850,586,13,614],[10817,585,13,617],[10730,597,11,623],
  [10709,588,11,619],[10688,589,12,615],[10659,611,15,644],
  [10637,602,15,633],[10613,600,14,631],[10583,596,16,622],
  [10560,590,11,619],[10537,486,9,500],[10117,506,9,521],
  [10108,493,9,525],[10052,511,15,535],[10026,511,15,539],
  [10006,503,13,525],[9981,496,17,520],[9960,492,14,519],
  [9915,491,15,507],[9898,489,15,501],[9871,482,16,504],
  [9844,513,12,533],[9796,506,15,549],[9761,518,18,556,3],
  [9701,533,18,580,15],[9684,531,13,576,9],
  [9667,524,15,569,12],[9613,532,19,571],[9596,516,13,574,5],
  [9575,536,16,585,5],[9548,534,13,576,4],[9449,412,10,421],
  [8391,530,12,555,-8],[8367,524,16,561],[8349,526,18,564],
  [8330,526,14,555],[8311,523,15,565],[8295,512,14,547],
  // Valleys on either side of the mountain path.
  [8015,552,13,570],[7992,544,12,577],[7950,552,14,572],
  [7870,578,15,598],[7846,565,13,587],[7821,565,11,586],
  [7780,554,14,581],[7733,570,16,596],[7685,509,10,538],
  [7661,509,14,564],[7640,516,15,566,4],[7599,514,14,566],
  [7571,519,14,561],[7544,521,10,558],[7513,508,12,552],
  [7474,528,15,564],[7454,546,9,595],[7437,522,13,578],
  [7427,534,13,579],[7402,524,11,562],[7380,531,11,567],
  [7354,515,11,547],[7264,566,15,586],[7223,580,10,595],
  [6936,549,12,577],[6911,538,13,586],[6891,536,14,582],
  [6771,526,12,552],[6741,519,15,546],[6714,515,14,552],
  [6688,500,10,521],[6653,480,17,495],[6553,455,12,484],
  [6522,479,13,499],[6470,535,14,561],[6453,534,13,561],
  [6416,610,12,639],[6379,614,11,646],[6358,614,14,643],
  [6334,604,13,642],[6321,588,18,625],[6291,591,16,617],
  [6270,599,15,628],[6241,604,14,631],[6216,614,10,636],
  [6150,626,13,648],[5970,587,20,604],[5898,562,13,588],
  [5878,571,14,594],[5852,568,12,584],[5812,568,13,590],
  [5774,515,11,526,7],[5771,542,12,553],[5732,542,13,568],
  [5699,542,15,574],[5679,553,14,579],[5654,554,14,578],
  [5484,546,9,558],[5462,592,15,625],[5433,601,13,636],
  [5413,596,15,636],[5383,612,13,636],[5354,607,14,635],
  [5292,604,16,625],[5260,601,17,629],[5242,616,10,630],
  [5215,610,16,627],[5177,604,16,639],[5152,608,15,631],
  // Fishing villages, ferry and the last footbridge before the colophon.
  [5134,617,14,632],[5008,552,10,563],
  [4973,554,16,572],[4958,538,10,561],
  [4933,592,14,615],[4918,517,16,537],[4903,568,14,594],
  [4878,566,16,594],[4847,569,11,586],[4829,467,15,480],
  [4710,517,10,529],[4693,511,12,535],[4660,519,16,535],
  [4631,521,12,535],[4609,517,14,530],[4511,493,9,517],
  [4725,487,13,500],[4642,484,14,498],[4483,481,12,498],[4448,485,9,497],
  [4400,494,15,520],[3990,464,13,474],[3959,461,12,477],
  [3756,456,18,470],[3671,501,17,525,-9],[3642,496,16,521],
  [3611,502,16,522],[3555,479,17,493],[3432,473,19,484],
  [3124,504,14,517],[3076,511,11,527,9],[2611,578,14,598,-10],[2564,566,19,625,-17],
  [2532,571,21,624],[2512,562,15,624,10],[2477,580,14,631,-1],
  [2448,561,16,610],[2417,549,18,603,2],[2395,573,12,598],
  [2379,559,16,604],[2355,557,12,614,4],[2321,570,14,618,10],
  [2223,577,10,598],[2193,564,12,576],[2101,552,14,569,-9],[2048,535,16,546],
  [2021,527,11,539],[1964,540,15,551],[1938,543,15,555],
  [1835,564,16,594],[1817,576,16,596],[1787,548,19,596,9],
  [1724,581,12,608],[1692,550,13,579],[1641,577,12,614],
  [1615,594,16,620],[1580,586,10,619],[1442,463,13,478],
  [1367,452,14,472],[1334,457,14,468],[1160,512,11,525],
  [1114,537,11,564],[1100,530,13,570],[1074,523,13,568],
  [970,542,10,566],[947,540,14,571],[923,548,10,572],
  [895,564,11,576],[871,560,10,575],[829,546,14,567],[787,515,14,532]
];

const pines = [
  [15877,453,15,514],[15841,449,19,518],[15827,489,12,534],
  [15448,510,20,578,-5],[15423,480,21,575,-6],[15405,502,19,571],
  [15361,488,15,578,-1],[15352,466,12,579],[15107,567,11,585],
  [14810,486,16,510],[14786,497,10,511],[14494,442,14,454],
  [14389,433,15,461],[14376,432,10,445],[14075,550,18,564],
  [12309,465,13,480],[11604,483,15,498],[11374,410,10,418],
  [10068,474,13,486],[9778,559,11,580,-14],[8965,455,8,469],
  [7700,486,10,501],[7629,475,12,493],[7562,483,13,494],
  [7395,521,12,566,-6],[7318,557,10,572],[6408,615,13,634],
  [5256,593,14,624],[4659,615,19,638,-5],[4634,607,15,635],
  [4608,611,12,635],[4586,602,12,632],[4560,596,18,637,7],
  [3487,474,13,482],[2604,582,16,601,-10],[2428,558,10,596],
  [1696,557,15,580],[1464,467,10,486],[1410,469,8,480],[1070,543,11,567]
];

// Hanging boughs have a second degree of freedom towards the ends.
const willows = [
  [13290,483,12,500],[12043,530,12,563],[12032,536,9,558],
  [11994,523,16,551],[11984,528,11,548],[11950,510,17,540,8],
  [11679,525,13,555],[11654,531,8,552],[10440,530,27,551],
  [10034,514,19,534],[9952,508,13,523],[9901,546,10,558],
  [9809,522,14,551],[9737,524,15,559],[9641,535,14,564],
  [9603,532,12,572],[9523,549,22,580,11],[8399,517,17,562],
  [7541,482,14,507],[5743,550,13,570],
  [4511,500,10,518],[4112,434,19,450],[1661,589,14,610]
];

// Small/distant trees on ridges have short stiff branches.
const ridges = [
  [16069,374,26,392],[16026,403,20,416],[16022,461,13,473],
  [15738,438,25,451],[15669,483,24,499],[15630,466,18,482],
  [15558,444,25,454],[15383,323,38,333],[15305,438,25,448],
  [15204,441,23,458],[15179,439,13,454],[15021,431,20,442],
  [14950,466,20,477],[14921,468,17,487],[14751,420,13,433],
  [14636,445,16,451],[14552,465,19,477],[13422,440,28,451],
  [13387,447,22,459],[13328,433,29,444],[13285,427,33,438],
  [13241,455,30,467],[13169,462,22,473],[13129,461,24,475],
  [13080,350,11,357],[12924,341,18,354],[12779,389,25,398],
  [12720,405,21,412],[12421,406,21,416],[12360,433,31,445],
  [12207,429,26,439],[12142,412,24,421],[12105,482,16,500],
  [12000,418,17,431],[11937,431,25,440],[11857,424,12,434],
  [11529,485,13,494],[11475,386,18,394],[11357,459,24,468],
  [10829,425,15,432],[10763,453,26,469],[10657,517,25,526],
  [10214,377,24,388],[10042,363,28,372],[9933,456,30,469],
  [9783,455,21,472],[9740,457,20,474],[9703,462,21,474],
  [9620,434,18,448],[9587,427,24,444],[9554,444,19,455],
  [9470,412,17,419],[9489,415,9,423],[9117,461,11,475],[9083,471,13,481],
  [8964,473,15,483],[8917,473,15,482],[8873,473,11,484],
  [8781,382,24,394],[8691,331,24,345],[8222,450,17,460],
  [8171,456,18,468],[7990,454,14,466],[7959,453,16,466],
  [7634,468,13,488],[7596,468,22,487],[7532,445,15,452],[7294,563,17,578],[7126,349,19,358],
  [7016,432,21,442],[6985,525,20,540],[6787,409,25,420],
  [6672,485,19,500],[6346,347,19,356],[6255,500,18,509],
  [6173,499,13,513],[6075,516,12,532],[5890,335,23,345],
  [5795,290,26,298],[5744,557,21,568],[5423,540,20,553],
  [5373,537,24,552],[5219,530,9,546],[5157,477,19,490],
  [5087,432,19,439],[4930,516,15,528],[4742,488,18,498],
  [4628,487,20,503],[4560,493,17,504],[4461,415,26,424],
  [4395,414,28,423],[4235,440,23,451],[4179,438,26,453],
  [4138,437,19,452],[3874,437,18,444],[3831,458,20,470],
  [3728,458,16,470],[3652,462,19,473],[3390,474,21,485],
  [3454,447,20,454],[3774,363,17,371],[3813,413,19,420],
  [3175,450,21,458],[3155,456,25,469],[3047,479,12,486],[2921,462,9,469],
  [2848,467,10,478],[2125,577,16,586],[1955,543,12,556],
  [1643,588,14,609],[1384,459,9,472],[1302,449,18,460],
  [1209,529,13,539],[1145,520,12,534],[960,470,11,481],
  [812,483,16,490]
];

const ramp = value => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

// Pack the two halves one above the other at 2 art px/texel. The river
// crosses the join at 8192, so neither side has vegetation near its edge.
// Each channel is an independent flex weight. They overlap by maximum,
// so several adjacent crowns won't pull the same trunk multiple times.
function flexField() {
  const field = new Uint8Array(4096 * 384 * 4);
  const stamp = ([x, y, r, base, dx = 0], stiffness, pendulous) => {
    const h = base - y;
    const flex = Math.min(1, Math.pow(h / 88, .85) / stiffness);
    const cap = Math.min(26, 5 + h * .39);
    // Taller trunks bend farther. Give the inverse displacement room to
    // return to zero at either side without folding back on itself.
    const spread = 1.44 * Math.max(r, h * .22);
    for (let v = Math.floor((y - cap) * .5); 2 * v + 1 < base - 1; ++v) {
      const d = 2 * v + 1 - y;
      const t = Math.max(0, d / (h - 1));
      const lift = Math.min(0, d / cap);
      const center = x + dx * t;
      const width = spread * (1 - .54 * ramp(t));
      const crown = 1 - ramp((t - .1) / .6);
      const bend = 1 - ramp(t);
      const swing = pendulous ? ramp((t + .16) / .65) * (1 - ramp((t - .55) / .45)) : 0;
      const row = v - 136 + (x < 8192 ? 0 : 192);
      for (let u = Math.floor((center - width) * .5); 2 * u + 1 < center + width; ++u) {
        const side = (2 * u + 1 - center) / width;
        const support = 1 - ramp((side * side + lift * lift - .38) / .62);
        if (!support) continue;
        const strength = support * flex * 255;
        const i = 4 * (row * 4096 + (u & 4095));
        field[i] = Math.max(field[i], Math.round(strength * bend));         // stem
        field[i+1] = Math.max(field[i+1], Math.round(strength * crown));    // crown
        field[i+2] = Math.max(field[i+2], Math.round(strength * swing));    // hanging ends
        field[i+3] = Math.max(field[i+3], Math.round(strength * crown * (.3 + Math.abs(side)))); // tips
      }
    }
  };
  for (const tree of banks) stamp(tree, 1, false);
  for (const tree of pines) stamp(tree, 1.45, false);
  for (const tree of willows) stamp(tree, .73, true);
  for (const tree of ridges) stamp(tree, 1.85, false);
  // Hard architectural edges behind overlapping branches, with a soft
  // falloff on the tree side to avoid tearing fine brush strokes.
  const shelter = (x0, y0, x1, y1, feather = 14) => {
    for (let y = y0 - feather; y <= y1 + feather; y += 2) {
      for (let x = x0 - feather; x <= x1 + feather; x += 2) {
        const falloff = ramp(Math.max(x0-x, x-x1, y0-y, y-y1) / feather);
        const i = 4 * ((Math.floor(y/2) - 136 + (x < 8192 ? 0 : 192)) * 4096 + (Math.floor(x/2) & 4095));
        for (let c = 0; c < 4; c++) field[i+c] = Math.round(field[i+c] * falloff);
      }
    }
  };
  shelter(14189, 518, 14239, 540);
  shelter(14466, 540, 14509, 589);
  shelter(11619, 550, 11713, 576);
  shelter(11936, 548, 11989, 569);
  shelter(11529, 489, 11602, 513);
  shelter(15308, 456, 15346, 493);
  shelter(14733, 557, 14755, 566);
  for (const [x, , , y, dx = 0] of [...banks, ...pines, ...willows, ...ridges]) {
    shelter(x+dx-2, y-2, x+dx+2, y+2, 6);
  }
  protect(field);
  return field;
}

// Paper, ink and the bending weights are separate. The only texture
// sampled at a moving coordinate is the detached ink.
const fieldShader = /* glsl */ `
uniform sampler2D groveMap, riverMap;
// Each mask packs the right half of the painting under the left.
vec2 fieldUV(vec2 p) {
  return vec2(fract(p.x/8192.), .5*step(8192.,p.x)+clamp((p.y-272.)/768.,.002,.498));
}
vec4 flexAt(vec2 p) {
  if (p.y<272. || p.x<768. || p.x>16108.) return vec4(0.);
  return texture2D(groveMap,fieldUV(p));
}
vec4 zone(vec2 p) {
  if (p.y<272. || p.x<768. || p.x>16108.) return vec4(0.);
  return texture2D(riverMap,fieldUV(p));
}
`;

// Extract two textures at the scan's resolution. The first is the still
// painting with a local wash under each stroke. The second has just the
// branches and leaves, premultiplied to keep their thin edges continuous.
// Store ripple strength in the still layer’s spare alpha channel.
const isolate = /* glsl */ `
${fieldShader}
uniform sampler2D paper;
uniform vec4 paperBounds;
varying vec2 coord;
layout(location=0) out vec4 base;
layout(location=1) out vec4 brush;
float value(vec3 c) {return dot(c,vec3(.28,.61,.11));}
vec3 tap(vec2 delta) {return texture2D(paper,coord+delta/paperBounds.zw).rgb;}
// Opposite samples across a stroke agree on the paper under it. Prefer
// pairs with two light ends to avoid pulling in a dark adjacent branch.
void across(vec2 d, inout vec3 wash, inout float weight) {
  vec3 a=tap(d), b=tap(-d);
  float w=pow(max(.1,min(value(a),value(b))),6.);
  wash+=(a+b)*(.5*w);
  weight+=w;
}
// Sample across the thin brush line, retaining like-oriented neighbours.
// Subtract only ink with evidence on both sides. The vertical folds of the
// scroll and the mineral wash never enter the animated height channel.
float thin(vec2 uv) {
  float centre=value(tap(uv));
  float upper=value(tap(uv+vec2(0.,-.61)));
  float lower=value(tap(uv+vec2(0., .61)));
  return mix(.5*(upper+lower),min(upper,lower),.30)-centre;
}
float isolateRipple(vec3 c) {
  float line=thin(vec2(0.));
  float center=.5*(thin(vec2(-.44,0.))+thin(vec2(.44,0.)));
  float up=.5*(thin(vec2(-.44,-.14))+thin(vec2(.44,.14)));
  float down=.5*(thin(vec2(-.44,.14))+thin(vec2(.44,-.14)));
  float along=max(center,max(up,down));
  float response=.62*line+.38*along;
  float visible=smoothstep(.008,.032,response)*smoothstep(-.005,.021,along);
  visible*=smoothstep(.13,.24,value(c))*(1.-smoothstep(.46,.60,value(c)));
  return min(.145,max(0.,response-.003)*.96)*visible;
}
void main() {
  vec2 p=paperBounds.xy+coord*paperBounds.zw;
  vec4 m=flexAt(p);
  vec3 c=tap(vec2(0.));
  vec4 area=zone(p);
  base=vec4(c,0.);
  brush=vec4(0.);
  if(area.r+area.g>.001) {
    base.a=isolateRipple(c)/.16;
    return;
  }
  if(m.r+m.b+area.b+area.a<.002 || value(c)>.61) return;
  vec3 h=.5*(tap(vec2(.43,0))+tap(vec2(-.43,0)));
  vec3 v=.5*(tap(vec2(0,.43))+tap(vec2(0,-.43)));
  vec3 stroke=.34*h+.36*v+.30*c;
  float light=value(stroke);
  // A silk fibre usually continues horizontally and a painted branch
  // stays dark over a wider area. Keep the blue mineral wash anchored.
  if(stroke.b>stroke.g+.01 && light>.19) return;
  float core=min(light,min(value(h),value(v)));
  float black=1.-smoothstep(.19,.296,core);
  float green=stroke.g-max(stroke.r,stroke.b);
  float leaf=smoothstep(.044,.089,green)*smoothstep(.006,.045,m.b);
  float herb=smoothstep(.002,.027,area.a)*smoothstep(.022,.065,green);
  float twig=smoothstep(.002,.024,area.b)*(1.-smoothstep(.30,.38,light));
  if(black+leaf+herb+twig+area.a==0.) return;
  vec3 wash=vec3(0.);
  float weight=0.;
  across(vec2(1.7,.2),wash,weight);
  across(vec2(.34,1.8),wash,weight);
  across(vec2(2.5,1.9),wash,weight);
  across(vec2(2.2,-2.),wash,weight);
  across(vec2(3.6,0),wash,weight);
  across(vec2(.62,4.1),wash,weight);
  across(vec2(5.1,-1.4),wash,weight);
  across(vec2(4.3,3.9),wash,weight);
  wash/=weight;
  float line=value(.5*(tap(vec2(2.1,0))+tap(vec2(-2.1,0))));
  float evidence=max(.29-light,mix(value(wash),line,.35)-core);
  float dark=black*smoothstep(.032,.089,evidence);
  float horizontal=smoothstep(.015,.056,value(v-h))*(1.-smoothstep(.01,.055,line-core));
  dark*=1.-horizontal*smoothstep(.18,.25,core);
  dark*=1.-smoothstep(.265,.301,light);
  leaf*=smoothstep(.025,.06,length(stroke-wash));
  float grass=0.;
  if(area.b+area.a>.001) {
    // Grasses and reeds rise through water hatching. Sample horizontally
    // across a stem so a continuous horizontal ripple is rejected.
    vec3 side=.25*(tap(vec2(-.77,0.))+tap(vec2(.77,0.))+
                   tap(vec2(-1.6,0.))+tap(vec2(1.6,0.)));
    float vertical=value(side-mix(c,v,.37));
    float lightStem=smoothstep(.037,.098,-vertical)*smoothstep(.003,.035,area.a);
    float thinStem=twig*smoothstep(.015,.062,vertical);
    float tip=max(lightStem,herb*smoothstep(.024,.063,length(side-stroke)));
    grass=max(thinStem,tip);
    wash=mix(wash,side, .75*smoothstep(.003,.029,area.a+area.b));
  }
  float matte=max(grass,max(dark,leaf)*smoothstep(.003,.033,m.r+m.b));
  if(matte<.012) return;
  // Let the fine texture show through thin ink. Opaque strokes cover it
  // completely, including the fibres newly crossed by a moving branch.
  vec3 ground=mix(c,wash,matte);
  vec3 coverage=1.-c/max(ground,vec3(.001));
  float alpha=clamp(max(matte*.90,max(coverage.r,max(coverage.g,coverage.b))),0.,1.);
  base=vec4(ground,0.);
  brush=vec4(max(vec3(0.),c-ground*(1.-alpha)),alpha);
}
`;

const glsl = /* glsl */ `
${fieldShader}
uniform sampler2D background, canopy, response;
uniform float windOrigin, waveTime;
uniform vec4 shower;
float waveInk(vec2 uv) { return texture2D(background,uv).a*.16; }
vec3 river(vec2 p,vec2 uv,vec2 size,vec3 paperTone,vec2 water,vec4 force) {
  float depth=max(water.x,water.y);
  float flow=water.x>water.y?1.:-1.;
  float wind=force.x/2.7;
  float radius=length((p-shower.xy)*vec2(1.,.68))/max(shower.z,1.);
  float wet=shower.w*smoothstep(0.,1.,(1.-radius)*1.78);
  // Long wave, short cross chop and a longer envelope. Spatial phase is
  // locked to the art — a pan or zoom never restarts the water.
  vec2 s=vec2(p.x*flow,p.y);
  float group=.67+.24*cos(dot(s,vec2(.043,.074))-.81*waveTime)+.09*wind*flow;
  float a=dot(s,vec2(.185,.27))-1.78*waveTime+.52*sin(s.y*.125);
  float b=dot(s,vec2(.286,-.423))-2.26*waveTime+.42*cos(s.x*.102);
  float c=dot(s,vec2(.072,.118))-1.09*waveTime;
  float energy=depth*(.94+.31*abs(wind)+.24*wet);
  float height=group*sin(a)+.34*sin(b)+.44*sin(c);
  float slope=group*cos(a)+.43*cos(b)+.21*cos(c);
  // Offshore, water particles trace small ellipses under each passing crest.
  vec2 drift=vec2(flow*.48*slope,.275*height)*energy;
  float ink=waveInk(uv-drift/size);
  float rest=waveInk(uv);
  float light=energy*(.27*slope-.17*height);
  float edge=waveInk(uv-(drift+vec2(0.,.38))/size);
  return paperTone+vec3(.95,1.,.90)*(rest-ink*(1.+light)+edge*.15*light);
}
vec3 groveColor(sampler2D paperTex, vec4 bounds, vec2 p) {
  vec2 uv=(p-bounds.xy)/bounds.zw;
  vec3 original=texture2D(paperTex,uv).rgb;
  vec4 m=flexAt(p);
  vec4 area=zone(p);
  if(m.r+m.b+dot(area,vec4(1.))<.002) return original;
  float col=clamp((p.x-windOrigin)/8.,0.,254.999);
  vec4 force=mix(texelFetch(response,ivec2(int(col),0),0),
                 texelFetch(response,ivec2(int(col)+1,0),0),fract(col));
  if(area.r+area.g>.001) return river(p,uv,bounds.zw,original,area.rg,force);
  float dx=dot(m,force);
  float grass=max(area.a,area.b);
  if(grass>0.) {
    float stem=grass*(.57*force.x+.75*force.y+.7*force.w);
    dx=mix(dx,stem,smoothstep(.0,.07,grass));
  }
  vec2 offset=vec2(dx,.018*dx*dx);
  vec3 ground=texture2D(background,uv).rgb;
  vec4 moving=texture2D(canopy,uv-offset/bounds.zw);
  return ground*(1.-moving.a)+moving.rgb;
}
`;

// A branch has inertia. Integrate the same wind history for every tree in
// the row, with a longer delay for the trailing tips of hanging willows.
// All four weights are non-negative, including through a lull.
function responseAt(view,x,table,i) {
  const {wind,t}=view;
  const a=wind(x,500), b=wind(x,500,t-.14);
  const c=wind(x,500,t-.32), d=wind(x,500,t-.53);
  table[i]   = 2.7*(a*.16+b*.48+c*.27+d*.09);
  table[i+1] = .38*(a*.42+b*.58);
  table[i+2] = 1.6*(b*.13+c*.52+d*.35);
  table[i+3] = .18*a;
}

export function createGroves(THREE,renderer) {
  // On WebGL 1 retain the still painting and the canvas actors.
  if(!renderer.capabilities.isWebGL2) return {
    uniforms:{},prepare(){},
    glsl:`vec3 groveColor(sampler2D tex,vec4 b,vec2 p) {
      return texture2D(tex,(p-b.xy)/b.zw).rgb;
    }`
  };
  const riverMap=riverMask(THREE);
  const field=flexField();
  const map=new THREE.DataTexture(field,4096,384,THREE.RGBAFormat);
  map.minFilter=map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const layer=new THREE.WebGLMultipleRenderTargets(1,1,2,{depthBuffer:false,stencilBuffer:false});
  const lens=new THREE.Camera(), pass=new THREE.Scene();
  const extract=new THREE.ShaderMaterial({
    uniforms:{groveMap:{value:map},riverMap:{value:riverMap},paper:{value:null},paperBounds:{value:null}},
    vertexShader:`varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    glslVersion:THREE.GLSL3,fragmentShader:isolate,blending:THREE.NoBlending,depthTest:false,depthWrite:false
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),extract);
  quad.frustumCulled=false;
  pass.add(quad);
  // A view spans at most 1870 source pixels. Grid points stay locked to
  // the painting as the visitor pans or zooms.
  const table=new Float32Array(256*4);
  const response=new THREE.DataTexture(table,256,1,THREE.RGBAFormat,THREE.FloatType);
  const uniforms={
    waveTime:{value:0}, shower:{value:new THREE.Vector4()},
    riverMap:{value:riverMap}, groveMap:{value:map},
    background:{value:layer.texture[0]}, canopy:{value:layer.texture[1]},
    response:{value:response}, windOrigin:{value:0}
  };

  // Match both bilinear samplers for birds that rest on a moving twig.
  function branchAt(x,y) {
    const u=(x%8192)*.5-.5, v=(x<8192?0:192)+(y-272)*.5-.5;
    const col=(x-uniforms.windOrigin.value)/8;
    if(col<0 || col>=255 || y<273 || y>655) return {dx:0,dy:0};
    const i=(Math.floor(v)*4096+Math.floor(u))*4;
    const fx=u%1,fy=v%1;
    let dx=0;
    for(let k=0;k<4;k++) {
      const j=i+k, f=4*Math.floor(col)+k;
      const weight=((1-fx)*field[j]+fx*field[j+4])*(1-fy)
                  +((1-fx)*field[j+16384]+fx*field[j+16388])*fy;
      dx+=weight/255*(table[f]+(table[f+4]-table[f])*(col%1));
    }
    return {dx,dy:.018*dx*dx};
  }

  function prepare(view,scan,refresh) {
    if(refresh) {
      const {width,height}=scan.paper.value.image;
      layer.setSize(width,height);
      extract.uniforms.paper.value=scan.paper.value;
      extract.uniforms.paperBounds.value=scan.paperBounds.value;
      renderer.setRenderTarget(layer);
      renderer.render(pass,lens);
      renderer.setRenderTarget(null);
    }
    const x0=8*Math.floor(view.x/8)-16;
    uniforms.windOrigin.value=x0;
    for(let i=0;i<256;i++) responseAt(view,x0+8*i,table,i*4);
    uniforms.waveTime.value=view.t*WAVE_SPEED;
    uniforms.shower.value.set(view.cloudX,view.valley[1],view.valley[2],view.wet);
    response.needsUpdate=true;
    view.branchAt=branchAt;
  }
  return {uniforms,glsl,prepare};
}
