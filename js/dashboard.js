import {$,esc,date,time,status,classesToday,subject,min,dueTopics,mastery,bar,empty,pretty,pill,diff,load,save} from './core.js';
import {watchTests,configured} from './firebase.js';
import {testCards} from './tests.js';
export function dashboard(root){
 const s=status(),due=dueTopics(),progress=mastery(),plan=load('plan',[]).filter(p=>p.date===date());
 root.innerHTML=`<div class="grid three"><article class="card"><div class="metric-label">REVISION MASTERY</div><div class="metric">${progress}%</div>${bar(progress)}<a href="subjects.html">Open revision atlas →</a></article><article class="card"><div class="metric-label">DUE REVIEWS</div><div class="metric">${due.length}</div><p class="muted">Spaced repetition queue</p><a href="subjects.html">Review topics →</a></article><article class="card"><div class="metric-label">TODAY'S STUDY BLOCKS</div><div class="metric">${plan.filter(p=>p.done).length}/${plan.length}</div><p class="muted">Personal study plan</p><a href="planner.html">Plan your day →</a></article></div>
 <div class="grid" style="margin-top:17px"><article class="card"><div class="section-head"><h2>${s.type==='school'?"Today's séances":"Break study — no classes"}</h2>${s.type==='school'?'<a href="timetable.html">Weekly grid →</a>':''}</div><div id="today-classes"></div></article><article class="card"><div class="section-head"><h2>Upcoming tests / DS</h2><a href="tests.html">Class board →</a></div><div id="dash-tests">${empty(configured()?'Connecting to Firestore…':'Firebase setup required. No tests have been published.')}</div></article>
 <article class="card"><h2>Due review reminders</h2>${due.length?due.slice(0,8).map(t=>`<div class="row"><div>${pill(t.subject)}<br>${esc(t.title)}</div><span class="status warning">${diff(date(),t.due)?diff(date(),t.due)+'d overdue':'Due today'}</span></div>`).join(''):empty('No reviews due. Add a study date in Subjects to schedule your next review.')}</article>
 <article class="card"><h2>Personal operations</h2><div class="row"><div><strong>Error Bank</strong><br><small>Fix the method, not just the answer.</small></div><a href="mistakes.html">Open →</a></div><div class="row"><div><strong>Moyenne / 17+</strong><br><small>Track your weighted performance.</small></div><a href="grades.html">Open →</a></div><div class="row"><div><strong>Browser reminders</strong><br><small>Only while a site tab is open; preview silences alerts.</small></div><button id="notifications">${load('notifications',false)?'Disable':'Enable'}</button></div><p id="notification-result" class="muted" role="status"></p></article></div>`;
 function showClasses(){
 const box=$('#today-classes',root);
 const slots=classesToday(),now=min(time());const next=slots.find(t=>min(t.start)>now);
 box.innerHTML=s.type!=='school'?`<p class="muted">Classroom reminders are paused. Use the time for maths, PC, Régional prep or recovery.</p><a href="planner.html" class="button primary">Plan the break →</a>`:slots.length?slots.map(t=>{const active=now>=min(t.start)&&now<min(t.end);return `<div class="row ${active||t===next?'current':''}"><div><small>${t.start} — ${t.end}</small><br>${pill(t.subject)} ${esc(t.lab)}${t.teacher?'<br><small>'+esc(t.teacher)+'</small>':''}</div><div><span class="badge">Salle ${esc(t.room)}</span><br><span class="status">${active?'IN SESSION':t===next?'NEXT':now>=min(t.end)?'DONE':''}</span></div></div>`}).join(''):empty('No séances scheduled today.');
 }
 showClasses();
 $('#notifications',root).onclick=async()=>{const b=$('#notifications',root),r=$('#notification-result',root);if(load('notifications',false)){save('notifications',false);b.textContent='Enable';r.textContent='Reminders disabled.';return}
 if(!('Notification'in globalThis)){r.textContent='Browser notifications unsupported. In-app reminders still work.';return}
 try{const p=await Notification.requestPermission();save('notifications',p==='granted');b.textContent=p==='granted'?'Disable':'Enable';r.textContent=p==='granted'?'Reminders enabled while this tab is open.':'Permission not granted.'}catch{r.textContent='Notifications are unavailable in this browser.'}};
 let tests=[],cache=false,received=false,closed=false,unsubscribe;
 const drawTests=()=>{if(received)$('#dash-tests',root).innerHTML=(cache?'<p class="warning">Cached data — not confirmed live.</p>':'')+testCards(tests, false, 4)};
 const tick=()=>{showClasses();drawTests()};root.addEventListener('tick',tick);
 if(configured())watchTests((list,cached)=>{if(!closed){tests=list;cache=cached;received=true;drawTests()}},e=>{if(!closed)$('#dash-tests',root).innerHTML=empty('Cannot load tests: '+e.message)}).then(fn=>{if(closed)fn();else unsubscribe=fn});
 return ()=>{closed=true;unsubscribe?.();root.removeEventListener('tick',tick)};
}
