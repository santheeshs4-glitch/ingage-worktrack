/* ---- ringtone (synthesised in the browser; no audio file needed) ---- */
function unlockAudio(){try{var c=window._ac||(window._ac=new(window.AudioContext||window.webkitAudioContext)());if(c.state==="suspended")c.resume()}catch(e){}}
["pointerdown","keydown","touchstart"].forEach(function(ev){document.addEventListener(ev,unlockAudio,{passive:true})});
function ringLoop(){clearTimeout(RLT);if(!ringId)return;var n=Date.now();if(n-ringT0>=12e4){ringT0=n;var m=getM(ringId);if(m)ringNote(m)}var on=snd&&!cRingId&&n-ringT0<45e3,d=on&&ringBurst();RLT=setTimeout(ringLoop,d?Math.round((d+.8)*1000):1000)}
function ringNote(m){try{if(document.hidden&&window.Notification&&Notification.permission==="granted"){var nt=new Notification("📞 Meeting started: "+m.t,{body:mt12(m.tm)+" · click to join",tag:"mt-"+m.id,renotify:true,requireInteraction:true});nt.onclick=function(){window.focus();nt.close()}}}catch(e){}}
function ringStart(m){if(ringId===m.id)return;ringId=m.id;ringT0=Date.now();ringNote(m);ringLoop()}
function ringStop(){ringId="";clearTimeout(RLT);var e=$("ring");if(e){e.style.display="none";e.innerHTML="";e.dataset.s=""}if(uid)updNav();else document.title="InGage Technologies – WorkTrack"}
function mtSnooze(id){mtSn[id]=Date.now()+12e4;ringStop();toast("Snoozed – it will ring again in 2 minutes","info")}
function mtDismiss(id){var m=getM(id);if(m){MTD[m.id+"|"+uid+"|"+m.d+m.tm]=Date.now();mtSave()}ringStop()}
function drawRing(m,more,n){var el=$("ring");if(!el){el=document.createElement("div");el.id="ring";document.body.appendChild(el)}var late=Math.floor((n-mts(m))/6e4),blocked=snd&&(!window._ac||window._ac.state!=="running"),sig=[m.id,more,late,snd?1:0,blocked?1:0,cRingId?1:0].join();if(el.dataset.s===sig&&el.style.display==="block")return;el.dataset.s=sig;el.style.display="block";el.style.top=cRingId?"450px":"74px";
el.innerHTML='<div class="rg dk" role="alertdialog" aria-live="assertive" aria-label="Meeting started"><div class="rgav mt">'+ic("cal",34)+'</div><small class="rgk">'+(late<1?'Meeting starting now':'Meeting started '+late+' min ago')+'</small><b class="rgn">'+esc(m.t)+'</b><div class="rgs2">'+mt12(m.tm)+' – '+mt12(hmOf(new Date(mte(m))))+' · '+(m.by==uid?'You are the organiser':'Organised by '+esc(emp(m.by).name))+(more?' · +'+more+' more live':'')+'</div>'
+'<div class="rgbtns"><div class="rgb2"><button class="rnd grey" onclick="mtDismiss(\''+m.id+'\')" aria-label="Dismiss">'+ic("x",22)+'</button><span>Dismiss</span></div><div class="rgb2"><button class="rnd grey" onclick="mtSnooze(\''+m.id+'\')" aria-label="Snooze 2 minutes">'+ic("clock",22)+'</button><span>Snooze 2 min</span></div><div class="rgb2">'+mJoin(m,"rnd green",ic("video",24),"Join now")+'<span>Join now</span></div></div>'
+(!snd?'<div class="rgs" onclick="setSnd(true);meetTick()">Sound is off – click to turn the ring on</div>':blocked?'<div class="rgs" onclick="unlockAudio()">Your browser is blocking sound – click here to hear the ring</div>':'')+'</div>'}
function chipUpd(m,n){var el=$("nmc");if(!el)return;var h="",live=false;if(m){var s=mst(m,n);live=s==="live";h=live?'<span>● <b>Live</b> · '+esc(m.t)+'</span>'+mJoin(m,"jb sm2","Join")+'':'<span>'+ic("cal",14)+' '+esc(m.t)+' · '+mt12(m.tm)+' · in '+dur2(mts(m)-n)+'</span>'+(s==="soon"?''+mJoin(m,"jb sm2","Join")+'':'')}
if(h!==chipS){chipS=h;el.innerHTML=h;el.style.display=h?"inline-flex":"none";el.className="nmc"+(live?" live":"")}}
function meetTick(){if(!uid){ringStop();chipUpd(null,0);return}
var n=Date.now(),L=mineM().sort(byStart),live=[],nxt=null,td=dy(0);
L.forEach(function(m){var s=mst(m,n);if(s==="cancel"||s==="ended")return;var js=joined(m);
if(s==="soon"&&!js){var k=uid+"|"+m.id+"|"+m.d+m.tm;if(!MTS[k]){MTS[k]=n;mtSave();pop("Meeting in "+dur2(mts(m)-n),m.t+" · "+mt12(m.tm),"meet","","📅","m")}}
if(s==="live"&&!js&&!MTD[m.id+"|"+uid+"|"+m.d+m.tm]&&!(mtSn[m.id]>n))live.push(m);
if(!nxt&&m.d===td&&!js)nxt=m});
if(live.length){var m0=live[0];ringStart(m0);drawRing(m0,live.length-1,n);var f=Math.floor(n/1000)%2;document.title=(f?"📞 ":"📅 ")+"Meeting: "+m0.t}else if(ringId)ringStop();
chipUpd(nxt,n);audioHint();
var mk=Math.floor(n/6e4);if(mk!==lastMin){lastMin=mk;if((page==="meet"||page==="dash")&&!$("md").firstChild&&!document.hidden){var a=document.activeElement;if(!(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)))render()}}}
setInterval(meetTick,1000);
/* ===== SOUNDS: three different families — notification chime · meeting marimba · phone ring ===== */
function aok(){unlockAudio();var c=window._ac;return c&&c.state==="running"?c:null}
/* ===== sound engine: every sound is a small note list (SPEC) so it can be tuned, tested and rendered; a file in the sounds folder replaces a built-in sound ===== */
var CUSTOM={},SPEC={
 n:{len:.45,notes:[[1175,0,.16,.13],[1568,.11,.26,.13]]},
 m:{len:1.6,sh:3,h:[[1,1,"sine"],[2,.3,"triangle"]],att:.015,notes:[[659.25,0,.34,.22],[783.99,.17,.34,.22],[659.25,.34,.34,.22],[880,.51,.34,.22],[783.99,.88,.34,.22],[987.77,1.05,.34,.22],[880,1.22,.34,.22]]},
 k:{len:2.7,h:[[1,1],[2.01,.3],[3.01,.1]],att:.006,notes:[[293.66,0,1.5,.05,.25,[[1,1]]],[440,0,1.5,.04,.25,[[1,1]]],[587.33,0,.45,.2],[739.99,.24,.45,.2],[880,.48,.45,.2],[1174.66,.72,.5,.2],[293.66,1.2,1.4,.05,.25,[[1,1]]],[1108.73,1.2,.45,.2],[880,1.44,.45,.2],[739.99,1.68,.45,.2],[880,1.92,.6,.2]]},
 b:{len:1.2,att:.05,notes:[[440,0,1.1,.07],[480,0,1.1,.07]]}};
/* plays sound k and returns how many seconds it lasts (0 = could not play) */
function playK(k,sh){var c=aok();if(!c)return 0;var dst=c.destination,b=CUSTOM[k];if(b){var bs=c.createBufferSource(),bg=c.createGain();bs.buffer=b;bg.gain.value=1;bs.connect(bg);bg.connect(dst);bs.start();return Math.min(b.duration||2,12)}
var sp=SPEC[k];if(!sp)return 0;var t0=c.currentTime+.03,ns=sh?sp.notes.slice(0,sp.sh||3):sp.notes;
ns.forEach(function(n){(n[5]||sp.h||[[1,1]]).forEach(function(p){var o=c.createOscillator(),g=c.createGain(),a=t0+n[1],v=Math.max(.0002,n[3]*p[1]);o.type=p[2]||"sine";o.frequency.setValueAtTime(n[0]*p[0],a);g.gain.setValueAtTime(.0001,a);g.gain.exponentialRampToValueAtTime(v,a+(n[4]||sp.att||.012));g.gain.exponentialRampToValueAtTime(.0001,a+n[2]);o.connect(g);g.connect(dst);o.start(a);o.stop(a+n[2]+.03)})});
var l=ns[ns.length-1];return sh&&l?l[1]+l[2]:sp.len}
function sndNote(){return playK("n")}
function ringBurst(sh){return playK("m",sh)}
function sndCall(){return playK("k")}
function sndRingback(){return playK("b")}
function loadSounds(){CUSTOM={};api("GET","/api/sounds").then(function(L){Object.keys(L||{}).forEach(function(k){fetch(L[k],{credentials:"same-origin"}).then(function(r){return r.arrayBuffer()}).then(function(ab){var c=window._ac||(window._ac=new(window.AudioContext||window.webkitAudioContext)());c.decodeAudioData(ab,function(b){CUSTOM[k]=b},function(){})}).catch(function(){})})}).catch(function(){})}
/* live connection to the server (pushes changes + a tick every minute, so background tabs still ring on time) */
var ES=null;
function startStream(){if(ES||!window.EventSource)return;try{ES=new EventSource("/api/stream");ES.addEventListener("v",function(){poll()});ES.addEventListener("tick",function(){meetTick();callTick()});ES.addEventListener("pr",function(e){try{onlApply({pr:JSON.parse(e.data)})}catch(x){}})}catch(e){ES=null}}
function stopStream(){if(ES){try{ES.close()}catch(e){}ES=null}}
function audioHint(){var need=!!uid&&snd&&(!window._ac||window._ac.state!=="running"),el=$("abn");if(need&&(!el||!el.innerHTML)){if(!el){el=document.createElement("div");el.id="abn";document.body.appendChild(el)}el.setAttribute("role","status");el.innerHTML="🔇 Click anywhere once to turn on call &amp; meeting sounds"}if(el)el.style.display=need?"block":"none"}
