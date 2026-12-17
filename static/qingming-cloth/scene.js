import {preparePerches,drawPerches} from './perches.js';
import {prepareJoints,drawJoints} from './gestures.js';
import {backing,pennants} from './pennants.js';
import {prepareCanal,drawCanal} from './canal.js';
import {prepareCrowd,drawCrowd} from './crowd.js';
import {rain,smoke} from './air.js?v=bian1';
import {lines,takes} from './program.js?v=bian1';

// Shots are bound to the spoken clauses. Re-recording an earlier line must
// not uncouple the mast, the bucket, or the musical downbeat from the hand.
const onset=(phrase,key)=>lines.find(([t,s])=>t>=takes[key][0]&&s.includes(phrase))?.[0]??takes[key][0];
const cues={pour:[onset('哗',21)+.6,onset('往外倒水',53)+1.3],mast:onset('桅杆',25)};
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
  drawPerches(ctx,v);
  drawJoints(ctx,v);
  drawCanal(ctx,v,v.t,v.screening?cues:undefined);
  ctx.restore();
  ctx.save();
  pennants(ctx,v);
  drawCrowd(ctx,v,v.t);
  ctx.restore();
  smoke(ctx,v);
  rain(ctx,v);
}
