import {preparePerches,drawPerches} from './perches.js';
import {prepareJoints,drawJoints} from './gestures.js';
import {backing,pennants} from './pennants.js';
import {prepareCanal,drawCanal} from './canal.js';
import {prepareCrowd,drawCrowd} from './crowd.js?v=bian2';
import {rain,smoke} from './air.js?v=bian2';
import {lines,takes} from './program.js?v=bian2';

// Shots are bound to the spoken clauses. Re-recording an earlier line must
// not uncouple the mast, the bucket, or the musical downbeat from the hand.
function onset(phrase,key) {
  const [start,end]=takes[key];
  return lines.find(([t,s])=>t>=start&&t<end&&s.includes(phrase))?.[0]??start;
}
const cues={pour:onset('哗',15)+1.07,mast:onset('桅杆',18)};
export function prepareScene(ctx,box) {
  ctx.save();
  preparePerches(ctx,box);
  prepareJoints(ctx,box);
  backing(ctx,box);
  prepareCanal(ctx,box);
  ctx.restore();
  ctx.save();
  prepareCrowd(ctx,box);
  ctx.restore();
}

export function drawScene(ctx,v) {
  ctx.save();
  // Match the existing perching and market cycles to their narration.
  drawPerches(ctx,v.screening?{...v,t:v.t-takes[25][0]+592.3}:v);
  drawJoints(ctx,v);
  drawCanal(ctx,v,v.t,v.screening?cues:undefined);
  ctx.restore();
  ctx.save();
  pennants(ctx,v);
  drawCrowd(ctx,v,v.t,v.screening?v.t-takes[30][0]+741.3:v.t);
  ctx.restore();
  smoke(ctx,v);
  rain(ctx,v);
}
