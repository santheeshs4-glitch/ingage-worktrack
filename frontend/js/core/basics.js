var K="ing4",RC={"Program Manager":"#7c3aed",Admin:"#7c3aed",Manager:"#1d5fe0","Team Lead":"#0d9488",Employee:"#64708a",HR:"#db2777",CEO:"#b45309"};
var $=function(i){return document.getElementById(i)},esc=function(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]})};
function ds(d){return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2)}
function officeClock(){return new Date(Date.now()+330*60000).toISOString()}
function dy(n){var d=new Date(officeClock().slice(0,10)+"T00:00:00");d.setDate(d.getDate()+n);return ds(d)}
function hm(){return officeClock().slice(11,16)}
function now(){return dy(0)+" "+hm()}
function offDay(d){var off=(D&&D.pol&&D.pol.off)||[0,6],day=d.getDay();return off.indexOf(day)>-1&&(day!==6||Math.floor((d.getDate()-1)/7)%2===1)}
function offTxt(){var names=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","second and fourth Saturdays"];return ((D&&D.pol&&D.pol.off)||[0,6]).map(function(i){return names[i]}).join(" and ")}
function wdays(f,t){var d=new Date(f+"T00:00:00"),e=new Date(t+"T00:00:00"),n=0;while(d<=e){if(!offDay(d))n++;d.setDate(d.getDate()+1)}return n}
