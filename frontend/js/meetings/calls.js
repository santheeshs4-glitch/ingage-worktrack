/* ===== CALLS: ring a teammate directly (Teams-style incoming-call card, accept / decline, missed-call alert) ===== */
var MEETBASE="https://meet.jit.si/",SKEW=0,CALLH={},CS={},cRingId="",CLT=0,OLT=0,cOutId="",cBarId="",cq="";
function skw(r){if(r&&r.t)SKEW=r.t-Date.now()}
function snow(){return Date.now()+SKEW}
function getK(id){return(D.K||[]).filter(function(k){return k.id===id})[0]}
function myK(){return(D.K||[]).filter(function(k){return k.by==uid||(k.to||[]).indexOf(uid)>-1})}
function kRing(k){return k.st==="Ringing"&&snow()-k.at<6e4}
function kAcc(k,id){var r=k.r&&k.r[id==null?uid:id];return!!r&&r.s==="acc"}
function kNames(k){return(k.by==uid?k.to:[k.by].concat((k.to||[]).filter(function(i){return i!=uid}))).map(function(i){return emp(i).name}).join(", ")}
function kActive(k){return k.st==="Active"&&(k.by==uid||kAcc(k))&&!CALLH[k.id]}
function busyCall(){return myK().some(function(k){return(k.by==uid&&kRing(k))||kActive(k)})}
function mmss(sec){sec=Math.max(0,Math.round(sec));var h=Math.floor(sec/3600),m=Math.floor(sec%3600/60),s=sec%60;return(h?h+":"+("0"+m).slice(-2):m)+":"+("0"+s).slice(-2)}
function initCalls(){CS={};(D.K||[]).forEach(function(k){CS[k.id]=k.st})}
function openLink(u){var w=window.open(u,"_blank");if(w){try{w.opener=null}catch(e){}return true}swal({icon:"info",title:"Pop-up blocked",html:'Allow pop-ups for this site, or <a href="'+esc(u)+'" target="_blank" rel="noopener">open the call here</a>.',confirm:"OK"});return false}
function startCall(ids,vid,ch){ids=(ids||[]).filter(function(i){return i!=uid&&emp(i).status==="Active"});if(!ids.length)return toast("Choose someone to call.");if(busyCall())return toast("You are already on a call – end it first.");unlockAudio();
var room=gmNorm(cur().gm);if(!room)return callRoomAsk(ids,vid,ch);
var k={id:"k"+nid(),by:uid,to:ids,vid:vid?1:0,link:room,ch:ch||"",at:snow(),st:"Ringing",r:{},ac:0,end:0};D.K.push(k);CS[k.id]="Ringing";var c=ch&&getC(ch);if(c)sysMsg(c,cur().name+" started "+(vid?"a video":"an audio")+" call");save();if(CRNEW)CRNEW=0;else openLink(k.link);callTick();if(page==="calls")render()}
var CRNEW=0;
function callRoomAsk(ids,vid,ch){CRARGS=[ids,vid,ch];CRNEW=0;modal('<h2>📹 Calls open in Google Meet</h2><p class="mu">Set up your own Google Meet room once – every call you make uses it, and the person you call joins it.</p><div class="f"><button type="button" onclick="CRNEW=1;gmNew()">🎥 Create Google Meet</button><small style="display:block;margin:6px 0 10px">Opens Google Meet (sign in with your Google account). Copy the meeting link it shows and paste it below.</small><label>Your Google Meet link</label><input id="cr_g" placeholder="https://meet.google.com/abc-defg-hij" autocomplete="off"></div><div class="mf"><button onclick="closeM()">Cancel</button><button class="p" onclick="callRoomSave()">Save and call</button></div>')}
var CRARGS=null;
function callRoomSave(){var v=gmNorm($("cr_g").value);if(!v)return toast("Paste a Google Meet link, like https://meet.google.com/abc-defg-hij");var e=cur();e.gm=v;save();closeM();if(CRARGS)startCall(CRARGS[0],CRARGS[1],CRARGS[2])}
function callChat(id,vid){var c=getC(id);if(!c)return;startCall(c.m.filter(function(i){return i!=uid}),vid,id)}
function acceptCall(id){var k=getK(id);if(!k)return;unlockAudio();k.r=k.r||{};k.r[uid]={s:"acc",at:snow()};if(k.st==="Ringing"){k.st="Active";k.ac=snow()}save();cRingStop();openLink(k.link);callTick();if(page==="calls")render()}
function declineCall(id){var k=getK(id);if(!k)return;k.r=k.r||{};k.r[uid]={s:"dec",at:snow()};save();cRingStop();callTick()}
function cancelCall(id){var k=getK(id);if(!k)return;CS[id]="Missed";k.st="Ended";save();outStop();callTick();if(page==="calls")render()}
function endCall(id){var k=getK(id);if(!k)return;if(k.by==uid||(k.to||[]).length===1){var c=k.ch&&getC(k.ch);if(c&&k.ac)sysMsg(c,"Call ended · "+mmss((snow()-k.ac)/1000));k.st="Ended";k.end=snow();save()}else CALLH[id]=1;callTick();if(page==="calls")render()}
function rejoinCall(id){var k=getK(id);if(k)openLink(k.link)}
function kInfo(k){var me=k.by==uid,dur=k.ac&&k.end?Math.max(0,Math.round((k.end-k.ac)/1000)):0,d=dur?" · "+mmss(dur):"",dec=k.r&&k.r[uid]&&k.r[uid].s==="dec";
if(me){if(k.st==="Ringing")return["out","Calling…",""];if(k.st==="Declined")return["out","Declined",""];if(k.st==="Missed")return["out","No answer","od"];if(k.st==="Active")return["out","In call",""];return["out","Outgoing"+d,""]}
if(k.st==="Ringing")return["in","Ringing…",""];if(kAcc(k))return["in",k.st==="Active"?"In call":"Incoming"+d,""];if(dec)return["in","You declined",""];if(k.st==="Missed")return["miss","Missed call","od"];return["in","Answered elsewhere",""]}
function callPeople(){var q=cq,rk=function(e){return onlOf(e.id)==="o"?1:0};return people2().filter(function(e){return!q||(e.name+" "+rtl(e)+" "+e.dept+" "+(e.desig||"")).toLowerCase().indexOf(q)>-1}).sort(function(a,b){return rk(a)-rk(b)||a.name.localeCompare(b.name)}).map(function(e){return'<div class="cp"><div class="who">'+avOn(e)+'<div><b>'+esc(e.name)+'</b><small><span class="stx"><i class="sds sdt-'+onlOf(e.id)+'"></i>'+esc(onlTxt(e.id))+'</span> · '+esc(rtl(e))+(e.desig?' · '+esc(e.desig):'')+'</small></div></div><div class="act"><button class="rbt ph" title="Audio call" aria-label="Audio call '+esc(e.name)+'" onclick="startCall(['+e.id+'],0)">'+ic("phone",16)+'</button><button class="rbt vd" title="Video call" aria-label="Video call '+esc(e.name)+'" onclick="startCall(['+e.id+'],1)">'+ic("video",16)+'</button></div></div>'}).join("")||'<div class="empty">No one found.</div>'}
function pgCalls(){var K=myK().slice().sort(function(a,b){return b.at-a.at}).slice(0,40);
var h=ph("Calls","Ring a teammate directly. They get an incoming-call alert with its own ringtone and can accept or decline.");
if(window.Notification&&Notification.permission==="default")h+='<div class="ibox" style="margin-bottom:14px">Turn on desktop alerts so incoming calls reach you even when this tab is in the background. <button class="sm p" onclick="deskN();setTimeout(render,1500)">Enable</button></div>';
h+='<div class="c2"><div class="card"><h2>Start a call</h2><div class="srch">'+ic("srch",16)+'<input placeholder="Search people…" value="'+esc(cq)+'" oninput="cq=this.value.toLowerCase();$(\'cpl\').innerHTML=callPeople()" aria-label="Search people"></div><div id="cpl" class="gml" style="max-height:480px">'+callPeople()+'</div></div>';
h+='<div class="card"><h2>Recent calls</h2>'+(K.length?K.map(function(k){var i=kInfo(k),ids=k.by==uid?k.to:[k.by].concat((k.to||[]).filter(function(x){return x!=uid})),kc=i[2]||i[0];return'<div class="kr"><div class="ki '+kc+'">'+ic(i[0]==="out"?"out":"inn",18)+'</div><div class="kn"><b>'+esc(kNames(k))+'</b><small class="'+i[2]+'">'+i[1]+' · '+(k.vid?'Video':'Audio')+' · '+ago(k.at)+'</small></div><button class="rbt ph" title="Call back" aria-label="Call back" onclick="startCall(['+ids.join(",")+'],'+(k.vid?1:0)+')">'+ic("phone",16)+'</button></div>'}).join(""):'<div class="empty">No calls yet.</div>')+'</div></div>';return h}
/* --- sounds that loop while ringing --- */
function callLoop(){clearTimeout(CLT);if(!cRingId)return;var d=snd&&sndCall();CLT=setTimeout(callLoop,d?Math.round((d+.5)*1000):1000)}
function outLoop(){clearTimeout(OLT);if(!cOutId)return;var d=snd&&sndRingback();OLT=setTimeout(outLoop,d?Math.round((d+2.8)*1000):1000)}
function cRingStart(k){if(cRingId===k.id)return;cRingId=k.id;try{if(document.hidden&&window.Notification&&Notification.permission==="granted"){var nt=new Notification("📞 "+emp(k.by).name+" is calling you",{body:(k.vid?"Video":"Audio")+" call · click to answer",tag:"call-"+k.id,requireInteraction:true});nt.onclick=function(){window.focus();nt.close()}}}catch(e){}callLoop()}
function cRingStop(){cRingId="";clearTimeout(CLT);var e=$("cring");if(e){e.style.display="none";e.innerHTML="";e.dataset.s=""}if(uid)updNav()}
function outStart(k){if(cOutId===k.id)return;cOutId=k.id;outLoop()}
function outStop(){cOutId="";clearTimeout(OLT);var e=$("cout");if(e){e.style.display="none";e.innerHTML="";e.dataset.s=""}}
function callStopAll(){stopStream();cRingStop();outStop();var b=$("cbar");if(b){b.style.display="none";b.innerHTML=""}cBarId="";var r=$("ring");if(r){r.style.display="none";r.innerHTML=""}}
function cbox(id){var e=$(id);if(!e){e=document.createElement("div");e.id=id;document.body.appendChild(e)}return e}
function drawCRing(k,more){var el=cbox("cring"),c=emp(k.by),blocked=snd&&(!window._ac||window._ac.state!=="running"),sig=[k.id,more,snd?1:0,blocked?1:0].join();if(el.dataset.s===sig&&el.style.display==="block")return;el.dataset.s=sig;el.style.display="block";
var ini=c.name.split(" ").map(function(x){return x[0]}).join("").slice(0,2).toUpperCase(),others=(k.to||[]).length>1?" · Group call ("+((k.to||[]).length+1)+" people)":"";
el.innerHTML='<div class="rg kc dk" role="alertdialog" aria-live="assertive" aria-label="Incoming call"><div class="rgav" style="--h:'+(c.id*47%360)+'"><span>'+esc(ini)+'</span></div><small class="rgk">Incoming '+(k.vid?'video':'audio')+' call</small><b class="rgn">'+esc(c.name)+'</b><div class="rgs2">'+esc(rtl(c))+others+(more?' · +'+more+' more calling':'')+'</div>'
+'<div class="rgbtns"><div class="rgb2"><button class="rnd red" onclick="declineCall(\''+k.id+'\')" aria-label="Decline">'+ic("hang",24)+'</button><span>Decline</span></div><div class="rgb2"><button class="rnd green" onclick="acceptCall(\''+k.id+'\')" aria-label="Accept">'+ic(k.vid?"video":"phone",24)+'</button><span>Accept</span></div></div>'
+(!snd?'<div class="rgs" onclick="setSnd(true);callTick()">Sound is off – click to hear calls ring</div>':blocked?'<div class="rgs" onclick="unlockAudio()">Your browser is blocking sound – click here to hear the ring</div>':'')+'</div>'}
function drawOut(k){var el=cbox("cout"),off=(k.to||[]).length===1&&onlOf(k.to[0])==="o",sig=k.id+(off?"o":"");if(el.dataset.s===sig&&el.style.display==="block")return;el.dataset.s=sig;el.style.display="block";var f=emp(k.to[0]||0),ini=String(f.name||"?").split(" ").map(function(x){return x[0]}).join("").slice(0,2).toUpperCase();
el.innerHTML='<div class="rg kc dk" role="alertdialog" aria-label="Calling"><div class="rgav" style="--h:'+((k.to[0]||0)*47%360)+'"><span>'+esc((k.to||[]).length>1?String((k.to||[]).length):ini)+'</span></div><small class="rgk">Calling…</small><b class="rgn">'+esc(kNames(k))+'</b><div class="rgs2">'+(off?'Appears offline – may not hear the ring':'Ringing · the '+(k.vid?'video':'audio')+' room is open in your other tab')+'</div>'
+'<div class="rgbtns"><div class="rgb2"><button class="rnd grey" onclick="rejoinCall(\''+k.id+'\')" aria-label="Open call tab again">'+ic(k.vid?"video":"phone",22)+'</button><span>Open call tab</span></div><div class="rgb2"><button class="rnd red" onclick="cancelCall(\''+k.id+'\')" aria-label="Cancel call">'+ic("hang",24)+'</button><span>Cancel call</span></div></div></div>'}
function drawBar(k){var el=cbox("cbar");if(!k){if(cBarId){cBarId="";el.style.display="none";el.innerHTML=""}return}
if(cBarId!==k.id){cBarId=k.id;var own=k.by==uid||(k.to||[]).length===1;el.innerHTML='<i class="cdot"></i><span class="cn">In call · '+esc(kNames(k))+'</span><b id="cbt"></b><button class="cb2" title="Rejoin" aria-label="Rejoin call" onclick="rejoinCall(\''+k.id+'\')">'+ic(k.vid?"video":"phone",16)+'</button><button class="cb2 end" title="'+(own?'End call':'Leave call')+'" aria-label="'+(own?'End call':'Leave call')+'" onclick="endCall(\''+k.id+'\')">'+ic("hang",16)+'</button>';el.style.display="flex"}
var t=$("cbt");if(t)t.textContent=mmss((snow()-(k.ac||k.at))/1000)}
function callTick(){if(!uid){callStopAll();return}
var n=snow(),inc=[],out=null,act=null;
myK().forEach(function(k){
if(k.by==uid){var prev=CS[k.id];if(prev==="Ringing"&&k.st!=="Ringing"){if(k.st==="Declined")toast(kNames(k)+" declined the call","info");else if(k.st==="Missed")toast("No answer from "+kNames(k),"info");else if(k.st==="Active")toast(kNames(k)+" answered","info")}CS[k.id]=k.st}
if(k.st==="Ringing"&&kRing(k)){if(k.by==uid)out=out||k;else if(!(k.r&&k.r[uid]))inc.push(k)}
if(kActive(k))act=act||k});
inc.sort(function(a,b){return a.at-b.at});
if(inc.length){cRingStart(inc[0]);drawCRing(inc[0],inc.length-1);document.title=(Math.floor(Date.now()/1000)%2?"📞 ":"☎️ ")+emp(inc[0].by).name+" is calling…"}else if(cRingId)cRingStop();
if(out){outStart(out);drawOut(out)}else if(cOutId)outStop();
drawBar(act)}
setInterval(callTick,1000);
setInterval(function(){if(uid&&myK().some(function(k){return k.st==="Ringing"&&kRing(k)||kActive(k)}))poll()},1000);
boot();
