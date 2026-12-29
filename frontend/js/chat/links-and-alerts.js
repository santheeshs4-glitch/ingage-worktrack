/* ================= ADD-ONS: group-chat alerts · self-assign + approval · Drive links ================= */
var MAXMB=2,BLKX=/^(exe|bat|cmd|com|scr|msi|js|vbs|ps1|jar|apk|dll|sh|html?|htm|svg|xml|php|py)$/;
function prog(n){return BLKX.test(String(n||"").split(".").pop().toLowerCase())}
/* --- chat notifications --- */
function isMuted(c,id){return!!(c&&c.mu&&c.mu[id])}
function mnNorm(x){return String(x||"").toLowerCase().replace(/[^a-z0-9 ]/g,"").replace(/\s+/g," ").trim()}
function mnRx(x){return new RegExp("(^|\\s)@"+x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/ /g,"\\s+")+"(?![a-z0-9])")}
/* who is tagged in a message: full names first (longest first, so "@Pooja V" never also tags "Pooja"), then a first name only when it is unique in this chat */
function mnIds(c,tx){var w=String(tx||"").toLowerCase();if(!c||w.indexOf("@")<0)return[];if(c.t==="group"&&/(^|\s)@(all|everyone)(?![a-z0-9])/.test(w))return c.m.slice();
var ms=c.m.map(function(i){return emp(i)}).filter(function(e){return e.id}).map(function(e){var n=mnNorm(e.name);return{id:e.id,n:n,f:n.split(" ")[0]}}),out=[];
ms.slice().sort(function(a,b){return b.n.length-a.n.length}).forEach(function(m){if(!m.n)return;var r=mnRx(m.n),x;while((x=r.exec(w))){if(out.indexOf(m.id)<0)out.push(m.id);var st=x.index+x[1].length,en=x.index+x[0].length;w=w.slice(0,st)+new Array(en-st+1).join(" ")+w.slice(en)}});
ms.forEach(function(m){if(!m.f||out.indexOf(m.id)>-1)return;if(ms.filter(function(o){return o.f===m.f}).length!==1)return;if(mnRx(m.f).test(w))out.push(m.id)});return out}
function mentions(c,tx,id){return mnIds(c,tx).indexOf(+id)>-1}
function rich(t,c){var h=esc(t);h=h.replace(/(https:\/\/[^\s<]+)/g,'<a href="$1" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline">$1</a>');
if(c&&c.m){var names=c.m.map(function(i){return emp(i)}).filter(function(e){return e.id}).map(function(e){return esc(String(e.name).replace(/\s+/g," ").trim())}).concat(c.t==="group"?["everyone","all"]:[]).sort(function(a,b){return b.length-a.length}),hold=[];
names.forEach(function(nm){if(!nm)return;var r=new RegExp("(^|[\\s>])(@"+nm.replace(/[.*+?^${}()|[\]\\]/g,"\\$&").replace(/ /g,"\\s+")+")(?![A-Za-z0-9])","gi");h=h.replace(r,function(m0,a,b){hold.push(b);return a+"\u0001"+(hold.length-1)+"\u0002"})});
names.forEach(function(nm){var f=nm.split(" ")[0];if(!f||f.length<2)return;var cnt=names.filter(function(o){return o.split(" ")[0].toLowerCase()===f.toLowerCase()}).length;if(cnt!==1||/^(everyone|all)$/i.test(f))return;h=h.replace(new RegExp("(^|[\\s>])(@"+f.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")(?![A-Za-z0-9])","gi"),function(m0,a,b){hold.push(b);return a+"\u0001"+(hold.length-1)+"\u0002"})});
h=h.replace(/\u0001(\d+)\u0002/g,function(m0,i){return'<b class="mn">'+hold[+i]+'</b>'})}
else h=h.replace(/(^|[\s>])(@[A-Za-z][\w.]*)/g,'$1<b class="mn">$2</b>');
return h.replace(/\n/g,"<br>")}
/* @ picker in the chat box: type @ (or press ＠), pick a name, and the full name is inserted */
var MN={on:0,i:0,L:[],s:0};
function mnClose(){MN.on=0;var e=$("mnl");if(e)e.style.display="none"}
function mnInput(ta){var c=curC();if(!c)return mnClose();var pos=ta.selectionStart==null?ta.value.length:ta.selectionStart,m=/(^|\s)@([A-Za-z0-9.]*)$/.exec(ta.value.slice(0,pos));if(!m)return mnClose();var q=m[2].toLowerCase();
var L=c.m.filter(function(i){return i!=uid}).map(function(i){return emp(i)}).filter(function(e){return e.id&&e.status==="Active"&&(!q||String(e.name).toLowerCase().split(/\s+/).some(function(w){return w.indexOf(q)===0}))});
if(c.t==="group"&&(!q||"everyone".indexOf(q)===0||"all".indexOf(q)===0))L.unshift({id:-1,name:"everyone",role:"Notify all "+c.m.length+" members"});
L=L.slice(0,8);if(!L.length)return mnClose();MN={on:1,i:0,L:L,s:pos-m[2].length-1};mnDraw(ta)}
function mnDraw(ta){var el=$("mnl");if(!el){el=document.createElement("div");el.id="mnl";el.className="mnl";document.body.appendChild(el)}var r=ta.getBoundingClientRect();el.style.display="block";el.style.left=Math.max(8,r.left)+"px";el.style.bottom=(innerHeight-r.top+6)+"px";el.style.width=Math.min(340,Math.max(240,r.width))+"px";
el.innerHTML=MN.L.map(function(e,i){return'<div class="mni'+(i===MN.i?' on':'')+'" onmousedown="event.preventDefault();mnPick('+i+')">'+(e.id<0?'<span class="av" style="background:#0d9488">👥</span>':avOn(e))+'<span>'+esc(e.name)+'<br><small>'+esc(e.id<0?e.role:rtl(e)+(e.desig?' · '+e.desig:''))+'</small></span></div>'}).join("")}
function mnPick(i){var ta=$("ci"),e=MN.L[i];if(!ta||!e)return mnClose();var v=ta.value,end=ta.selectionStart==null?v.length:ta.selectionStart,ins="@"+(e.id<0?"everyone":e.name)+" ";ta.value=v.slice(0,MN.s)+ins+v.slice(end);var cp=MN.s+ins.length;ta.focus();try{ta.setSelectionRange(cp,cp)}catch(x){}DR[cc]=ta.value;ta.style.height="auto";ta.style.height=Math.min(ta.scrollHeight,120)+"px";mnClose()}
function mnBtn(){var ta=$("ci");if(!ta)return;var v=ta.value,pos=ta.selectionStart==null?v.length:ta.selectionStart,pre=pos>0&&!/\s/.test(v[pos-1])?" ":"";ta.value=v.slice(0,pos)+pre+"@"+v.slice(pos);var cp=pos+pre.length+1;ta.focus();try{ta.setSelectionRange(cp,cp)}catch(x){}DR[cc]=ta.value;mnInput(ta)}
function chKey(e){if(MN.on){var k=e.key;if(k==="ArrowDown"||k==="ArrowUp"){e.preventDefault();MN.i=(MN.i+(k==="ArrowDown"?1:MN.L.length-1))%MN.L.length;mnDraw($("ci"));return}if(k==="Enter"||k==="Tab"){e.preventDefault();mnPick(MN.i);return}if(k==="Escape"){e.preventDefault();mnClose();return}}
if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();mnClose();sendMsg()}}
function chatNotify(c,m){var me=cur().name,sn=me.split(" ")[0],g=c.t==="group",where=g?" in “"+c.n+"”":"",body=String(m.tx||"").replace(/\s+/g," ").slice(0,70);
c.m.forEach(function(x){if(x==uid)return;var mn=mentions(c,m.tx,x);if(isMuted(c,x)&&!mn)return;
if(mn){addN(x,me+" mentioned you"+where+": "+body,"chat",c.id,"chat","cmn:"+m.id);return}
var k="cm:"+c.id,ex=(D.N||[]).filter(function(n){return n.to==x&&n.k===k&&!n.rd})[0],n=1;if(ex){var q=/^(\d+) new/.exec(ex.tx);n=(q?+q[1]:1)+1}
var tx=n>1?n+" new messages"+where+(g?" · latest from "+sn:" from "+me)+": "+body:sn+where+": "+body;
if(ex){ex.tx=tx;ex.at=Date.now();D.N.splice(D.N.indexOf(ex),1);D.N.unshift(ex)}else addN(x,tx,"chat",c.id,"chat",k)})}
function togMute(id){var c=getC(id);if(!c||c.m.indexOf(uid)<0)return;c.mu=c.mu||{};if(c.mu[uid]){delete c.mu[uid];toast("Notifications on for this chat")}else{c.mu[uid]=1;toast("Muted – you will still be alerted when someone @mentions you")}save();refreshChat()}
/* --- links (Google Drive, Docs, OneDrive, Dropbox …) --- */
function lkInfo(u){var h=u.hostname.replace(/^www\./,""),p=u.pathname,X=function(i,c,l){return{i:i,c:c,l:l,h:h}};
if(h==="drive.google.com")return X("🟢","#16a34a","Google Drive");
if(h==="docs.google.com"){if(/^\/spreadsheets/.test(p))return X("📗","#16a34a","Google Sheets");if(/^\/presentation/.test(p))return X("📙","#f59e0b","Google Slides");if(/^\/forms/.test(p))return X("📋","#7c3aed","Google Forms");return X("📘","#1d5fe0","Google Docs")}
if(/(^|\.)dropbox\.com$/.test(h))return X("📦","#0061ff","Dropbox");
if(h==="1drv.ms"||/(^|\.)onedrive\.live\.com$/.test(h)||/\.sharepoint\.com$/.test(h))return X("☁️","#0078d4","OneDrive / SharePoint");
return X("🔗","#475569","Web link")}
function lkK(f){var i={i:"🔗",c:"#475569",l:"Web link",h:""};try{i=lkInfo(new URL(f.lk))}catch(e){}return{i:i.i,c:i.c,l:i.l,h:i.h,link:1,x:"link"}}
function fkf(f){return f&&f.lk?lkK(f):fk(f.n)}
function openLk(f){if(!/^https:\/\//i.test(f.lk||""))return toast("This link can't be opened.");window.open(f.lk,"_blank","noopener,noreferrer")}
function lkForm(k){return'<div class="lkb'+(k==="chat"?' c':'')+'" id="lkb_'+k+'"><input id="lku_'+k+'" inputmode="url" placeholder="Paste Google Drive / Docs / OneDrive / Dropbox link (https://…)" onkeydown="if(event.key===\'Enter\'){event.preventDefault();saveLink(\''+k+'\')}"><input id="lkn_'+k+'" maxlength="80" placeholder="Name (optional)"><button type="button" class="p sm" onclick="saveLink(\''+k+'\')">Add link</button><button type="button" class="sm" onclick="addLink(\''+k+'\')">Cancel</button><small class="lim" style="flex-basis:100%;margin:0">Make sure the Drive file is shared with the people who need it. Use a link for anything bigger than '+MAXMB+' MB.</small></div>'}
function addLink(k){var b=$("lkb_"+k);if(!b)return;var on=b.style.display==="flex";b.style.display=on?"none":"flex";if(!on)$("lku_"+k).focus()}
function saveLink(k){var u=$("lku_"+k).value.trim(),nm=$("lkn_"+k).value.trim(),x;if(!u)return toast("Paste a link first.");if(u.length>1000)return toast("That link is too long.");if(!/^[a-z][a-z0-9+.-]*:/i.test(u))u="https://"+u;
try{x=new URL(u)}catch(e){return toast("That doesn't look like a valid link.")}if(x.protocol!=="https:")return toast("Please use a secure https:// link.");
var mx=k==="chat"?3:6;if(stg[k].length+(ldN[k]||0)>=mx)return toast("You can add up to "+mx+" items at a time.");var i=lkInfo(x);
stg[k].push({id:nid(),n:nm||i.l+" link",ty:"link",sz:0,lk:x.href,by:uid,at:Date.now()});$("lku_"+k).value="";$("lkn_"+k).value="";$("lkb_"+k).style.display="none";shF(k)}
