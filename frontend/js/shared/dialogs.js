/* ---- SweetAlert-style dialogs: one popup system for every message, confirmation and question ---- */
var SWO=null,SWTM=0;
function swEl(){var e=document.getElementById("sw");if(!e){e=document.createElement("div");e.id="sw";document.body.appendChild(e)}return e}
function swIc(t){if(t==="success")return'<div class="swi s"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M15 27l8 8 15-17"/></svg></div>';if(t==="error")return'<div class="swi e"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24"/><path d="M17 17l18 18M35 17L17 35"/></svg></div>';return'<div class="swi '+(t==="warning"?"w":t==="question"?"q":"i")+'" aria-hidden="true">'+(t==="warning"?"!":t==="question"?"?":"i")+'</div>'}
function swal(o){swClose();SWO=o;var el=swEl(),t=o.icon||"info";
el.innerHTML='<div class="swp'+(o.wide?' wide':'')+'" role="alertdialog" aria-modal="true" aria-labelledby="swh">'+swIc(t)+'<h2 id="swh">'+(o.title||"")+'</h2>'+(o.html?'<div class="swm">'+o.html+'</div>':'')+(o.input?'<textarea id="swin" rows="3" maxlength="300" placeholder="'+esc(o.ph||"Type here…")+'"></textarea><div class="swv" id="swv" role="alert"></div>':'')+
(o.timer?'<span class="swt" style="animation-duration:'+o.timer+'ms"></span>':'<div class="swb">'+(o.cancel?'<button type="button" class="sw-no" onclick="swEnd(false)">'+esc(o.cancel)+'</button>':'')+'<button type="button" class="sw-ok'+(o.danger?' danger':'')+'" onclick="swEnd(true)">'+esc(o.confirm||"OK")+'</button></div>')+'</div>';
el.className="on"+(o.timer?" tm":"");el.onclick=function(e){if(e.target===el)swEnd(false)};
if(o.timer)SWTM=setTimeout(function(){swEnd(true)},o.timer);else setTimeout(function(){var f=$("swin")||document.querySelector("#sw .sw-ok");if(f)f.focus()},40)}
function swClose(){clearTimeout(SWTM);var el=document.getElementById("sw");if(el){el.className="";el.innerHTML=""}SWO=null}
function swEnd(ok){var o=SWO;if(!o)return;var v="";if(ok&&o.input){v=$("swin").value.trim();if(o.required&&!v){var x=$("swv");x.textContent=o.required;x.style.display="block";$("swin").focus();return}}
swClose();if(ok&&o.then)o.then(v);else if(!ok&&o.dismiss)o.dismiss()}
document.addEventListener("keydown",function(e){if(!SWO)return;if(e.key==="Escape"){e.stopPropagation();swEnd(false)}else if(e.key==="Enter"&&!SWO.timer&&(!SWO.input||e.ctrlKey||e.metaKey)){e.preventDefault();swEnd(true)}},true);
function swToast(m,t){var c=document.getElementById("swt");if(!c){c=document.createElement("div");c.id="swt";c.setAttribute("aria-live","polite");document.body.appendChild(c)}
var d=document.createElement("div");d.className="swtt "+t;d.innerHTML='<span class="swd">'+(t==="success"?"✓":t==="error"?"✕":t==="warning"?"!":"i")+'</span><span>'+esc(m)+'</span>';c.appendChild(d);while(c.children.length>3)c.removeChild(c.firstChild);setTimeout(function(){d.classList.add("out");setTimeout(function(){d.remove()},320)},3200)}
var SWQ=/^(Added to Favorites|Removed from|Muted|Notifications on|Pinned|Unpinned|Saved – find|Connection problem|Files are still|Desktop alerts|Open the task|Copied)/;
function swType(m){if(/retrying|change your default password|still being prepared|Open the task|Nothing to copy|Calendar is available|Nothing changed|Muted|Notifications on|Desktop alerts are blocked|not supported in this browser/i.test(m))return"info";
if(/past|future|at least|must|is before|Enter |Choose |Pick |Select |Paste |Please |already|overlapping|limited to|Sunday|needs |can add up|can only|Move |still has|deactivate|No one|Add a|only an|only managers/i.test(m))return"warning";
if(/can't|cannot|couldn't|failed|too large|too long|not found|no longer|not allowed|problem|wrong|not accepted|do not have|is empty|valid link|not available|No approver|secure|taken/i.test(m))return"error";return"success"}
/* toast(message[, type]) – every message in the app now appears as a SweetAlert-style popup */
function toast(m,ty){m=String(m==null?"":m);var t=ty||swType(m);
if(t==="info"||(t==="success"&&SWQ.test(m)))return swToast(m,t);
if(t==="success"){var p=m.split(" – ");return swal({icon:"success",title:esc(p[0]),html:p.length>1?esc(p.slice(1).join(" – ")):"",timer:1900})}
swal({icon:t,title:t==="error"?"Oops…":"Please check",html:esc(m),confirm:"OK"})}
function ask(t,l,cb,req){closeM();swal({icon:"question",title:t,html:l,input:1,required:req?"Please enter a reason.":"",confirm:"Confirm",cancel:"Cancel",then:cb})}
function sure(t,cb,lbl){closeM();var dg=!lbl||/delete|remove|withdraw|cancel/i.test(lbl);swal({icon:"warning",title:t,html:dg?"This can't be undone.":"",confirm:lbl||"Yes, delete it",cancel:"Cancel",danger:dg,then:cb})}
