import {communityPage} from './portal.js';
import {installLocale} from './locale.js';
import * as c from './core.js';
import {dashboard} from './dashboard.js';
import {schedulePage} from './timetable.js';
import {subjectsPage} from './subjects.js';
import {plannerPage,mistakesPage} from './personal.js';
import {gradesPage} from './grades.js';
import {testsPage} from './tests.js';
const {$,load,save,date,time,status,pretty,esc,weekday,checkNotifications}=c;
const app=$('#app'), page=document.body.dataset.page;
const views={resources:communityPage,teachers:communityPage,lessons:communityPage,index:dashboard,timetable:schedulePage,subjects:subjectsPage,planner:plannerPage,mistakes:mistakesPage,grades:gradesPage,tests:testsPage};
let cleanup;
function render(){if(typeof cleanup==='function')cleanup();cleanup=views[page]?.(app);updateShell()}
function updateShell(){
 const d=date(),s=status(d);
 $('#clock').textContent=pretty(d)+' · '+time()+' · Oujda';
 if(!$('#mode'))return;
 const pause=s.type!=='school';
 $('#mode').innerHTML=`<div class="mode ${s.type}"><div><div class="mode-code">● ${pause?'CLASS ALERTS PAUSED':'SCHOOL OPERATIONS ACTIVE'}</div><h2>${esc(s.name)}</h2><p>${s.type==='break'?(s.remaining===null?'No regular classes scheduled.':s.remaining+' day'+(s.remaining===1?'':'s')+' remaining including today.') : s.type==='sunday'?'No regular classes. Review, reset and rest.':'Class reminders follow the timetable.'}</p></div><a class="button ${pause?'primary':''}" href="${pause?'planner.html':'timetable.html'}">${pause?'Open break planner':'View timetable'} →</a></div>`;
}
if($('#preview-toggle')){
const preview=load('preview',null);
$('#preview-toggle').checked=!!preview;$('#preview-fields').hidden=!preview;
$('#preview-date').value=date();$('#preview-time').value=time();
function previewUpdate(){const enabled=$('#preview-toggle').checked;$('#preview-fields').hidden=!enabled;
 if(enabled&&(!$('#preview-date').value||!$('#preview-time').value))return;
 save('preview',enabled?{date:$('#preview-date').value,time:$('#preview-time').value}:null);
 $('#preview-label').textContent=enabled?'Simulation only · all browser alerts silenced':'Live Oujda time';render();}
$('#preview-toggle').addEventListener('change',previewUpdate);
$('#preview-date').addEventListener('change',previewUpdate);$('#preview-time').addEventListener('change',previewUpdate);
$('#preview-label').textContent=preview?'Simulation only · all browser alerts silenced':'Live Oujda time';
}
installLocale();
const theme=load('theme','light');
document.documentElement.dataset.theme=theme;
$('#theme').onclick=()=>{const t=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=t;save('theme',t)};
$('#nav-toggle').onclick=()=>{const open=document.body.classList.toggle('nav-open');$('#nav-toggle').setAttribute('aria-expanded',String(open))};
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.body.classList.remove('nav-open');$('#nav-toggle').setAttribute('aria-expanded','false')}});
render();checkNotifications();let last=date();
setInterval(()=>{updateShell();checkNotifications();if(last!==date()){last=date();render()}else if(page==='index')app.dispatchEvent(new Event('tick'));else if(page==='tests')app.dispatchEvent(new Event('tick'))},30000);
window.addEventListener('storage',e=>{if(e.key?.includes('oba-1bacsm1-v1:')&&!e.key.endsWith(':sent'))render()});
