/* ================= ROLES, HIERARCHY, DEPARTMENTS, APPRAISALS, SALARY, EXCEL ================= */
/* Role titles map onto the access levels the app already enforces (on the server too). */
var RT=[["CEO","CEO"],["SVP","Manager"],["VP","Manager"],["AVP /  Manager","Manager"],["General Manager","Manager"],["Program Manager","Program Manager"],["Project Manager","Program Manager"],["Master Trainer","Team Lead"],["Senior Trainer","Team Lead"],["Junior Trainer","Employee"],["Trainer","Employee"],["Intern","Employee"]],RTA={};RT.forEach(function(x){RTA[x[0]]=x[1];if(!RC[x[0]])RC[x[0]]=RC[x[1]]});
var RANK={Admin:0,CEO:1,SVP:2,VP:3,"AVP /  Manager":4,"General Manager":5," Manager":5,Manager:5,HR:5,"Program Manager":6,"Project Manager":7,"Master Trainer":8,"Team Lead":8,"Senior Trainer":9,"Junior Trainer":10,Trainer:11,Employee:11,Intern:12},EDID=0,DAILY="Daily tasks";
var ACC={Admin:"Everything: people, roles, departments, projects, policies, appraisals, salaries and reports.",CEO:"Sees the whole organization, approves leave, sees all reports, appraisals and salaries.",Manager:"Approves leave and permission; assigns and tracks work for everyone below them; appraises their team.","Program Manager":"Creates projects; assigns and tracks work for everyone below them; appraises their team.","Team Lead":"Assigns and tracks work for their team; appraises their team.",HR:"People, departments, attendance, leave, holidays, appraisals and salaries.",Employee:"Own tasks, attendance, leave, appraisals and salary slip."};
var RTN={" Manager":"General Manager",SVP:"Senior Vice President (SVP)",VP:"Vice President (VP)","AVP /  Manager":"AVP /  Manager"};Object.keys(RTN).forEach(function(k){if(RC[k])RC[RTN[k]]=RC[k]});
function rtName(t){return RTN[t]||t}
function rtl(e){return(e&&(e.rt?rtName(e.rt):e.role))||""}
function rankOf(e){if(!e)return 11;if(e.role==="Admin")return 0;var r=RANK[e.rt];if(r==null)r=RANK[e.role];return r==null?11:r}
function allAct(){return D.E.filter(function(e){return e.status==="Active"})}
function depts(){var L=(D.DPT||[]).map(function(d){return d.n});return L.length?L:["Operations","Development","Training","Design","Marketing","Sales","HR","QA"]}
function repPeople(){if(isA()||isHR()||isCEO())return members();var s=subs(uid);return D.E.filter(function(e){return e.id==uid||s.indexOf(e.id)>-1})}
function inr(n){return"₹"+Math.round(+n||0).toLocaleString("en-IN")}
function tkPick(){var d=(document.querySelector('input[name=f_k]:checked')||{}).value==="d",w=$("f_pw");if(w)w.style.display=d?"none":"";if(d&&$("f_d")&&!$("f_d").value)$("f_d").value=dy(0)}
function setPD(){fP=fP===DAILY?"":DAILY;render()}
