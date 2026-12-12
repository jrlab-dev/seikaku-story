import {planFor} from './endings.mjs';
import {evaluateEnding} from './story_rules.mjs';
import {siteHouses,NAME} from './puzzle_houses.mjs';

const brothers={straw:'長男',wood:'次男',brick:'三男'};

export function turningPoint(ending){
 const plan=planFor(ending);
 if(ending.duels?.length) return plan.branch+(ending.duels.length-1)*48;
 return plan?.branch??197.5;
}

export function endingReview(ending,mode,cast){
 const site=ending.id.split('_').at(-1);
 if(ending.duels){
  const last=ending.duels.at(-1);
  const lines=ending.duels.map(d=>{
   const pig=brothers[d.site],tally='おおかみ '+d.attack+'、'+pig+' '+d.defence+'。';
   if(d.winner==='wolf')return tally+'おおかみが戸の支えを突破。';
   return tally+(d.attack===d.defence?'同点。先に戸の支えを点検した'+pig+'が守り切った。':pig+'の備えに、おおかみは引き返した。');
  });
  return {title:last.winner==='wolf'?'おおかみが三軒の戸を突破した':brothers[last.site]+'の備えがみんなを守った',lines,score:null};
 }
 const houses=siteHouses(cast);
 const reasons={
  peace:'おおかみが「話をしよう」と声をかけると、長男も戸を開けて耳をかたむけました。ふたりの協調性が重なった場面です。',
  wolf_leaves:'家がくずれる音に、おおかみ自身がびっくり。音に敏感なおおかみは、追いかけるのをやめて帰りました。',
  all_fall:'三男が建てた'+NAME[houses.brick.visual]+'も、おおかみの息に耐えられません。三びきは家から逃げ出しました。',
  bomb:'新しい方法を考えて最後まで試すおおかみは、息で壊せなかった'+NAME[houses.brick.visual]+'を発明で吹き飛ばしました。',
  bomb_backfire:'おおかみは新しい道具を試しました。けれど三男が選んだ'+NAME[houses.brick.visual]+'にはね返されました。',
  calm_leave:'火に当たっても、おおかみはあわてません。感受性を低くしたこの配役では、落ち着いて家を離れます。',
  original:'息でびくともしないれんがの家を見て、おおかみは煙突を思いつきました。ところが火の熱さにびっくりして、逃げ帰りました。',
  no_chimney:'おおかみは何度も息を吹きます。同じやり方で粘ったので、煙突から入る考えにはたどりつきませんでした。'
 };
 let why=reasons[ending.id]??ending.reasons[0];
 if(ending.id.startsWith('karakuri_'))why=brothers[site]+'は新しい仕掛けを考え、動くかどうか確かめました。おおかみが吹くと、見張りロボが動き出します。';
 if(ending.id==='straw_holds'||ending.id==='wood_holds'){
  const owner=ending.id.split('_')[0];
  why=brothers[owner]+'の'+NAME[houses[owner].visual]+'は、このおおかみの息より丈夫でした。二度吹かれても、家は立ったままです。';
 }
 let title=ending.title;
 if(ending.id==='peace')title='長男とおおかみが友だちになった';
 if(ending.id.startsWith('karakuri_'))title=brothers[site]+'の見張りロボが家を守った';
 return {title,lines:[why],score:mode==='strategy'?null:ending.completion};
}

const experiments={
 peace:['pig_straw',3],straw_holds:['pig_straw',1],wood_holds:['pig_wood',1],
 karakuri_straw:['pig_straw',0],karakuri_wood:['pig_wood',0],karakuri_brick:['pig_brick',0],
 wolf_leaves:['wolf',4],all_fall:['pig_brick',1],bomb:['wolf',0],bomb_backfire:['pig_brick',4],
 brick_two_blows:['wolf',1],no_chimney:['wolf',0],calm_leave:['wolf',4],original:['wolf',4],
 strategy_win:['pig_straw',1],strategy_hold_straw:['pig_straw',1],strategy_hold_wood:['pig_wood',1],strategy_hold_brick:['pig_brick',1]
};
const factors=['開放性','誠実性','外向性','協調性','感受性'],levels=['','低い','やや低い','ふつう','高い','最高'];
export function nextExperiment(ending,mode,cast){
 const preferred=experiments[ending.id];
 const dials=Object.keys(cast).flatMap(role=>factors.map((_,index)=>[role,index]));
 if(preferred)dials.unshift(preferred);
 for(const [role,index] of dials){
  const old=Number(cast[role][index]),who=role==='wolf'?'おおかみ':brothers[role.slice(4)];
  const alternatives=[1,2,3,4,5].filter(n=>n!==old).sort((a,b)=>Math.abs(a-old)-Math.abs(b-old));
  for(const value of alternatives){
   const digits=[...cast[role]];digits[index]=String(value);
   const next={...cast,[role]:digits.join('')};
   const result=evaluateEnding(next,{mode});
   if(result.id!==ending.id){
    const start=Math.max(41,Math.min(turningPoint(ending),turningPoint(result))-4);
    const text=who+'の'+factors[index]+'を「'+levels[old]+'」から「'+levels[value]+'」に変える';
    return {cast:next,text,start};
   }
  }
 }
 return null;
}
