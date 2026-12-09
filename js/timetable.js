import {localize} from './locale.js';
import {$,esc,load,save,timetable,vacations,subject,options,dayOptions,date,weekday,status,pretty,diff,empty,formData,uid,min} from './core.js';
import {DAYS,TIMETABLE_DATA,VACATION_DATA} from './config.js';
export function schedulePage(root){
 root.innerHTML=`<div class="stack"><article class="card"><div class="section-head"><h2>Weekly timetable · 1 ع ر 1</h2><span class="badge">Local class schedule</span></div><div class="toolbar"><label>Subject<select id="filter-subject">${options('',true)}</select></label><label>Day<select id="filter-day"><option value="">All days</option>${dayOptions()}</select></label><label><input type="checkbox" id="edit-toggle"> Edit timetable</label></div><div id="schedule-view" class="table-wrap"></div><div id="schedule-editor" hidden><h3 style="margin-top:20px">Add / edit séance</h3><form id="slot-form" class="form-grid"><input type="hidden" name="id"><label>Day<select name="day">${dayOptions()}</select></label><label>Subject<select name="subject">${options()}</select></label><label>Start<input name="start" type="time" required></label><label>End<input name="end" type="time" required></label><label>Salle<input name="room" required maxlength="30"></label><label>Lab / group (optional)<input name="lab" maxlength="50"></label><label class="wide">Teacher (optional)<input name="teacher" maxlength="100"></label><div class="actions wide"><button class="primary">Save séance</button><button type="button" id="slot-clear">Clear form</button><button type="button" id="slot-reset">Restore class default</button></div></form><p class="muted">Edits affect only this browser. To update everyone's timetable, edit js/config.js and redeploy.</p></div></article>
 <article class="card"><div class="section-head"><h2>Vacances / العطل المدرسية</h2><span class="badge">2026 / 2027</span></div><p class="muted">All ranges include the final day. Lunar dates are estimates until officially confirmed.</p><div id="vacations"></div><details><summary>Adjust estimated lunar dates</summary><form id="holiday-form" class="form-grid"><label>Holiday<select name="id">${VACATION_DATA.filter(v=>v.lunar).map(v=>`<option value="${v.id}">${esc(v.name)}</option>`).join('')}</select></label><label>Start<input type="date" name="start" required></label><label>End<input type="date" name="end" required></label><div class="actions"><button class="primary">Save dates</button><button type="button" id="holiday-reset">Restore defaults</button></div></form></details></article></div>`;
 const f=$('#slot-form',root),hf=$('#holiday-form',root);
 const render=()=>{
 const sub=$('#filter-subject',root).value,day=$('#filter-day',root).value,edit=$('#edit-toggle',root).checked;
 const days=DAYS.map((d,i)=>i).filter(i=>day===''||Number(day)===i);
 const slots=timetable().filter(s=>(!sub||s.subject===sub)&&days.includes(s.day));
 const starts=slots.map(s=>min(s.start)),ends=slots.map(s=>min(s.end));
 const lo=Math.min(480,...starts),hi=Math.max(1080,...ends);
 const boundaries=[...new Set([lo,hi,...Array.from({length:Math.ceil((hi-lo)/60)},(_,i)=>lo+i*60),...starts,...ends])].sort((a,b)=>a-b);
 const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 let rows='';
 for(let i=0;i<boundaries.length-1;i++){
 const m=boundaries[i];rows+='<tr><th scope="row">'+hh(m)+'</th>';
 for(const d of days){const sl=slots.find(s=>s.day===d&&min(s.start)<=m&&min(s.end)>m);if(sl&&min(sl.start)<m)continue;
 if(!sl){rows+='<td><span class="muted">—</span></td>';continue}
 const su=subject(sl.subject),span=boundaries.indexOf(min(sl.end))-i;
 rows+=`<td rowspan="${span}"><div class="slot" style="--subject:${su.color}"><strong>${esc(su.name)}</strong> <small lang="ar">${esc(su.ar)}</small><span class="room">${sl.start}–${sl.end} · Salle ${esc(sl.room)}</span><small>${esc(sl.lab)} ${esc(sl.teacher)}</small>${edit?`<div class="actions"><button data-edit="${esc(sl.id)}">Edit</button><button class="danger" data-delete="${esc(sl.id)}">Remove</button></div>`:''}</div></td>`;
 }rows+='</tr>'}
 $('#schedule-view',root).innerHTML=`<table class="schedule" style="min-width:${Math.max(300,days.length*135+75)}px"><thead><tr><th>Hour</th>${days.map(d=>`<th>${DAYS[d][0]} <small lang="ar">${DAYS[d][1]}</small>${d===6?'<br>Day off':''}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;
 $('#schedule-editor',root).hidden=!edit;
 };
 const showHolidays=()=>{$('#vacations',root).innerHTML=vacations().slice().sort((a,b)=>a.start.localeCompare(b.start)).map(v=>{const state=date()<v.start?'Upcoming':date()>v.end?'Past':'Active';return `<div class="row"><div><strong>${esc(v.name)}</strong> <small lang="ar">${esc(v.ar)}</small><br><small>${pretty(v.start)} — ${pretty(v.end)} · ${diff(v.end,v.start)+1}d ${v.lunar?' · Estimated / '+esc(v.lunar):''}</small></div><div><span class="status ${state==='Active'?'warning':''}">${state==='Active'?'ACTIVE · ALERTS PAUSED':state}</span><br><small>${state==='Upcoming'?'In '+diff(v.start,date())+' days':state==='Active'?diff(v.end,date())+1+' days left':'Completed'}</small></div></div>`}).join('')};
 ['filter-subject','filter-day','edit-toggle'].forEach(id=>$('#'+id,root).onchange=render);
 $('#schedule-view',root).onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.edit){const s=timetable().find(s=>s.id===b.dataset.edit);Object.entries(s).forEach(([k,v])=>{if(f.elements[k])f.elements[k].value=v});f.scrollIntoView({behavior:'smooth'})}
 if(b.dataset.delete&&confirm(localize('Remove this séance from your local timetable?'))){save('timetable',timetable().filter(s=>s.id!==b.dataset.delete));render()}};
 f.onsubmit=e=>{e.preventDefault();const v=formData(f);v.day=Number(v.day);if(v.day===6)return alert(localize('Sunday is a day off.'));if(v.start>=v.end)return alert(localize('End must be after start.'));if(timetable().some(s=>s.id!==v.id&&s.day===v.day&&s.start<v.end&&s.end>v.start))return alert(localize('This overlaps another séance.'));
 v.id=v.id||uid();if(save('timetable',[...timetable().filter(s=>s.id!==v.id),v])){f.reset();f.elements.id.value='';render()}};
 $('#slot-clear',root).onclick=()=>{f.reset();f.elements.id.value=''};
 $('#slot-reset',root).onclick=()=>{if(confirm(localize('Restore all 25 original séances?'))){save('timetable',TIMETABLE_DATA);render()}};
 function prefill(){const v=vacations().find(v=>v.id===hf.elements.id.value);hf.elements.start.value=v.start;hf.elements.end.value=v.end}
 hf.elements.id.onchange=prefill;hf.onsubmit=e=>{e.preventDefault();const v=formData(hf);if(v.start>v.end)return alert(localize('End must be after start.'));if(save('vacations',vacations().map(h=>h.id===v.id?{...h,start:v.start,end:v.end}:h)))location.reload()};
 $('#holiday-reset',root).onclick=()=>{if(confirm(localize('Restore original vacation dates?'))){save('vacations',VACATION_DATA);location.reload()}};
 render();showHolidays();prefill();
}
