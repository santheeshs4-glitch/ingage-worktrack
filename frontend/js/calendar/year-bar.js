/* ===== Year bar (2027-2050) + interactive day popup ===== */
function hYearBar(){var ys=hYears(),r=hRange(),dir=hDir>0?"f":hDir<0?"b":"u";
setTimeout(function(){var a=document.querySelector(".ychip.on");if(a&&a.scrollIntoView)try{a.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"})}catch(e){}},40);
return'<div class="yhd noprint"><button class="yar" aria-label="Previous year" onclick="hSet(\'ys\',-1)"'+(hY<=r[0]?" disabled":"")+'>‹</button><div class="ynw"><span class="ynum '+dir+'" key="'+hY+'">'+hY+'</span><small>'+(hv==="cal"?MON[hM]:hv==="list"?"Holiday list":"Year calendar")+' · '+(hY===new Date().getFullYear()?"this year":hY>new Date().getFullYear()?"in "+(hY-new Date().getFullYear())+" yr":(new Date().getFullYear()-hY)+" yr ago")+'</small></div><button class="yar" aria-label="Next year" onclick="hSet(\'ys\',1)"'+(hY>=r[1]?" disabled":"")+'>›</button><div class="ychips" role="tablist">'+ys.map(function(y){return'<button class="ychip'+(y===hY?" on":"")+'" onclick="hSet(\'y\','+y+')">'+y+'</button>'}).join("")+'</div></div>'}
function hDOY(d){return Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-new Date(d.getFullYear(),0,0))/864e5)}
function hWk(d){var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),n=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-n);var y0=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y0)/864e5+1)/7)}
function hDiff(k){return Math.round((new Date(k+"T00:00:00")-new Date(dy(0)+"T00:00:00"))/864e5)}
function hRel(n){var a=Math.abs(n),w=n>0?"In ":"",x=n<0?" ago":"";if(n===0)return"Today";if(n===1)return"Tomorrow";if(n===-1)return"Yesterday";if(a<=60)return w+a+" days"+x;if(a<730)return w+Math.round(a/30.44)+" months"+x;return w+(a/365.25).toFixed(1)+" years"+x}
function hAddD(k,n){var d=new Date(k+"T00:00:00");d.setDate(d.getDate()+n);return ds(d)}
function hDayHtml(k,dir){var d=new Date(k+"T00:00:00"),M=hMaps(),L=M.h[k]||[],lv=M.l[k],su=offDay(d),hol=L.filter(function(x){return!x.r}),rs=L.filter(function(x){return x.r}),
ty=hol.length?"hol":rs.length?"rs":lv?"lv":su?"su":"wk",
G={hol:["#ef4444","#b91c1c","Public holiday · office closed"],rs:["#f59e0b","#d97706","Restricted holiday · take one as leave"],lv:[lcol(lv&&lv.t),"#4338ca",(lv?lv.t+(lv.p?" (pending)":""):"")+" · "+esc((emp(hP)||cur()).name.split(" ")[0])],su:["#64748b","#334155","Weekend · weekly off"],wk:["#1d5fe0","#0a7ee8","Working day"]}[ty],
n=hDiff(k),sl=dir>0?"s-f":dir<0?"s-b":"s-u",hr=isHR(),
strip=function(){var st=new Date(d);st.setDate(d.getDate()-d.getDay());var o="";for(var i=0;i<7;i++){var x=ds(st),H=M.h[x]||[],c=H.some(function(y){return!y.r})?"h":H.length?"r":M.l[x]?"l":offDay(st)?"s":"";o+='<button class="wd '+c+(x===k?" on":"")+(x===dy(0)?" td":"")+'" onclick="hDayGo(\''+x+'\')"><small>'+DOW[st.getDay()]+'</small><b>'+st.getDate()+'</b></button>';st.setDate(st.getDate()+1)}return o}(),
oth=D.L.filter(function(l){return l.st!=="Rejected"&&l.from<=k&&l.to>=k&&!su&&l.emp!=hP}).slice(0,8).map(function(l){var e=emp(l.emp);return'<span class="chip" style="border-color:'+lcol(l.type)+'">'+esc((e.name||"").split(" ")[0])+(l.st==="Pending"?" ⏳":"")+'</span>'}).join(" "),
hs=L.map(function(x,i){return'<div class="hrow" style="--i:'+i+'"><em>'+hIcon(x.n)+'</em><div><b>'+esc(x.n)+'</b><small>'+(x.r?"Restricted holiday ⓡ":esc(x.t)+" holiday")+'</small></div>'+(hr?'<span><button class="sm" onclick="hEdit('+x.id+')">Edit</button> <button class="r sm" onclick="hDel('+x.id+')">Remove</button></span>':"")+'</div>'}).join("");
return'<div class="dp"><div class="dpc '+sl+'"><div class="bn" style="--g1:'+G[0]+';--g2:'+G[1]+'"><div class="bt"><span class="bd">'+d.getDate()+'</span><div><b>'+DOW_L[d.getDay()]+'</b><div>'+MON[d.getMonth()]+' '+d.getFullYear()+'</div></div><button class="px2" aria-label="Close" onclick="closeM()">×</button></div><div class="bs">'+G[2]+'</div><div class="bc"><span>'+hRel(n)+'</span><span>Day '+hDOY(d)+'</span><span>Week '+hWk(d)+'</span></div></div>'+
'<div class="wk">'+strip+'</div>'+
(hs?'<div class="hl2">'+hs+'</div>':'<div class="ibox" style="margin:8px 0">'+(su?"Weekend – weekly off.":"No holiday on this day.")+'</div>')+
(lv?'<div class="ibox" style="margin:8px 0;border-left:4px solid '+lcol(lv.t)+'"><b>'+esc((emp(hP)||cur()).name)+'</b> – '+esc(lv.t)+(lv.p?" (awaiting approval)":"")+'</div>':"")+
(oth?'<div style="margin:8px 0"><small>Others on leave</small><div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap">'+oth+'</div></div>':"")+
'<div class="mf" style="justify-content:space-between"><div style="display:flex;gap:6px"><button onclick="hDayGo(hAddD(\''+k+'\',-1))" title="Previous day (←)">‹</button><button onclick="hDayGo(dy(0))">Today</button><button onclick="hDayGo(hAddD(\''+k+'\',1))" title="Next day (→)">›</button></div><div style="display:flex;gap:6px;flex-wrap:wrap"><button onclick="hDayMonth(\''+k+'\')">📅 Month</button><button onclick="hDayLeave(\''+k+'\')">🏖️ Apply leave</button>'+(hr?'<button class="p" onclick="hDayAdd(\''+k+'\')">+ Holiday</button>':"")+'</div></div></div></div>'}
var DOW_L=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
function hDayPop(k,dir){var r=hRange(),y=+k.slice(0,4);if(y<r[0]||y>r[1])return toast("Calendar is available for "+r[0]+" – "+r[1]+".");hDpK=k;var h=hDayHtml(k,dir||0),b=document.querySelector("#md .mb");
if(b&&b.querySelector(".dp")){b.innerHTML=h}else{modal(h);b=document.querySelector("#md .mb");if(b)b.classList.add("dpm")}
if(!dir&&!RM()&&(M0=hMaps().h[k])&&M0.some(function(x){return!x.r}))setTimeout(confetti,260)}
var M0;
function hDayGo(k){var d=new Date(k+"T00:00:00"),dir=k>hDpK?1:k<hDpK?-1:0;hDpK=k;var ny=d.getFullYear(),r=hRange();if(ny<r[0]||ny>r[1])return toast("Calendar is available for "+r[0]+" – "+r[1]+".");
if(ny!==hY||d.getMonth()!==hM){hY=ny;hM=d.getMonth();hAnim=0;render()}hDayPop(k,dir||1)}
function hDayMonth(k){var d=new Date(k+"T00:00:00");closeM();hY=d.getFullYear();hM=d.getMonth();hv="cal";hDir=1;hAnim=1;render()}
function hDayAdd(k){if(!isHR())return;hY=+k.slice(0,4);modal(hForm({d:k,n:"",t:"National",r:0},0))}
function hDayLeave(k){closeM();lt="apply";go("leave");setTimeout(function(){var f=$("l_f"),t=$("l_t");if(f&&!f.disabled){f.value=k;if(t)t.value=k;try{f.dispatchEvent(new Event("change",{bubbles:true}));if(typeof prevL==="function")prevL()}catch(e){}}},60)}
document.addEventListener("keydown",function(e){var m=$("md");if(!m||!m.firstChild)return;if(e.key==="Escape"){closeM();return}
if(m.querySelector(".dp")&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||"")){if(e.key==="ArrowRight")hDayGo(hAddD(hDpK,1));else if(e.key==="ArrowLeft")hDayGo(hAddD(hDpK,-1));else if(e.key==="ArrowDown")hDayGo(hAddD(hDpK,7));else if(e.key==="ArrowUp")hDayGo(hAddD(hDpK,-7))}});
