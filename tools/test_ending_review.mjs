import assert from 'node:assert/strict';
import {PRESETS} from '../three-pigs/test-settings.mjs';
import {evaluateEnding} from '../three-pigs/play/web_J38/story_rules.mjs';
import {endingReview,nextExperiment,turningPoint} from '../three-pigs/play/web_J38/ending_review.mjs';
import {normalizeCast} from '../three-pigs/play/web_J38/strategy_rules.mjs';
import {setStoryMode} from '../three-pigs/play/web_J38/personality_story.mjs';
import {setCast,selectBranch,sampleStory,STORY_DURATION} from '../three-pigs/play/web_J38/story_timeline.mjs';

for(const p of PRESETS){
 const mode=p.mode??'classic';
 setStoryMode(mode);setCast(p.cast);selectBranch('normal');
 const ending=evaluateEnding(p.cast,{mode}),turn=turningPoint(ending);
 assert.ok(turn>41&&turn<STORY_DURATION,p.id);
 const review=endingReview(ending,mode,normalizeCast(p.cast));
 assert.ok(review.title&&review.lines.every(Boolean));
 assert.equal(review.score,mode==='strategy'?null:ending.completion);
 if(ending.duels){
  assert.equal(sampleStory(turn).strategy.site,ending.duels.at(-1).site);
  for(const t of [58.84,80.34,106.84,106.94,107.04,107.14]){
   for(const actor of sampleStory(t).actors.filter(a=>a.visible&&a.motion==='walk')){
    assert.ok(Number.isFinite(actor.motionTime)&&actor.motionTime>=0,p.id+' '+t);
   }
  }
 }else if(p.id!=='original')assert.equal(sampleStory(turn).personality.ending.id,p.id);
 const next=nextExperiment(ending,mode,p.cast);
 assert.ok(next,p.id);assert.notEqual(evaluateEnding(next.cast,{mode}).id,ending.id);
 const before=Object.values(p.cast).join(''),after=Object.values(next.cast).join('');
 assert.equal([...after].filter((n,i)=>n!==before[i]).length,1);
 if(p.id==='straw_holds'||p.id==='karakuri_straw'){
  assert.doesNotMatch(sampleStory(52).scene.caption,/結び目/);
  assert.doesNotMatch(sampleStory(56.5).scene.caption,/ほどけ/);
 }
 if(p.id==='karakuri_straw')assert.doesNotMatch(sampleStory(42).scene.caption,/わら/);
 if(p.id==='karakuri_wood')assert.match(sampleStory(160.5).scene.caption,/もうひと息/);
}
// A custom strategy cast can negotiate before any house is attacked.
const custom={...PRESETS[0].cast,wolf:'55351'};
const peace=evaluateEnding(custom,{mode:'strategy'});
assert.equal(peace.id,'peace');
assert.equal(endingReview(peace,'strategy',normalizeCast(custom)).score,null);
assert.equal(turningPoint(peace),127);
assert.ok(nextExperiment(peace,'strategy',custom));
console.log('18 endings, 18 one-dial experiments, animation boundaries and negotiated strategy ending passed');
