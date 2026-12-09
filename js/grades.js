import {localize} from './locale.js';
import {$,esc,load,save,calculateGrades,bar,empty} from './core.js';
import {SUBJECTS_CONFIG} from './config.js';
export function gradesPage(root){
 const defaults=()=>Object.fromEntries(SUBJECTS_CONFIG.map(s=>[s.id,{mode:'marks',marks:[''],direct:'',coef:s.coef}]));
 let rows={...defaults(),...load('grades',{})};
 root.innerHTML=`<div class="grid three"><article class="card"><div class="metric-label">MOYENNE GÉNÉRALE /20</div><div class="metric" id="overall">—</div><small id="coverage"></small></article><article class="card"><div class="metric-label">TARGET · 17/20</div><div class="metric" id="gap">—</div><div id="grade-bar"></div></article><article class="card"><div class="metric-label">PERFORMANCE SIGNAL</div><div id="strength"></div></article></div><article class="card" style="margin-top:17px"><div class="section-head"><h2>Contrôle Continu · editable weighting</h2><button id="reset-coefs">Restore coefficients</button></div><p class="muted">Marks are averaged equally within each subject, or enter the official subject moyenne directly. Empty subjects are excluded, never treated as zero. The displayed moyenne is provisional until all subjects are entered.</p><div class="table-wrap"><table style="min-width:780px"><thead><tr><th>Subject</th><th>Coefficient</th><th>Input mode</th><th>Contrôles / activités or average</th><th>Moyenne /20</th><th>Weighted points</th></tr></thead><tbody id="grade-rows"></tbody></table></div><p id="grade-error" class="error" role="alert"></p><p class="muted">Coefficients are the requested defaults. Confirm local weighting with your school; use direct averages for alternative assessment rules.</p></article>`;
 const tbody=$('#grade-rows',root);
 const commit=()=>save('grades',rows);
 const calc=()=>{const x=calculateGrades(rows),avg=x.average;
 $('#overall',root).textContent=avg===null?'—':avg.toFixed(2);
 $('#coverage',root).textContent=x.valid.length+' / '+SUBJECTS_CONFIG.length+' subjects · weight '+x.weight;
 $('#gap',root).textContent=avg===null?'—':avg>=17?'Target met':(17-avg).toFixed(2)+' pts';
 $('#grade-bar',root).innerHTML=bar(avg===null?0:Math.max(0,Math.min(100,Math.round(avg/17*100))));
 const ranked=[...x.valid].sort((a,b)=>b.avg-a.avg);
 $('#strength',root).innerHTML=ranked.length?`<p><span class="status">Strongest</span><br><strong>${esc(ranked[0].name)} · ${ranked[0].avg.toFixed(2)}</strong></p>${ranked.length>1?`<p><span class="warning">Weakest</span><br><strong>${esc(ranked.at(-1).name)} · ${ranked.at(-1).avg.toFixed(2)}</strong></p>`:''}`:empty('Enter a mark to begin.');
 x.results.forEach(r=>{const tr=tbody.querySelector('[data-subject="'+r.id+'"]');if(tr){tr.querySelector('.avg').textContent=r.avg===null?'—':r.avg.toFixed(2);tr.querySelector('.points').textContent=r.points===null?'—':r.points.toFixed(2)}});
 };
 const draw=()=>{tbody.innerHTML=SUBJECTS_CONFIG.map(s=>{const r=rows[s.id];return `<tr data-subject="${s.id}"><td><strong>${esc(s.name)}</strong></td><td><input class="grade-input" aria-label="${esc(s.name)} coefficient" data-field="coef" type="number" min="0" max="100" step="0.5" value="${esc(r.coef)}"></td><td><select data-field="mode" aria-label="Input mode"><option value="marks" ${r.mode==='marks'?'selected':''}>Marks</option><option value="direct" ${r.mode==='direct'?'selected':''}>Direct average</option></select></td><td>${r.mode==='direct'?`<input type="number" class="grade-input" data-field="direct" min="0" max="20" step="0.01" value="${esc(r.direct)}" aria-label="Direct average">`:`<div class="mark-list">${r.marks.map((m,i)=>`<div class="actions"><input type="number" min="0" max="20" step="0.01" data-mark="${i}" value="${esc(m)}" aria-label="Mark ${i+1}"><button data-remove="${i}" aria-label="Remove mark ${i+1}">×</button></div>`).join('')}<button data-add>+ Mark</button></div>`}</td><td class="avg"></td><td class="points"></td></tr>`}).join('');calc()};
 tbody.oninput=e=>{const el=e.target,tr=el.closest('[data-subject]');if(!tr||el.tagName!=='INPUT')return;const r=rows[tr.dataset.subject],field=el.dataset.field;
 if(!el.validity.valid||(field==='coef'&&el.value==='')){$('#grade-error',root).textContent='Enter marks from 0 to 20 and coefficients from 0 to 100.';return}
 $('#grade-error',root).textContent='';if(field)r[field]=el.value===''?'':Number(el.value);else if(el.dataset.mark!==undefined)r.marks[Number(el.dataset.mark)]=el.value===''?'':Number(el.value);commit();calc()};
 tbody.onchange=e=>{const tr=e.target.closest('[data-subject]');if(e.target.dataset.field==='mode'){rows[tr.dataset.subject].mode=e.target.value;commit();draw()}else if(e.target.tagName==='INPUT'&&(!e.target.validity.valid||(e.target.dataset.field==='coef'&&e.target.value===''))){draw();$('#grade-error',root).textContent='Invalid input was not saved.'}};
 tbody.onclick=e=>{const b=e.target.closest('button'),tr=e.target.closest('[data-subject]');if(!b||!tr)return;const r=rows[tr.dataset.subject];if(b.hasAttribute('data-add'))r.marks.push('');else if(b.dataset.remove!==undefined)r.marks.splice(Number(b.dataset.remove),1);commit();draw()};
 $('#reset-coefs',root).onclick=()=>{if(confirm(localize('Restore only the default coefficients? Your marks will stay.'))){SUBJECTS_CONFIG.forEach(s=>rows[s.id].coef=s.coef);commit();draw()}};
 draw();
}
