import {ZONE,DAYS,TIMETABLE_DATA,VACATION_DATA,SUBJECTS_CONFIG} from './config.js';
export const $=(s,root=document)=>root.querySelector(s);
export const $$=(s,root=document)=>[...root.querySelectorAll(s)];
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const uid=()=>globalThis.crypto?.randomUUID?.()??Date.now().toString(36)+Math.random().toString(36).slice(2);
const prefix='oba-1bacsm1-v1:';
export function load(key,fallback){try{const raw=localStorage.getItem(prefix+key);return raw===null?structuredClone(fallback):JSON.parse(raw)}catch{return structuredClone(fallback)}}
export function save(key,value){try{localStorage.setItem(prefix+key,JSON.stringify(value));return true}catch{alert('Unable to save on this device. Browser storage may be unavailable or full.');return false}}
export const schoolSubjects=SUBJECTS_CONFIG.filter(s=>s.id!=='conduct');
export const subject=id=>SUBJECTS_CONFIG.find(s=>s.id===id)??{name:id,color:'#999',ar:''};
export const options=(selected='',all=false)=> (all?'<option value="">All subjects</option>':'')+schoolSubjects.map(s=>`<option value="${s.id}" ${s.id===selected?'selected':''}>${esc(s.name)}</option>`).join('');
export const dayOptions=(selected='')=>DAYS.map(([d],i)=>`<option value="${i}" ${String(i)===String(selected)?'selected':''}>${d}</option>`).join('');
export const timetable=()=>load('timetable',TIMETABLE_DATA);
export const vacations=()=>load('vacations',VACATION_DATA);
export const isoNow=()=>new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const clockNow=()=>new Intl.DateTimeFormat('en-GB',{timeZone:ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
export const date=()=>load('preview',null)?.date||isoNow();
export const time=()=>load('preview',null)?.time||clockNow();
export const diff=(a,b)=>Math.round((Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000);
export const addDays=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
export const weekday=d=>(new Date(d+'T00:00:00Z').getUTCDay()+6)%7;
export const pretty=d=>new Intl.DateTimeFormat(globalThis.document?.documentElement.lang==='fr'?'fr-FR':'en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(d+'T00:00:00Z'));
export function status(d=date(),list=vacations()){
 const active=list.filter(v=>d>=v.start&&d<=v.end);
 if(active.length)return {type:'break',name:active.map(v=>v.name).join(' + '),remaining:Math.max(...active.map(v=>diff(v.end,d)+1)),active};
 if(weekday(d)===6)return {type:'sunday',name:'Sunday Reset',remaining:1,active:[]};
 if(d<'2026-09-01'||d>'2027-06-30')return {type:'break',name:'Outside configured academic term',remaining:null,active:[]};
 return {type:'school',name:'School Day Mode',remaining:0,active:[]};
}
export const classesToday=(d=date())=>status(d).type==='school'?timetable().filter(s=>s.day===weekday(d)).sort((a,b)=>a.start.localeCompare(b.start)):[];
export const min=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
export const topicStates=['Not Started','In Progress','Revised','Mastered'];
export const topics=()=>load('topics',schoolSubjects.flatMap(s=>s.topics.map((title,i)=>({id:s.id+'-'+i,subject:s.id,title,status:'Not Started',last:'',reviews:[],due:''}))));
export const dueTopics=(d=date())=>topics().filter(t=>t.due&&t.due<=d&&t.status!=='Not Started');
export const mastery=(items=topics())=>items.length?Math.round(100*items.reduce((a,t)=>a+Math.max(0,topicStates.indexOf(t.status))/3,0)/items.length):0;
export const bar=n=>`<div class="progress" role="progressbar" aria-label="Completion" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><i style="width:${n}%"></i></div>`;
export const badge=(s)=>`<span class="badge">${esc(s)}</span>`;
export const pill=id=>`<span class="subject-pill" style="--subject:${subject(id).color}">${esc(subject(id).name)}</span>`;
export const empty=(s)=>`<div class="empty">${esc(s)}</div>`;
export const formData=f=>Object.fromEntries(new FormData(f));
export function notify(message,body,key){
 if(load('preview',null)||!load('notifications',false)||!('Notification'in globalThis)||Notification.permission!=='granted')return;
 const sent=load('sent',{}); if(sent[key])return;
 try{new Notification(message,{body,tag:key});save('sent',{...Object.fromEntries(Object.entries(sent).filter(([k])=>k.startsWith(isoNow()))),[key]:true})}catch{/* in-app reminders remain available */}
}
export function checkNotifications(){
 const d=isoNow(),now=min(clockNow());
 if(status(d).type==='school')for(const s of classesToday(d)){const delta=min(s.start)-now;if(delta>=0&&delta<=10)notify('Next séance: '+subject(s.subject).name,s.start+' · Salle '+s.room,d+'-class-'+s.id)}
 const due=dueTopics(d);if(due.length)notify('Review queue',due.length+' topics due for spaced review',d+'-reviews');
}
export function calculateGrades(rows){
 const results=SUBJECTS_CONFIG.map(s=>{
 const r=rows[s.id]??{}, marks=(r.marks??[]).filter(x=>x!==null&&x!==''&&Number.isFinite(Number(x))&&Number(x)>=0&&Number(x)<=20).map(Number);
 const avg=r.mode==='direct'?(r.direct!==''&&r.direct!=null&&Number.isFinite(Number(r.direct))&&Number(r.direct)>=0&&Number(r.direct)<=20?Number(r.direct):null):marks.length?marks.reduce((a,b)=>a+b,0)/marks.length:null;
 const coef=Number(r.coef??s.coef);return {...s,avg,coef,points:avg===null?null:avg*coef};
 });const valid=results.filter(r=>r.avg!==null&&r.coef>0);const weight=valid.reduce((a,r)=>a+r.coef,0);return {results,average:weight?valid.reduce((a,r)=>a+r.points,0)/weight:null,weight,valid};
}
