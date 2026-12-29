/* ================= HELPERS / HIERARCHY ================= */
function emp(id){return D.E.filter(function(e){return e.id==id})[0]||{name:"—",role:"",id:0,dept:"",desig:"",mgr:0}}
function cur(){return emp(uid)}function isA(){return cur().role==="Admin"}function isBoss(){var r=cur().role;return r!=="Employee"&&r!=="HR"&&!!r}function isCEO(){return cur().role==="CEO"}
function members(){return D.E.filter(function(e){return e.role!=="Admin"})}
function act(){return members().filter(function(e){return e.status==="Active"&&e.role!=="CEO"})}
function subs(id){var out=[],q2=[id];while(q2.length){var x=q2.shift();D.E.forEach(function(e){if(e.mgr==x&&e.role!=="Admin"&&out.indexOf(e.id)<0){out.push(e.id);q2.push(e.id)}})}return out}
function team(){if(isA()||isCEO()||cur().role==="HR")return act();var s=subs(uid);return act().filter(function(e){return s.indexOf(e.id)>-1})}
function canT(t){return isA()||isCEO()||t.by==uid||subs(uid).indexOf(t.emp)>-1}
function isHR(){return cur().role==="HR"}function canMk(id){return isA()||isHR()||subs(uid).indexOf(id)>-1}
function cnt(a,s){return a.filter(function(t){return t.st===s}).length}
function opn(t){return t.st!=="Completed"&&t.st!=="Rejected"}
function openT(e){return D.T.filter(function(t){return t.emp==e.id&&opn(t)&&t.st!=="Approval"})}
function load(e){var h=0;openT(e).forEach(function(t){if(t.st!=="On Hold")h+=t.hrs||0});return h}
function avIni(e){return esc(String(e.name||"?").split(" ").map(function(w){return w[0]||""}).join("").slice(0,2))}
function avImg(e){return e&&e.pv?'<img src="/api/photo/'+e.id+'?v='+e.pv+'" alt="" loading="lazy" decoding="async" onerror="this.remove()">':""}
function av(e){return '<span class="av" style="background:hsl('+(e.id*47%360)+' 52% 42%)">'+avIni(e)+avImg(e)+'</span>'}
function avBig(e,sz){return '<span class="av avbig" style="width:'+sz+'px;height:'+sz+'px;font-size:'+Math.round(sz/3)+'px;background:hsl('+(e.id*47%360)+' 52% 42%)">'+avIni(e)+avImg(e)+'</span>'}
/* profile photos: crop to a square, shrink to 256 px, upload */
function phShrink(file){return new Promise(function(ok,no){if(!file||!/^image\//.test(file.type))return no(new Error("Please choose a picture (JPG, PNG or WebP)."));if(file.size>15*1024*1024)return no(new Error("That picture is larger than 15 MB."));
var u=URL.createObjectURL(file),im=new Image();im.onload=function(){var w=im.naturalWidth,h=im.naturalHeight,m=Math.min(w,h),z=256,c=document.createElement("canvas");c.width=c.height=z;var x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,z,z);x.drawImage(im,(w-m)/2,(h-m)/2,m,m,0,0,z,z);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.86))};im.onerror=function(){URL.revokeObjectURL(u);no(new Error("That picture could not be opened."))};im.src=u})}
function phSend(id,data){return api("POST","/api/photo",{id:id,data:data}).then(function(r){if(r.state)applyState(r.state,r.v);return r})}
function phPick(inp,id){var f=inp.files&&inp.files[0];inp.value="";if(!f)return;toast("Uploading photo…");phShrink(f).then(function(d){return phSend(id,d)}).then(function(){render();phPrev(id);toast("Profile photo updated")}).catch(function(e){toast(e.message||"Could not update the photo.")})}
function phDel(id){var e=emp(id);if(!e||!confirm("Remove "+(id==uid?"your":e.name+"'s")+" profile photo?"))return;phSend(id,null).then(function(){render();phPrev(id);toast("Profile photo removed")}).catch(function(e){toast(e.message)})}
function phPrev(id){var b=$("emph");if(b&&+b.dataset.id===+id)b.innerHTML=phCtl(emp(id),64);var m=$("md");if(m&&m.querySelector(".pcd"))pCard(id)}
function phCtl(e,sz){return '<div class="phw" style="width:'+sz+'px;height:'+sz+'px">'+avBig(e,sz)+'<button type="button" class="phb" title="Change photo" aria-label="Change profile photo" onclick="$(\'phf'+e.id+'\').click()">'+ic("cam",16)+'</button></div><input type="file" id="phf'+e.id+'" accept="image/jpeg,image/png,image/webp,image/*" hidden onchange="phPick(this,'+e.id+')">'+(e.pv?'<button type="button" class="lnk phx" onclick="phDel('+e.id+')">Remove photo</button>':'')}
function canPh(e){return e&&(e.id==uid||canEmp(e))}
/* Teams-style contact card: click a person's picture */
function pCard(id){var e=emp(id);if(!e)return;var c=onlOf(e.id),me=e.id==uid;
modal('<div class="pcd"><div class="pcd-h">'+(canPh(e)?phCtl(e,96):'<div class="phw" style="width:96px;height:96px">'+avBig(e,96)+'</div>')+'<div><h2>'+esc(e.name)+'</h2><div class="mu">'+esc(e.desig||e.role)+(e.dept?' · '+esc(e.dept):'')+'</div><div class="stx"><i class="sds sdt-'+c+'"></i>'+esc(onlTxt(e.id))+'</div></div></div>'+
(me?'':'<div class="pcd-a"><button class="p" onclick="closeM();startDM('+e.id+')">'+ic("chat",16)+' Chat</button><button onclick="closeM();startCall(['+e.id+'],0)">'+ic("phone",16)+' Call</button><button onclick="closeM();startCall(['+e.id+'],1)">'+ic("video",16)+' Video</button></div>')+
'<div class="pcd-i">'+(e.email?'<div class="li"><small>Email</small><a href="mailto:'+esc(e.email)+'">'+esc(e.email)+'</a></div>':'')+(e.phone?'<div class="li"><small>Phone</small><span>'+esc(e.phone)+'</span></div>':'')+'<div class="li"><small>Role</small><span>'+esc(rtl(e))+'</span></div>'+(e.mgr&&emp(e.mgr)?'<div class="li"><small>Reports to</small><span>'+esc(emp(e.mgr).name)+'</span></div>':'')+'</div><div style="text-align:right;margin-top:12px"><button onclick="closeM()">Close</button></div></div>')}
function avCard(e){return '<span class="avw avc" role="button" tabindex="0" title="'+esc(e.name)+' – view profile" onclick="event.stopPropagation();pCard('+e.id+')" onkeydown="if(event.key===\'Enter\')pCard('+e.id+')">'+av(e)+onlDot(e.id)+'</span>'}
function rb(r){var c=RC[r]||"#64708a";return '<span class="rb" style="background:'+c+'1f;color:'+c+'">'+esc(r)+'</span>'}
function mb(e){var m=e.mode||"Onsite";return '<span class="lv '+(m==="Remote"?"Prog":m==="Hybrid"?"Info":"Low")+'">'+m+'</span>'}
function myWork(e){return '<div style="margin-top:8px"><small>'+mb(e)+' &nbsp;'+(e.work?'<b>Work focus:</b> '+esc(e.work):'Work focus not set yet')+'</small></div>'}
function od(t){return opn(t)&&t.due&&t.due<dy(0)}
function m(s){return !q||s.toLowerCase().indexOf(q)>-1}
var SL={Approval:"Awaiting approval",Pending:"Assigned",Accepted:"Accepted","In Progress":"In Progress","On Hold":"On hold",Completed:"Completed",Rejected:"Rejected"},STL=["Pending","Approval","Accepted","In Progress","On Hold","Completed","Rejected"];
function sb(s){return '<span class="lv '+{Approval:"Medium",Pending:"Medium",Accepted:"Info","In Progress":"Prog","On Hold":"Hold",Completed:"Low",Rejected:"High"}[s]+'">'+SL[s]+'</span>'}
function tk(id){return D.T.filter(function(t){return t.id===id})[0]}
function navFor(){return navBase().concat([["meet","Meetings","📅"],["calls","Calls","📞"],["hol","Holidays","🎉"],["chat","Chat","💬"]])}
function navBase(){var r=cur().role;if(r==="HR")return [["dash","Dashboard","🏠"],["hr","HR Desk","🗂️"],["team","Employees","👥"],["dept","Departments","🏢"],["apr","Appraisals","⭐"],["sal","Salary","💰"],["att","My Attendance","🕘"],["leave","Leave","🏖️"],["rep","Reports","▤"],["prof","My Profile","👤"]];if(r==="CEO")return [["dash","Dashboard","🏠"],["team","Organization","🧭"],["dept","Departments","🏢"],["all","All Employees' Tasks","📋"],["tasks","Projects & Tasks","📁"],["hr","Team Attendance","🗂️"],["leave","Leave Approvals","🏖️"],["apr","Appraisals","⭐"],["sal","Salary","💰"],["rep","Reports","▤"],["prof","My Profile","👤"]];
if(r==="Admin")return [["dash","Dashboard","▦"],["team","Team Members","👥"],["roles","Roles & Access","🛡"],["dept","Departments","🏢"],["tasks","Projects & Tasks","☑"],["work","Workload","▥"],["att","Attendance","◷"],["leave","Leave","✈"],["apr","Appraisals","⭐"],["sal","Salary","💰"],["rep","Reports","▤"],["prof","My Profile","☺"]];
if(r==="Employee")return [["dash","Dashboard","▦"],["my","My Tasks","☑"],["all","All Employees' Tasks","👥"],["att","Attendance","◷"],["leave","Leave","✈"],["sal","My Salary","💰"],["prof","My Profile","☺"]];
return [["dash","Dashboard","▦"],["my","My Tasks","☑"],["tasks","Projects & Tasks","▤"],["all","All Employees' Tasks","👥"],["team","My Team","🧭"],["dept","Departments","🏢"],["att","Attendance","◷"],["leave","Leave","✈"],["rep","Reports","▤"],["sal","My Salary","💰"],["prof","My Profile","☺"]]}
function go(p){if(p!=="chat")LR={};page=p;fRe=0;fOD=0;fS="";fE="";fP="";fPr="";fW="";fWo=0;fF="";fT="";fB="due";render();animIn()}function ph(t,s){return '<h1>'+t+'</h1><div class="crumb">'+(s||"")+'</div>'}
/* printing: header with logo, page title, date and who printed; an open pop-up (leave form, payslip …) prints on its own */
function prHead(mo){var h=mo?mo.querySelector("h2"):document.querySelector("#v h1"),tb=!mo&&["leave","att","hr","team"].indexOf(page)>-1&&document.querySelector("#v .tabs .on"),t=(h?h.textContent:"Dashboard")+(tb?" – "+tb.textContent.replace(/[\s(]*\d+\)?\s*$/,"").trim():"");return'<div class="prh" id="prh">'+logo(false)+'<div style="text-align:right"><b>'+esc(t)+'</b><br><small>Printed '+new Date().toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short"})+(uid?" by "+esc(cur().name):"")+'</small></div></div>'}
function prOn(){var m=$("md"),mo=m&&m.querySelector(".mo");document.body.classList.toggle("prmo",!!mo);var x=$("prh");if(x)x.remove();if(!uid)return;if(mo){if(!mo.querySelector(".lvform,.slip"))mo.querySelector(".mb").insertAdjacentHTML("afterbegin",prHead(mo))}else{var v=$("v");if(v)v.insertAdjacentHTML("afterbegin",prHead())}}
function prOff(){document.body.classList.remove("prmo");var x=$("prh");if(x)x.remove()}
function printPg(){prOn();window.print();setTimeout(prOff,500)}
addEventListener("beforeprint",prOn);addEventListener("afterprint",prOff);
function authIds(l){return D.E.filter(function(e){return e.status==="Active"&&(e.role==="Admin"||e.role==="Manager"||e.role==="CEO")&&e.id!=l.emp}).map(function(e){return e.id})}
function canAuth(l){return authIds(l).indexOf(uid)>-1}
function notifyAuth(l,tx,p,s,ty){authIds(l).forEach(function(i){notify(i,tx,p,s,ty)})}
function lbtn(l){var a=l.alt==uid&&!l.aS;return '<button class="g sm" onclick="lv('+l.id+',1)">'+(a?'Accept':'Approve')+'</button> <button class="r sm" onclick="lv('+l.id+',0)">Reject</button>'}
function pendA(){return D.L.filter(function(l){return l.st==="Pending"&&((canAuth(l)&&!l.dS)||(l.alt==uid&&!l.aS))})}
function rejs(){return D.T.filter(function(t){return t.st==="Rejected"&&!t.self&&canT(t)})}
function myNew(){return D.T.filter(function(t){return t.emp==uid&&t.st==="Pending"})}
function pend(){return acPend().length+apList().length+pendA().length+pendP().length+(isBoss()?rejs().length:0)+(isA()||isHR()||isCEO()?0:myNew().length)}
function bell(){if(apList().length){go(isA()||isCEO()?"tasks":"my");return}if(!isA()&&!isHR()&&!isCEO()&&myNew().length){go("my");return}if(pendA().length||pendP().length){lt="appr";go("leave");return}if(acPend().length){navTo("att","team");return}if(isBoss()&&rejs().length){go("tasks");fS="Rejected";render()}}
function attPct(id){var p=0,n=0;Object.keys(D.A).forEach(function(k){var v=D.A[k][id];if(v){n++;if(v.s==="P")p++}});return n?Math.round(p/n*100):0}
function mins(r){if(!r||!r.in||!r.out)return null;var a=r.in.split(":"),b=r.out.split(":"),x=(+b[0]*60+ +b[1])-(+a[0]*60+ +a[1]);return x>=0?x:null}
function fh(x){return x==null?"—":Math.floor(x/60)+"h "+("0"+x%60).slice(-2)+"m"}
function wk(r,d){var x=mins(r);if(x!=null)return fh(x);if(r&&r.in&&!r.out&&d===dy(0)){var y=minsTo(r.in,hm());return y>=0?fh(y)+" · running":"—"}return "—"}
function avgH(id){var t=0,n=0;Object.keys(D.A).forEach(function(k){var x=mins(D.A[k][id]);if(x!=null){t+=x;n++}});return n?fh(Math.round(t/n)):"—"}
function stl(r){var b=!r?'<span class="lv Medium">Not marked</span>':r.s==="PL"?'<span class="lv Info" title="Planned on-duty day">On duty (planned)</span>':r.s==="P"?(r.od?'<span class="lv Info" title="Working outside the office">On duty</span>':'<span class="lv Low">'+(r.late?'Late':'Present')+'</span>'+(r.early?' <span class="lv Medium" title="Checked out before the end of office time">Left early</span>':'')):r.s==="A"?'<span class="lv High">Absent</span>':'<span class="lv Medium">Leave</span>';
if(r&&(r.s==="P"||r.s==="PL")){var x=[];if(r.od&&r.pl)x.push('🏫 '+esc(r.pl)+(r.crs?' · '+esc(r.crs):r.pu?' – '+esc(r.pu):'')+(r.dn?' · Day '+(+r.dn)+' of 12':'')+(r.man?' <span title="Entered later for a missed day">(entered later)</span>':''));if(r.ao)x.push('<span class="od" title="No check-out that day – closed automatically at 23:59">⏱ Auto check-out 23:59</span>');if(x.length)b+='<br><small class="mu att2">'+x.join('<br>')+'</small>'}return b}
/* on duty: working outside the office (e.g. a trainer at a college) – today, a missed day, or a planned day */
function odVals(k){var L=[];Object.keys(D.A||{}).forEach(function(d){var x=D.A[d]||{};Object.keys(x).forEach(function(i){if(x[i]&&x[i][k])L.push(x[i][k])})});return uniq(L).sort()}
function odForm(){modal('<h2>On duty – outside the office</h2><small>Training at a college, client visit … Today checks you in now. A <b>past date</b> goes to your manager for approval; a <b>future date</b> plans it.</small><div class="f"><div class="row" style="margin:0"><div><label>Date <b class="od">*</b></label><input id="od_d" type="date" value="'+dy(0)+'" min="'+dy(-60)+'" max="'+dy(120)+'" onchange="odDate()"></div><div><label>Training day <b class="od">*</b></label><select id="od_n"><option value="">Choose…</option>'+Array.from({length:12},function(_,i){return'<option value="'+(i+1)+'">Day '+(i+1)+' of 12</option>'}).join("")+'</select></div></div>'+
'<label>College name ▾ <b class="od">*</b></label><input id="od_p" list="dl_od" maxlength="120" data-ph="e.g. PSG College of Technology, Coimbatore" placeholder="e.g. PSG College of Technology, Coimbatore"'+CB+'>'+dlist("dl_od",odVals("pl"))+
'<label>Course name ▾ <b class="od">*</b></label><input id="od_c" list="dl_oc" maxlength="120" data-ph="e.g. Industrial Robotics – Level 1" placeholder="e.g. Industrial Robotics – Level 1"'+CB+'>'+dlist("dl_oc",uniq(odVals("crs").concat((D.PJ||[]).map(function(p){return p.n}))).sort())+
'<div class="row" id="od_tm" style="margin:0;display:none"><div><label>Check-in time</label><input id="od_i" type="time" value="'+((D.pol&&D.pol.start)||"10:00")+'"></div><div><label>Check-out time</label><input id="od_o" type="time" value="'+((D.pol&&D.pol.end)||"19:00")+'"></div></div><small class="mu" id="od_h">You will be checked in now.</small></div><div class="mf"><button onclick="closeM()">Cancel</button><button class="p" id="od_b" onclick="odIn()">Check in on duty</button></div>')}
function odDate(){var d=$("od_d").value,t=dy(0);$("od_tm").style.display=d&&d<t?"":"none";$("od_h").textContent=!d?"":d<t?"Missed day: enter the times you worked there. Your manager approves it.":d>t?"Planned: it shows as “On duty (planned)”; check in on that day as usual.":"You will be checked in now.";$("od_b").textContent=d<t?"Send for approval":d>t?"Plan on-duty day":"Check in on duty"}
function odIn(){var d=$("od_d").value,pl=$("od_p").value.trim(),crs=$("od_c").value.trim(),dn=+$("od_n").value,td=dy(0);if(!d)return toast("Choose the date.");if(!pl)return toast("Enter the college name.");if(!crs)return toast("Enter the course name.");if(!dn)return toast("Choose the training day (Day 1 to 12).");
if(new Date(d+"T00:00:00")&&offDay(new Date(d+"T00:00:00"))&&!confirm(d+" is a weekend. Save the on-duty day anyway?"))return;
var day=D.A[d]||{},ex=day[uid];if(ex&&ex.s==="L")return toast("You are on approved leave on "+d+".");if(ex&&ex.in)return toast("There is already attendance for "+d+" (checked in at "+ex.in+").");
var rec={od:1,pl:pl,crs:crs,dn:dn,late:false};if(d===td){rec.s="P";rec.in=hm()}else if(d<td){var ti=$("od_i").value,to=$("od_o").value;if(!ti||!to||to<=ti)return toast("Enter a check-in time before the check-out time.");return acAdd({d:d,in:ti,out:to,od:1,pl:pl,crs:crs,dn:dn,why:"On duty: "+pl+" – "+crs+", Day "+dn})}else{rec.s="PL"}
D.A[d]=day;day[uid]=rec;closeM();save();render();var what=pl+" – "+crs+", Day "+dn;toast(d===td?"Checked in on duty at "+rec.in+" · "+what:d<td?"On-duty day saved for "+d:"On-duty day planned for "+d);if(cur().mgr)notify(cur().mgr,cur().name+(d===td?" checked in on duty":d<td?" recorded a missed on-duty day ("+d+", "+rec.in+"–"+rec.out+")":" planned on duty for "+d)+": "+what,"att","","info")}
function kp(a){return '<div class="kp">'+a.map(function(x){return '<div class="card k"><em style="background:'+x[3]+'22;color:'+x[3]+'">'+x[4]+'</em><div><small>'+x[0]+'</small><b>'+x[1]+'</b><small>'+x[2]+'</small></div></div>'}).join("")+'</div>'}
function tabs(list,cur2,fn){return '<div class="tabs">'+list.map(function(x){return '<button class="'+(cur2===x[0]?'on':'')+'" onclick="'+fn+'(\''+x[0]+'\')">'+x[1]+(x[2]!=null?' <span class="tn">'+x[2]+'</span>':'')+'</button>'}).join("")+'</div>'}
/* phones and tablets: the menu is one row that scrolls sideways, so bring the open page into view (only when the page changes) */
var navAt="";
function navShow(){var s=document.querySelector(".side"),a=document.querySelector("#nav a.on");if(!s||!a||navAt===page)return;navAt=page;if(s.scrollWidth>s.clientWidth)s.scrollLeft+=a.getBoundingClientRect().left-s.getBoundingClientRect().left-(s.clientWidth-a.offsetWidth)/2}
/* signed out: nothing of the last person's page stays behind the sign-in page */
function clearPage(){["v","nav","me","md","nmc"].forEach(function(i){var x=$(i);if(x)x.innerHTML=""});var n=$("nmc");if(n)n.style.display="none";navAt="";audioHint()}
function render(){var ok=uid&&emp(uid).id&&emp(uid).status==="Active";if(!ok)uid=0;$("lg").style.display=ok?"none":"grid";$("app").style.display=ok?"":"none";$("brand").innerHTML=logo(true);$("lbrand").innerHTML=logo(false);if(!ok){clearPage();hint();return}
if(!navFor().some(function(n){return n[0]===page}))page=navFor()[0][0];
$("nav").innerHTML=navFor().map(function(n){return '<a class="'+(n[0]===page?'on':'')+'" onclick="go(\''+n[0]+'\')"><i>'+navIc(n)+'</i><span>'+n[1]+'</span>'+(n[0]==="chat"&&unreadC()?'<em class="nb">'+unreadC()+'</em>':'')+'</a>'}).join("");
navShow();
var nb=$("newb");if(isBoss()&&team().length){nb.style.display="";nb.textContent="+ New Task";nb.onclick=function(){pre=0;openAssign()}}else if(canSelf()){nb.style.display="";nb.textContent="🙋 Self-assign work";nb.onclick=openSelf}else nb.style.display="none";updBadge();
$("me").innerHTML=meHtml();
var P={dash:isA()?pgAdash:isCEO()?pgCEO:cur().role==="HR"?pgHRd:isBoss()?pgBdash:pgEdash,team:pgTeam,work:pgWork,tasks:pgTasks,att:pgAtt,leave:pgLeave,rep:pgRep,dept:pgDept,org:function(){tm="org";return pgTeam()},apr:function(){return seeApr()?pgApr():(page="dash",P.dash())},sal:pgSal,roles:pgRoles,my:pgMy,all:pgAll,prof:pgProf,chat:pgChat,ana:pgAna,hr:pgHR,hol:pgHol,meet:pgMeet,calls:pgCalls};var _h=P[page]();if(page==="dash")_h=injMeet(_h);$("v").innerHTML=_h;if(page==="dash")dashLinks();themeBtn();meetTick();if(page==="chat")chatAfter()}
function greet(){var h=new Date().getHours();return h<12?"Good morning":h<17?"Good afternoon":"Good evening"}
function modal(h){$("md").innerHTML='<div class="mo" onclick="if(event.target===this)closeM()"><div class="mb">'+h+'</div></div>'}
function closeM(){var m=$("md"),o=m.firstChild;if(o&&!RM()&&o.classList&&o.classList.contains("mo")){var g=o.cloneNode(true);[].forEach.call(g.querySelectorAll("[id]"),function(x){x.removeAttribute("id")});g.removeAttribute("onclick");g.classList.add("gh");document.body.appendChild(g);setTimeout(function(){g.remove()},220)}m.innerHTML=""}
/* ---- how lists are sorted ---- */
function byName(a,b){return a.name.localeCompare(b.name)}
function byRank(a,b){return rankOf(a)-rankOf(b)||a.name.localeCompare(b.name)}
function byDue(a,b){return(!opn(a)-!opn(b))||a.due.localeCompare(b.due)}
