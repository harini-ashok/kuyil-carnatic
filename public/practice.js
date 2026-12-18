/* ============ PRACTICE ROOM: SING & CHECK, TWIN SWARAS ============ */
/* Two microphone tools for the practice room:
   - Sing & check: sing any exercise, Kuyil checks every swara, records the take and
     tells you what to fix. Tap a swara afterwards to hear Kuyil's note, then yours.
   - Twin swaras: hear, tell apart and sing the two forms of Ri, Ga, Ma, Dha and Ni.
   Both draw a "swara ladder", the twelve places from Sa to upper Sa, with a dot
   for your voice, so you can see how far R1 is from R2. */

/* the twelve swarasthanas, with the second name that shares each place */
const LADDER=[['S'],['R1'],['R2','G1'],['G2','R3'],['G3'],['M1'],['M2'],['P'],['D1'],['D2','N1'],['N2','D3'],['N3'],["S'"]];
const LADDER_IDX={S:0,R1:1,R2:2,G1:2,G2:3,R3:3,G3:4,M1:5,M2:6,P:7,D1:8,D2:9,N1:9,N2:10,D3:10,N3:11};
/* the name of the swarasthana a token lands on in its raga, e.g. Ri in Mayamalavagowla -> R1 */
function placeName(tok,raga){if(tok.sw==='S'||tok.sw==='P')return tok.sw;const s=semiOf(tok,raga);
 return ['1','2','3'].map(v=>tok.sw+v).find(n=>VAR[n]===s)||tok.sw}
const placeOf=f=>((12*Math.log2(f/basePitch()))%12+12)%12;
const swLabel=name=>`${SW_SHORT[name[0]]}${name.length>1?' ('+name+')':''}`;

function ladderHTML(id,hi=[]){
 return `<div class="ladder" id="${id}" aria-hidden="true">${LADDER.map((n,i)=>`<span class="lc${hi.includes(i)?' hi':''}" data-lc="${i}"><b>${i===12?'<span class="sw up">S</span>':n[0]}</b>${n[1]?`<small>${n[1]}</small>`:''}</span>`).join('')}<span class="ldot" hidden></span></div>`}
/* move the voice dot; f<0 hides it */
function ladderDot(id,f,good){const lad=document.getElementById(id);if(!lad)return;const dot=lad.querySelector('.ldot');
 if(!(f>0)){dot.hidden=true;return}
 const p=placeOf(f);dot.hidden=false;dot.style.left=`${(p+.5)/13*100}%`;dot.classList.toggle('good',!!good)}
function ladderTarget(id,i){const lad=document.getElementById(id);if(!lad)return;lad.querySelectorAll('.lc').forEach(c=>c.classList.toggle('tgt',+c.dataset.lc===i))}

/* What to tell a singer who is off. c: cents from the target (any octave), d: describe(f). */
function fixText(want,c,d){
 const up=c<0,dir=Math.abs(c)<=350?(up?' Go a little <b>higher</b>.':' Go a little <b>lower</b>.'):'';
 if(d.name===want||Math.abs(c)<75)return `Close! A little ${up?'<b>higher</b>':'<b>lower</b>'}.`;
 if(d.sw===want[0]&&want.length>1)return `That’s <b>${esc(d.name)}</b>. Here Ri, Ga, Ma, Dha or Ni must be <b>${esc(want)}</b>, which is ${up?'higher':'lower'}.`;
 return `That sounds like <b>${esc(swLabel(d.name))}</b>.${dir}`}

/* ---------- recording the take ---------- */
let REC=null,TAKE=null,takeSrc=null;
function startRec(){REC=null;
 try{if(!window.MediaRecorder||!MIC)return;const r=new MediaRecorder(MIC.stream),chunks=[],R={r,t0:performance.now()};
  r.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data)};
  r.onstart=()=>{R.t0=performance.now()};
  R.done=new Promise(res=>{r.onstop=()=>res(new Blob(chunks,{type:r.mimeType||'audio/webm'}))});
  r.start();REC=R}catch(e){REC=null}}
async function finishRec(){const R=REC;REC=null;if(!R)return null;
 try{if(R.r.state!=='inactive')R.r.stop()}catch(e){}
 const blob=await R.done;if(!blob.size)return null;
 const take={t0:R.t0,url:URL.createObjectURL(blob),buf:null};
 try{ac();const ab=await blob.arrayBuffer();take.buf=await new Promise((res,rej)=>AC.decodeAudioData(ab,res,rej))}catch(e){}
 return take}
function stopTake(){if(takeSrc){try{takeSrc.stop?takeSrc.stop():takeSrc.pause()}catch(e){}takeSrc=null}}
/* play part of your take; from/to are performance.now() times */
function playTake(take,from,to,delay=0){stopTake();if(!take)return;
 const off=Math.max(0,(from-take.t0)/1000),dur=to!=null?Math.max(.2,(to-from)/1000):undefined;
 if(take.buf){ac();const s=AC.createBufferSource(),g=AC.createGain();s.buffer=take.buf;g.gain.value=1.6;s.connect(g);g.connect(master);
  s.start(AC.currentTime+delay,Math.min(off,take.buf.duration-.05),dur);takeSrc=s;return}
 const a=new Audio(take.url);a.currentTime=off;takeSrc=a;
 setTimeout(()=>{if(takeSrc!==a)return;a.play().catch(()=>{});if(dur)setTimeout(()=>{if(takeSrc===a)a.pause()},dur*1000)},delay*1000)}

/* ---------- SING & CHECK ---------- */
let scLib=0,scMode='wait',scBpm=60,SC=null;
function scNotes(it){const toks=withDir(parse(it.seq),it.raga),notes=[];
 toks.forEach((t,s)=>{if(t.k){if(notes.length)notes[notes.length-1].len++;return}
  const name=placeName(t,it.raga);notes.push({tok:t,slot:s,len:1,name,show:{...t,v:name.length>1?name[1]:''}})});
 return {toks,notes}}
function checkHTML(){
 const it=LIBRARY[scLib],{notes}=scNotes(it);
 return `<div class="card" id="scCard"><h3>Sing & check</h3>
  <p class="sub">Sing the swaras and Kuyil checks each one, shows where your voice is on the ladder, and tells you what to fix. Your take is recorded so you can hear yourself next to Kuyil.</p>
  <label class="muted" for="scLib" style="display:flex;gap:8px;align-items:center">Exercise <select id="scLib">${LIBRARY.map((x,i)=>`<option value="${i}" ${i===scLib?'selected':''}>${esc(x.label)}</option>`).join('')}</select></label>
  <div class="row" role="group" aria-label="How to sing"><button class="chip" data-scm="wait" aria-pressed="${scMode==='wait'}">Wait for me</button><button class="chip" data-scm="tempo" aria-pressed="${scMode==='tempo'}">Keep tempo</button></div>
  <p class="muted" style="margin:-6px 0 0">${scMode==='wait'?'Kuyil waits on each swara until you hold it in tune, and helps you find it. Best while learning.':'Sing one swara on each click, as you would with a teacher. Kuyil checks the whole take at the end.'}</p>
  ${scMode==='tempo'?`<label class="muted" for="scBpm" style="display:flex;gap:8px;align-items:center">Tempo <input type="range" id="scBpm" min="40" max="100" value="${scBpm}"> <span id="scBpmV">${scBpm}</span> a minute</label>`:''}
  <div class="singrow scnotes" id="scNotes">${notes.map((n,i)=>`<button class="stgt" data-sn="${i}" tabindex="-1">${swHTML(n.show)}</button>`).join('')}</div>
  ${ladderHTML('scLad')}
  <p class="smsg" id="scMsg" aria-live="polite">Press <b>Start singing</b> and allow the microphone. Any octave counts.</p>
  <div class="row" style="justify-content:center"><button class="playbtn" id="scHear">${I.play} Hear it</button><button class="playbtn big" id="scGo">${I.mic} Start singing</button><button class="playbtn" id="scSkip" hidden>Skip this swara</button></div>
  <div id="scReport"></div></div>`}

function bindCheck(){
 scStop();
 const it=LIBRARY[scLib],{toks,notes}=scNotes(it),raga=it.raga;
 const restart=()=>render();
 $('#scLib').onchange=e=>{scLib=+e.target.value;restart()};
 document.querySelectorAll('[data-scm]').forEach(b=>b.onclick=()=>{scMode=b.dataset.scm;restart()});
 const bpm=$('#scBpm');if(bpm)bpm.oninput=()=>{scBpm=+bpm.value;$('#scBpmV').textContent=scBpm};
 const msg=h=>{const m=$('#scMsg');if(m)m.innerHTML=h};
 const chips=[...document.querySelectorAll('[data-sn]')];
 const mark=i=>{chips.forEach((c,k)=>c.classList.toggle('now',k===i));if(chips[i]){chips[i].scrollIntoView({block:'nearest',inline:'nearest'});ladderTarget('scLad',LADDER_IDX[notes[i].name])}};
 const setGo=on=>{const g=$('#scGo');g.innerHTML=on?`${I.stop} Stop`:`${I.mic} Start singing`;g.classList.toggle('playing',on)};
 const {tol,hold:HOLD}=lvl();

 $('#scHear').onclick=()=>{
  if(SC&&SC.mode==='wait'&&SC.idx<notes.length){SC.quiet=performance.now()+800;tapNote(notes[SC.idx].tok,raga);return}
  if(SC)return;stopTake();playSeq(it.seq,{raga,bpm:80})};
 $('#scSkip').onclick=()=>{if(SC&&SC.mode==='wait')SC.advance('skip')};
 $('#scGo').onclick=async()=>{
  if(SC){const s=SC;scStop();s.finish(true);return}
  stopAll();stopTake();$('#scReport').innerHTML='';chips.forEach(c=>c.classList.remove('ok','fix','miss','now'));
  try{muteDroneForMic();await startMic((f,rms)=>SC&&SC.onPitch(f,rms))}catch(err){msg(esc(micError(err)));return}
  startRec();setGo(true);
  SC=scMode==='wait'?waitRun():tempoRun();SC.mode=scMode;SC.start&&SC.start()};

 /* --- wait for me: one swara at a time --- */
 function waitRun(){
  const R={idx:0,hold:0,quiet:0,res:notes.map(()=>({st:'todo',offMs:0,heard:{},cs:[]})),t:performance.now(),offSince:0};
  $('#scSkip').hidden=false;mark(0);msg('Listening… sing the highlighted swara.');
  R.advance=st=>{const r=R.res[R.idx];r.st=st==='skip'?'miss':(r.offMs>700?'fix':'ok');r.t=[Math.max(R.t,performance.now()-1500),performance.now()];
   chips[R.idx].classList.add(r.st);R.idx++;R.hold=0;R.offSince=0;R.t=performance.now();
   if(st!=='skip'){tapChime();R.quiet=performance.now()+300}
   if(R.idx>=notes.length){const s=SC;scStop();s.finish(false);return}
   mark(R.idx);msg(`Now <b>${esc(swLabel(notes[R.idx].name))}</b>.`)};
  R.onPitch=(f,rms)=>{if(R.idx>=notes.length)return;const now=performance.now();
   if(now<R.quiet){ladderDot('scLad',-1);return}
   const n=notes[R.idx],r=R.res[R.idx];
   if(f<0){ladderDot('scLad',-1);R.hold=Math.max(0,R.hold-.02);if(!R.hold&&rms<0.006)msg(`Sing <b>${esc(swLabel(n.name))}</b>. A little louder if Kuyil can’t hear you.`);return}
   const c=centsFold(f,freqOf(n.tok,raga)),ok=Math.abs(c)<=tol;ladderDot('scLad',f,ok);
   if(ok){R.offSince=0;R.hold+=.04;msg('In tune! Hold it…')}
   else{R.hold=Math.max(0,R.hold-.03);r.offMs+=40;const d=describe(f);r.heard[d.name]=(r.heard[d.name]||0)+1;r.cs.push(c);
    if(!R.offSince)R.offSince=now;
    if(now-R.offSince>350)msg(fixText(n.name,c,d)+(now-R.t>9000?' Press <b>Hear it</b> to hear this swara, or skip it.':''))}
   if(R.hold>=HOLD)R.advance('ok')};
  R.finish=early=>{report(R.res,early)};
  return R}

 /* --- keep tempo: a count-in, then one swara per click; checked at the end --- */
 function tempoRun(){
  const slot=60/scBpm,R={frames:[],timers:[]};
  R.start=()=>{ac();const bus=newBus();bus.gain.value=.45;R.bus=bus;const t0=AC.currentTime+.3,first=t0+4*slot;
   R.p0=performance.now()+(first-AC.currentTime)*1000;
   for(let k=0;k<4;k++){perc('tick',t0+k*slot,bus);R.timers.push(setTimeout(()=>msg(`Get ready… <b>${4-k}</b>`),(t0-AC.currentTime+k*slot)*1000))}
   for(let s=0;s<toks.length;s++)perc('tick',first+s*slot,bus);
   notes.forEach((n,i)=>R.timers.push(setTimeout(()=>{mark(i);msg(`Sing <b>${esc(swLabel(n.name))}</b>`)},R.p0-performance.now()+n.slot*slot*1000-30)));
   R.timers.push(setTimeout(()=>{const s=SC;scStop();s.finish(false)},R.p0-performance.now()+toks.length*slot*1000+600))};
  R.onPitch=f=>{R.frames.push({t:performance.now(),f});
   const i=chips.findIndex(c=>c.classList.contains('now'));
   ladderDot('scLad',f,i>=0&&f>0&&Math.abs(centsFold(f,freqOf(notes[i].tok,raga)))<=tol)};
  R.stop=()=>{R.timers.forEach(clearTimeout);if(R.bus)try{R.bus.disconnect()}catch(e){}};
  R.finish=early=>{
   const lagA=Math.min(.35*slot,.3)*1000,lagB=Math.min(.2*slot,.15)*1000;
   const res=notes.map(n=>{const a=R.p0+n.slot*slot*1000,b=a+n.len*slot*1000;
    const fr=R.frames.filter(x=>x.t>=a+lagA&&x.t<b+lagB),v=fr.filter(x=>x.f>0),r={t:[a,b],heard:{},cs:[]};
    if(!fr.length||(early&&a>performance.now())){r.st='miss';r.unsung=true;return r}
    if(v.length<fr.length*.3){r.st='miss';return r}
    const tf=freqOf(n.tok,raga),cs=v.map(x=>centsFold(x.f,tf)),good=cs.filter(c=>Math.abs(c)<=tol).length;
    if(good>=v.length*.4){r.st='ok';return r}
    const fs=v.map(x=>x.f).sort((p,q)=>p-q),fm=fs[fs.length>>1],cm=centsFold(fm,tf);r.cs=[cm];
    const hn=describe(fm).name;r.heard[hn]=1;r.st=hn===n.name&&Math.abs(cm)<=tol+50?'fix':'miss';return r});
   res.forEach((r,i)=>chips[i].classList.add(r.st));
   report(res,early)};
  return R}

 function report(res,early){
  setGo(false);$('#scSkip').hidden=true;ladderDot('scLad',-1);ladderTarget('scLad',-1);msg('Done. Here’s how it went.');chips.forEach(c=>c.classList.remove('now'));
  const done=res.filter(r=>r.st!=='todo'&&!r.unsung),ok=done.filter(r=>r.st==='ok').length;
  /* group the mistakes: "Ri should be R1, you sang R2 (3 times)" */
  const groups={};let missed=0;
  res.forEach((r,i)=>{if(r.st==='ok'||r.st==='todo'||r.unsung)return;const want=notes[i].name;
   const top=Object.entries(r.heard).sort((a,b)=>b[1]-a[1])[0];
   if(!top){missed++;return}
   const cs=r.cs.slice().sort((a,b)=>a-b),c=cs.length?cs[cs.length>>1]:0,key=want+'|'+top[0];
   (groups[key]=groups[key]||{want,heard:top[0],n:0,c:0,first:i}).n++;groups[key].c+=c});
  const tips=Object.values(groups).sort((a,b)=>b.n-a.n).slice(0,4).map(g=>{
   const hi=g.c>0,times=g.n>1?` (${g.n} times)`:'';
   let t;
   if(g.heard===g.want)t=`<b>${esc(swLabel(g.want))}</b> was a little ${hi?'high':'low'}${times}. ${hi?'Ease it down':'Lift it'} slightly.`;
   else if(g.heard[0]===g.want[0])t=`<b>${esc(SW_SHORT[g.want[0]])}</b> should be <b>${esc(g.want)}</b>, but you sang <b>${esc(g.heard)}</b>${times}, which is too ${VAR[g.heard]>VAR[g.want]?'high':'low'}. <button class="linkbtn inl" data-twin="${g.want[0]}">Practise ${esc(VARS_OF[g.want[0]].join(' vs '))}</button>`;
   else t=`<b>${esc(swLabel(g.want))}</b> came out as <b>${esc(swLabel(g.heard))}</b>${times}, too ${hi?'high':'low'}.`;
   return `<li>${t} <button class="linkbtn inl" data-cmp="${g.first}">Compare</button></li>`});
  if(missed)tips.push(`<li>Kuyil couldn’t hear ${missed===1?'one swara':missed+' swaras'} clearly. Sing a little louder, or closer to the microphone.</li>`);
  const head=!done.length?'Kuyil didn’t catch any swaras that time.':ok===done.length?`All ${ok} swaras in tune. Sabash!`:`${ok} of ${done.length} swaras in tune.`;
  $('#scReport').innerHTML=`<div class="screport"><h4>${head}${early&&done.length<notes.length?' <span class="muted">(stopped early)</span>':''}</h4>
   ${tips.length?`<ul>${tips.join('')}</ul>`:''}
   <p class="muted" style="margin:0">Green: in tune. Yellow: nearly, or found after help. Red: off or not heard. Tap any swara to hear Kuyil’s note, then yours.</p>
   <div class="row"><button class="playbtn" id="scTake" disabled>${I.play} My take</button><button class="playbtn" id="scAgain">${I.mic} Try again</button></div></div>`;
  if(ok===done.length&&done.length)tapChime();
  $('#scAgain').onclick=()=>$('#scGo').click();
  document.querySelectorAll('[data-twin]').forEach(b=>b.onclick=()=>{twPair=b.dataset.twin;prTool='twins';render()});
  const take=finishRec();
  take.then(tk=>{TAKE=tk;const b=$('#scTake');if(!b||!tk)return;b.disabled=false;b.onclick=()=>playTake(tk,tk.t0,null)});
  const compare=i=>{const n=notes[i],r=res[i];stopAll();tapNote(n.tok,raga);if(r.t)take.then(tk=>tk&&playTake(tk,r.t[0],r.t[1],.7))};
  chips.forEach((c,i)=>{c.tabIndex=0;c.onclick=()=>compare(i)});
  document.querySelectorAll('[data-cmp]').forEach(b=>b.onclick=()=>compare(+b.dataset.cmp))}
}
function scStop(){if(!SC)return;const s=SC;SC=null;s.stop&&s.stop();stopMic()}

/* ---------- TWIN SWARAS ---------- */
const VARS_OF={R:['R1','R2'],G:['G2','G3'],M:['M1','M2'],D:['D1','D2'],N:['N2','N3']};
const TWINS={
 R:{phrase:'S , X , S ,',anchor:'Sa',lo:'<b>R1</b> (Suddha Ri) sits just one step above Sa, so close that it almost leans on Sa. It sounds tight and serious.',hi:'<b>R2</b> (Chathusruthi Ri) is one more step up. The gap from Sa is wider and more open, like the “re” of do re mi.'},
 G:{phrase:'S , X , S ,',anchor:'Sa',lo:'<b>G2</b> (Sadharana Ga) is the lower Ga. It sounds soft and a little sad.',hi:'<b>G3</b> (Anthara Ga) is one step higher. It sounds bright and happy, like the “mi” of do re mi.'},
 M:{phrase:'S , X , P ,',anchor:'Sa and Pa',lo:'<b>M1</b> (Suddha Ma) is the plain, restful Ma, two steps below Pa, like “fa”.',hi:'<b>M2</b> (Prathi Ma) is one step higher, right under Pa. It sounds sharp and restless, and wants to rise to Pa.'},
 D:{phrase:'P , X , P ,',anchor:'Pa',lo:'<b>D1</b> (Suddha Dha) sits just one step above Pa and leans on it. It sounds heavy and serious.',hi:'<b>D2</b> (Chathusruthi Dha) is one more step up from Pa. It sounds open and light, like “la”.'},
 N:{phrase:'S , X. , S ,',anchor:'Sa',lo:'<b>N2</b> (Kaisiki Ni) is two steps below Sa. It sounds relaxed, and likes to fall back down.',hi:'<b>N3</b> (Kakali Ni) sits right under Sa and pulls up into it, like the “ti” of do re mi.'}};
let twPair='R',twMix=false,TQ=null,TW=null;
const twTol=()=>Math.min(lvl().tol,50);
function twPhrase(p,name){return TWINS[p].phrase.replace('X',name)}
function ragasWith(name){const sw=name[0],s=VAR[name];return Object.values(RAGAS).filter(r=>{const v=r.semi[sw];return Array.isArray(v)?v.includes(s):v===s}).map(r=>r.name)}
function twinsHTML(){
 const p=twPair,T=TWINS[p],[lo,hi]=VARS_OF[p],anchorIdx=p==='M'?[0,7]:p==='D'?[7]:p==='N'?[12]:[0];
 const rl=n=>{const r=ragasWith(n);return r.length?`<span class="muted">In ${esc(r.join(', '))}.</span>`:''};
 return `<div class="card" id="twCard"><h3>Twin swaras</h3>
  <p class="sub">Ri, Ga, Ma, Dha and Ni each come in two forms, one step apart. Listen to them side by side, test your ear, then sing each one.</p>
  <div class="row" role="group" aria-label="Which swara">${Object.keys(VARS_OF).map(k=>`<button class="chip" data-twp="${k}" aria-pressed="${k===p}">${SW_SHORT[k]}: ${VARS_OF[k].join(' / ')}</button>`).join('')}</div>
  ${ladderHTML('twLad',[LADDER_IDX[lo],LADDER_IDX[hi],...anchorIdx])}
  <div class="twins">
   <div class="twin"><p>${T.lo}</p>${rl(lo)}<div class="row"><button class="playbtn" data-twh="${lo}">${I.play} Hear ${lo}</button><button class="playbtn" data-tws="${lo}">${I.mic} Sing ${lo}</button></div></div>
   <div class="twin"><p>${T.hi}</p>${rl(hi)}<div class="row"><button class="playbtn" data-twh="${hi}">${I.play} Hear ${hi}</button><button class="playbtn" data-tws="${hi}">${I.mic} Sing ${hi}</button></div></div>
  </div>
  <div class="row"><button class="playbtn" id="twBoth">${I.play} ${lo} then ${hi}</button><span class="muted">Listen to the gap from ${T.anchor}. Your ear judges the distance from ${T.anchor} far better than a note on its own.</span></div>
  <div class="meter" id="twSing" hidden><p class="smsg" id="twMsg" aria-live="polite"></p><button class="playbtn" id="twStop">${I.stop} Stop</button></div>
  <div class="twquiz"><h4>Ear test: which one is it?</h4>
   <div class="row"><label class="muted"><input type="checkbox" id="twMix" ${twMix?'checked':''}> Mix all five</label><span class="muted" id="twScore"></span></div>
   <div class="row"><button class="playbtn big" id="twPlay">${I.play} Play a note</button></div>
   <div class="row" id="twAns"></div>
   <p class="smsg" id="twQMsg" aria-live="polite">Kuyil plays ${esc(T.anchor)}, a mystery note, then ${esc(T.anchor)} again. Which form was it?</p></div></div>`}
function bindTwins(){
 const p=twPair;
 const stopSing=()=>{TW=null;stopMic();const s=$('#twSing');if(s)s.hidden=true;ladderDot('twLad',-1);ladderTarget('twLad',-1)};
 document.querySelectorAll('[data-twp]').forEach(b=>b.onclick=()=>{stopSing();twPair=b.dataset.twp;TQ=null;render()});
 document.querySelectorAll('[data-twh]').forEach(b=>b.onclick=()=>{stopSing();playSeq(twPhrase(p,b.dataset.twh),{bpm:110})});
 $('#twBoth').onclick=()=>{stopSing();const [lo,hi]=VARS_OF[p];playSeq(`${twPhrase(p,lo)} ${twPhrase(p,hi)}`,{bpm:110})};
 $('#twStop').onclick=stopSing;
 /* sing one form: Kuyil plays the anchor, then listens */
 document.querySelectorAll('[data-tws]').forEach(b=>b.onclick=async()=>{
  stopAll();const name=b.dataset.tws,other=VARS_OF[p].find(x=>x!==name),tok=parse(name)[0],tol=twTol(),HOLD=Math.max(.4,lvl().hold);
  const box=$('#twSing'),m=h=>{const e=$('#twMsg');if(e)e.innerHTML=h};box.hidden=false;ladderTarget('twLad',LADDER_IDX[name]);
  const anchor=parse(TWINS[p].phrase)[0];
  try{muteDroneForMic();await startMic((f,rms)=>TW&&TW(f,rms))}catch(err){m(esc(micError(err)));return}
  let hold=0,quiet=performance.now()+1100,offSince=0;
  tapNote(anchor);m(`Here is ${esc(SW_SHORT[anchor.sw])}… now sing <b>${name}</b>.`);
  TW=(f,rms)=>{const now=performance.now();if(now<quiet){ladderDot('twLad',-1);return}
   if(f<0){ladderDot('twLad',-1);hold=Math.max(0,hold-.02);if(!hold)m(rms<0.006?`Sing <b>${name}</b>. A little louder if Kuyil can’t hear you.`:'Listening…');return}
   const c=centsFold(f,freqOf(tok,'mmg')),ok=Math.abs(c)<=tol,d=describe(f);ladderDot('twLad',f,ok);
   if(ok){offSince=0;hold+=.04;m(`That’s ${name}! Hold it…`)}
   else{hold=Math.max(0,hold-.03);if(!offSince)offSince=now;
    if(now-offSince>350){
     if(d.name===other)m(`That’s <b>${other}</b>, the ${VAR[other]>VAR[name]?'higher':'lower'} one. Slide ${c<0?'up':'down'} a little to reach <b>${name}</b>.`);
     else m(fixText(name,c,d))}}
   if(hold>=HOLD){TW=null;stopMic();tapChime();m(`Yes! That was <b>${name}</b>. Sabash! Now try <b>${other}</b> and feel the difference.`);
    setTimeout(()=>ladderDot('twLad',-1),600)}}});
 /* ear test */
 const score=()=>{const s=$('#twScore');if(s&&TQ&&TQ.n)s.textContent=`${TQ.right} of ${TQ.n} right${TQ.streak>2?` · ${TQ.streak} in a row!`:''}`};
 $('#twMix').onchange=e=>{twMix=e.target.checked;if(TQ)TQ.cur=null};
 const ask=()=>{stopSing();TQ=TQ||{n:0,right:0,streak:0};
  const q=twMix?Object.keys(VARS_OF)[Math.random()*5|0]:p,pick=VARS_OF[q][Math.random()*2|0];TQ.cur={q,pick,done:false};
  playSeq(twPhrase(q,pick),{bpm:110});
  $('#twQMsg').innerHTML=twMix?`That was a <b>${SW_SHORT[q]}</b>. Which one?`:'Which one was it?';
  $('#twAns').innerHTML=VARS_OF[q].map(n=>`<button class="opt twopt" data-twa="${n}"><span>${n}</span></button>`).join('')+`<button class="playbtn" id="twRe">${I.play} Again</button>`;
  $('#twRe').onclick=()=>playSeq(twPhrase(q,pick),{bpm:110});
  document.querySelectorAll('[data-twa]').forEach(b=>b.onclick=()=>{const c=TQ.cur;if(!c||c.done)return;c.done=true;
   const right=b.dataset.twa===c.pick;TQ.n++;if(right){TQ.right++;TQ.streak++;tapChime()}else TQ.streak=0;
   document.querySelectorAll('[data-twa]').forEach(x=>x.classList.add(x.dataset.twa===c.pick?'right':x===b?'wrong':'x'));
   const [lo,hi]=VARS_OF[c.q];
   $('#twQMsg').innerHTML=(right?`Yes, <b>${c.pick}</b>!`:`That was <b>${c.pick}</b>, the ${c.pick===hi?'higher':'lower'} one.`)+` <button class="linkbtn inl" id="twCmp">Hear ${lo} then ${hi}</button>`;
   $('#twCmp').onclick=()=>playSeq(`${twPhrase(c.q,lo)} ${twPhrase(c.q,hi)}`,{bpm:110});
   $('#twPlay').innerHTML=`${I.play} Next note`;score()})};
 $('#twPlay').onclick=ask;score()}
