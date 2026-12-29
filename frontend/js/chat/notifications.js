/* ===== NOTIFICATIONS · POP-UPS · CHAT ===== */
var npOpen=false,seenN={},popC={},cc="",cf="all",cmq="",snd=1,NI={task:"📋",leave:"✈️",warn:"⚠️",ok:"✅",info:"🔔",chat:"💬",meet:"📅",call:"📞"},NT={task:"Task update",leave:"Leave",warn:"Attention",ok:"Update",info:"Notification",chat:"Chat",meet:"Meeting",call:"Call"};
try{snd=localStorage.getItem("ing4_snd")!=="0"}catch(e){}
function nid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
function ensureX(){if(!D.DPT)D.DPT=[];if(!D.APR)D.APR=[];if(!D.SAL)D.SAL=[];if(!D.AC)D.AC=[];if(!D.H)D.H=[];if(!D.CO)D.CO=[];if(!D.M)D.M=[];if(!D.K)D.K=[];if(!D.N)D.N=[];if(!D.P)D.P=[];if(!D.C)D.C=[];if(!D.A)D.A={}}
ensureX();
function fresh(){}
function addN(to,tx,p,s,ty,k){D.N=D.N||[];D.N.unshift({id:nid(),to:+to,tx:tx,at:Date.now(),rd:0,p:p||"",s:s||"",ty:ty||"info",k:k||""});if(D.N.length>400)D.N.length=400;save()}
function notify(to,tx,p,s,ty){if(+to&&+to!==uid)addN(to,tx,p,s,ty)}
function myN(){return(D.N||[]).filter(function(n){return n.to==uid})}
function isLvN(n){return n.p==="leave"||/leave|permission|comp-off/i.test(n.tx||"")}
function lvMgr(){var r=cur().role;return r==="Admin"||r==="CEO"||r==="Manager"}
function bellN(){var A=myN();return lvMgr()?A.filter(function(n){return!isLvN(n)}):A}
function lvN(){return lvMgr()?myN().filter(isLvN):[]}
function unN(){return bellN().filter(function(n){return!n.rd}).length}
function unLv(){return lvN().filter(function(n){return!n.rd}).length}
function hmOf(d){return("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2)}
function ago(t){var m=Math.floor((Date.now()-t)/6e4),d=new Date(t);return m<1?"just now":m<60?m+"m ago":ds(d)===dy(0)?Math.floor(m/60)+"h ago":ds(d).slice(5)+" "+hmOf(d)}
function ctime(t){var d=new Date(t);return ds(d)===dy(0)?hmOf(d):ds(d).slice(5)}
function updBadge(){var n=unN(),b=$("bg");if(n>(window._pn||0)&&!RM()){var bl=$("bellb");bl.classList.remove("wig");void bl.offsetWidth;bl.classList.add("wig")}window._pn=n;b.textContent=n;b.style.display=n?"":"none";var lw=$("lvbb"),lb=$("lbg");if(lw){lw.style.display=uid&&lvMgr()?"":"none";var m=unLv();lb.textContent=m;lb.style.display=m?"":"none"}if(npOpen)renderNP();updNav()}
function updNav(){if(!uid){document.title="InGage Technologies – WorkTrack";return}var _u=myN().filter(function(n){return!n.rd&&n.ty!=="chat"}).length+unreadC();document.title=(_u?"("+_u+") ":"")+"InGage Technologies – WorkTrack";$("nav").innerHTML=navFor().map(function(n){return'<a class="'+(n[0]===page?'on':'')+'" onclick="go(\''+n[0]+'\')"><i>'+navIc(n)+'</i><span>'+n[1]+'</span>'+(n[0]==="chat"&&unreadC()?'<em class="nb">'+unreadC()+'</em>':'')+'</a>'}).join("")}
var npM="all";
function togNP(){npOpen=!(npOpen&&npM==="all");npM="all";renderNP()}
function togLN(){npOpen=!(npOpen&&npM==="leave");npM="leave";renderNP()}
function npSet(){return npM==="leave"?lvN():bellN()}
function renderNP(){var el=$("np");if(!npOpen||!uid){el.style.display="none";return}var lv=npM==="leave",L=npSet().slice(0,60),pl=pendA().length+pendP().length,pn=lv?pl:pend()-(lvMgr()?pl:0);el.style.display="block";el.classList.toggle("nplv",lv);
el.innerHTML='<div class="nph"><b>'+(lv?'🏖️ Leave messages':'Notifications')+'</b><span><button class="sm" onclick="readAll()">Mark all read</button> <button class="sm" onclick="clrN()">Clear</button></span></div>'+(pn?'<div class="npa" onclick="'+(lv?'npOpen=false;renderNP();lt=\'appr\';go(\'leave\')':'goPend()')+'">⚡ <b>'+pn+'</b> '+(lv?'leave / permission request(s) waiting for you':'item(s) need your action')+' <span>›</span></div>':'')+'<div class="npl">'+(L.map(function(n){return'<div class="npi'+(n.rd?'':' un')+'" data-id="'+esc(n.id)+'" onclick="openN(this.dataset.id)"><i>'+(NI[n.ty]||"🔔")+'</i><div><div>'+esc(n.tx)+'</div><small>'+(n.by&&emp(n.by).id?'from '+esc(emp(n.by).name)+' · ':'')+ago(n.at)+'</small></div>'+(n.rd?'':'<span class="dot"></span>')+'</div>'}).join("")||'<div class="empty">'+(lv?'No leave messages.':'No notifications yet.')+'</div>')+'</div>'+(lv?'<div class="npf"><button class="sm" onclick="npOpen=false;renderNP();lt=\'appr\';go(\'leave\')">Open leave approvals ›</button></div>':'<div class="npf"><label><input type="checkbox" '+(snd?'checked':'')+' onchange="setSnd(this.checked)"> Sound</label><button class="sm" onclick="deskN()">Desktop alerts</button></div>')}
function readAll(){npSet().forEach(function(n){n.rd=1});save();updBadge()}
function clrN(){var ids={};npSet().forEach(function(n){ids[n.id]=1});D.N=(D.N||[]).filter(function(n){return!ids[n.id]});save();updBadge()}
function openN(id){var n=myN().filter(function(x){return x.id===id})[0];if(!n)return;n.rd=1;save();npOpen=false;renderNP();updBadge();navTo(n.p,n.s)}
function goPend(){npOpen=false;renderNP();bell()}
function setSnd(v){snd=v;try{localStorage.setItem("ing4_snd",v?"1":"0")}catch(e){}}
function deskN(){try{if(!window.Notification)return toast("Desktop alerts are not supported in this browser.");Notification.requestPermission().then(function(p){toast(p==="granted"?"Desktop alerts enabled":"Desktop alerts are blocked in browser settings")})}catch(e){}}
function navTo(p,s){if(typeof s==="string"&&s.indexOf("ap:")===0){go(p);var _t=tk(+s.slice(3));if(_t)tView(_t.id);else toast("Open the task list to see this request.");return}if(p==="__np"){npOpen=true;renderNP();return}if(!p)return;if(p==="att"){at=s==="team"?"team":"me";if(!navHas("att"))p="hr"}if(p==="leave"&&s)lt=s;if(p==="chat"&&s){cc=s;cV=""}go(p)}
document.addEventListener("click",function(e){if(!npOpen)return;var p=e.composedPath?e.composedPath():[];if(p.indexOf($("np"))>-1||p.indexOf($("bellb"))>-1||p.indexOf($("lvbb"))>-1)return;npOpen=false;renderNP()});
function beep(k){if(!snd)return;try{if(k==="m")ringBurst(1);else if(k==="k")sndCall();else sndNote()}catch(e){}}
function pop(ti,bd,p,s,ic,sk){var d=document.createElement("div");d.className="pop";d.innerHTML='<i>'+(ic||"🔔")+'</i><div class="pb"><b>'+esc(ti)+'</b><div>'+esc(bd)+'</div></div><button class="px" aria-label="Dismiss">×</button><u class="pt"></u>';
var kill=function(){d.classList.add("out");setTimeout(function(){d.remove()},250)};d.onclick=function(e){kill();if(e.target.className!=="px")navTo(p,s)};
var box=$("pops");box.appendChild(d);while(box.children.length>4)box.firstChild.remove();var tm=setTimeout(kill,7000);d.onmouseenter=function(){clearTimeout(tm);d.classList.add("hold")};d.onmouseleave=function(){d.classList.remove("hold");var u=d.querySelector(".pt");if(u){u.style.animation="none";void u.offsetWidth;u.style.animation="ptb 3s linear forwards"}tm=setTimeout(kill,3000)};beep(sk);
try{if(document.hidden&&window.Notification&&Notification.permission==="granted")new Notification(ti,{body:bd})}catch(e){}}
function initSeen(){seenN={};(D.N||[]).forEach(function(n){seenN[n.id]=1});popC={};(D.C||[]).forEach(function(c){popC[c.id]=c.msgs.length?c.msgs[c.msgs.length-1].at:0})}
function checkNew(){if(!uid)return;myN().forEach(function(n){if(seenN[n.id])return;seenN[n.id]=1;if(!n.rd&&!/^cmn?:/.test(n.k||""))pop(NT[n.ty]||"Notification",n.tx,n.p,n.s,NI[n.ty],n.ty==="meet"?"m":n.ty==="call"?"k":"n")});
(D.C||[]).forEach(function(c){if(c.m.indexOf(uid)<0)return;var mx=c.msgs.length?c.msgs[c.msgs.length-1].at:0;if(popC[c.id]===undefined){popC[c.id]=mx;return}var last=popC[c.id],nw=c.msgs.filter(function(m){return m.at>last&&m.by!=uid&&!m.sys});popC[c.id]=Math.max(last,mx);
if(!nw.length||(page==="chat"&&cc===c.id&&!document.hidden))return;var mn=nw.some(function(x){return mentions(c,x.tx,uid)});if(isMuted(c,uid)&&!mn)return;var m=nw[nw.length-1],e=emp(m.by);pop((mn?"@ Mentioned · ":"")+(c.t==="group"?c.n+" · "+e.name:e.name),m.tx+(nw.length>1?"  (+"+(nw.length-1)+" more)":""),"chat",c.id,"💬")})}
function dueCheck(){if(!uid)return;var td=dy(0),tm=dy(1);D.T.forEach(function(t){if(t.emp!=uid||!opn(t)||t.st==="On Hold")return;var k,tx;if(t.due<td){k="od:"+t.id;tx="Overdue: "+t.title+" (was due "+t.due+")"}else if(t.due===td){k="dt:"+t.id+td;tx="Due today: "+t.title}else if(t.due===tm){k="dm:"+t.id+td;tx="Due tomorrow: "+t.title}
if(k&&!(D.N||[]).some(function(n){return n.k===k&&n.to==uid}))addN(uid,tx,"my","","warn",k)})}
function loginPop(){if(!uid)return;var n=unN(),c=unreadC();if(n||c)pop("Welcome back, "+cur().name.split(" ")[0],(n?n+" unread notification"+(n>1?"s":""):"")+(n&&c?" · ":"")+(c?c+" unread chat message"+(c>1?"s":""):""),n?"__np":"chat","","🔔");
var r=(D.A[dy(0)]||{})[uid],w=new Date(dy(0)+"T00:00:00");if(!isA()&&!offDay(w)&&(!r||(!r.in&&r.s!=="L")))setTimeout(function(){pop("Check-in reminder","You haven't checked in yet today.","dash","","⏰")},900)}
function syncUI(){if(!uid){render();return}checkNew();updBadge();if(page==="chat"){if(cc&&!curC()){cc="";render();return}refreshChat();return}var a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&!$("lg").contains(a))return;render()}

document.addEventListener("visibilitychange",function(){if(!document.hidden&&uid){poll();if(page==="chat")refreshChat()}});
setInterval(function(){if(uid){dueCheck();checkNew();updBadge()}},6e5);
/* ---- chat ---- */
function getC(id){return(D.C||[]).filter(function(c){return c.id===id})[0]}
function curC(){var c=getC(cc);return c&&c.m.indexOf(uid)>-1?c:null}
function myC(){return(D.C||[]).filter(function(c){return c.m.indexOf(uid)>-1&&(c.t==="group"||c.msgs.length||c.by==uid)})}
function cOther(c){return emp(c.m.filter(function(x){return x!=uid})[0])}
function cname(c){return c.t==="group"?c.n:cOther(c).name}
function clast(c){return c.msgs[c.msgs.length-1]}
function cun(c){var r=(c.rd||{})[uid]||0;return c.msgs.filter(function(m){return m.by!=uid&&!m.sys&&m.at>r}).length}
function unreadC(){return myC().reduce(function(a,c){return a+cun(c)},0)}
function sysMsg(c,tx){var l=clast(c),t=Math.max(Date.now(),l?l.at+1:0);c.msgs.push({id:nid(),by:uid,tx:tx,at:t,sys:1});c.lat=t}
