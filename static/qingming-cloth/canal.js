// Cutouts and joints registered to painting.jpg, including the hands of the
// eight scullers and the lip of the bucket. No displacement of the canvas.
import {ripples} from './canal-water.js?v=1';

export const canalSpots=[
  {name:'篷船靠岸',x:11790,y:523,z:3.15},
  {name:'船舱内外',x:9935,y:305,z:4.65},
  {name:'合力摇橹',x:9593,y:421,z:3.1},
  {name:'橹尾回澜',x:9723,y:464,z:6.25},
  {name:'探身泼水',x:9646,y:696,z:6.5},
  {name:'桥下急流',x:8486,y:245,z:3.2},
  {name:'齐力撑篙',x:8421,y:291,z:5.5},
  {name:'河湾行舟',x:6752,y:179,z:3.4}
];
const tau=Math.PI*2;
const {sin,cos,PI,min,max}=Math;
const clip=x=>max(0,min(1,x));
const smooth=x=>(x=clip(x),x*x*(3-2*x));
const mod=(x,n)=>((x%n)+n)%n;
const ink='#3d2b1f',glint='#ebd697', umber='#725237';
const near=({x,y,w,h},l,u,r,b)=>x<=r&&x+w>=l&&y<=b&&y+h>=u;
function layer(x,y,w,h,path,ox=0,oy=-45) {
  return {x,y,w,h,shape:new Path2D(path),ox,oy};
}
function clone(c,b,m,sx=m.ox,sy=m.oy) {
  const {x,y,w,h}=m;
  c.save();c.clip(m.shape);
  b.source(c,x+sx,y+sy,w,h,x,y,w,h);
  c.restore();
}
function draw(c,b,m){
  const {x,y,w,h}=m;
  c.save();c.clip(m.shape);
  b.source(c,x,y,w,h,x,y,w,h);
  c.restore();
}
function turn(c,x,y,angle,dx=0,dy=0){
  c.translate(x+dx,y+dy);
  c.rotate(angle);
  c.translate(-x,-y);
}
function stroke(c,color,a,w,x1,y1,cx,cy,x2,y2){
  c.globalAlpha=clip(a);
  c.lineWidth=w;
  c.strokeStyle=color;
  c.beginPath();c.moveTo(x1,y1);
  c.quadraticCurveTo(cx,cy,x2,y2);
  c.stroke();
}
function line(c,color,a,w,x,y,u,v){
  stroke(c,color,a,w,x,y,(x+u)*.5,(y+v)*.5,u,v);
}
function eddy(c,x,y,age,span=23,power=1,travel=1){
  if(age<0||age>1)return;
  const a=power*(1-age)*clip(age*14);
  const rx=span*(.18+.86*Math.sqrt(age));
  const ry=rx*.196;
  x+=travel*age*span*.44;
  c.globalAlpha=.43*a;
  c.strokeStyle=ink;
  c.lineWidth=.61;
  c.beginPath();c.ellipse(x,y,rx,ry,-.065,.04*PI,PI*.94);
  c.stroke();
  c.globalAlpha=.32*a;c.lineWidth=.79;
  c.beginPath();c.ellipse(x,y,rx*.83,ry*.72,-.06,PI*1.08,PI*1.85);
  c.stroke();
  c.globalAlpha=.53*a;c.strokeStyle=glint;c.lineWidth=.88;
  c.beginPath();c.ellipse(x,y,rx*.88,ry*.83,-.065,PI*.19,PI*.74);
  c.stroke();
  c.globalAlpha=1;
}
// The hands and shoulders lead the stroke. Rotate at a hip or knee so the
// weight shifts over the same foothold instead of translating the whole man.
function actor(x,y,w,h,path,ax,ay,ox,oy){
  return {...layer(x,y,w,h,path,ox,oy),ax,ay};
}
function lean(c,b,m,angle,depth=0,dx=0){
  c.save();turn(c,m.ax,m.ay,angle,dx,depth);draw(c,b,m);c.restore();
}

// A long sweep on the right bank. The handle and blade pivot about the notch
// in the stern, while the rear rank and two front ranks move a beat apart.
const oar=layer(9560,412,236,71,
 'M9562 416Q9580 414 9585 424Q9612 435 9639 442L9643 445Q9723 472 9781 454L9785 448L9792 450Q9789 469 9778 473Q9701 489 9563 432Z',-5,72);
const handle=layer(9482,384,94,51,
 'M9486 386L9519 403 9567 415 9574 424 9566 430 9535 415 9526 416 9496 404 9485 398Z',-5,11);
const team=[
  actor(9406,352,42,53,
   'M9410 365L9414 355 9419 355 9426 357 9429 362 9443 363 9447 375 9441 394 9432 402 9419 396 9423 386 9411 375Z',9439,394,4,-52),
  actor(9440,344,56,56,
   'M9440 363L9441 350 9446 346 9452 345 9456 347 9457 353 9462 350 9473 352 9473 356 9483 357 9480 362 9492 368 9495 385 9485 394 9451 394Z',9467,394,4,-54),
  actor(9484,357,48,49,
   'M9485 365L9495 359 9502 362 9502 367Q9510 366 9516 377L9526 384 9522 389 9520 401 9509 399 9490 392 9493 387 9485 383 9491 379Z',9518,399,28,-43),
  actor(9420,357,58,56,
   'M9420 370L9423 361 9430 360 9439 364 9441 362 9449 361 9454 365 9458 374 9472 386 9473 397 9466 405 9458 410 9447 405 9440 397 9436 399 9426 398 9423 390 9426 386Z',9452,402,-4,-55),
  actor(9450,369,45,45,
   'M9454 375L9456 372 9462 371 9464 377 9471 378 9477 380 9480 385 9489 389 9491 403 9483 409 9470 411 9468 402 9463 396 9454 384Z',9480,409,3,-54)
];
const capstan=layer(9542,404,43,39,'M9544 408Q9555 407 9566 414L9561 418Q9555 416 9544 412Z M9548 421L9562 416 9568 417 9571 424 9580 430 9566 437 9544 438Z');
function scull(c,b,t){
  const phase=1.69*t+.21*sin(.74*t)+.077*sin(3.38*t);
  const swing=sin(phase);
  const angle=.045*swing+.009*sin(phase*2+.55);
  const shaft=() => turn(c,9559,417,angle);
  // Alternate faces of the curved blade bite in opposite directions.
  for(let i=0;i<4;i++){
    const age=mod(phase-i*PI,4*PI)/PI;
    if(age<1.15)eddy(c,9751-i%2*14,465+(i%2?9:-9),age/1.15,33,.78,i%2?-1:1);
  }
  c.save();shaft();draw(c,b,oar);draw(c,b,handle);
  stroke(c,ink,.27,.76,9672,464,9726,482,9779,468);
  stroke(c,glint,.31+.1*cos(phase),1.05,9712,470,9757,481,9787,461);
  c.restore();
  draw(c,b,capstan);
  for(let i=0;i<team.length;i++){
    const pull=sin(phase+.08*i-.17);
    const bend=-pull*.091-.013*sin(phase*2+.1*i);
    lean(c,b,team[i],bend,-1.25*pull);
  }
  // The hand above the lever, and the blade's immersed edge.
  c.save();shaft();
  draw(c,b,hand);
  c.restore();
  eddy(c,9770-angle*40,470+205*angle,mod(phase/tau*3,1),15,.44);
}
const hand=layer(9486,386,17,21,'M9489 388L9494 388 9498 394 9494 402 9489 398 9489 393Z');

// Water from the tub. The forearms and vessel tip about the right elbow,
// followed by the half-bent trunk. Each film cue can register the spill.
const bailer=actor(9629,650,62,47,
 'M9630 668Q9635 660 9647 658Q9663 650 9681 662L9686 674 9678 682 9666 689 9642 691 9638 678Z',9681,675,4,-17);
const tub=actor(9628,668,49,40,
 'M9632 686L9637 676 9641 675 9646 675 9652 673 9660 676 9665 679 9671 671 9674 675 9668 686 9664 696 9655 702 9653 698 9644 696 9638 696 9633 693Z',9668,675,35,-3);
const pourMark=layer(9627,678,45,63,'M9632 687L9637 680 9664 683 9670 690 9660 702 9653 721 9646 738 9634 738 9630 731 9634 709Z',57,-2);
const exposedBoards=layer(9630,676,45,40,
 'M9635 687L9640 680 9661 680 9668 686 9662 703 9644 708 9634 703Z',45,-7);
const underTub=layer(9618,719,51,26,'M9627 723L9662 721 9657 733 9647 740 9634 739Z',81,5);
function tipping(t,a) {
  const bend=smooth((a+1.7)/1.92)-smooth((a-1.05)/1.67);
  const twist=smooth((a+.65)/.94)-smooth((a-1.2)/1.16);
  const theta=.086-.097*bend+.008*sin(t*1.7);
  const tip=.125-.165*twist;
  const dx=3*(1-twist),dy=.64*(1-bend);
  const lipX=9668-23*cos(tip)-19*sin(tip)+dx;
  const lipY=675-23*sin(tip)+19*cos(tip)+dy;
  const x=9681+(lipX-9681)*cos(theta)-(lipY-675)*sin(theta);
  const y=675+(lipX-9681)*sin(theta)+(lipY-675)*cos(theta);
  return {theta,tip,x,y,dx,dy};
}

function bail(c,b,t,pour){
  const time=Array.isArray(pour)
    ?pour.reduce((earlier,later)=>earlier==null||Math.abs(t-later)<Math.abs(t-earlier)?later:earlier,null)
    :pour;
  const a=time!=null?t-time:mod(t-4.6+3.65,10.8)-3.65;
  const {theta,tip,dx,dy}=tipping(t,a);
  lean(c,b,bailer,theta);
  c.save();turn(c,bailer.ax,bailer.ay,theta);
  turn(c,tub.ax,tub.ay,tip,dx,dy);
  draw(c,b,tub);c.restore();
  if(a<-.22||a>3.72)return;
  // The liquid now reaching the canal left the moving lip a third of a
  // second ago. Follow that lip at emission, accelerate under gravity, and
  // narrow the transparent stream as its vertical velocity increases.
  const section=u=>{
    const e=a-.32*u,when=t-.32*u;
    const {x,y}=tipping(when,e);
    const q=smooth((e+.20)/.37)-smooth((e-.87)/.76);
    const speed=8.85+.54*sin(19.1*when)+.26*sin(27.9*when);
    const width=(5.3+.53*sin(e*18.8)+.29*sin(when*31.7))*Math.sqrt(q/(1+2.91*u));
    return {x:x-speed*u,y:y-1.6+(737-y)*(.22*u+.78*u*u),width,q};
  };
  if(a<1.97){
    c.save();c.lineCap='round';
    // No opaque highlight. Leave the planking and the weave visible.
    const sides=Array.from({length:17},(_,i)=>section(i/16));
    c.beginPath();
    for(const p of sides)c.lineTo(p.x-p.width,p.y);
    for(let i=sides.length-1;i>=0;i--){const p=sides[i];c.lineTo(p.x+p.width,p.y)}
    c.closePath();c.globalAlpha=.165;c.fillStyle='#c6ac7c';c.fill();
    for(let j=0;j<7;j++){
      const r=j/3-1;
      for(let k=1;k<sides.length;k++){
        const p=sides[k-1],v=sides[k],u=k/16;
        const edge=j===0||j===6;
        const shimmer=.65+.3*sin((t-.32*u)*25.17+j*1.26);
        const opacity=(p.q+v.q)*.5*shimmer;
        if(opacity<.03)continue;
        line(c,edge?ink:'#dfc791',opacity*(edge?.51:.22),edge?.47:.64,
          p.x+p.width*r,p.y,v.x+v.width*r,v.y);
      }
    }
    for(let j=0;j<9;j++){
      const u=mod(t/.32+j*.226,1),p=section(u);
      const side=sin(2.74*j);
      line(c,j%3===1?ink:glint,.21*p.q,.49,
        p.x+side*p.width,p.y,p.x+side*p.width-.39,p.y+1.71);
    }
    c.restore();
  }
  // Detached droplets follow short ballistic arcs; old rings outlast the pour.
  if(a>.1&&a<2.4)for(let j=0;j<21;j++){
    const u=(a-.14-j*.078)/.49;if(u<0||u>1)continue;
    const drift=(j%2?-1:1)*(8+sin(j*7)*4);
    c.fillStyle=glint;c.globalAlpha=.39*(1-u);
    c.beginPath();c.arc(9636+drift*u,736-23*u*(1-u),.59,0,tau);c.fill();
  }
  c.globalAlpha=1;
  for(let i=0;i<5;i++)eddy(c,9636,736,(a-.14-i*.35)/1.93,32,.84);
}
// Rainbow Bridge. The bridge timbers and far barge remain on the back plate.
// A foreground straining line is distinct from the stay that pays out above
// the cabin roof. The mast is pinned at its heel on the moving hull.
const hull=layer(8300,111,446,236,
 'M8316 265L8330 257 8356 254 8380 254 8400 246 8418 244 8443 234 8480 231 8492 216 8525 195 8581 169 8614 155 8652 133 8674 130 8713 145 8732 154 8734 168 8738 187 8737 194 8730 207 8710 231 8707 245 8698 259 8685 271 8686 274 8675 276 8668 265 8623 286 8602 294 8621 303 8607 312 8589 321 8552 335 8501 344 8454 343 8412 340 8362 335 8331 328 8334 317 8323 313 8322 302 8336 296 8343 296 8344 277Z');
const mast=actor(8496,60,175,175,
 'M8498 219L8532 188 8576 148 8633 95 8652 78 8668 64 8667 69 8642 94 8570 162 8522 207 8504 227Z',8501,222,-10,-9);
const stern=[
 actor(8312,249,67,52,'M8316 264L8331 259 8339 258 8344 255 8352 255 8355 259 8363 257 8377 265 8370 278 8359 292 8352 298 8343 294 8349 269 8339 271 8333 266 8323 265 8316 270Z',8359,291,-39,17),
 actor(8318,257,73,50,'M8322 270L8347 268 8354 262 8360 259 8366 261 8376 270 8381 282 8387 300 8375 301 8366 291 8353 301 8348 295 8350 277 8340 277 8322 277Z',8371,298,-50,12),
 actor(8396,268,42,46,'M8402 306L8404 281 8418 274 8424 270 8433 273 8434 285 8425 287 8435 299 8430 306 8419 301 8417 311Z',8413,305,-15,-10),
 actor(8435,274,45,48,'M8439 317L8443 289 8453 283 8468 277 8474 280 8476 289 8471 294 8478 302 8468 313 8458 317Z',8453,314,1,-20),
 actor(8494,277,41,38,'M8498 309L8499 294 8504 288 8507 283 8512 280 8518 283 8520 286 8528 289 8531 298 8521 301 8512 306Z',8523,302,14,-23)
];
const riggers=[
 actor(8336,237,58,29,'M8340 243L8354 246 8365 245 8376 241 8387 244 8392 254 8384 258 8367 261 8355 253 8341 247Z',8386,253,-45,-1),
 actor(8355,211,66,47,'M8359 228L8379 219 8383 214 8395 214 8398 218 8411 219 8419 223 8413 225 8402 223 8408 243 8390 252 8388 231 8380 225 8361 231Z',8397,246,-55,-1),
 actor(8420,192,60,48,'M8421 199L8424 196 8434 198 8439 196 8444 198 8449 204 8445 209 8441 216 8434 212Z',8439,212,2,11),
 actor(8426,206,45,55,'M8427 223L8434 216 8440 214 8442 211 8449 211 8455 217 8462 223 8469 243 8462 256 8449 257 8445 245 8437 231Z',8458,251,-17,-2),
 actor(8451,192,37,49,'M8454 198L8459 194 8463 201 8470 202 8474 210 8480 217 8482 234 8476 238 8471 232 8468 224 8460 217 8452 211Z',8474,231,27,-6),
 actor(8481,196,43,47,'M8489 209L8492 202 8500 201 8504 204 8504 208 8518 202 8522 206 8508 216 8504 226 8510 235 8497 239 8487 230 8483 228Z',8492,231,-10,-16),
 actor(8471,246,34,52,'M8477 271L8480 260 8483 253 8490 249 8495 252 8497 257 8500 268 8497 282 8494 289 8484 292 8478 286Z',8486,287,27,5),
 actor(8522,260,39,49,'M8533 300L8524 292 8530 276 8539 269 8548 263 8557 266 8559 278 8556 294 8558 300 8548 303Z',8541,298,5,-19),
 actor(8593,127,49,51,'M8600 149L8605 136 8611 132 8619 134 8624 141 8630 144 8637 141 8634 149 8626 151 8619 159 8614 169 8601 174 8597 165Z',8608,168,-15,-19),
 actor(8634,118,43,55,'M8637 155L8641 139 8648 128 8651 122 8659 119 8667 131 8670 148 8660 152 8651 158Z',8650,153,-4,-23),
 actor(8664,110,50,48,'M8666 139L8677 127 8681 116 8693 115 8699 122 8703 130 8702 141 8708 148 8700 151 8692 143 8680 142 8670 145Z',8696,142,13,-24),
 actor(8640,205,51,50,'M8643 224L8653 212 8663 213 8672 220 8675 229 8685 239 8687 242 8675 249 8669 240 8655 236Z',8672,242,-12,-15)
];
// Each pole is lifted off the gunwale before the crew move. The slower
// compression and faster recovery are offset along the length of the rail.
const poles=[
  [8373,273,8436,349,.8,2.55],
  [8425,291,8473,352,1.36,1.36],
  [8463,292,8505,352,1.8,1.3]
].map(([x,y,u,v,phase,width])=>{
  const k=width*.57+1.39;
  return {x,y,u,v,phase,width,layer:layer(x-4,y-3,u-x+8,v-y+7,
    'M'+(x-k)+' '+(y+1)+'L'+(x+k)+' '+(y-1)+' '+(u+k)+' '+(v-1)+' '+(u-k)+' '+(v+1)+'Z',7,-1)};
});
const voyage=layer(6625,94,273,158,
 'M6635 115L6642 116 6645 119 6664 116 6664 104 6669 98 6676 102 6682 97 6691 102 6697 107 6697 118 6712 124 6713 128Q6744 135 6764 159L6771 157 6778 162 6792 165 6799 174 6801 186 6809 196 6817 202 6816 211Q6853 239 6886 237L6887 244Q6854 248 6811 221L6811 230 6722 230Q6662 224 6643 189L6638 158 6648 125 6636 126Z');
const ferrymen=[
 actor(6662,96,26,33,'M6666 120L6666 108 6669 99 6674 101 6677 106 6682 111 6679 125 6670 127Z',6671,122,-20,-14),
 actor(6736,159,33,34,'M6738 191L6739 176 6746 168 6756 167 6758 163 6765 166 6761 179 6754 183 6752 191Z',6745,189,10,-21),
 actor(6752,163,44,36,'M6760 192L6764 177 6771 168 6778 170 6788 166 6795 174 6790 190 6778 193 6767 194Z',6778,192,1,-34)
];
const sweep=actor(6794,194,99,54,'M6797 196Q6857 237 6885 236L6886 243Q6851 250 6796 205Z',6802,202,1,30);
const fleet=[{m:hull,layers:[...riggers,...stern,...poles.map(p=>p.layer)]},
 {m:voyage,layers:[...ferrymen,sweep]}];

// The planking, roof and sides of a moving hull form a single rigid plate.
// Rebuild its hidden deck only on a change of sampling level, never per tick.
function plate(b,boat,refresh=false){
  const {m,layers}=boat;
  const r=Math.min(b.resolution||2.35,4);
  if(boat.image&&boat.r===r&&(!refresh||boat.revision===b.revision))return boat.image;
  const f=boat.image||document.createElement('canvas');
  const w=Math.ceil(m.w*r),h=Math.ceil(m.h*r);
  if(f.width!==w)f.width=w;
  if(f.height!==h)f.height=h;
  const c=f.getContext('2d');
  c.save();c.clearRect(0,0,w,h);
  c.setTransform(w/m.w,0,0,h/m.h,-m.x*w/m.w,-m.y*h/m.h);
  c.clip(m.shape);
  b.source(c,m.x,m.y,m.w,m.h,m.x,m.y,m.w,m.h);
  for(const l of layers) clone(c,b,l);
  c.restore();
  boat.image=f;boat.r=r;boat.revision=b.revision;
  return f;
}
const edgePatches=[
 layer(8410,329,34,25,'M8415 333L8428 335 8442 351 8431 352Z',3,24),
 layer(8454,328,30,31,'M8458 333L8468 335 8480 356 8467 355Z',3,24),
 layer(8485,328,32,31,'M8490 335L8497 332 8512 355 8501 355Z',3,24),
 layer(8312,251,60,45,'M8313 268L8334 258 8343 253 8356 254 8356 276 8340 280 8321 279Z',-57,0),
 layer(8312,291,65,46,'M8315 313L8323 300 8340 291 8354 297 8353 324 8324 321Z',-36,-5),
 layer(8632,110,81,65,'M8635 140L8644 119 8658 116 8668 128 8678 118 8694 112 8709 124 8711 141 8684 146 8646 152Z',0,-28),
 layer(8668,188,84,99,'M8725 207L8740 190 8739 207 8720 233 8710 249 8691 272 8679 278 8669 272 8680 262Z',31,7)
];
function restoreBridge(c,b){
  // Continue the horizontal boards behind the crew; use water below the keel.
  c.save();c.clip(hull.shape);
  b.source(c,8130,262,174,93,8300,230,450,125);
  b.source(c,8230,208,105,36,8300,212,147,36);
  b.source(c,8739,164,136,125,8621,136,126,117);
  c.restore();
  for(const m of [mast,...riggers,...stern.slice(0,2)])clone(c,b,m);
  for(const m of edgePatches)clone(c,b,m);

}
function bridge(c,b,t,mastTime){
  const phase=1.46*t+.25*sin(t*.79);
  const cycle=mod(t-(mastTime??9)+7.5,33)-7.5;
  const lowering=smooth((cycle+2.8)/7.65)-smooth((cycle-12.9)/10.5);
  const surge=smooth((cycle+6.5)/16)-smooth((cycle-12)/12.5);
  const leanMast=.113*lowering-.073+.003*sin(phase);
  const dx=1.65-5.83*surge+.49*sin(.58*t);
  const dy=1.17*surge-.52+.37*sin(1.04*t);
  const damp=.62+.38*lowering;
  c.save();c.translate(dx,dy);
  const {x,y,w,h}=hull;
  c.drawImage(plate(b,fleet[0]),x,y,w,h);
  // The yard is paid down before the oarsmen's hardest strokes.
  lean(c,b,mast,leanMast);
  const topX=8501+149*cos(leanMast)+140*sin(leanMast);
  const topY=222+149*sin(leanMast)-140*cos(leanMast);
  const slack=8+lowering*9;
  stroke(c,ink,.43,.63,topX,topY,8604,153+slack,8541,209);
  stroke(c,ink,.38,.59,topX,topY,8621,169+slack,8555,232);
  stroke(c,ink,.37,.64,topX,topY,8656,123+slack,8663,150);
  stroke(c,ink,.36,.72,topX-7,topY+5,8624,117+slack,8580,158);
  c.globalAlpha=1;
  for(let i=0;i<riggers.length;i++){
    const f=i<7 ? phase*.72-i*.35 : phase*.53+i*.26;
    const effort=sin(f)+.27*sin(f*2.1);
    const theta=(.034+.028*damp)*effort;
    lean(c,b,riggers[i],i===2?theta*2:theta,i===2?0:.42*effort);
  }
  const strokePhase=phase+.21*sin(phase);
  for(const {x,y,u,v,width,phase:p,layer:m} of poles){
    const f=strokePhase-p;
    const a=(.103+.035*damp)*sin(f);
    const vy=.79*cos(f);
    const x1=x+1.78*sin(f+.7),y1=y+vy;
    const end=x1+(u-x)*cos(a)-(v-y)*sin(a);
    const base=y1+(u-x)*sin(a)+(v-y)*cos(a);
    c.save();
    turn(c,x,y,a,x1-x,vy);
    line(c,'#5c402a',.73,width,x,y,u,v);
    line(c,ink,.67,.51,x-width*.5,y,u-width*.5,v);
    line(c,ink,.56,.41,x+width*.5,y,u+width*.5,v);
    line(c,'#c6a66d',.42,width*.48,x+.21,y,u+.21,v);
    c.restore();
    if(base>336){
      line(c,ink,.55,.68,end,base,end+2,base+2.5);
      eddy(c,end,base,mod(f/tau*2,1),15,.61);
      eddy(c,end-5,base+.32,mod(f/tau*2+.4,1),17,.33);
    }
  }
  for(let i=0;i<stern.length;i++){
    const f=strokePhase-(i?i-1:0)*.51;
    lean(c,b,stern[i],.095*sin(f)-.025*cos(f*2),1.3*cos(f));
  }
  for(let i=0;i<5;i++){
    const age=mod(t*.44+i*.33,1);
    eddy(c,8340+35*i,338+4.1*i,age,20+3*i,.61);
  }
  stroke(c,glint,.29,.9,8340,332,8391,339+.71*cos(phase),8406,338);
  stroke(c,ink,.3,.78,8526,344,8600,326+.8*sin(phase),8610,313);
  c.restore();
}

// The free-running vessel turns into the widened reach, well clear of the
// anchor cable and of the mast to starboard. Allow for the far bank turn.
export function passage(t) {
  const f=mod(t+13,80);
  const leg=smooth((f-2)/33)-smooth((f-42)/36);
  const from=-32,to=61;
  const dx=from+(to-from)*leg;
  return {dx,dy:dx*.26+1.75*sin(leg*PI)+.77*sin(1.68*t),
    theta:.022*sin(t*.135)+.005*sin(1.4*t),
    speed:(f>37?-1:1)*sin(leg*PI)};
}
function ferry(c,b,t){
  const {dx,dy,theta,speed}=passage(t);
  const f=1.73*t+.11*sin(t*2.14),{x,y,w,h}=voyage;
  c.save();turn(c,6748,187,theta,dx,dy);
  c.drawImage(plate(b,fleet[1]),x,y,w,h);
  const blade=.071*sin(f)-.019*sin(f*2);
  lean(c,b,sweep,blade,.45*cos(f));
  for(let i=0;i<3;i++)
    lean(c,b,ferrymen[i],i===0?.056*sin(f*.5):.088*sin(f-i*.18),-.81*sin(f));
  for(let j=0;j<4;j++){
    const u=mod(t*.4+.25*j,1);
    eddy(c,6859,242+67*blade,u,14,.56);
    eddy(c,6649,195,u,28,.18+.64*max(0,speed),-1);
    eddy(c,6804,230,u,28,.18+.64*max(0,-speed));
  }
  stroke(c,glint,.33,1.08,6659,204,6701,236,6767,230);
  c.restore();
}

// Only the afterbody of the roofed craft can swing. The gangway meets the
// roof on its port corner and is still on the bank at the opposite end.
const moored=layer(11622,402,360,258,
 'M11638 438Q11662 417 11711 411L11742 416 11773 428 11787 440Q11824 448 11843 473L11833 468 11836 483 11890 496Q11917 489 11956 520L11943 523 11942 548Q11979 581 11942 634L11917 625 11891 651 11837 650 11766 640Q11650 622 11634 549L11632 502 11648 470Z',-9,-12);
const rudder=actor(11877,614,117,81,
 'M11886 645L11892 618 11907 623 11936 631 11963 646 11989 685 11964 679 11937 667 11913 659Z',11899,634,0,43);
const plank=actor(11839,436,135,65,
 'M11845 486Q11895 471 11943 444L11961 447Q11912 483 11855 491Z',11948,446,0,-13);
const mooringLine=actor(11862,402,56,84,
 'M11895 410Q11904 439 11873 475L11892 469Q11914 437 11902 412Z',11898,413,-12,-2);
const closeEdges=[
 layer(11616,492,170,154,'M11631 501Q11646 583 11755 623L11748 644Q11676 631 11638 585Z',-13,8),
 layer(11728,602,221,64,'M11740 617Q11842 638 11922 621L11946 653 11851 663 11748 642Z',-4,21),
 layer(11917,481,66,175,'M11927 500L11969 524 11946 637 11926 626 11944 578Z',11,3)
];
function berth(c,b,t){
  const yaw=.0039*sin(1.48*t+.26*sin(.8*t))+.0011*sin(t*2.58);
  const dy=.67*sin(1.4*t);
  c.save();turn(c,11857,487,yaw,.54*sin(.94*t),dy);
  draw(c,b,moored);
  const rudderTilt=.032*sin(1.52*t-.9);
  lean(c,b,rudder,rudderTilt);
  const a=mod(.4*t,1);
  eddy(c,11975,681+86*rudderTilt,a,24,.66);
  eddy(c,11970,679+86*rudderTilt,mod(a+.35,1),17,.44);
  stroke(c,ink,.32,.88,11762,644,11798,651,11842,651+sin(t));
  stroke(c,glint,.32,.89,11643,572,11679,626,11760,639+sin(t));
  c.restore();
  lean(c,b,plank,-dy/98);
  lean(c,b,mooringLine,.009*sin(t+.6));
}

// On the outside of the bend five towmen take the strain successively.
// The line has almost no sag while the leading man pulls. The bow checks
// into the current a fraction later, the stern pole turns just afterward.
const haulers=[
 actor(6962,39,15,15,'M6965 49L6966 44 6970 41 6975 43 6971 47 6973 50 6970 51Z',6966,49,-6,0),
 actor(6972,33,15,16,'M6974 44L6977 37 6982 35 6986 38 6981 41 6978 45Z',6977,44,-7,2),
 actor(6984,27,14,15,'M6985 38L6989 31 6994 29 6996 32 6990 35 6989 40Z',6987,37,-7,2),
 actor(6992,20,13,14,'M6995 30L6998 24 7000 23 7004 24 7002 28 6998 32Z',6996,30,-7,2),
 actor(7001,16,13,16,'M7002 29L7006 21 7010 19 7012 23 7010 25 7005 30Z',7004,28,-7,2)
];
const towLine=layer(6854,8,117,53,'M6858 11Q6896 47 6968 46L6966 49Q6895 52 6857 16Z',1,6);
const towed=layer(6798,2,140,156,
 'M6855 4L6862 4 6868 43 6884 78 6892 84 6905 88 6918 102 6930 108 6920 109 6922 121 6915 135 6907 137 6923 147 6889 142 6825 142Q6801 121 6808 90L6819 70 6839 56 6849 37Z',0,3);
const punt=actor(6890,75,49,66,'M6894 78L6897 78 6934 133 6931 134Z',6907,99,3,1);
function tow(c,b,t){
  const f=t*1.92,pull=sin(f);
  const dx=2.4*sin(.51*t)+.5*sin(f-.96),dy=.54*sin(1.82*t);
  const angle=.013*sin(t*.92);
  for(let i=0;i<haulers.length;i++)lean(c,b,haulers[i],.127*sin(f+i*.31));
  c.save();turn(c,6858,113,angle,dx,dy);draw(c,b,towed);
  lean(c,b,punt,.095*cos(f-.92));
  eddy(c,6930,134,mod(t*.55,1),11,.5);
  c.restore();
  const x=6859+dx+98*angle,y=14+dy;
  stroke(c,ink,.52,.56,x,y,6895,53.4-4.1*pull,6967,47-.68*pull);
  c.globalAlpha=1;
}

// At the landing, work proceeds even aboard stationary boats. Torso masks
// stop at the belt, so feet, overhanging gunwales and hawsers stay planted.
const bystanders=[
  actor(6391,205,33,42,'M6397 241L6396 230 6402 219 6407 214 6412 215 6416 225 6422 231 6414 239Z',6408,237,-5,-17),

  actor(7546,305,55,46,'M7554 331L7567 328 7563 316 7565 311 7572 309 7578 314 7592 316 7597 323 7588 331 7576 332 7564 344 7554 341Z',7587,330,-15,-29),
  actor(7573,286,44,39,'M7579 301L7583 294 7590 293 7592 298 7601 301 7613 307 7608 319 7600 322 7590 317 7584 304Z',7595,314,-20,-19),
  actor(7605,281,53,58,'M7610 302L7616 288 7620 285 7629 292 7635 290 7642 293 7649 302 7655 315 7645 327 7633 325 7624 311 7613 319Z',7637,326,3,-47),
  actor(8475,396,49,53,'M8480 416L8492 418 8493 405 8499 400 8506 402 8516 421 8519 441 8494 439 8496 428 8479 425Z',8508,437,-46,0),
  actor(9736,208,39,36,'M9741 238L9742 222 9750 217 9756 214 9765 216 9763 220 9760 231 9754 239Z',9748,237,-12,-10),
  actor(9870,292,38,54,'M9877 321L9882 309 9890 304 9889 298 9894 296 9898 299 9897 306 9900 309 9899 325 9894 337 9886 338 9882 319 9880 324Z',9892,332,-20,1),
  actor(9996,224,33,31,'M9999 248L10002 236 10006 228 10012 228 10018 232 10017 236 10026 238 10023 242 10017 244 10014 250 10002 252Z',10005,249,12,-11),
  actor(9956,316,27,32,'M9961 340L9967 327 9966 321 9972 324 9976 334 9977 342 9964 343Z',9972,342,2,-11),
  actor(10086,312,36,54,'M10093 350L10098 327 10100 321 10108 322 10106 328 10114 341 10115 357 10099 356 10100 342 10093 350Z',10109,353,7,-19),
  actor(10184,352,36,42,'M10192 385L10196 367 10198 358 10204 359 10209 366 10206 370 10213 378 10214 389 10197 389Z',10205,385,15,-1),
  actor(10284,345,29,45,'M10290 365L10294 353 10299 351 10304 355 10301 360 10312 368 10310 382 10298 380 10293 370Z',10303,380,-5,-16),
  actor(10521,245,43,52,'M10525 291L10526 277 10532 263 10542 267 10557 274 10547 286 10535 290Z',10547,284,5,8),
  actor(10926,214,34,38,'M10929 246L10930 234 10935 230 10935 222 10938 219 10944 219 10945 227 10950 230 10955 240 10956 245 10946 243 10943 248Z',10938,244,17,0)
];
// A line of moored boats bears on fixed points. The free ends of their
// gear follow one long swell with a short lag downstream. The two empty
// boats can move as a whole. Covered decks with passengers stay registered
// with their seats, hands, ropes and the trees in front of them.
const berthGear=[
 // side skiffs, short paddles and hand lines in the far inlet
 [actor(6307,172,49,26,'M6309 173L6354 194 6352 197 6310 177Z',6351,194,1,-6),.017,0],
 [actor(6382,72,33,29,'M6384 75L6387 75 6412 96 6408 98Z',6409,96,2,-5),.023,0],
 [actor(6391,84,38,29,'M6393 108L6423 85 6426 88 6395 110Z',6424,87,0,-5),.021,0],
 [actor(6471,24,135,48,'M6474 41L6480 36 6489 35 6506 40 6537 39Q6574 25 6582 27L6595 31 6592 36 6605 37 6593 40 6590 47 6581 56Q6561 73 6494 67L6474 69 6487 61 6480 51Z',6486,54,0,2),.0039,.37],
 [actor(6558,222,105,33,'M6560 224Q6598 238 6643 247L6656 244 6654 252 6642 253Q6608 243 6560 227Z',6561,225,0,-7),.012,0],
 [actor(6692,351,79,36,'M6696 353Q6736 356 6765 382L6731 380 6701 368Z',6698,360,4,18),.013,0],
 [actor(7351,148,52,25,'M7354 150L7375 153 7399 169 7366 166Z',7358,155,0,15),.012,0],
 [actor(7517,352,48,44,'M7519 393L7560 355 7563 357 7522 395Z',7561,356,-5,-8),.016,0],
 // stern blades project through the narrow open water between berths
 [actor(9235,143,59,31,'M9238 145Q9272 148 9290 172L9272 171 9237 164Z',9238,154,0,23),.017,0],
 [actor(10709,389,83,49,'M10713 391Q10764 397 10788 435L10756 431 10712 417Z',10715,405,-4,27),.015,0],
 [actor(11084,394,55,66,'M11088 398Q11116 403 11136 455L11088 440Z',11089,410,26,13),.016,0],
 [actor(11345,402,91,46,'M11348 404Q11385 408 11434 445L11404 440 11348 425Z',11351,414,0,33),.016,0],
 [actor(12285,711,53,43,'M12288 714Q12322 725 12335 750L12289 737Z',12289,722,2,14),.016,0],
 // punt with its left end resting on the earth under the footbridge
 [actor(15427,479,120,45,'M15429 482Q15444 477 15461 487Q15519 510 15543 501L15542 507 15518 519 15469 519 15432 500Z',15435,494,3,6),.008,.12]
];
function moorings(c,b,t){
  for(const [part,bend,rise] of berthGear){
    if(!near(b,part.x-4,part.y-4,part.x+part.w+4,part.y+part.h+4))continue;
    const a=t*1.12-part.ax*.011+part.ay*.036;
    const force=.67*sin(a)+.33*sin(1.83*a+.21*sin(t*.66));
    lean(c,b,part,bend*force,rise*force);
  }
}
const trim=[
  [6534,73,16,0],[6598,47,9,2],[6584,190,13,2],[6639,251,12,1],
  [6411,333,20,0],[6484,365,31,2],[6758,386,16,2],[6829,150,33,4],
  [7124,177,32,0],[7264,181,38,3],[7468,160,16,1],[7573,171,30,3],
  [7674,168,43,5],[7789,169,22,5],[7561,394,11,2],
  [8255,253,20,1],[8760,208,49,1],[8877,212,31,4],[9265,179,22,1],
  [9705,365,33,2],[9860,397,51,3],[9981,398,48,2],[10035,465,13,7],
  [10235,519,47,1],[10430,526,51,3],[10715,536,39,4],[10774,441,17,3],
  [10868,447,39,4],[11108,461,28,1],[11340,428,34,0],[11429,451,21,2],
  [11685,632,36,5],[11815,659,33,3],[11961,692,23,1],[12127,748,27,7],
  [12220,747,32,3],[12320,755,13,4],[15544,520,15,4]
];

export function prepareCanal(c,b){
  c.save();
  if(near(b,11610,390,12012,707)){
    for(const m of [moored,...closeEdges,rudder,plank,mooringLine])clone(c,b,m);
  }
  if(near(b,6788,0,7034,177)){
    c.save();c.clip(towed.shape);
    b.source(c,6642,4,143,88,6798,2,143,88);
    b.source(c,6916,168,143,74,6798,85,143,74);
    c.restore();
    for(const m of [punt,towLine,...haulers])clone(c,b,m);
  }
  if(near(b,6581,60,7014,295)){
    c.save();c.clip(voyage.shape);
    // Preserve the grain and avoid a conspicuous vessel-shaped blur.
    b.source(c,6619,5,173,91,6625,91,173,91);
    b.source(c,6883,167,292,78,6625,171,292,78);
    c.restore();
    plate(b,fleet[1],true);
  }
  if(near(b,8280,43,8760,370)){
    restoreBridge(c,b);plate(b,fleet[0],true);
  }
  if(near(b,9390,320,9820,520)){
    for(const p of team)clone(c,b,p);
    clone(c,b,oar);clone(c,b,handle);
  }
  if(near(b,9599,637,9710,768)){
    for(const m of [bailer,tub,pourMark,exposedBoards,underTub])clone(c,b,m);
  }
  for(const [p] of berthGear)if(near(b,p.x-4,p.y-4,p.x+p.w+4,p.y+p.h+4))clone(c,b,p);
  for(const m of bystanders)if(near(b,m.x-8,m.y-8,m.x+m.w+8,m.y+m.h+8))clone(c,b,m);
  c.restore();
}

export function drawCanal(c,b,t,events){
  if(b.x+b.w<3500||b.x>16000)return;
  c.save();
  c.lineJoin='round';c.lineCap='round';
  ripples(c,b,t);
  moorings(c,b,t);
  for(const [x,y,s,p] of trim){
    if(!near(b,x-75,y-12,x+75,y+12))continue;
    const age=mod(t*(.32+.06*sin(p))+p*.35,1);
    eddy(c,x,y+sin(p+t*1.8),age,s,.58);
    eddy(c,x+6,y+1.2,mod(age+.33,1),s*.67,.35);
  }
  if(near(b,11610,390,12012,707))berth(c,b,t);
  if(near(b,6788,0,7034,177))tow(c,b,t);
  if(near(b,6581,60,7014,295))ferry(c,b,t);
  if(near(b,8280,43,8760,370))bridge(c,b,t,events?.mast);
  if(near(b,9390,320,9820,520))scull(c,b,t);
  if(near(b,9599,637,9710,768))bail(c,b,t,events?.pour);
  for(let i=0;i<bystanders.length;i++){
    const m=bystanders[i];
    if(!near(b,m.x-8,m.y-8,m.x+m.w+8,m.y+m.h+8))continue;
    const f=i<=3&&i>0?t*1.42-i*.27:t*(.68+.029*(i%6))+i*2.05;
    const k=.65+.35*sin(f*.56);
    lean(c,b,m,.081*k*sin(f)+.021*sin(2*f),.81*k*cos(f));
  }
  c.restore();
}
