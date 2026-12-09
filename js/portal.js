import {connect,isAdmin} from './firebase.js';
import {esc,options,subject,isoNow} from './core.js';
import {compress} from './community.js';
const kinds={note:'Fiche de révision',photo:'Photo du tableau',lesson:'Cours',announcement:'Annonce',poll:'Question de fin de séance'};
const input=(label,name,attrs='')=>`<label>${label}<input name="${name}" required ${attrs}></label>`;
const nameInput=input('Prénom et nom','name','autocomplete="name" maxlength="80"');
const subjectInput=`<label>Matière<select name="subject">${options()}</select></label>`;
const menu=(list)=>list.map(k=>`<option value="${k}">${kinds[k]}</option>`).join('');
const clean=f=>Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
const stamp=x=>x.created?.toMillis?.()||0;
async function attachment(file,type){
 if(!file?.size)return '';
 if(file.size>640000)throw Error('Le fichier doit peser au maximum 640 Ko.');
 if(type==='pdf'&&(await file.slice(0,5).text())!=='%PDF-')throw Error('Choisissez un document PDF.');
 if(type==='audio'&&!['audio/webm','audio/mpeg','audio/mp4','audio/ogg','audio/wav'].includes(file.type.split(';')[0]))throw Error('Format audio accepté : MP3, MP4, OGG, WAV ou WebM.');
 return new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=reject;r.readAsDataURL(file)});
}
export function communityPage(root){
 const page=document.body.dataset.page,teacherPage=page==='teachers',library=page==='resources';
 let c,user,profile,posts=[],requests=[],threads=[],votes=new Set(),opened='',generation=0,closed=false,authOff,profileOff,subscriptions=[],threadOff,voteOff,recorder,stream,voice;
 root.innerHTML='<section class="card portal-account"></section><p role="status" class="portal-msg"></p><div class="portal-tools"></div><section class="card portal-feed" hidden></section>';
 const el=s=>root.querySelector(s),account=el('.portal-account'),tools=el('.portal-tools'),feed=el('.portal-feed'),say=s=>el('.portal-msg').textContent=s;
 const ref=(...p)=>c.db.doc(c.firestore,...p),collection=(...p)=>c.db.collection(c.firestore,...p);
 const admin=()=>isAdmin(user),staff=()=>profile?.role==='teacher',active=()=>admin()||profile?.state==='approved';
 function stop(){for(const off of subscriptions)off();subscriptions=[];threadOff?.();voteOff?.();threadOff=voteOff=null;stream?.getTracks().forEach(t=>t.stop());stream=null;voice=null;opened='';posts=[];requests=[];threads=[];votes.clear()}
 function signedOut(){
 account.innerHTML=`<h2>${teacherPage?'Entrée des enseignants':'Entrée des élèves'}</h2><p>Connectez-vous pour accéder à votre espace de classe.</p><button data-action="google">Continuer avec Google</button><details><summary>Utiliser mon adresse e-mail</summary><form data-form="auth" class="form-grid">${input('Adresse e-mail','email','type="email" autocomplete="email"')}${input('Mot de passe','password','type="password" minlength="6"')}<div class="actions"><button class="primary" value="login">Se connecter</button><button value="register">Créer mon compte</button></div></form></details>`;
 }
 function displayAccount(){
 const invite=new URLSearchParams(location.hash.slice(1)).get('invitation')||'';
 account.innerHTML=`<div class="section-head"><strong translate="no">${esc(profile?.name||user.displayName||'Mon compte')}</strong><button data-action="logout">Déconnexion</button></div>`;
 if(!profile&&!admin()){
 account.innerHTML+=`<form data-form="profile" class="form-grid"><h2 class="wide">${teacherPage?'Créer mon espace enseignant':'Rejoindre 1BACSM1'}</h2>${nameInput}${teacherPage?subjectInput+input('Code d’invitation','token',`value="${esc(invite)}" maxlength="64"`):input('Numéro de liste','number','type="number" min="1" max="99"')}<button class="primary">${teacherPage?'Ouvrir mon espace':'Envoyer ma demande'}</button></form>`;return}
 if(!active()){account.innerHTML+=`<p>${profile.state==='pending'?'Votre demande attend la validation de Merimi.':'Votre demande a été refusée. Contactez le responsable de classe pour la faire réexaminer.'}</p>`;return}
 account.innerHTML+=`<small>${admin()?'Administration de la classe':staff()?'Enseignant · '+esc(subject(profile.subject).name):'Élève · 1BACSM1'}</small>`;
 }
 function moderation(){
 const box=el('#requests');if(!box)return;
 const counts=new Map();requests.filter(x=>x.state!=='refused').forEach(x=>counts.set(x.number,(counts.get(x.number)||0)+1));
 box.innerHTML=requests.filter(x=>x.state!=='approved').map(x=>`<div class="row"><span translate="no">${esc(x.name)} · Nº ${x.number}</span><small>${counts.get(x.number)>1?'Numéro revendiqué plusieurs fois · ':''}${x.state==='refused'?'Refusée':'En attente'}</small><button data-approve="${esc(x.id)}">Accepter</button>${x.state==='pending'?`<button data-refuse="${esc(x.id)}">Refuser</button>`:''}</div>`).join('')||'<p>Aucune demande en attente.</p>';
 }
 function workspace(){
 tools.innerHTML=admin()?`<section class="card"><h2>Administration</h2><div id="requests"></div><button data-action="invite">Créer une invitation enseignant</button><output id="invite"></output></section>`:'';
 if(library||teacherPage&&staff()){
 const formats=library?['note','photo']:['lesson','announcement','poll'];
 tools.innerHTML+=`<details class="card"><summary>${library?'Partager une ressource':'Publier pour ma classe'}</summary><form data-form="post" class="form-grid"><label>Format<select name="kind">${menu(formats)}</select></label>${subjectInput}${input('Titre','title','maxlength="120"')}${input('Chapitre ou thème','chapter','maxlength="100"')}<label class="wide">Contenu<textarea name="body" maxlength="5000" required></textarea></label><label data-only="photo" hidden>Photo du tableau (avec autorisation)<input type="file" name="photo" accept="image/*"></label><label data-only="announcement" hidden>Afficher jusqu’au<input type="date" name="expires"></label><label data-only="lesson">Support PDF · 640 Ko max.<input type="file" accept="application/pdf" name="pdf"></label><div data-only="lesson"><label>Explication audio · 640 Ko max.<input type="file" name="audio" accept="audio/*"></label><button type="button" data-action="record">Enregistrer un message vocal</button></div><button class="primary">Publier</button></form></details>`;
 const f=el('[data-form="post"]');if(staff()){f.elements.subject.value=profile.subject;if(teacherPage)f.elements.subject.onchange=()=>{f.elements.subject.value=profile.subject}}
 f.elements.kind.onchange=()=>{f.querySelectorAll('[data-only]').forEach(n=>n.hidden=n.dataset.only!==f.elements.kind.value);f.elements.photo.required=f.elements.kind.value==='photo';f.elements.expires.required=f.elements.kind.value==='announcement'};f.elements.kind.onchange();
 }
 feed.hidden=false;feed.innerHTML=`<h2>${library?'Ressources des élèves':teacherPage?'Suivi pédagogique':'Cours et annonces'}</h2><div class="toolbar"><label>Matière<select id="filter">${options('',true)}</select></label><label>Rechercher<input id="term" type="search"></label></div><div id="entries"></div><section id="discussion"></section>`;
 el('#filter').onchange=draw;el('#term').oninput=draw;
 if(admin())subscriptions.push(c.db.onSnapshot(c.db.query(collection('members'),c.db.where('role','==','student')),s=>{requests=s.docs.map(d=>({...d.data(),id:d.id}));moderation()},e=>say(e.message)));
 subscriptions.push(c.db.onSnapshot(collection('classPosts'),s=>{posts=s.docs.map(d=>({...d.data(),id:d.id})).sort((a,b)=>stamp(b)-stamp(a));draw()},e=>say(e.message)));
 }
 function draw(){
 const box=el('#entries');if(!box)return;
 const rows=posts.filter(x=>(library?['photo','note','question'].includes(x.kind):['lesson','announcement','poll'].includes(x.kind))&&(!teacherPage||!staff()||x.owner===user.uid)&&(!x.expires||x.expires>=isoNow())&&(!el('#filter').value||x.subject===el('#filter').value)&&[x.chapter,x.title].join(' ').toLowerCase().includes(el('#term').value.toLowerCase()));
 box.innerHTML=rows.map(x=>`<article class="entry"><small>${esc(subject(x.subject).name)} · ${esc(kinds[x.kind]||'Question')} · ${esc(x.chapter)}</small><h3 translate="no">${esc(x.title)}</h3><strong translate="no">${esc(x.author||'Publication antérieure')}</strong><p class="body-copy" translate="no">${esc(x.body)}</p>${x.answer?`<blockquote>${esc(x.answer)}</blockquote>`:''}${['photo','pdf','audio'].filter(k=>x[k]||k==='photo'&&x.kind==='photo').map(k=>`<button data-file="${k}" data-id="${esc(x.id)}">${{photo:'Voir la photo',pdf:'Télécharger le PDF',audio:'Écouter'}[k]}</button>`).join(' ')} ${!library?`<button data-thread="${esc(x.id)}">${x.kind==='poll'?'Participer':'Questions et réponses'}</button>`:''}</article>`).join('')||'<p class="empty">Aucune publication pour cette sélection.</p>';
 }
 function discussion(){
 const box=el('#discussion');if(!box||!opened)return;
 box.innerHTML=`<h2>${esc(posts.find(x=>x.id===opened)?.title||'Discussion')}</h2><form data-form="question"><label>Votre contribution<textarea name="text" required maxlength="2000"></textarea></label><button>Envoyer</button></form>`+threads.sort((a,b)=>b.count-a.count||stamp(a)-stamp(b)).map(x=>`<article class="entry"><strong translate="no">${esc(x.author)}</strong><p translate="no">${esc(x.text)}</p><button data-vote="${esc(x.id)}" ${votes.has(x.id)?'disabled':''}>J’ai la même question · ${x.count}</button>${x.answer?`<blockquote><strong>${esc(x.respondent)}</strong><p>${esc(x.answer)}</p></blockquote>`:''}${staff()&&posts.find(p=>p.id===opened)?.owner===user.uid?`<form data-form="reply" data-id="${esc(x.id)}"><label>Réponse<textarea name="text" maxlength="4000" required>${esc(x.answer||'')}</textarea></label><button>Répondre</button></form>`:''}</article>`).join('');
 }
 function openThread(id){
 threadOff?.();voteOff?.();opened=id;threads=[];votes=new Set();discussion();
 threadOff=c.db.onSnapshot(collection('classPosts',id,'questions'),s=>{threads=s.docs.map(d=>({...d.data(),id:d.id}));discussion()},e=>say(e.message));
 voteOff=c.db.onSnapshot(collection('members',user.uid,'votes'),s=>{votes=new Set(s.docs.map(d=>d.id));discussion()},e=>say(e.message));el('#discussion').scrollIntoView();
 }
 async function click(b){
 if(b.dataset.action==='google')return c.auth.signInWithPopup(c.authentication,new c.auth.GoogleAuthProvider());
 if(b.dataset.action==='logout')return c.auth.signOut(c.authentication);
 if(b.dataset.action==='invite'){const id=crypto.randomUUID();await c.db.setDoc(ref('invites',id),{used:false});const url=new URL('teachers.html',location.href);url.hash='invitation='+id;el('#invite').textContent=url.href;return}
 if(b.dataset.approve){const id=b.dataset.approve;await c.db.runTransaction(c.firestore,async tx=>{const m=ref('members',id),data=(await tx.get(m)).data(),seat=ref('seats',String(data.number));if((await tx.get(seat)).exists())throw Error('Ce numéro est déjà attribué. Vérifiez la liste.');tx.set(seat,{uid:id});tx.update(m,{state:'approved'})});return}
 if(b.dataset.refuse)return c.db.updateDoc(ref('members',b.dataset.refuse),{state:'refused'});
 if(b.dataset.thread)return openThread(b.dataset.thread);
 if(b.dataset.vote){const id=b.dataset.vote,batch=c.db.writeBatch(c.firestore);batch.set(ref('members',user.uid,'votes',id),{post:opened});batch.update(ref('classPosts',opened,'questions',id),{count:c.db.increment(1)});return batch.commit()}
 if(b.dataset.action==='record'){
 if(recorder?.state==='recording'){recorder.stop();return}
 if(!navigator.mediaDevices||!window.MediaRecorder)throw Error('Utilisez le champ fichier audio sur ce navigateur.');
 stream=await navigator.mediaDevices.getUserMedia({audio:true});recorder=new MediaRecorder(stream);const chunks=[];const current=stream;
 recorder.ondataavailable=e=>chunks.push(e.data);recorder.onstop=()=>{current.getTracks().forEach(t=>t.stop());voice=new Blob(chunks,{type:recorder.mimeType.split(';')[0]});b.textContent='Réenregistrer';say('Message enregistré. Vous pouvez publier.')};recorder.start();b.textContent='Arrêter le micro';return}
 if(b.dataset.file){const k=b.dataset.file,id=b.dataset.id;const snap=await c.db.getDoc(k==='photo'?ref('boardImages',id):ref('classPosts',id,'files',k));const url=snap.data()?.[k==='photo'?'image':'data'];if(!url)throw Error('Fichier indisponible.');
 if(k==='pdf'){const a=document.createElement('a');a.href=url;a.download='cours.pdf';a.click()}else{const n=document.createElement(k==='audio'?'audio':'img');n.controls=true;n.className='board-image';n.alt='Photo du tableau';n.src=url;b.replaceWith(n)}}
 }
 async function submit(f,button){
 const v=clean(f),kind=f.dataset.form;
 if(kind==='auth'){return button.value==='register'?c.auth.createUserWithEmailAndPassword(c.authentication,v.email,f.elements.password.value):c.auth.signInWithEmailAndPassword(c.authentication,v.email,f.elements.password.value)}
 const me=ref('members',user.uid);
 if(kind==='profile'){
 if(!v.name)throw Error('Saisissez votre nom.');
 if(!teacherPage)return c.db.setDoc(me,{role:'student',state:'pending',name:v.name,number:Number(v.number)});
 const batch=c.db.writeBatch(c.firestore);batch.update(ref('invites',v.token),{used:true,uid:user.uid});batch.set(me,{role:'teacher',state:'approved',name:v.name,subject:v.subject,invite:v.token});await batch.commit();history.replaceState(null,'',location.pathname);return}
 const author=profile?.name||'Administration';
 if(kind==='post'){
 if(!v.title||!v.chapter||!v.body)throw Error('Complétez tous les champs.');
 if(recorder?.state==='recording')throw Error('Arrêtez le micro avant de publier.');
 const doc=c.db.doc(collection('classPosts')),batch=c.db.writeBatch(c.firestore),data={kind:v.kind,title:v.title,chapter:v.chapter,body:v.body,subject:v.subject,owner:user.uid,author,teacher:staff(),created:c.db.serverTimestamp()};
 if(v.kind==='photo')batch.set(ref('boardImages',doc.id),{image:await compress(v.photo)});
 if(v.kind==='announcement')data.expires=v.expires;
 if(v.kind==='lesson')for(const k of ['pdf','audio']){const file=k==='audio'&&voice?voice:v[k];const content=await attachment(file,k);if(content){batch.set(ref('classPosts',doc.id,'files',k),{data:content});data[k]=true}}
 batch.set(doc,data);await batch.commit();voice=null;f.reset();if(staff()){f.elements.subject.value=profile.subject;if(teacherPage)f.elements.subject.onchange=()=>{f.elements.subject.value=profile.subject}}f.elements.kind.onchange();say('Publication enregistrée.');return}
 if(!v.text)throw Error('Écrivez votre message.');
 const qs=collection('classPosts',opened,'questions');
 if(kind==='question')await c.db.addDoc(qs,{owner:user.uid,author,text:v.text,count:0,created:c.db.serverTimestamp()});
 if(kind==='reply')await c.db.updateDoc(c.db.doc(qs,f.dataset.id),{answer:v.text,respondent:author});f.reset();
 }
 root.onclick=async e=>{const b=e.target.closest('button');if(!b||!Object.keys(b.dataset).length)return;b.disabled=true;try{await click(b)}catch(e){say(e.message)}finally{b.disabled=false}};
 root.onsubmit=async e=>{e.preventDefault();const f=e.target,b=e.submitter;b.disabled=true;try{await submit(f,b)}catch(e){say(e.message)}finally{b.disabled=false}};
 account.textContent='Connexion au portail…';
 connect().then(conn=>{if(closed)return;c=conn;authOff=c.auth.onAuthStateChanged(c.authentication,u=>{
 generation++;const rev=generation;stop();profileOff?.();user=u;profile=null;tools.innerHTML='';feed.hidden=true;feed.innerHTML='';say('');
 if(!u){signedOut();return}account.textContent='Chargement du profil…';
 profileOff=c.db.onSnapshot(ref('members',u.uid),snap=>{if(closed||rev!==generation)return;stop();profile=snap.data();tools.innerHTML='';feed.hidden=true;displayAccount();if(active())workspace()},e=>say(e.message));
 })}).catch(e=>say(e.message));
 return ()=>{closed=true;generation++;stop();authOff?.();profileOff?.();root.onclick=root.onsubmit=null};
}
