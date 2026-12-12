import {TYPE_NAMES} from './play/web_J38/personality_text.mjs';
import {PRESETS,changesFor} from './test-settings.mjs?v=3';
import {normalizeCode} from './play/web_J38/strategy_rules.mjs';

const $=id=>document.getElementById(id);
const roles=[
 ['pig_straw','長男','straw'],['pig_wood','次男','wood'],
 ['pig_brick','三男','brick'],['wolf','おおかみ','wolf']
];
const traits=['開放性','誠実性','外向性','協調性','感受性'];
const hints=['新しい方法を試す','準備して確かめる','元気に動く','相手と力を合わせる','変化に気づく'];
const levels=['','低い','やや低い','ふつう','高い','最高'];
const valid=value=>/^[1-5]{5}$/.test(value);
const norm=s=>String(s).match(/(?:[?&](?:code|type)=|^)([1-5]{5})(?:[&#]|$)/)?.[1];
const q=new URLSearchParams(location.search);
const previous=history.state?.pigSelection;
const received=new URLSearchParams(location.hash.slice(1)).get('cast')??previous?.fromShort;
const fromShort=/^[1-5]{5}(,[1-5]{5}){3}$/.test(received??'');
if(fromShort){
 q.set('cast',received);
 q.set('mode','classic');
 history.replaceState({...history.state,pigSelection:{fromShort:received}},'',location.pathname+location.search);
}else if(previous?.cast){
 q.set('cast',previous.cast);
 q.set('mode',previous.mode);
 q.delete('me');
}
let saved,storedMode;
try {
 saved=JSON.parse(localStorage.getItem('story_three_pigs_cast'));
 storedMode=localStorage.getItem('story_three_pigs_mode');
} catch {}
let mode=(q.get('mode')??storedMode)==='strategy'?'strategy':'classic';
const cast={pig_straw:'33535',pig_wood:'55331',pig_brick:'33333',wolf:'11311'};
const input=(q.get('cast')??'').split(',');
roles.forEach(([id],i)=>{
 if(valid(saved?.[id]))cast[id]=String(saved[id]);
 if(valid(input[i]))cast[id]=input[i];
});
if(!fromShort && norm(q.get('me')))cast.pig_brick=norm(q.get('me'));

let selected=null,backup,chosen=null,analysis;
const roleButtons=new Map();
function edit(role){
 const prior=selected;
 selected=role;
 $('editor').hidden=!role;
 $('personal').open=false;
 $('mine-msg').textContent='';
 for(const [id,b] of roleButtons)b.setAttribute('aria-expanded',id===role);
 if(role) {
  backup=cast[role];
  $('who').textContent=roles.find(([id])=>id===role)[1]+'の性格';
  updateFactors();
  $('editor').scrollIntoView({block:'nearest'});
  $('done').focus({preventScroll:true});
 } else if(prior){
  roleButtons.get(prior).focus({preventScroll:true});
  $('launch').scrollIntoView({block:'nearest'});
 }
}
for(const [id,label,img] of roles){
 const b=document.createElement('button');
 b.setAttribute('aria-label',label+'の性格を変える');
 b.setAttribute('aria-expanded','false');
 b.setAttribute('aria-controls','editor');
 b.innerHTML=`<img width="80" height="100" alt="" src="../assets/role-${img}.png">${label}`;
 b.onclick=()=>edit(selected===id?null:id);
 roleButtons.set(id,b);
 $('cast').append(b);
}
$('done').onclick=$('accept').onclick=()=>edit(null);
$('undo').onclick=()=>{
 cast[selected]=backup;
 $('mine-msg').textContent='';
 update('この役を、変更前の性格に戻しました。');
};
$('apply').onclick=()=>{
 const code=norm($('mine').value.trim());
 if(!code){$('mine-msg').textContent='結果のURLか、1〜5の数字を5つ入れてね。';return;}
 cast[selected]=code;
 $('mine-msg').textContent=$('who').textContent+'に診断結果を使いました。';
 update('診断結果を反映しました。');
};
$('mine').onkeydown=e=>{if(e.key==='Enter')$('apply').click();};
for(const [i,name] of traits.entries()){
 const group=document.createElement('div');
 group.className='factor';
 group.innerHTML=`<b>${name}</b><small>${hints[i]}</small><div class="seg"></div>`;
 const row=group.querySelector('.seg');
 for(let v=1;v<=5;v++){
  const button=document.createElement('button');
  button.textContent=levels[v];
  button.onclick=()=>{
   if(cast[selected][i]===String(v))return;
   const digits=[...cast[selected]];
   digits[i]=String(v);
   cast[selected]=digits.join('');
   $('mine-msg').textContent='';
   update(name+'を「'+levels[v]+'」にしました。');
  };
  row.append(button);
 }
 $('factors').append(group);
}
function updateFactors(){
 const code=cast[selected];
 $('type').textContent=TYPE_NAMES[normalizeCode(code)]??'';
 $('undo').disabled=code===backup;
 $('factors').querySelectorAll('.seg').forEach((row,i)=>{
  [...row.children].forEach((button,j)=>{
   const value=String(j+1);
   const change=analysis.changes[selected][i].some(c=>c.value===value);
   button.setAttribute('aria-pressed',code[i]===value);
   button.toggleAttribute('data-change',change);
   button.setAttribute('aria-label',traits[i]+'を'+levels[j+1]+'にする'+(change?'（話が変わる）':''));
  });
 });
}
const chooser=$('story-preset');
for(const p of PRESETS)chooser.add(new Option(p.label,p.id));
function applyPreset(){
 if(!chosen)return;
 mode=chosen.mode??'classic';
 Object.assign(cast,chosen.cast);
 edit(null);
 update('選んだ結末に合わせて4人の性格を変えました。');
}
chooser.onchange=()=>{
 chosen=PRESETS.find(p=>p.id===chooser.value);
 $('reset-preset').hidden=!chosen;
 applyPreset();
};
$('reset-preset').onclick=applyPreset;
$('story-mode').onchange=()=>{
 mode=$('story-mode').value;
 chosen=null;
 chooser.value='';
 $('reset-preset').hidden=true;
 update('ルールを変えました。');
};
function showSpoilers(){
 if(!$('spoilers').open)return;
 $('current-flow').textContent='今の結末　'+analysis.current.label;
 $('changes').replaceChildren();
 for(const [id,label] of roles)analysis.changes[id].forEach((choices,i)=>{
  if(!choices.length)return;
  const p=document.createElement('p');
  const title=document.createElement('b');
  title.textContent=label+'の'+traits[i]+'だけ変えると';
  p.append(title);
  for(const option of choices)p.append(document.createElement('br'),levels[option.value]+' → '+option.label);
  $('changes').append(p);
 });
}
$('spoilers').ontoggle=showSpoilers;
function update(message=''){
 const before=analysis?.current.id;
 analysis=changesFor(cast,mode);
 $('story-mode').value=mode;
 $('ready').textContent=mode==='strategy'?'攻略と防衛で遊ぼう！':!message&&fromShort?'短いお話と同じ4人です。':'このまま始められるよ。';
 $('hint').hidden=$('launch').hidden=false;
 $('rule').textContent=mode==='strategy'?'開放性と誠実性の合計で勝負。引き分けなら、先に点検したこぶたが守り切ります。':'原作と同じ結末になると、ストーリー完成度は100％。ほかの結末も探してみよう。';
 $('goal').textContent=mode==='strategy'?'おおかみの工夫と、こぶたの備え。どっちが勝つかな？':'おおかみが来た！ どの家なら、みんなを守れるかな？';
 if(selected)updateFactors();
 showSpoilers();
 const lineup=roles.map(([id])=>cast[id]).join(',');
 const url='play/web_J38/?cast='+lineup+'&mode='+mode;
 $('play').href=$('preset-play').href=url;
 $('turn-play').href=url+'&start=turn';
 if(message){
  $('feedback').textContent=message+(before!==analysis.current.id?' お話が変わったよ！':'');
  try{
   history.replaceState({...history.state,pigSelection:{cast:lineup,mode}},'');
   localStorage.setItem('story_three_pigs_cast',JSON.stringify(cast));
   localStorage.setItem('story_three_pigs_mode',mode);
  }catch{$('feedback').textContent+=' この画面だけで変更しています。';}
 }
}
update();
