/* ================= DATA ================= */
/* ===== BACKEND SYNC ===== */
var COLS=[["E","id"],["T","id"],["L","id"],["P","id"],["N","id"],["C","id"],["PJ","n"],["H","id"],["CO","id"],["M","id"],["K","id"],["DPT","id"],["APR","id"],["SAL","id"],["AC","id"]],BASE=null,SV=0,dirty=0,inflight=0,ftimer=0;
function blankD(){return{E:[],T:[],A:{},PJ:[],L:[],P:[],N:[],C:[],H:[],CO:[],M:[],K:[],DPT:[],APR:[],SAL:[],AC:[],pol:{types:[],notice:2,maxConsec:5,sickCert:3}}}
var D=blankD();
function api(m,u,b){var o={method:m,credentials:"same-origin",headers:{"X-Requested-With":"wt"}};if(b){o.headers["Content-Type"]="application/json";o.body=JSON.stringify(b)}
return fetch(u,o).catch(function(){var e=new Error("Can't reach the server. Please check that it is running.");e.status=0;throw e}).then(function(r){return r.json().catch(function(){return{}}).then(function(j){if(!r.ok){var e=new Error(j.error||"Something went wrong");e.status=r.status;throw e}return j})})}
function mkBase(s){var b={m:{},A:{},pol:JSON.stringify(s.pol)};COLS.forEach(function(c){var o={};(s[c[0]]||[]).forEach(function(x){o[x[c[1]]]=JSON.stringify(x)});b.m[c[0]]=o});Object.keys(s.A||{}).forEach(function(d){Object.keys(s.A[d]).forEach(function(e){b.A[d+"|"+e]=JSON.stringify(s.A[d][e])})});return b}
function diff(){if(!BASE)return null;var p={},any=0;COLS.forEach(function(c){var col=c[0],k=c[1],cur={},up=[],del=[];(D[col]||[]).forEach(function(x){cur[x[k]]=1;if(BASE.m[col][x[k]]!==JSON.stringify(x))up.push(x)});Object.keys(BASE.m[col]).forEach(function(key){if(!cur[key])del.push(key)});if(up.length||del.length){p[col]={up:up,del:del};any=1}});
var au=[];Object.keys(D.A||{}).forEach(function(d){Object.keys(D.A[d]).forEach(function(e){if(BASE.A[d+"|"+e]!==JSON.stringify(D.A[d][e]))au.push({d:d,e:+e,r:D.A[d][e],previousOut:JSON.parse(BASE.A[d+"|"+e]||"{}").out})})});if(au.length){p.A={up:au};any=1}
if(JSON.stringify(D.pol)!==BASE.pol){p.pol=D.pol;any=1}return any?p:null}
function save(){dirty=1;clearTimeout(ftimer);ftimer=setTimeout(flush,30)}
function flush(){if(inflight||!uid)return;var p=diff();if(!p){dirty=0;return}inflight=1;dirty=0;var sent=JSON.parse(JSON.stringify(D));
api("POST","/api/sync",{patch:p}).then(function(r){inflight=0;skw(r);onlApply(r);if(r.msgs&&r.msgs.length)toast(r.msgs[0]);if(dirty){BASE=mkBase(sent);flush();return}applyState(r.state,r.v)}).catch(function(e){inflight=0;if(e.status===401)return sessionEnd();if(e.status>=400&&e.status<500){toast(e.message||"That change was not accepted.");BASE=null;api("GET","/api/state").then(function(r){applyState(r.state,r.v)}).catch(function(){});return}dirty=1;toast("Connection problem – retrying…");setTimeout(flush,3000)})}
function mergeState(s){COLS.forEach(function(c){var col=c[0],k=c[1],old={};(D[col]||[]).forEach(function(x){old[x[k]]=x});D[col]=(s[col]||[]).map(function(n){var o=old[n[k]];if(!o)return n;Object.keys(o).forEach(function(p){if(!(p in n))delete o[p]});Object.assign(o,n);return o})});D.A=s.A||{};D.pol=s.pol}
function applyState(s,v){mergeState(s);ensureX();BASE=mkBase(D);SV=v;syncUI()}
function sessionEnd(){PWR=false;var _p=$("pwf");if(_p)_p.remove();ringStop();callStopAll();uid=0;D=blankD();BASE=null;npOpen=false;$("pops").innerHTML="";$("np").style.display="none";render();if(Date.now()>LGO)toast("Please sign in again.")}var LGO=0;
function poll(){if(!uid||inflight||dirty)return;api("GET","/api/state?v="+SV).then(function(r){skw(r);onlApply(r);if(!uid||r.same||r.v<SV||inflight||dirty)return;applyState(r.state,r.v)}).catch(function(e){if(e.status===401)sessionEnd()})}
setInterval(poll,3000);
