import test from 'node:test';
import assert from 'node:assert/strict';
import {TIMETABLE_DATA,VACATION_DATA,SUBJECTS_CONFIG} from '../js/config.js';
import {status,classesToday,weekday,mastery,calculateGrades,min,diff,addDays,dueTopics,isoNow} from '../js/core.js';
import {upcoming} from '../js/tests.js';
test('class schedule matches 25 supplied sessions and 32 hours',()=>{
 assert.equal(TIMETABLE_DATA.length,25);
 assert.equal(TIMETABLE_DATA.reduce((n,s)=>n+min(s.end)-min(s.start),0),32*60);
 assert.deepEqual([0,1,2,3,4,5,6].map(d=>TIMETABLE_DATA.filter(s=>s.day===d).length),[6,4,3,6,2,4,0]);
 assert.ok(TIMETABLE_DATA.every(s=>s.teacher===''));
 for(const s of TIMETABLE_DATA) assert.ok(!TIMETABLE_DATA.some(t=>t.id!==s.id&&t.day===s.day&&t.start<s.end&&t.end>s.start));
});
test('all fifteen break ranges are inclusive and suppress classes',()=>{
 assert.equal(VACATION_DATA.length,15);
 for(const v of VACATION_DATA){
   assert.equal(status(v.start,VACATION_DATA).type,'break');
   assert.equal(status(v.end,VACATION_DATA).type,'break');
   assert.deepEqual(classesToday(v.start),[]);
 }
 assert.equal(status('2026-12-09',VACATION_DATA).remaining,5);
 assert.equal(status('2026-12-13',VACATION_DATA).remaining,1);
 assert.equal(status('2026-12-14',VACATION_DATA).type,'school');
 assert.equal(classesToday('2026-12-14').length,6);
 assert.equal(status('2026-12-20',VACATION_DATA).type,'sunday');
 assert.equal(status('2027-05-16',VACATION_DATA).active.length,2);
});
test('date helpers do not depend on host timezone',()=>{
 assert.equal(weekday('2026-12-14'),0);
 assert.equal(addDays('2026-12-31',1),'2027-01-01');
 assert.equal(diff('2027-01-01','2026-12-31'),1);
 assert.match(isoNow(),/^\d{4}-\d{2}-\d{2}$/);
});
test('weighted moyenne excludes blanks and includes zero',()=>{
 assert.equal(calculateGrades({}).average,null);
 const result=calculateGrades({math:{marks:[20,16,''],coef:9},pc:{mode:'direct',direct:14,coef:7},svt:{marks:[0],coef:3}});
 assert.equal(result.weight,19);
 assert.equal(result.average,(18*9+14*7)/19);
 assert.equal(SUBJECTS_CONFIG.reduce((n,s)=>n+s.coef,0),34);
});
test('revision stages and due date math',()=>{
 assert.equal(mastery([{status:'Not Started'},{status:'Mastered'}]),50);
 assert.equal(mastery([{status:'Revised'}]),67);
 assert.deepEqual(dueTopics('2026-12-09'),[]);
});
test('test board excludes past times from upcoming',()=>{
 const data=[{date:'2026-12-09',time:'11:00'},{date:'2026-12-09',time:'09:00'},{date:'2026-12-10',time:'08:00'}];
 assert.deepEqual(upcoming(data,'2026-12-09','10:00'),[data[0],data[2]]);
});
