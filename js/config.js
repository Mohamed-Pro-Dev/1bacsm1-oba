// Class data supplied by Merimi. All times are local to Oujda.
export const ZONE = 'Africa/Casablanca';
export const DAYS = [
 ['Monday','الإثنين'],['Tuesday','الثلاثاء'],['Wednesday','الأربعاء'],
 ['Thursday','الخميس'],['Friday','الجمعة'],['Saturday','السبت'],['Sunday','الأحد']
];
export const SUBJECTS_CONFIG = [
 {id:'math',name:'Mathématiques',ar:'ر',coef:9,color:'#51c9ba',topics:['Logique et raisonnement','Ensembles et applications','Arithmétique dans ℕ','Fonctions numériques','Suites numériques','Trigonométrie','Produit scalaire','Limites et continuité','Dérivation','Étude de fonctions','Dénombrement']},
 {id:'pc',name:'Physique-Chimie',ar:'ف ك',coef:7,color:'#8aa9ff',topics:['Travail et puissance','Énergie cinétique','Énergie potentielle','Énergie mécanique','Quantité de matière','Solutions électrolytiques','Réactions chimiques','Dosage']},
 {id:'svt',name:'SVT',ar:'ع ح أ / ع ح ا',coef:3,color:'#a4d96b',topics:['Phénomènes géologiques externes','Sédimentation','Reconstitution de l’histoire géologique','Information génétique']},
 {id:'fr',name:'Français',ar:'ف',coef:4,color:'#e8a6ee',topics:['La Boîte à merveilles','Antigone','Le Dernier Jour d’un Condamné','Compréhension de texte','Production écrite','Figures de style']},
 {id:'hg',name:'Histoire-Géographie',ar:'ت ج',coef:2,color:'#e8b56c',topics:['Histoire — notions et événements','Géographie — cartes et documents','Méthodologie du Régional']},
 {id:'philo',name:'Philosophie',ar:'فل',coef:2,color:'#bfacff',topics:['La conscience','Le désir','La société','Analyse de texte']},
 {id:'ar',name:'Arabe',ar:'ع',coef:2,color:'#f1a49b',topics:['النصوص','الدرس اللغوي','التعبير والإنشاء']},
 {id:'islam',name:'Éducation Islamique',ar:'إس',coef:2,color:'#8bd8a4',topics:['سورة يوسف','مدخل التزكية','مدخل الاقتداء','مدخل الاستجابة','مدخل القسط','مدخل الحكمة']},
 {id:'en',name:'Anglais',ar:'إن',coef:2,color:'#a3c7e7',topics:['Grammar','Vocabulary','Reading comprehension','Writing']},
 {id:'conduct',name:'Assiduité / Conduite',ar:'',coef:1,color:'#a0a8b5',topics:[]}
];
const slot=(day,start,end,subject,room,lab='')=>({day,start,end,subject,room,lab,teacher:''});
export const TIMETABLE_DATA = [
 slot(0,'08:00','10:00','philo','30'),slot(0,'10:00','11:00','fr','1'),slot(0,'11:00','12:00','hg','34'),slot(0,'14:00','15:00','islam','26'),slot(0,'15:00','16:00','svt','37'),slot(0,'16:00','18:00','math','21'),
 slot(1,'08:00','10:00','math','8'),slot(1,'10:00','11:00','ar','28'),slot(1,'11:00','12:00','hg','17'),slot(1,'16:00','17:00','fr','1'),
 slot(2,'08:00','10:00','math','8'),slot(2,'10:00','11:00','islam','27'),slot(2,'11:00','12:00','fr','1'),
 slot(3,'08:00','10:00','math','8'),slot(3,'10:00','11:00','hg','34'),slot(3,'11:00','12:00','fr','1'),slot(3,'14:00','15:00','hg','17'),slot(3,'15:00','16:00','svt','37'),slot(3,'16:00','17:00','ar','30'),
 slot(4,'08:00','10:00','pc','25','Lab 2 · فك-2'),slot(4,'10:00','12:00','pc','25','Lab 1 · فك-1'),
 slot(5,'08:00','09:00','fr','1'),slot(5,'09:00','10:00','hg','34'),slot(5,'10:00','11:00','math','8'),slot(5,'11:00','12:00','fr','1')
].map((s,i)=>({...s,id:'slot-'+i}));
const holiday=(name,ar,start,end=start,lunar='')=>({name,ar,start,end,lunar});
export const VACATION_DATA = [
 holiday('First Mid-Term Break','العطلة البينية الأولى','2026-10-18','2026-10-25'),
 holiday('Unity Day','عيد الوحدة','2026-10-31'),
 holiday('Green March','ذكرى المسيرة الخضراء','2026-11-06'),
 holiday('Independence Day','عيد الاستقلال','2026-11-18'),
 holiday('Second Mid-Term Break','العطلة البينية الثانية','2026-12-06','2026-12-13'),
 holiday("New Year's Day",'فاتح السنة الميلادية','2027-01-01'),
 holiday('Proclamation of Independence','ذكرى تقديم وثيقة الاستقلال','2027-01-11'),
 holiday('Amazigh New Year','فاتح السنة الأمازيغية','2027-01-14'),
 holiday('Mid-Year School Break','عطلة منتصف السنة الدراسية','2027-01-24','2027-01-31'),
 holiday('Eid al-Fitr','عيد الفطر','2027-03-09','2027-03-12','29 Ramadan to 2 Shawwal 1448'),
 holiday('Third Mid-Term Break','العطلة البينية الثالثة','2027-03-21','2027-03-28'),
 holiday('Labour Day','عيد الشغل','2027-05-01'),
 holiday('Fourth Mid-Term Break','العطلة البينية الرابعة','2027-05-09','2027-05-16'),
 holiday('Eid al-Adha','عيد الأضحى','2027-05-16','2027-05-18','9 to 11 Dhu al-Hijjah 1448'),
 holiday('Islamic New Year','فاتح محرم','2027-06-06','2027-06-06','1 Muharram 1449')
].map((v,i)=>({...v,id:'holiday-'+i}));
// Copy your Firebase web app config here. Never put passwords or service account keys here.
export const FIREBASE_CONFIG = {apiKey:'AIzaSyAy2mRqJOi1QbKFI4yr9FBa3YGrgROXHOQ',authDomain:'oba-1bacsm1-2026-2027.firebaseapp.com',projectId:'oba-1bacsm1-2026-2027',storageBucket:'oba-1bacsm1-2026-2027.firebasestorage.app',messagingSenderId:'296641411009',appId:'1:296641411009:web:54be017e427b4a906da140'};
// Copy the UID of the admin user created in Firebase Authentication. Must match firestore.rules.
export const ADMIN_UID = '7zNA79X6fObYhEYPR4xmorFXQdl2';
export const FIREBASE_VERSION = '11.10.0';
