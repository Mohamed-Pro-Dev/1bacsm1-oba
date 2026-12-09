import {localize} from './locale.js';
import {$,esc,schoolSubjects,options,topicStates,topics,save,uid,formData,date,addDays,mastery,bar,diff,empty,subject} from './core.js';
export function subjectsPage(root){
 root.innerHTML=`<article class="card"><div class="section-head"><h2>Mastery tracking</h2><span class="metric" id="total-mastery"></span></div><div id="total-bar"></div><p class="muted">Starter topics are editable suggestions, not a verified school syllabus. Progress weights stages equally: 0%, 33%, 67%, 100%.</p><div class="toolbar"><label>Subject<select id="sub-filter">${options('',true)}</select></label><label>Queue<select id="review-filter"><option value="">All topics</option><option value="due">Due reviews only</option></select></label></div><details><summary>Add a chapter / topic</summary><form id="topic-add" class="form-grid"><label>Subject<select name="subject">${options()}</select></label><label>Topic title<input name="title" required maxlength="200"></label><button class="primary">Add topic</button></form></details></article><div id="topic-list" class="grid" style="margin-top:17px"></div>`;
 const list=$('#topic-list',root);
 const draw=()=>{
 const data=topics(),p=mastery(data),filter=$('#sub-filter',root).value,due=$('#review-filter',root).value==='due';
 $('#total-mastery',root).textContent=p+'%';$('#total-bar',root).innerHTML=bar(p);
 list.innerHTML=schoolSubjects.filter(s=>!filter||s.id===filter).map(s=>{
 const all=data.filter(t=>t.subject===s.id),shown=all.filter(t=>!due||(t.due&&t.due<=date()&&t.status!=='Not Started'));
 return `<article class="card"><div class="section-head"><h2><span class="subject-pill" style="--subject:${s.color}">${esc(s.name)}</span></h2><span class="badge">${mastery(all)}%</span></div>${bar(mastery(all))}<div class="stack">${shown.length?shown.map(t=>`<div class="topic" data-id="${esc(t.id)}"><div class="topic-header"><h3>${esc(t.title)}</h3><span class="status ${t.due&&t.due<=date()?'warning':''}">${t.due?(t.due<=date()?'DUE · ':'Next · ')+esc(t.due):'No review set'}</span></div><div class="form-grid"><label>Stage<select data-field="status">${topicStates.map(v=>`<option ${t.status===v?'selected':''}>${v}</option>`).join('')}</select></label><label>Last studied<input type="date" data-field="last" value="${esc(t.last)}"></label><label>Review date (custom)<input type="date" data-field="due" value="${esc(t.due)}"></label></div><small>Review cycle: +1d → +3d → +7d → +14d · ${t.reviews?.length??0} completed</small><div class="actions"><button data-action="study" class="primary">Studied today</button><button data-action="review">Reviewed</button><button data-action="rename">Rename</button><button class="danger" data-action="remove">Remove</button></div></div>`).join(''):empty(due?'No reviews due.':'No topics. Add a chapter above.')}</div></article>`
 }).join('');
 };
 const update=(id,fn)=>{if(save('topics',topics().map(t=>t.id===id?fn(t):t)))draw()};
 list.onchange=e=>{const field=e.target.dataset.field,id=e.target.closest('[data-id]')?.dataset.id;if(!field||!id)return;
 update(id,t=>{const v=e.target.value;const n={...t,[field]:v};if(field==='last'){n.reviews=[];n.due=v?addDays(v,1):'';if(v&&n.status==='Not Started')n.status='In Progress'}if(field==='status'&&v==='Not Started'){n.last='';n.due='';n.reviews=[]}if(field==='due'&&v&&n.status==='Not Started')n.status='In Progress';return n})};
 list.onclick=e=>{const action=e.target.dataset.action,id=e.target.closest('[data-id]')?.dataset.id;if(!action||!id)return;
 if(action==='remove'){if(confirm(localize('Remove this topic and its review history?'))){save('topics',topics().filter(t=>t.id!==id));draw()}return}
 if(action==='rename'){const topic=topics().find(t=>t.id===id);const title=prompt(localize('Topic title'),topic.title);if(title?.trim())update(id,t=>({...t,title:title.trim().slice(0,200)}));return}
 if(action==='study')update(id,t=>({...t,status:t.status==='Not Started'?'In Progress':t.status,last:date(),reviews:[],due:addDays(date(),1)}));
 if(action==='review')update(id,t=>{const reviews=[...(t.reviews??[]),date()];return {...t,last:date(),reviews,status:['Not Started','In Progress'].includes(t.status)?'Revised':t.status,due:addDays(date(),[3,7,14][Math.min(reviews.length-1,2)])}})};
 $('#topic-add',root).onsubmit=e=>{e.preventDefault();const v=formData(e.target);if(!v.title.trim())return;if(save('topics',[...topics(),{...v,title:v.title.trim(),id:uid(),status:'Not Started',last:'',due:'',reviews:[]}])){e.target.reset();$('#sub-filter',root).value=v.subject;$('#review-filter',root).value='';draw()}};
 $('#sub-filter',root).onchange=draw;$('#review-filter',root).onchange=draw;draw();
}
