/* ===== ONLINE STATUS: Available / Busy / Away / In a call / Offline (shown in chat, calls and the top bar) ===== */
var ONL={},MYST="available",OLN={a:"Available",b:"Busy",y:"Away",c:"In a call",o:"Offline"};
function onlApply(r){if(!r)return;var ch=false;if(r.pr&&JSON.stringify(r.pr)!==JSON.stringify(ONL)){ONL=r.pr;ch=true}if(r.ps&&r.ps!==MYST){MYST=r.ps;ch=true}if(ch)onlUI()}
function onlOf(id){if(id==uid&&MYST==="offline")return"o";var x=ONL[id];return x?x[0]:"o"}
function onlTxt(id){var c=onlOf(id),x=ONL[id];return c==="o"&&id!=uid&&x&&x[1]?"Offline · last seen "+ago(x[1]):OLN[c]}
function onlDot(id){var c=onlOf(id);return'<i class="sdt sdt-'+c+'" title="'+esc(onlTxt(id))+'" aria-label="'+esc(onlTxt(id))+'"></i>'}
function avOn(e){return'<span class="avw">'+av(e)+onlDot(e.id)+'</span>'}
function onlCnt(ids){return ids.filter(function(i){return onlOf(i)!=="o"}).length}
function meHtml(){var c=onlOf(uid);return avOn(cur())+'<span>'+esc(cur().name)+'</span> '+rb(rtl(cur()))+'<button class="pst" id="pst" onclick="onlMenu(event)" title="Set your status" aria-haspopup="menu"><i class="sds sdt-'+c+'"></i><span class="ptx">'+(MYST==="offline"?"Appear offline":OLN[c])+'</span>'+ic("chev",14)+'</button>'}
function onlUI(){if(!uid)return;var m=$("me");if(m)m.innerHTML=meHtml();if(page==="chat")refreshChat();else if(page==="calls"&&$("cpl")&&!(document.activeElement&&document.activeElement.tagName==="INPUT"))$("cpl").innerHTML=callPeople()}
function onlMenu(ev){if(ev&&ev.stopPropagation)ev.stopPropagation();var m=$("pm");if(m&&m.style.display==="block"){m.style.display="none";return}if(!m){m=document.createElement("div");m.id="pm";m.setAttribute("role","menu");document.body.appendChild(m)}var b=$("pst"),r=b&&b.getBoundingClientRect?b.getBoundingClientRect():{bottom:60,right:innerWidth-20};m.style.display="block";m.style.top=(r.bottom+8)+"px";m.style.right=Math.max(8,innerWidth-r.right)+"px";
m.innerHTML='<div class="pmh">Set your status</div>'+[["available","a","Available","Shown as online to everyone"],["busy","b","Busy","Shown as busy"],["away","y","Away","Shown as away"],["offline","o","Appear offline","Stay signed in but look offline"]].map(function(x){return'<div class="pmi'+(MYST===x[0]?' on':'')+'" role="menuitem" tabindex="0" onclick="setOnl(\''+x[0]+'\')"><i class="sds sdt-'+x[1]+'"></i><span><b>'+x[2]+'</b><small>'+x[3]+'</small></span>'+(MYST===x[0]?'<em>✓</em>':'')+'</div>'}).join("")}
document.addEventListener("click",function(e){var m=$("pm");if(m&&m.style.display==="block"&&!(m.contains&&m.contains(e.target)))m.style.display="none"});
function setOnl(v){var m=$("pm");if(m)m.style.display="none";MYST=v;ONL[uid]=[{available:"a",busy:"b",away:"y",offline:"o"}[v]||"a",0];onlUI();api("POST","/api/presence",{s:v}).then(onlApply).catch(function(){toast("Could not change your status – check your connection.")})}
/* no activity on this page for 10 minutes while "Available" -> shown as Away until you are back */
