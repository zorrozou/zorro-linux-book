// Boat centres are waterline points in the 16,384 × 656 registration image.
// Each silhouette follows the ink of one original vessel. Moorings hidden by
// trees or bank masonry stay put. The two skiffs at 7,832 and 7,876 sail in convoy.
function vessel(x, y, length, silhouette, route, details = {}) {
  const [toX, toY, bend, seconds, rest, offset] = route;
  return {
    x, y, fromX: x, length, mask: new Path2D(silhouette), toX, toY, bend, seconds, rest, offset,
    // Local water repairs [centre x/y, radii, sample translation x/y].
    water: [[0, -3, length * .65 + 2, 7, 0, 15]],
    ...details,
  };
}

const fleet = [
  // The long open reach beyond the first village.
  vessel(13908, 391, 25, 'M-13.8 -2 L-11 -2.8 -9.8 -4.5 -7 -4 -5.3 -4.6 -5.2 -16.6 -4 -16.7 -4 -5.2 6.8 -6 8.2 -7.7 10.4 -7 10.4 -5.7 13 -5.4 Q6 2 -10 -.2Z',
    [14766, 336, -8, 165, 17, 209], { mast: [-4.6,-16, 9], water: [[0,-7,17,14,0,29]] }),
  vessel(13784, 426, 11, 'M-8 0 L-5 -9 -4 -11 -3 -22 -1 -22 0 -12 3 -17 5 -17 6 -11 3 -3 0 0 -4 -1Z',
    [13724, 464, 2, 70, 15, 50], { water: [[-1,-10,10,15,-20,0]] }),
  vessel(13665, 515, 36, 'M-18 -4 L-13 -5 -12 -9 -9 -8 -8 -4 8 -3 10 -6 12 -6 13 -3 19 -4 12 0 3 1 -9 0Z',
    [14005, 500, -12, 86, 18, 34], { oar: [-12,-5,-12], water: [[-3,-3,28,9,0,20]] }),
  vessel(13427, 526, 48, 'M-25 -5 L-20 -10 -15 -7 -12 -7 -11 -5 -3 -5 -4 -9 2 -11 5 -10 9 -5 13 -5 14 -2 26 -4 21 0 3 1 -14 1Z',
    [14021, 569, 4, 97, 19, 155], { oar: [-17,-6,-12], water: [[0,-4,33,10,0,20]] }),

  // Far channel above the pavilion. Narrow wakes recede in the green wash.
  vessel(11683, 369, 15, 'M-8 -2 L-6 -3 3 -1 8 -2 6 0 -3 1Z', [11517, 360, 4, 78, 14, 91],
    { water: [[0,-1,12,4,0,-9]] }),
  vessel(11722, 378, 27, 'M-14 -2 L-12 -4 -6 -3 -4 -5 -2 -3 9 -3 11 -5 14 0 9 0 -3 1 -4 -1Z',
    [11542, 388, 0, 71, 10, 10], { water: [[0,-2,18,6,0,-13]] }),
  vessel(11549, 414, 14, 'M-8 -2 L-5 -4 3 -2 4 -4 8 -1 5 1 -6 0Z',
    [11583, 462, 1, 46, 13, 80], { water: [[0,-1,10,5,0,11]] }),
  vessel(11605, 418, 15, 'M-8 -2 L-5 -4 -3 -2 3 -2 6 -4 8 -1 3 1 -6 0Z',
    [11665, 468, -4, 57, 8, 25], { water: [[0,-1,11,5,0,12]] }),
  vessel(11636, 408, 17, 'M-9 -3 L-5 -4 4 -2 6 -4 9 -2 5 1 -5 0Z',
    [11555, 400, -2, 50, 12, 43], { water: [[0,-1,11,5,0,-11]] }),
  vessel(11705, 430, 16, 'M-8 -2 L-4 -4 2 -2 5 -4 8 -2 6 1 -6 0Z',
    [11764, 459, 3, 54, 14, 70], { water: [[0,-1,11,5,0,12]] }),

  // Separate lanes below the bridge footings. Sample shore and water separately
  // where a mast overlaps the bank. Preserve the tied boat below the right pier.
  vessel(11923, 580, 60,
    'M-30 -6 L-27 -6 -27 -7.7 -24 -8.9 -23.5 -10.6 -22.8 -10.6 -22.5 -9 -17 -9 -16.4 -11.8 -15.8 -12.2 -15.1 -11.2 -15 -9.4 -10 -10.2 6 -10.1 6.35 -18 7.24 -18 7.1 -10 9 -10.4 13 -8 14 -9 21.4 -9.1 22 -10.2 22.8 -10.4 23.2 -9.2 24.2 -8.2 23.7 -7.1 29.9 -6 Q28 -2.2 24 -2.1 C4 1.7 -22 .2 -30 -6Z',
    [11727, 586, 5, 84, 16, 29],
    // Leave room for the scull beside the boat tied at the pier.
    { fromX: 11898, mast: [6.8,-19,-16], oar: [23,-7.6,12], water: [
        [-16,-11,3,3,-18,-1],[2,-15,13,4,-44,2],[11,-15,11,4,-48,2],
        [-7,-6,35,7,-11,17], [18,-6.5,14,4.9,-61,12], [-18,-1,14,3,0,11],
        [20,-8,11,5,93,16,.29], [28,-7,10,5,92,16,.41],
        [14,-7,11,4,93,16,.16], [29,-10,7,4,9,0,.32]
      ] }),
  vessel(12126, 606, 48,
    'M-25 -11 L-21 -11.4 -16 -8.6 Q-10 -10 7 -10 L7.4 -31.5 8.05 -31.5 8.1 -9.6 13 -8.7 18 -10 18.1 -11.5 18.7 -12.8 19.35 -12.8 19.35 -11.7 20.6 -11.8 20.6 -11.3 19.7 -10.9 19.7 -10 24 -10 Q22 -4.3 8 -1.6 Q-8 1.1 -18 -3.5 L-22 -7Z',
    [11806, 624, 10, 96, 22, 180],
    { mast: [7.7,-31,-16], oar: [19.8,-11.2,12],
      water: [
        [7.8,-26,1.65,6.5,-4,0], [4,-19,8,4,-17,0], [1,-15,13,4,-26,0],
        [11,-14,12,3,-27,0], [-18,-6,14,6,0,19], [0,-5,25,6,0,18], [16,-6,11,5,0,17],
        [-19,-12,8,3,-15,-2,.4], [-6,-12,10,3,-26,-2,.46],
        [5,-12,8,3,-36,-2,.45], [16,-12,10,3,-46,-2,.42]
      ] }),

  // Rim of the lake, the lift-net fishermen and a return across open water.
  vessel(9035, 586, 37, 'M-19 -4 L-13 -5 -10 -8 -9 -5 -1 -5 0 -8 2 -8 2 -5 12 -6 14 -10 16 -9 16 -6 20 -5 Q5 3 -13 0Z',
    [9376, 571, -15, 82, 16, 142], { oar: [14,-6,12], water: [[3,-4,27,9,0,-19]] }),
  vessel(8952, 598, 42, 'M-22 -7 L-17 -8.3 -15 -6 -14 -10 -11 -6 -4 -6 -3 -9.4 -2.5 -9.4 -1.9 -7 4 -7 4 -12 8 -11 11 -8 16 -8 18.3 -9.7 19.5 -10 20 -7 18 -3 10 -1 6 0 -9 1 -10 0 -19 -1Z',
    [8602, 583, -9, 98, 24, 21],
    { liftNet: true, oar: [18,-8,9], water: [[-14,-9,40,13,-10,-23],[11,-7,18,8,0,-19]] }),
  vessel(9001, 606, 30, 'M-15 -3 L-13 -7 -10 -6 -10 -3 10 -3 12 -6 15 -5 16 -3 12 0 0 1 -11 0Z',
    [9390, 627, 6, 91, 14, 67], { oar: [-12,-5,-10], water: [[-1,-2,23,7,0,15]] }),
  vessel(8661, 444, 19, 'M-10 -2 L-4 -4 4 -10 10 -9 10 -4 7 -1 -9 1Z',
    [8374, 463, -6, 87, 15, 96], { water: [[0,-4,15,9,0,19]] }),

  // Convoy, cove, mountain narrows.
  vessel(7876, 403, 30, 'M-17 -6 L-7 -5 3 -4 4 -18 5 -18 5 -5 12 -4 16 0 2 0 -14 -2Z',
    [8063, 390, 4, 106, 13, 57], { convoy: true, mast: [4,-17,-10], oar: [11,-1.8,15], water: [[2,-7,23,14,0,31],[21,0,11,4,0,10]] }),
  vessel(7832, 405, 34, 'M-17 -4 L-14 -6 -12 -4 3 -5 4 -18 6 -18 6 -5 11 -4 14 -6 17 -2 7 0 -9 -1Z',
    [8019, 392, 4, 106, 13, 56], { convoy: true, mast: [5,-17,-10], oar: [13,-2,12], water: [[0,-7,22,15,0,29],[23,0,7,4,0,12]] }),
  vessel(7135, 638, 23, 'M-12 -5 L-9 -9 -6 -8 -7 -5 6 -2 9 -6 12 -3 11 0 4 1 -9 -2Z',
    [7029, 608, 3, 45, 18, 43], { oar: [-9,-5,-7], water: [[0,-4,17,8,-32,-1]] }),
  vessel(5540, 600, 21, 'M-9 -13 L-4 -16 0 -12 7 -10 10 -6 14 -6 15 -3 11 -4 8 0 Q-10 2 -9 -13Z',
    [5509, 572, 1, 46, 12, 17], { oar: [12,-5,9], water: [[4,-5,20,15,-34,0]] }),

  // Market boats coming out of the fishing villages.
  vessel(4294, 530, 48, 'M-24 -5 L-18 -4 -17 -8 -14 -7 -14 -4 -10 -3 -9 -6 7 -6 14 -4 18 -6 20 -5 20 -2 25 -3 21 0 3 1 -17 -2Z',
    [4088, 525, 4, 62, 13, 10], { oar: [18,-3.4,10], water: [[-2,-3,31,7,-7,16]] }),
  vessel(3867, 563, 22, 'M-12 -3 L-10 -7 -8 -6 -7 -3 7 -3 10 -7 12 -5 11 -1 -7 1Z',
    [4154, 548, 6, 75, 12, 59], { oar: [-9,-4,-8], water: [[0,-2,16,7,0,14]] }),
  vessel(4284, 592, 40, 'M-18 -7 L-15 -8.8 -15.7 -11.4 -12 -10.9 -11.3 -11.5 -10 -10.8 Q-13.5 -20 -12.8 -24 L-8.6 -34.3 -7.3 -34.7 -7.2 -14 -5.7 -15.2 -4.2 -15 -3.6 -13.7 12 -13 14.1 -14.8 15.8 -15.5 17 -14.2 18 -10 21 -8 22 -4 18 -6 18 -.8 15 -.8 15 -6 Q5 2 -12 0Z',
    [3895, 621, 9, 103, 16, 27], { mast: [-8,-34,-9], oar: [-14,-8,-17], water: [[-10,-20,6,18,13,-8],[-3,-6,32,13,0,27]] }),
  vessel(3639, 600, 19, 'M-10 -7 L-8 -10 -6 -10 -4 -6 6 -3 6 -7 9 -8 10 -5 9 0 Q-6 0 -10 -7Z',
    [3830, 580, 9, 58, 19, 51], { oar: [-7,-7,-10], water: [[-3,-5,19,9,0,19]] }),
  vessel(3369, 555, 22, 'M-12 -2 L-7 -3 -6 -6 -4 -6 -4 -3 8 -5 12 -6 10 -4 -1 0 -10 1Z',
    [3583, 569, 6, 54, 21, 19], { oar: [-6,-4,-9] }),
  vessel(3247, 626, 26, 'M-14 -9 L-10 -13 -7 -10 -7 -6 -2 -9 1 -7 4 -3 10 -8 13 -7 12 -4 15 -4 Q3 6 -14 -9Z',
    [3030, 613, 3, 59, 17, 73], { oar: [-9,-8,-9], water: [[0,-6,20,11,0,-23]] }),
  vessel(2964, 525, 27, 'M-14 -4 L-10 -5 -9 -8 -7 -6 -7 -4 8 -3 9 -8 12 -7 13 -3 11 -1 2 0 -10 -1Z',
    [2868, 519, 0, 45, 12, 68], { oar: [-9,-4,-9], water: [[-1,-3,19,7,-4,15]] }),
  vessel(2782, 556, 28, 'M-15 -1 L-10 -5 -7 -6 -7 -2 5 -3 9 -6 11 -5 11 -4 15 -4 11 0 -6 1Z',
    [2565, 535, 1, 67, 11, 29], { oar: [-9,-4,-9], water: [[0,-2,20,8,0,18]] }),
  vessel(2781, 604, 39, 'M-21 -3 L-17 -4 -16 -9 -13 -9 -13 -4 -5 -4 -4 -6 0 -6 2 -4 14 -6 15 -10 17 -10 20 -7 17 -5 Q2 1 -14 0Z',
    [3043, 582, -4, 64, 17, 87], { oar: [-15,-4.7,-10], water: [[0,-5,27,9,0,18]] }),

  // Open water before the closing inscription.
  vessel(2570, 459, 21, 'M-11 -2 L-8 -4 -7 -2 4 -4 6 -7 8 -6 11 -4 0 -1 -9 0Z',
    [2321, 472, 3, 68, 10, 39], { oar: [6,-5,9], water: [[4,-3,19,7,0,-14]] }),
  vessel(2122, 443, 19, 'M-10 -2 L-7 -4 -5 -3 4 -5 6 -7 10 -6 8 -4 -3 0 -9 0Z',
    [1818, 423, -1, 79, 9, 113], { oar: [-7,-3,-7] }),
  vessel(1544, 423, 26, 'M-13 -3 L-7 -5 -6 -3 8 -4 12 -4 13 -2 9 0 -6 0Z',
    [1721, 406, 4, 57, 14, 47], { oar: [-7,-3,-7] }),
  vessel(1603, 458, 40, 'M-21 -5 L-15 -6 -14 -8 -13 -7 -12 -6 4 -7 4 -22 6 -22 6 -7 12 -7 13 -4 17 -6 20 -4 17 -1 5 0 -6 -1Z',
    [2213, 489, -2, 128, 17, 83], { mast: [5,-21,-10], oar: [17,-4,13], water: [[2,-9,26,16,0,32],[24,0,10,4,0,11]] }),
];

const convoyLead = fleet.find(boat => boat.convoy);
const tau = Math.PI * 2;
const ink = '#30291c', glint = '#b7ad82', shadow = '#353e29';

function line(c, color, alpha, weight, x, y, a, b, u, v) {
  c.strokeStyle = color;
  c.globalAlpha = alpha;
  c.lineWidth = weight;
  c.beginPath();
  c.moveTo(x, y);
  c.quadraticCurveTo(a, b, u, v);
  c.stroke();
}

// Feather repairs across successively smaller ovals to preserve the grain.
// Draw *all* repairs before hulls, even when a different boat crosses a mooring.
function restore(c, {source}, boat) {
  for (const [x,y,rx,ry,tx,ty,opacity=1] of boat.water) {
    const cx = boat.x + x, cy = boat.y + y;
    for (let i = 2; i >= 0; i--) {
      const w = rx + i, h = ry + i * .7;
      c.save();
      c.beginPath();
      c.ellipse(cx, cy, w, h, 0, 0, tau);
      c.clip();
      c.globalAlpha = opacity * [1, .39, .13][i];
      source(c, cx - w + tx, cy - h + ty, 2*w, 2*h, cx - w, cy - h, 2*w, 2*h);
      c.restore();
    }
  }
}

// Oar-driven, double-ended craft can be backed out without mirroring the
// painting. Glide to a stop, rest, then change the stroke for the return trip.
function crossing(b, phase) {
  const period = b.seconds + b.rest;
  const p = (phase + b.offset) % (period * 2);
  const v = (p % period) / b.seconds;
  const forward = p < period;
  const ramp = .135;
  const d = Math.min(v, 1 - v);
  const drift = Math.max(0, Math.min(1, d / ramp));
  const end = Math.max(0, d);
  const step = (end < ramp ? end * end / (2 * ramp) : end - ramp / 2) / (1 - ramp);
  const t = (v < .5) === forward ? step : 1 - step;
  const rest = v > 1 ? (v - 1) * b.seconds / b.rest : 0;
  const rate = drift * (forward ? 1 : -1) / ((1-ramp) * b.seconds);
  return {
    x: b.fromX + (b.toX - b.fromX) * t,
    y: b.y + (b.toY - b.y) * t + b.bend * (4*t*(1-t)),
    speed: drift * (forward ? 1 : -1) * Math.sign(b.toX - b.fromX),
    // Tangent to the painted route, in pixels per second of the boat clock.
    dx: (b.toX-b.fromX) * rate,
    dy: (b.toY-b.y + 4*b.bend*(1-2*t)) * rate,
    rest,
  };
}

// A few broken brush marks, their brightest part just beneath the hull.
function wake(c, length, clock, motion, damp) {
  const {dx,dy,speed} = motion;
  const k = length * .5, power = Math.abs(speed) * damp;
  line(c, shadow, .28, 1.1, -k*.89, -.82, -k*.3, 2, k*.84, -.71);
  line(c, glint, .078, .44, -k*.46, .62, -k*.3, 1.41, k*.28, .62);
  if (power < .01) return;
  // Follow the waterline left behind, including the inlets that turn toward us.
  // The marks disperse outwards in the water while the hull glides past.
  const aft = -Math.sign(speed);
  for (let i = 0; i < 6; i++) {
    const f = (i * .18 + clock * .22) % 1;
    const age = f / .22, side = i % 2 ? -1 : 1;
    const x = aft * k * .73 - age * dx;
    const y = .67 - age * dy + (.45 + 2.55*f) * side + .21 * Math.sin(clock*1.38 + i);
    const intensity = power * Math.sin(Math.PI*f) * (1 - .42*f);
    line(c, ink, .18*intensity, .47, x,y, x+.14*k*aft,y+.68*side, x+.31*k*aft,y+.74*side);
    line(c, glint, .13*intensity, .49, x-.04*k*aft,y+.34, x+.09*k*aft,y+.48+.63*side, x+.2*k*aft,y+.4+.57*side);
  }
}

function row(c, [x,y,length], phase, frequency, {speed,dx,dy}, damp) {
  const side = Math.sign(length);
  const push = Math.sin(phase);
  const dip = Math.cos(phase);
  const power = Math.abs(speed) * damp;
  const shift = speed * push * damp;
  const stroke = Math.abs(length)*.19;
  const tipX = x + length - shift * stroke;
  const tipY = .82 + (1.86*dip - .44)*power;
  const hand = x - .47*side + .54*shift;
  const drop = y - .12 - .38*power*dip;

  // One tapered sleeve and wrist pivot around the seated figure in the scan.
  if (Math.abs(length) >= 10) {
    line(c, '#d1c4a2', .46, .47, x, y-1, hand, drop-.75, hand+.33*side, drop);
    line(c, ink, .46, .27, x-.2*side, y-.88, hand-.15, drop, hand+side*.54, drop+.14);
  }
  line(c, ink, .6, .5, hand, drop, .48*tipX+.52*hand, y*.54, tipX, tipY);
  line(c, ink, .55, .72, tipX-1.9*side, tipY-.08*(tipY-y), tipX-.75*side, tipY, tipX+.24*side, tipY);

  // A short ring spreading from the previous stroke, fading on the recovery.
  const age = (phase/tau + .25) % 1;
  const radius = 1+age*6, weight = Math.sin(age*Math.PI)*power;
  const rx = x + length + speed*damp*stroke - dx*age/frequency;
  const ry = 1.22 - dy*age/frequency;
  line(c, shadow, .42*weight, .37, rx-radius, ry, rx, ry+.27*radius, rx+radius*.93, ry+.1);
  line(c, glint, .21*weight, .39, rx-radius*.61, ry+.57, rx, ry+.5+.21*radius, rx+radius*.52, ry+.6);
}

function rig(c, [x,y,width], phase, wind, speed, damp) {
  const foot = Math.min(-4.7, y*.32);
  // Reef when coming to rest or rowing against the wind. The stays remain
  // attached to the mast, even as a passing gust bellies the cloth.
  const fill = Math.max(0, wind * speed) * damp;
  const luff = x + width*(.12 + .64*fill);
  const swell = wind * (1.45 + .16*Math.sin(.57*phase)) * (.22+fill);
  // Loosely furled matting between the original mast and the stays.
  c.beginPath();
  c.moveTo(x,y+2);
  c.quadraticCurveTo(luff*.6+x*.4+swell*.3, y+2.4, luff, y+(foot-y)*.29);
  c.quadraticCurveTo(luff+swell, (foot+y)*.58, luff+.5*swell, foot-.7);
  c.lineTo(x,foot);
  c.fillStyle = '#b19a6f';
  c.globalAlpha = .035 + .22*fill;
  c.fill();
  line(c, ink, .34, .46, x, y+.5, x, (foot+y)*.5, x, foot);
  line(c, ink, .33, .3, x, y+1.5, x+width*.4, (foot+y)*.5, x+width, foot);
  line(c, ink, .25, .31, x, y+1, x+width*.12, (foot+y)*.5, x+width*.45, foot);
  for (let i = 1; i < 4; i++) {
    const v = (foot-y)*.16*i;
    line(c, ink, .06+.13*fill, .26, x, y+2+v, .5*(x+luff+swell), y+2+v, luff+swell*.44, y+(foot-y)*.29+v*.84);
  }
}

function liftNet(c, rest, rain) {
  // Stow the lift net clear of the water in transit. Lower it for the middle
  // part of a fishing stop, then hoist it before pushing away.
  const u = Math.min(1, .5*(1 - Math.cos(tau*rest)) * 1.6);
  const lower = u*u*(3-2*u) * (1-rain);
  const y = -15 + 4.5*lower;
  // The drop rope is knotted just inboard of the end of the spar.
  const knot = y + .72 - .61*lower;
  line(c, ink, .78, .48, -11,-5, -22,-11+lower, -35,knot);
  line(c, ink, .72, .34, -35,knot, -37,y, -39,y);
  line(c, ink, .79, .43, -11,-5, -1,-12-lower, 10,-17-3*lower);
  line(c, ink, .66, .38, -35,knot, -35,y+3, -35,y+6);
  for (let i = 0; i < 4; i++) {
    const edge = -44 + i*6;
    line(c, ink, .55, .27, -35,y+6, (edge-35)/2,y+7, edge, y+11.6 - (i%2));
  }
  if (lower>.72) line(c, glint, .38*(lower-.72), .43, -46,1, -35,1.9, -24,.95);
}

function sail(c, view, b, clock, motion) {
  const {x,y,speed,rest} = motion;
  const wind = view.wind(x,y), rain = view.rain(x,y);
  const damp = 1 - .58 * rain;
  const frequency = .28 + (b.x % 13) * .004;
  const phase = (clock*frequency + b.offset) * tau;
  const roll = .007*Math.sin(phase*.79) + .004*Math.cos(phase*.43) + .004*wind;
  c.save();
  c.translate(x, y);
  wake(c,b.length,clock+b.offset,motion,damp);
  c.globalAlpha = 1;
  c.translate(0, .19*Math.sin(phase*.66)+.11*Math.sin(phase*.27));
  // Keep the hull rigid while the crew changes stroke direction. It rocks
  // gently on the water even during a stop.
  c.rotate(roll);
  c.save();
  c.clip(b.mask);
  const span = b.length + 12;
  view.source(c, b.x - span/2, b.y - 38, span, 42, -span/2, -38, span, 42);
  c.restore();
  if (b.mast) rig(c, b.mast, phase, wind, speed, damp);
  if (b.liftNet) liftNet(c, rest, rain);
  if (b.oar) row(c, b.oar, phase, frequency, motion, damp);
  c.restore();
}

function visible(view, x, y) {
  return x >= view.x-110 && x <= view.x+view.w+110 && y >= view.y-15 && y <= view.y+view.h+42;
}

// The second moored hull overlaps the first by a few pixels.
const moored = new Path2D('M11941 580 L11945 578.9 11947 579 11956 578.5 11970 579 11970 589 11939 584Z');
let lastTime = -1;
export function boats(c, view) {
  const {t} = view;
  const dt = t - lastTime;
  c.save();
  c.lineCap = 'round';
  c.globalAlpha = 1;
  const convoyHeading = convoyLead.last?.speed || 0;
  for (const b of fleet) {
    // Accumulate a local delay instead of multiplying absolute time by rain
    // intensity. This also keeps offscreen travel continuous across zooms.
    if (lastTime < 0 || dt < 0) b.delay = 0;
    if (dt > 0 && dt < 1 && b.last) {
      // A single weather clock keeps the two ships of the convoy in formation.
      const x = b.convoy ? 7975 : b.last.x, y = b.convoy ? 400 : b.last.y;
      const wet = view.rain(x,y);
      const heading = b.convoy ? convoyHeading : b.last.speed;
      const breeze = b.mast ? view.wind(x,y)*heading : 0;
      b.delay += dt * (.42 * wet - .08 * breeze * (1-wet));
    }
    const clock = t - b.delay;
    const state = crossing(b, clock);
    b.last = state;
    if (visible(view,state.x,state.y)) sail(c, view, b, clock, state);
  }
  lastTime = t;
  c.restore();
}

// Resolve a landmark at the instant it is chosen. Leave the camera still
// afterwards so the vessel can sail through the frame.
export function vesselAt(origin,t) {
  const b=fleet.find(boat=>boat.x===origin);
  return b.last || crossing(b,t);
}

export function moorings(c,view) {
  for (const b of fleet) {
    if (visible(view,b.x,b.y)) restore(c, view, b);
  }
  if (visible(view,11952,582)) {
    c.save();
    c.clip(moored);
    view.source(c,11938,578,34,12,11938,578,34,12);
    c.restore();
  }
}
