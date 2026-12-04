import {delivery, judge, readChallenge, score, compare, lastBall, legalCard} from './rules.mjs';
import {makePitch} from './pitch.mjs';

const $ = id => document.getElementById(id);
const challenge = readChallenge(location.hash);
const shots = [...document.querySelectorAll('[data-aim]')];
let card='', phase='intro', began=0, raf=0, ball, outcome, travel, follow;
let soundOn=false, pointer=null, hiddenAt=null;
const sounds = new Map();
const draw = makePitch($('pitch'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = {'6':'Tank six!','4':'Roof four!','2':'Line clip · two','W':'Window! Out','1':'A single','0':'Dot ball'};
const saveKey = challenge && 'rooftop.v1.'+challenge.seed+'.'+(challenge.target||'daily');
function store() { try { sessionStorage.setItem(saveKey,card); } catch {} }
function focus(el) { el.focus({preventScroll:true}); }
function show(id) {
  for(const view of ['intro','game','result'])$(view).hidden=view!==id;
  window.scrollTo(0,0);
}
function strip(el) {
  el.replaceChildren();
  for(let i=0;i<6;i++){
    const li=document.createElement('li'), v=card[i];
    li.textContent=v||'–';li.setAttribute('aria-label','Ball '+(i+1)+': '+(v==='W'?'wicket':v||'to come'));
    if(v)li.className=v==='4'||v==='6'?'scored boundary':'scored';
    el.append(li);
  }
}
function tally() {
  const {runs,wickets}=score(card);
  $('runs').textContent=runs+' / '+wickets;
  $('runs').setAttribute('aria-label',runs+' runs, '+wickets+' wickets');
  strip($('balls'));
}
function idle() {
  pointer=null;phase='idle';draw({phase});$('bowl').disabled=false;
  $('bowl').textContent='Bowl ball '+(card.length+1);
  shots.forEach(b=>b.disabled=true);
  $('hint').textContent=card.length===5?lastBall(card,challenge.target):'Swing as the ball reaches the ring.';
  $('hint').parentElement.classList.toggle('finish',card.length===5);
}
function start(replay) {
  if(replay){card='';store();}
  if(card.length===6){finish();return;}
  show('game');tally();idle();focus($('bowl'));
}
function begin() {
  if(phase!=='idle')return;
  phase='bowl';ball=delivery(challenge.seed,card.length);began=performance.now();
  $('bowl').textContent='Ball '+(card.length+1)+' in play';$('bowl').disabled=true;
  shots.forEach(b=>b.disabled=false);focus(shots[0]);frame(began);
}
function audio(file) {
  if(!soundOn)return;
  const clip=sounds.get(file);if(!clip)return;
  clip.currentTime=0;clip.play().catch(()=>{});
}
function strike(value,now) {
  if(phase!=='bowl'||hiddenAt!==null)return;
  pointer=null;phase='flight';outcome=value;began=now;card+=value;store();tally();
  follow=card.length===6&&(value==='6'||value==='4')&&!reduced.matches;
  travel=reduced.matches?360:follow?1080:760;
  shots.forEach(b=>b.disabled=true);$('hint').textContent=names[value];
  audio(value==='0'||value==='W'?'dot':'crack');if(value==='6')audio('tank');
}
function swing(aim) {
  if(phase!=='bowl'||hiddenAt!==null)return;
  const now=performance.now();strike(judge(aim,Math.floor(now)-Math.floor(began)-ball.arrival),now);
}
function frame(now) {
  if(hiddenAt!==null)return;
  if(phase==='bowl'&&now-began>ball.arrival+260)strike('0',now);
  if(phase==='flight'&&now-began>=travel+(reduced.matches?100:160)){
    if(card.length===6)finish();else{idle();focus($('bowl'));}
    return;
  }
  draw({phase,elapsed:Math.max(0,now-began),ball,outcome,travel,follow});
  if(phase==='bowl'||phase==='flight')raf=requestAnimationFrame(frame);
}
function challengeURL() {
  const url=new URL('./',location.href);
  url.hash='v1/'+challenge.seed+'/'+card;
  return url.href;
}
function finish() {
  phase='result';show('result');
  const me=score(card),other=challenge.target&&score(challenge.target);
  const order=other?compare(me,other):0;
  $('verdict').textContent=other?(order>0?'You won!':order<0?'Your friend wins':'Honours even'):me.runs+' runs on the roof';
  const describe = s => s.runs+' runs, '+s.wickets+' out';
  $('comparison').textContent='You: '+describe(me)+(other?' · Friend: '+describe(other):'')+'.';
  strip($('result-balls'));$('copy-status').textContent='';$('manual').hidden=true;
  const message='I hit '+describe(me)+' on Rooftop Sixes. Can you beat me on the same six balls?\n'+challengeURL();
  $('whatsapp').href='https://wa.me/?text='+encodeURIComponent(message);
  focus($('verdict'));
}
if(!challenge){
  $('mode').textContent='ROOFTOP SIXES';$('invitation').textContent='This challenge link is incomplete';
  $('brief').textContent='Ask your friend to share their scorecard again, or play today’s six.';
  $('reset').hidden=false;$('start').hidden=true;
}else{
  try {
    const saved=sessionStorage.getItem(saveKey);
    if(saved&&/^[W01246]{1,6}$/.test(saved))card=saved;
  } catch {}
  if(challenge.target){
    const s=score(challenge.target);
    $('mode').textContent='FRIEND CHALLENGE';$('invitation').textContent='Can you beat '+s.runs+' runs?';
    $('brief').textContent='Your friend finished '+s.runs+' for '+s.wickets+'. You get the same six balls. Fewest wickets breaks a tie.';
    $('target').textContent='Friend: '+s.runs+' / '+s.wickets;
  }
  if(card.length)$('start').textContent=legalCard.test(card)?'See your scorecard':'Resume ball '+(card.length+1);
  $('start').onclick=()=>start(false);$('again').onclick=()=>start(true);$('bowl').onclick=begin;
  for(const btn of shots)btn.onclick=()=>swing(Number(btn.dataset.aim));
  const canvas=$('pitch');
  canvas.onpointerdown=e=>{if(phase==='bowl'&&e.isPrimary){pointer={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);}};
  canvas.onpointercancel=()=>pointer=null;
  canvas.onpointerup=e=>{
    if(!pointer||e.pointerId!==pointer.id)return;
    const bounds=canvas.getBoundingClientRect(),dx=(e.clientX-pointer.x)/bounds.width,dy=(pointer.y-e.clientY)/bounds.height;
    pointer=null;
    const aim=Math.abs(dx)+Math.abs(dy)<.025?2*(e.clientX-bounds.left)/bounds.width-1:dx/Math.max(.1,Math.abs(dy)*.9);
    swing(Math.max(-1,Math.min(1,aim)));
  };
  $('sound').onclick=()=>{
    soundOn=!soundOn;
    if(soundOn&&!sounds.size)for(const name of ['crack','tank','dot'])sounds.set(name,new Audio(name+'.wav'));
    if(soundOn)audio('crack');
    $('sound').textContent=soundOn?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(soundOn));
  };
  $('copy').onclick=async()=>{
    const url=challengeURL();
    $('manual').value=url;$('manual').hidden=false;
    $('copy-status').textContent='Select and copy this link.';
    try{
      await navigator.clipboard.writeText(url);
      $('manual').hidden=true;$('copy-status').textContent='Challenge link copied.';
    }catch{$('manual').select();}
  };
  document.addEventListener('visibilitychange',()=>{
    if(phase!=='bowl'&&phase!=='flight')return;
    if(document.hidden&&hiddenAt===null){hiddenAt=performance.now();cancelAnimationFrame(raf);pointer=null;}
    else if(!document.hidden&&hiddenAt!==null){began+=performance.now()-hiddenAt;hiddenAt=null;raf=requestAnimationFrame(frame);}
  });
  window.addEventListener('resize',()=>{if(phase==='idle')draw({phase});});
}
window.addEventListener('hashchange',()=>location.reload());
