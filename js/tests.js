import {localize} from './locale.js';
import {$,esc,options,subject,pill,date,time,diff,pretty,empty,formData} from './core.js';
import {configured,watchTests,watchAuth,isAdmin,signIn,signInGoogle,linkGoogleAdmin,signOut,writeTest,deleteTest} from './firebase.js';
const validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d+'T00:00:00Z'))&&new Date(d+'T00:00:00Z').toISOString().slice(0,10)===d;
const validTest=x=>validDate(x.date)&&typeof x.time==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(x.time);
export function upcoming(tests,d=date(),t=time()){return tests.filter(x=>validTest(x)&&(x.date>d||x.date===d&&x.time>=t)).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))}
export function testCards(tests,admin=false,limit=Infinity,archive=false){
 const now=date(),list=(archive?tests.filter(validTest).sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)):upcoming(tests)).slice(0,limit);
 return list.length?list.map(t=>{const days=diff(t.date,now),label=days>0?'IN '+days+'D':days===0&&t.time>=time()?'TODAY':'PAST';
 return `<div class="topic test-card"><div class="section-head">${pill(t.subject)}<span class="badge">${label}</span></div><strong>${esc(t.title)}</strong><p style="overflow-wrap:anywhere">${esc(t.chapters)}</p><small>${pretty(t.date)} · ${esc(t.time)} · Salle ${esc(t.room)}</small>${admin?`<div class="actions"><button data-edit="${esc(t.id)}">Edit</button><button class="danger" data-delete="${esc(t.id)}">Delete</button></div>`:''}</div>`}).join(''):empty(archive?'No tests recorded.':'No upcoming tests published.');
}
export function testsPage(root){
 root.innerHTML=`<article class="card"><div class="section-head"><div><h2>Shared DS / Contrôle calendar</h2><span class="status" id="sync">${configured()?'Connecting…':'Firebase not configured'}</span></div><div class="actions"><button id="admin-login" class="primary" ${configured()?'':'disabled'}>Admin / Add Test</button><button id="link-google" hidden>Link Google account</button><button id="logout" hidden>Sign out</button></div></div><p class="muted">Public class announcements. Only the authorized Firebase admin can change them. Personal grades are never uploaded.</p><div id="firebase-error" class="error" role="alert"></div><div class="toolbar"><label><input type="checkbox" id="archive"> Include past tests</label></div><div id="test-list" class="grid">${empty(configured()?'Waiting for live tests…':'Set FIREBASE_CONFIG in js/config.js to connect. See README.md.')}</div></article>
 <article class="card" style="margin-top:17px" id="admin-panel" hidden><h2 id="test-form-title">Publish a test</h2><form id="test-form" class="form-grid"><input type="hidden" name="id"><label>Subject<select name="subject">${options()}</select></label><label>Test title<input name="title" placeholder="Contrôle 2 / DS" maxlength="120" required></label><label>Date<input type="date" name="date" required></label><label>Hour (Oujda)<input type="time" name="time" required></label><label>Salle<input name="room" maxlength="30" required></label><label class="wide">Chapters covered<textarea name="chapters" required maxlength="2000"></textarea></label><div class="actions wide"><button class="primary" id="publish">Publish to class</button><button type="button" id="cancel-edit">Clear form</button></div></form><p id="write-result" role="status"></p></article>
 <dialog id="login-dialog"><form id="login-form" class="stack"><h2>Class admin login</h2><p class="muted">Sign in with the account created in Firebase Authentication. No password is stored in the site. First sign in using your existing admin account, then link Google if needed.</p><button type="button" id="google-login" class="primary"><span class="google-mark" aria-hidden="true">G</span> Continue with Google</button><div class="muted" style="text-align:center">or use your email and password</div><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><p class="error" id="login-error" role="alert"></p><div class="actions"><button class="primary" id="login-submit">Sign in</button><button type="button" id="close-login">Cancel</button></div></form></dialog>`;
 let list=[],admin=false,received=false,closed=false,unsub=null,unsubAuth=null;
 const f=$('#test-form',root),dialog=$('#login-dialog',root);
 const reset=()=>{f.reset();f.elements.id.value='';f.elements.date.value=date();$('#test-form-title',root).textContent='Publish a test';$('#publish',root).textContent='Publish to class'};
 reset();
 const draw=()=>{if(received)$('#test-list',root).innerHTML=testCards(list,admin,Infinity,$('#archive',root).checked)};
 const fail=e=>{if(!closed){$('#sync',root).textContent='Connection error';$('#firebase-error',root).textContent=e.message}};
 if(configured()){
 watchTests((data,cache)=>{if(closed)return;list=data.filter(validTest);received=true;$('#sync',root).textContent=cache?'Cached · reconnecting':'● Live Firestore';$('#firebase-error',root).textContent='';draw()},fail).then(fn=>{if(closed)fn();else unsub=fn});
 watchAuth(user=>{if(closed)return;admin=isAdmin(user);$('#admin-panel',root).hidden=!admin;$('#logout',root).hidden=!admin;$('#link-google',root).hidden=!admin||Boolean(user?.providerData?.some(p=>p.providerId==='google.com'));$('#admin-login',root).hidden=admin;if(!admin)reset();draw()},fail).then(fn=>{if(closed)fn?.();else unsubAuth=fn});
 }
 $('#archive',root).onchange=draw;
 $('#admin-login',root).onclick=()=>{dialog.showModal();$('#login-error',root).textContent=''};
 $('#close-login',root).onclick=()=>{dialog.close();$('#login-form',root).reset()};
 $('#login-form',root).onsubmit=async e=>{e.preventDefault();const v=formData(e.target),b=$('#login-submit',root);b.disabled=$('#google-login',root).disabled=true;$('#login-error',root).textContent='';
 try{await signIn(v.email,v.password);e.target.reset();dialog.close();$('#admin-panel',root).scrollIntoView({behavior:'smooth'})}catch(err){$('#login-error',root).textContent=err.message}finally{b.disabled=$('#google-login',root).disabled=false}};
 $('#google-login',root).onclick=async()=>{const b=$('#google-login',root),emailButton=$('#login-submit',root);b.disabled=emailButton.disabled=true;$('#login-error',root).textContent='';
 try{await signInGoogle();$('#login-form',root).reset();dialog.close();$('#admin-panel',root).scrollIntoView({behavior:'smooth'})}catch(e){$('#login-error',root).textContent=e.message}finally{b.disabled=emailButton.disabled=false}};
 $('#link-google',root).onclick=async()=>{const b=$('#link-google',root),r=$('#write-result',root);b.disabled=true;r.textContent='Opening Google account selection…';
 try{await linkGoogleAdmin();b.hidden=true;r.textContent='Google linked to your existing admin account. You can now sign in using either method.'}catch(e){r.textContent='Google linking failed: '+e.message}finally{b.disabled=false}};
 $('#logout',root).onclick=async()=>{try{await signOut()}catch(e){fail(e)}};
 f.onsubmit=async e=>{e.preventDefault();if(!admin)return;const {id,...v}=formData(f);const b=$('#publish',root),r=$('#write-result',root);if(!v.title.trim()||!v.chapters.trim()||!v.room.trim())return;
 b.disabled=true;r.textContent='Saving to Firebase…';try{await writeTest(id,v);reset();r.textContent='Test saved to Firestore.'}catch(err){r.textContent='Save failed: '+err.message}finally{b.disabled=false}};
 $('#cancel-edit',root).onclick=reset;
 $('#test-list',root).onclick=async e=>{const b=e.target.closest('button');if(!admin||!b)return;
 if(b.dataset.edit){const t=list.find(t=>t.id===b.dataset.edit);Object.entries(t).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v});$('#test-form-title',root).textContent='Edit test';$('#publish',root).textContent='Save changes';f.scrollIntoView({behavior:'smooth'})}
 if(b.dataset.delete&&confirm(localize('Delete this test for the entire class?'))){b.disabled=true;try{await deleteTest(b.dataset.delete);$('#write-result',root).textContent='Test deleted.'}catch(err){$('#write-result',root).textContent='Delete failed: '+err.message;b.disabled=false}}};
 root.addEventListener('tick',draw);
 return()=>{closed=true;unsub?.();unsubAuth?.();root.removeEventListener('tick',draw)};
}
