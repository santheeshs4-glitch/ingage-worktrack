/* ================= HOLIDAYS: year calendar · month calendar · list ================= */
var hY=0,hM=-1,hv="year",hP=0,hDir=0,hAnim=0,hDpK="",MON=["January","February","March","April","May","June","July","August","September","October","November","December"],DOW=["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
var LC={"Casual Leave":"#3b82f6","Sick Leave":"#ec4899","Earned Leave":"#14b8a6","Emergency Leave":"#f97316","Compensatory Off":"#8b5cf6","Loss of Pay":"#64748b"},HC="#ef4444",RC2="#f59e0b";
function lcol(t){return LC[t]||"#6366f1"}
function hIcon(n){n=String(n).toLowerCase();var m=[["new year","🎆"],["maatu","🐄"],["pongal","🌾"],["thiruvalluvar","📜"],["tamil","🌸"],["may day","🛠️"],["independence","🇮🇳"],["republic","🇮🇳"],["gandhi","🕊️"],["dashami","🏹"],["diwali","🪔"],["christmas","🎄"],["ramzan","🌙"],["fitr","🌙"],["good friday","✝️"],["bakrid","🐐"],["adha","🐐"],["ganesh","🐘"],["ayudha","📚"]];for(var i=0;i<m.length;i++)if(n.indexOf(m[i][0])>-1)return m[i][1];return"🎉"}
function hYears(){var y={},c=new Date().getFullYear();for(var i=-1;i<=3;i++)y[c+i]=1;for(var j=2027;j<=2050;j++)y[j]=1;(D.H||[]).forEach(function(x){y[+x.d.slice(0,4)]=1});return Object.keys(y).map(Number).sort()}
function hInit(){if(hY)return;if(!hP)hP=uid;var c=new Date(),ys=(D.H||[]).map(function(x){return+x.d.slice(0,4)}),has=ys.indexOf(c.getFullYear())>-1;hY=has||!ys.length?c.getFullYear():Math.max.apply(null,ys);hM=hY===c.getFullYear()?c.getMonth():0}
function hDay(d){var x=new Date(d+"T00:00:00");return["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][x.getDay()]}
function hFmt(d){var x=new Date(d+"T00:00:00");return("0"+x.getDate()).slice(-2)+"-"+MON[x.getMonth()].slice(0,3)+"-"+String(x.getFullYear()).slice(2)}
function p2(n){return("0"+n).slice(-2)}
function hRange(){var a=hYears();return[a[0],a[a.length-1]]}
function hSet(k,v){var r=hRange();hAnim=1;hDir=0;
if(k==="y"){v=+v;hDir=v>hY?1:v<hY?-1:0;hY=v}
else if(k==="ys"){var ny=hY+v;if(ny<r[0]||ny>r[1])return toast("Calendar is available for "+r[0]+" – "+r[1]+".");hDir=v;hY=ny}
else if(k==="p"){hP=+v;hAnim=0}
else if(k==="n"){var m=hM+v,y=hY;if(m>11){m=0;y++}if(m<0){m=11;y--}if(y<r[0]||y>r[1])return toast("Calendar is available for "+r[0]+" – "+r[1]+".");hM=m;hY=y;hDir=v}
else if(k==="t"){var c=new Date();hDir=(c.getFullYear()*12+c.getMonth())>(hY*12+hM)?1:-1;hY=c.getFullYear();hM=c.getMonth()}
else if(k==="go"){hM=+v;hv="cal";hDir=1}
render()}
function hv2(v){hv=v;hDir=0;hAnim=1;render()}
function hMaps(){var hm={},lm={};(D.H||[]).forEach(function(x){(hm[x.d]=hm[x.d]||[]).push(x)});
D.L.forEach(function(l){if(l.emp!=hP||l.st==="Rejected")return;var d=new Date(l.from+"T00:00:00"),e=new Date(l.to+"T00:00:00");while(d<=e){if(!offDay(d))lm[ds(d)]={t:l.type,p:l.st==="Pending"};d.setDate(d.getDate()+1)}});return{h:hm,l:lm}}
function hCal(M){var first=new Date(hY,hM,1),n=new Date(hY,hM+1,0).getDate(),off=first.getDay(),t=dy(0),cells=DOW.map(function(d){return'<div class="hd">'+d+'</div>'}).join("");
for(var i=0;i<off;i++)cells+='<div class="dc o"></div>';
for(var d=1;d<=n;d++){var k=hY+"-"+p2(hM+1)+"-"+p2(d),L=M.h[k]||[],lv=M.l[k],su=offDay(new Date(hY,hM,d)),cl="dc"+(L.some(function(x){return!x.r})?" hl":L.length?" rs":su?" sun":"")+(k===t?" td":"");
cells+='<div class="'+cl+'" style="--i:'+(off+d-1)+'" onclick="hDayPop(\''+k+'\')" title="'+esc(L.map(function(x){return x.n+(x.r?" (restricted)":"")}).join(", "))+'"><b>'+d+'</b>'+L.map(function(x){return'<small>'+hIcon(x.n)+" "+esc(x.n)+(x.r?" ⓡ":"")+'</small>'}).join("")+(lv?'<span class="lvc" style="background:'+lcol(lv.t)+(lv.p?';opacity:.65':'')+'">'+esc(lv.t.replace(" Leave",""))+(lv.p?' ⏳':'')+'</span>':"")+'</div>'}
return'<div class="hcal">'+cells+'</div>'}
function hMini(y,m,M){var first=new Date(y,m,1),n=new Date(y,m+1,0).getDate(),t=dy(0),g="SMTWTFS".split("").map(function(c){return'<i class="w">'+c+'</i>'}).join(""),cnt=0;
for(var i=0;i<first.getDay();i++)g+='<i></i>';
var names=[];
for(var d=1;d<=n;d++){var k=y+"-"+p2(m+1)+"-"+p2(d),L=M.h[k]||[],lv=M.l[k],su=offDay(new Date(y,m,d)),st="",cl="",tt=L.map(function(x){return hIcon(x.n)+" "+x.n+(x.r?" (restricted)":"")});
if(L.length)cnt++;L.forEach(function(x){names.push('<div><b style="color:'+(x.r?RC2:HC)+'">'+d+'</b> '+hIcon(x.n)+" "+esc(x.n)+(x.r?" ⓡ":"")+"</div>")});
if(lv){st="background:"+lcol(lv.t);cl="c"+(lv.p?" pn":"");tt.push(lv.t+(lv.p?" (pending)":""))}
else if(L.some(function(x){return!x.r})){st="background:"+HC;cl="c"}else if(L.length){st="background:"+RC2;cl="c"}
else if(su)cl="sn";
if(k===t)cl+=" td";
g+='<i class="'+cl+'" style="'+st+'" title="'+esc(k+(tt.length?" · "+tt.join(", "):""))+'" onclick="event.stopPropagation();hDayPop(\''+k+'\')">'+d+'</i>'}
return'<div class="ym" style="--i:'+m+'" onclick="hSet(\'go\','+m+')"><h4>'+MON[m]+'<span>'+(cnt?cnt+' holiday'+(cnt>1?'s':''):'')+'</span></h4><div class="ymg">'+g+'</div>'+(names.length?'<div class="yl">'+names.join("")+'</div>':'')+'</div>'}
function hLegend(){var used={};D.L.forEach(function(l){if(l.emp==hP&&l.st!=="Rejected")used[l.type]=1});
return'<div class="hlg"><span><b class="sw" style="background:'+HC+'"></b>Holiday</span><span><b class="sw" style="background:'+RC2+'"></b>Restricted (ⓡ)</span>'+Object.keys(used).map(function(t){return'<span><b class="sw" style="background:'+lcol(t)+'"></b>'+esc(t)+'</span>'}).join("")+'<span>⏳ faded = leave awaiting approval</span><span><i style="border:2px solid var(--ac)"></i>Today</span><span style="color:#dc2626">Red number = weekend</span></div>'}
function hTable(list,title,r){var hr=isHR(),rows=list.map(function(x,i){return'<tr><td>'+(i+1)+'</td><td><b>'+hFmt(x.d)+'</b></td><td>'+hDay(x.d)+'</td><td>'+hIcon(x.n)+' '+esc(x.n)+'</td><td><span class="lv '+(x.t==="National"?"Prog":"Info")+'">'+esc(x.t)+'</span></td>'+(hr?'<td style="white-space:nowrap"><button class="sm" onclick="hEdit('+x.id+')">Edit</button> <button class="r sm" onclick="hDel('+x.id+')">Remove</button></td>':"")+'</tr>'}).join("")||'<tr><td colspan="6"><div class="empty">None for this year.</div></td></tr>';
return'<div class="row" style="align-items:center;margin:6px 0 8px"><h2 style="margin:0;flex:3">'+title+'</h2>'+(hr?'<button class="p sm" onclick="hOpen(0,'+r+')">+ Add '+(r?'restricted holiday':'holiday')+'</button>':'')+'</div><div class="tw"><table><thead><tr><th>S No</th><th>Date</th><th>Day</th><th>Holiday name</th><th>Type</th>'+(hr?'<th></th>':"")+'</tr></thead><tbody>'+rows+'</tbody></table></div>'}
function hOpen(id,r){if(!isHR())return;var x=id?(D.H||[]).filter(function(y){return y.id===id})[0]:null;modal(hForm(x,r))}
function hEdit(id){hOpen(id,0)}
function hForm(x,r){x=x||{d:hY+"-01-01",n:"",t:"National",r:r?1:0};return'<h2>'+(x.id?'Update':'Add')+' holiday</h2><div class="f"><input type="hidden" id="h_i" value="'+(x.id||"")+'"><label>Date</label><input id="h_d" type="date" value="'+esc(x.d)+'"><label>Holiday name</label><input id="h_n" maxlength="80" value="'+esc(x.n)+'" placeholder="e.g. Republic Day"><div class="row" style="margin:0"><div><label>Type</label><select id="h_t"><option'+(x.t==="National"?" selected":"")+'>National</option><option'+(x.t!=="National"?" selected":"")+'>Festival</option></select></div><div><label>List</label><select id="h_r"><option value="0"'+(!x.r?" selected":"")+'>Holiday list (office closed)</option><option value="1"'+(x.r?" selected":"")+'>Restricted holiday list</option></select></div></div></div><div class="mf"><button onclick="closeM()">Cancel</button><button class="p" onclick="hAdd()">'+(x.id?'Save changes':'Add')+'</button></div>'}
function hAdd(){if(!isHR())return;var id=+$("h_i").value,d=$("h_d").value,n=$("h_n").value.trim();if(!d||!n)return toast("Enter a date and a holiday name.");if((D.H||[]).some(function(x){return x.id!==id&&x.d===d&&x.n.toLowerCase()===n.toLowerCase()}))return toast("That holiday is already in the list.");
var v={d:d,n:n,t:$("h_t").value,r:+$("h_r").value},ex=id?(D.H||[]).filter(function(x){return x.id===id})[0]:null;if(ex)Object.assign(ex,v);else D.H.push(Object.assign({id:Date.now()},v));hY=+d.slice(0,4);hM=+d.slice(5,7)-1;closeM();save();render();toast(ex?"Holiday updated":"Holiday added")}
function hDel(id){if(!isHR())return;sure("Remove this holiday?",function(){D.H=D.H.filter(function(x){return x.id!==id});save();render();toast("Holiday removed")},"Yes, remove")}
function pgHol(){hInit();var all=(D.H||[]).filter(function(x){return+x.d.slice(0,4)===hY}).sort(function(a,b){return a.d.localeCompare(b.d)}),reg=all.filter(function(x){return!x.r}),rs=all.filter(function(x){return x.r}),t=dy(0),nx=(D.H||[]).filter(function(x){return x.d>=t}).sort(function(a,b){return a.d.localeCompare(b.d)})[0],M=hMaps(),who=emp(hP)||cur();
var lv=D.L.filter(function(l){return l.emp==hP&&l.st==="Approved"&&l.from.slice(0,4)==hY}).reduce(function(a,l){return a+l.days},0),pn=D.L.filter(function(l){return l.emp==hP&&l.st==="Pending"&&l.from.slice(0,4)==hY}).reduce(function(a,l){return a+l.days},0);
var ys=hYears(),yr='<select onchange="hSet(\'y\',this.value)" style="flex:none;width:auto">'+ys.map(function(y){return'<option'+(y===hY?' selected':'')+'>'+y+'</option>'}).join("")+'</select>',
who2=isBoss()||isHR()||isCEO()||isA()?'<select onchange="hSet(\'p\',this.value)" title="Whose leave to show" style="flex:none;width:auto">'+[cur()].concat(act().filter(function(e){return e.id!==uid})).map(function(e){return'<option value="'+e.id+'"'+(e.id==hP?' selected':'')+'>'+(e.id===uid?'My leave':esc(e.name))+'</option>'}).join("")+'</select>':"",
yb=hYearBar(),ac=(hAnim&&!RM()?(hDir>0?"ya-f":hDir<0?"ya-b":"ya-u"):""),_r=(hAnim=0),
body=hv==="year"?'<div class="ygrid '+ac+'">'+MON.map(function(_,m){return hMini(hY,m,M)}).join("")+'</div>'+hLegend()
:hv==="cal"?'<div class="row" style="align-items:center"><button class="sm" onclick="hSet(\'n\',-1)">‹ Prev</button><b style="flex:1;text-align:center;font-size:16px">'+MON[hM]+' '+hY+'</b><button class="sm" onclick="hSet(\'t\')">Today</button><button class="sm" onclick="hSet(\'n\',1)">Next ›</button></div>'+'<div class="hwrap '+ac+'">'+hCal(M)+'</div>'+hLegend()
:hTable(reg,"Holiday List "+hY,0)+hTable(rs,"Restricted Holiday List "+hY,1)+'<small class="mu" style="display:block;margin-top:10px">*Employee can avail of one day Leave (Restricted Holiday) on any of the restricted days.</small>';
return ph("Holidays & Leave Calendar",nx?"Next holiday: <b>"+hIcon(nx.n)+" "+esc(nx.n)+"</b> on "+hFmt(nx.d)+" ("+hDay(nx.d)+")":"Company and government holidays")+
kp([["Holidays "+hY,reg.length,"Office closed","#dc2626","🎉"],["Restricted",rs.length,"Take one as leave","#f59e0b","ⓡ"],["Leave taken",lv,esc(who.name.split(" ")[0])+"'s approved days","#8b5cf6","🌴"],["Leave pending",pn,"Awaiting approval","#3b82f6","⏳"]])+
'<div class="card"><div class="row noprint" style="align-items:center;margin-bottom:10px"><div style="flex:none">'+tabs([["year","Year"],["cal","Month"],["list","List"]],hv,"hv2")+'</div><span style="flex:1"></span>'+who2+yr+'<button class="sm" onclick="window.print()" title="Print or save as PDF">🖨 Print</button>'+(isHR()?'<button class="sm" onclick="hCopy()" title="Copies fixed-date holidays like New Year, Pongal, May Day, Independence Day, Gandhi Jayanti and Christmas from the previous year">⧉ Copy fixed dates from '+(hY-1)+'</button><button class="p" onclick="hOpen(0,0)">+ Add holiday</button>':"")+'</div><h2 class="onlyprint" style="display:none">Holiday Calendar '+hY+'</h2>'+yb+body+'</div>'}
var HFIX=["new year","pongal","tamil new year","may day","independence","gandhi","christmas","republic"];
function hCopy(){if(!isHR())return;var n=0;(D.H||[]).filter(function(x){return+x.d.slice(0,4)===hY-1&&HFIX.some(function(k){return x.n.toLowerCase().indexOf(k)>-1})}).forEach(function(x,i){var d=hY+x.d.slice(4);if(D.H.some(function(y){return y.d===d&&y.n===x.n}))return;D.H.push({id:Date.now()+i,d:d,n:x.n,t:x.t,r:x.r});n++});
if(!n)return toast("Nothing to copy – the fixed-date holidays for "+hY+" are already there (or "+(hY-1)+" has none).");save();render();toast("Copied "+n+" fixed-date holidays to "+hY+". Add the festival dates that change every year (Diwali, Ramzan, etc.) with + Add holiday.")}
