/* ===== team-wise people picker: whole team / some of a team / one person ===== */
var PK={},PL={},PG={};
function tlOf(e){if(e.role==="Team Lead")return e;var m=e.mgr?emp(e.mgr):null;return m&&m.role==="Team Lead"?m:null}
function tpGroups(list){var g={},o=[];list.forEach(function(e){var l=tlOf(e),d=l?l.name+"’s team":(e.dept||"Other")+" team";if(!g[d]){g[d]=[];o.push(d)}g[d].push(e)});o.sort();return o.map(function(d){return{n:d,m:g[d]}})}
function tpHtml(k,list,sel){PL[k]=list;PG[k]=tpGroups(list);PK[k]={};(sel||[]).forEach(function(i){if(list.some(function(e){return e.id==i}))PK[k][i]=1});
return '<div class="tp" id="tp_'+k+'"><div class="tp-top"><input type="search" id="tps_'+k+'" placeholder="Search people…" aria-label="Search people" oninput="tpDraw(\''+k+'\')"><button type="button" class="sm" onclick="tpAll(\''+k+'\')">Select everyone</button><button type="button" class="sm" onclick="tpClr(\''+k+'\')">Clear</button></div><div class="tp-teams" id="tpc_'+k+'"></div><div class="tp-list" id="tpl_'+k+'"></div><div class="tp-sum" id="tpn_'+k+'" aria-live="polite"></div></div>'}
function tpDraw(k){var el=$("tpl_"+k);if(!el||!PG[k])return;var G=PG[k],S=PK[k],sc=el.scrollTop,qs=(($("tps_"+k)||{}).value||"").trim().toLowerCase(),tot=PL[k].length,sel=PL[k].filter(function(e){return S[e.id]}),on=function(g){return g.m.filter(function(e){return S[e.id]}).length};
$("tpc_"+k).innerHTML=G.map(function(g,gi){var c=on(g);return'<button type="button" class="tc'+(c===g.m.length?' on':c?' part':'')+'" onclick="tpTeam(\''+k+'\','+gi+',\'toggle\')" title="Select or clear the whole team">'+esc(g.n)+' <span class="tn">'+(c&&c<g.m.length?c+'/':'')+g.m.length+'</span></button>'}).join("")||"";
el.innerHTML=G.map(function(g,gi){var vis=g.m.filter(function(e){return!qs||(e.name+" "+rtl(e)+" "+g.n).toLowerCase().indexOf(qs)>-1});if(!vis.length)return"";var c=on(g),emps=g.m.filter(function(e){return e.role==="Employee"}).length;
return'<div class="tp-h"><label class="gr"><input type="checkbox" data-tg="'+gi+'" '+(c===g.m.length?'checked':'')+' onchange="tpTeam(\''+k+'\','+gi+',this.checked?\'all\':\'none\')"><b>'+esc(g.n)+'</b></label><small>'+c+' of '+g.m.length+'</small>'+(emps&&emps<g.m.length?'<button type="button" class="sm" onclick="tpTeam(\''+k+'\','+gi+',\'emp\')">Team members only ('+emps+')</button>':'')+'</div>'+vis.map(function(e){return'<label class="gr"><input type="checkbox" value="'+e.id+'" '+(S[e.id]?'checked':'')+' onchange="tpOne(\''+k+'\','+e.id+',this.checked)">'+av(e)+'<span>'+esc(e.name)+'</span><small style="margin-left:auto">'+esc(rtl(e))+'</small></label>'}).join("")}).join("")||'<div class="empty">No one matches.</div>';
[].forEach.call(el.querySelectorAll("[data-tg]"),function(c){var g=G[+c.getAttribute("data-tg")],x=on(g);c.indeterminate=x>0&&x<g.m.length});el.scrollTop=sc;
$("tpn_"+k).innerHTML=sel.length?'<b>'+sel.length+'</b> of '+tot+' selected: '+sel.slice(0,5).map(function(e){return esc(e.name)}).join(", ")+(sel.length>5?' +'+(sel.length-5)+' more':''):'Nobody selected yet – tick a team or a person.'}
function tpTeam(k,gi,m){var g=PG[k][gi],S=PK[k];if(!g)return;var all=g.m.every(function(e){return S[e.id]});
g.m.forEach(function(e){if(m==="emp")S[e.id]=e.role==="Employee"?1:0;else if(m==="all"||(m==="toggle"&&!all))S[e.id]=1;else S[e.id]=0;if(!S[e.id])delete S[e.id]});tpDraw(k)}
function tpOne(k,id,on){if(on)PK[k][id]=1;else delete PK[k][id];tpDraw(k)}
function tpAll(k){PL[k].forEach(function(e){PK[k][e.id]=1});tpDraw(k)}
function tpClr(k){PK[k]={};tpDraw(k)}
function tpSet(k,ids){PK[k]={};ids.forEach(function(i){PK[k][i]=1});tpDraw(k)}
function tpSel(k){return(PL[k]||[]).filter(function(e){return PK[k][e.id]}).map(function(e){return e.id})}
