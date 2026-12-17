// The two reaches of Bian River, the inlet, and the two smaller channels.
// All outlines are on the 16 384 × 768 painting, not the moving viewport.
// They stop short of piers, moorings, workers, willow tips and even the seals.
const reaches=[
 [3570,3924,678,768,.42,
  'M3642 682H3803L3826 701 3833 742 3871 741 3891 766H3596L3588 735 3611 733 3622 710 3639 703Z'],
 [6200,7435,1,405,.86,
  'M6221 224L6250 230 6315 268 6337 264 6324 292 6260 268Z M6501 64L6561 64 6603 33 6603 2H6836L6826 55 6803 93 6811 131 6848 151 6922 153 6942 130 6993 167 7163 181 7405 178 7423 227 7366 242 7350 188 7339 203 7346 256 7313 246 7237 237 7216 295 7192 270 7178 326 7045 273 7023 290 6964 260 6851 260 6892 319 6771 391 6771 273 6688 259 6631 248 6571 229 6628 221 6580 194 6578 157 6508 119Z M6924 162L6922 120 6945 128 6977 153Z'],
 [7370,7994,126,378,.8,
  'M7372 175L7405 168 7506 167 7688 175 7821 175 7891 219 7808 254 7758 296 7685 306 7638 324 7630 291 7604 281 7572 286 7548 302 7527 331 7506 332 7508 295 7495 292 7489 316 7472 343 7428 367 7404 341 7404 313 7389 290 7401 271Z M7444 372L7493 348 7505 372 7460 377Z'],
 [8027,9160,195,470,1.27,
  'M8074 370L8119 354 8145 345 8111 321 8159 268 8180 246 8225 258 8313 255 8309 273 8339 285 8332 298 8315 305 8325 322 8340 339 8402 345 8452 353 8503 348 8583 328 8633 309 8600 285 8668 264 8693 279 8703 259 8721 252 8715 239 8738 211 8774 211 8920 213 8912 246 8871 289 8897 316 8854 330 8807 321 8773 301 8774 363 8811 378 8730 357 8695 359 8762 406 8818 447 8807 459 8588 451 8553 413 8515 396 8492 399 8472 450 8438 450 8392 477 8316 456 8274 425 8209 423 8222 402 8204 397 8170 410 8122 407 8112 400 8118 390 8114 370 8100 363 8104 393 8072 390Z'],
 [9080,10264,72,768,1.02,
  'M9218 187L9294 183 9274 145 9232 140 9265 123 9279 78 9387 86 9474 143 9543 196 9546 250 9515 275 9516 293 9576 279 9599 317 9640 339 9703 367 9751 381 9835 392 9942 400 10037 402 10057 445 10045 468 10075 477 10112 492 10254 517 10260 762 9841 757 9818 704 9845 644 9779 637 9706 659 9633 621 9550 624 9510 640 9482 574 9466 549 9474 596 9496 624 9401 591 9359 607 9320 568 9259 544 9368 508 9430 489 9487 453 9533 448 9581 434 9564 414 9532 402 9522 375 9499 356 9467 342 9443 347 9423 356 9399 344 9360 318 9334 280 9329 230 9310 213 9274 263 9245 194Z M9653 721L9783 723 9823 718 9827 750H9682Z'],
 [10230,11980,401,768,.93,
  'M10236 519L10491 527 10599 525 10756 532 10724 506 10695 493 10727 466 10724 443 10789 447 10796 427 11040 446 11148 466 11122 432 11188 432 11330 426 11424 439 11516 485 11620 515 11648 586 11715 636 11851 661 11972 692 11978 766H10236Z'],
 [11950,12374,570,766,.4,
  'M11957 605L11964 632 12003 656 12015 716 12085 750 12162 755 12129 765 12001 765 11963 679 11939 649Z'],
 [13920,15180,446,705,.32,
  'M14022 634L14149 637 14232 537 14359 481 14455 478 14552 474 14634 493 14722 494 14937 507 14984 512 14798 533 14610 525 14334 525 14236 570 14189 663 14087 664Z'],
 [15320,15998,425,753,.46,
  'M15426 471L15501 472 15595 465 15670 489 15736 512 15932 539 15931 588 15998 588 15996 675 15742 673 15562 667 15716 623 15631 591 15578 576 15515 541 15507 531 15572 498 15501 491 15474 479Z M15947 575L15999 582 15996 650 15942 656Z']
];
const ink='#4b3624', light='#e0c08b';
const tau=Math.PI*2;
const sat=v=>Math.max(0,Math.min(1,v));
function random(i){
  let k=Math.imul(i+1701,0x9e3779b9);
  k=Math.imul(k^(k>>>16),0x85ebca6b);
  return ((k^(k>>>13))>>>0)/4294967296;
}
// Cache a sparse field of wave trains. Their ends are finer than their bellies,
// the two sides of each crest travel together. A shearing current through the
// bridge draws out curled strokes; calm inlets receive shorter, fainter ones.
const water=reaches.map(([x0,x1,y0,y1,power,contour])=>{
  const mask=new Path2D(contour),spots=[];
  let i=163*x0;
  for(let y=y0;y<y1;y+=6.7){
    for(let x=x0-30;x<x1+42;x+=49){
      const cx=x+random(i++)*40,cy=y+random(i++)*6.3;
      const l=15+random(i++)*50;
      const amp=.68+random(i++)*1.6;
      const drift=1.1+random(i++)*.6;
      const phase=random(i++)*tau;
      const side=random(i++)>.5?1:-1;
      const curl=random(i++)<.09;
      spots.push({cx,cy,l,amp,drift,phase,side,curl});
    }
  }
  return {x0,x1,y0,y1,power,mask,spots};
});

export function waterMask(ctx) {
  for(const {mask} of water) ctx.fill(mask);
}

// Strokes from the river in the scan. Only narrow lateral ink lines are
// sampled. Vertical creases, the silk weave and the warm base remain fixed.
// Each strip contains a feathered margin so phases can pass without seams.
const strokes=new Map();
const size=224;
function extract(source,x,y){
  const w=size,h=size, key=x*1024+y;
  let layer=strokes.get(key);
  if(layer)return layer;
  const img=document.createElement('canvas');
  img.width=w;img.height=h;
  const c=img.getContext('2d',{willReadFrequently:true});
  source(c,x,y,w,h,0,0,w,h);
  const pixels=c.getImageData(0,0,w,h),a=pixels.data;
  const gray=new Uint8Array(w*h);
  for(let i=0;i<w*h;i++)gray[i]=a[i*4+1];
  for(let i=0;i<w*h;i++){
    const u=i%w,v=Math.floor(i/w),at=4*i;
    const edge=sat((Math.min(u,v,w-u,h-v)-8)/17);
    if(!edge){a[at+3]=0;continue}
    const line=gray[i-1]+2*gray[i]+gray[i+1];
    const above=gray[i-2*w-1]+2*gray[i-2*w]+gray[i-2*w+1];
    const below=gray[i+2*w-1]+2*gray[i+2*w]+gray[i+2*w+1];
    const warm=Math.min(above,below);
    const density=sat((warm-line-13)/78)*sat((gray[i]-62)/34);
    a[at]=58;a[at+1]=45;a[at+2]=30;
    a[at+3]=density*edge*89;
  }
  c.putImageData(pixels,0,0);
  c.clearRect(6610-x,84-y,300,170);
  c.clearRect(9530-x,403-y,276,78);
  layer={img,x,y,w,h};
  strokes.set(key,layer);
  if(strokes.size>54)strokes.delete(strokes.keys().next().value);
  return layer;
}
function passInk(c,box,t,water){
  if(!box.source||water.power<.6)return;
  const {x,y,w,h,source}=box;
  const stride=size-34;
  const startX=Math.floor(Math.max(x-24,water.x0-24)/stride)*stride;
  const startY=Math.max(0,Math.floor(Math.max(y-24,water.y0-24)/stride)*stride);
  const endX=Math.min(x+w,water.x1),endY=Math.min(y+h,water.y1);
  const speed=water.power;
  for(let u=startX;u<endX;u+=stride){
    for(let v=startY;v<endY;v+=stride){
      const tile=extract(source,u,v);
      c.globalAlpha=.76*speed;
      const phase=u*.025+v*.054+t*1.62;
      const dx=3.4*speed*Math.sin(phase)+1.7*Math.sin(t*2.36+v*.092);
      const dy=.85*speed*Math.sin(phase+.8)+.6*Math.sin(t*3.05+u*.04);
      c.drawImage(tile.img,u+dx,v+dy);
    }
  }
}
export function ripples(c,box,t){
  const {x,y,w,h}=box;
  for(const reach of water){
    const {x0,x1,y0,y1,mask,spots,power}=reach;
    if(x>x1||x+w<x0||y>y1||y+h<y0)continue;
    c.save();c.clip(mask);
    passInk(c,box,t,reach);
    for(const {cx,cy,l,amp,drift,phase,side,curl} of spots){
      if(cx+72<x||cx-72>x+w||cy+8<y||cy-8>y+h) continue;
      const f=t*(.9+.43*power)*drift+phase;
      const u=f/tau-Math.floor(f/tau), strength=Math.sin(u*Math.PI);
      const pulse=(.72+.28*Math.sin(cx*.033+cy*.04-t*1.47));
      const alpha=.235*power*strength*strength*pulse;
      if(alpha<.018)continue;
      const px=cx+(u-.5)*26*power,py=cy+Math.sin(cy*.41+f)*amp*.4;
      const a=l*(.66+.34*strength),b=Math.sin(f*.91+cx*.1)*amp;
      const d=Math.sin(cy*.092+cx*.048-t*1.7)*1.45;
      c.fillStyle=ink;
      c.globalAlpha=alpha;
      c.beginPath();
      c.moveTo(px-a*.52,py-b);
      c.bezierCurveTo(px-a*.19,py+d-b,px+a*.2,py-d,px+a*.48,py+b);
      c.bezierCurveTo(px+a*.2,py-d+.23*amp,px-a*.19,py+d-b+.41*amp,px-a*.52,py-b);
      c.fill();
      if(curl){
        c.strokeStyle=ink;c.lineWidth=.58;
        c.beginPath();c.moveTo(px+a*.48,py+b);
        c.bezierCurveTo(px+a*.53,py+b-2.5*side,px+a*.24,py-4*side,px+a*.22,py-1*side);
        c.stroke();
      }
      if(alpha>.055){
        c.fillStyle=light;c.globalAlpha=alpha*.74;
        c.beginPath();
        c.moveTo(px-a*.36,py-b-.6);
        c.quadraticCurveTo(px,py-b*.45-1.65,px+a*.28,py+b-.95);
        c.quadraticCurveTo(px,py-b*.45-.48,px-a*.36,py-b-.6);
        c.fill();
      }
    }
    c.restore();
  }
}
