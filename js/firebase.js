import {FIREBASE_CONFIG,ADMIN_UID,FIREBASE_VERSION} from './config.js';
let connection;
export const configured=()=>Boolean(FIREBASE_CONFIG.apiKey&&FIREBASE_CONFIG.projectId&&FIREBASE_CONFIG.authDomain);
export async function connect(){
 if(!configured())throw Error('Firebase not connected. Follow README.md to configure the shared test board.');
 if(!connection)connection=(async()=>{
 const base='https://www.gstatic.com/firebasejs/'+FIREBASE_VERSION+'/firebase-';
 const [app,auth,db]=await Promise.all([import(base+'app.js'),import(base+'auth.js'),import(base+'firestore.js')]);
 const instance=app.initializeApp(FIREBASE_CONFIG);
 const authentication=auth.getAuth(instance),firestore=db.getFirestore(instance);
 // Fail closed for admin persistence, without blocking public Firestore reads.
 try{await auth.setPersistence(authentication,auth.browserSessionPersistence)}catch{await auth.setPersistence(authentication,auth.inMemoryPersistence)}
 return {auth,db,authentication,firestore,collection:db.collection(firestore,'tests')};
 })().catch(e=>{connection=null;throw e});
 return connection;
}
export const isAdmin=user=>Boolean(ADMIN_UID&&user?.uid===ADMIN_UID);
export async function watchTests(callback,onError){
 try{const c=await connect();return c.db.onSnapshot(c.collection,{includeMetadataChanges:true},snap=>callback(snap.docs.map(d=>({...d.data(),id:d.id})),snap.metadata.fromCache),onError)}catch(e){onError(e);return ()=>{}}
}
export async function watchAuth(callback,onError){try{const c=await connect();return c.auth.onAuthStateChanged(c.authentication,callback,onError)}catch(e){onError(e)}}
export async function signIn(email,password){
 const c=await connect();const {user}=await c.auth.signInWithEmailAndPassword(c.authentication,email,password);
 if(!isAdmin(user)){await c.auth.signOut(c.authentication);throw Error('This account is not the authorized class admin.')}
}
// Google login uses Firebase's verified account identity; only ADMIN_UID receives write access.
export async function signInGoogle(){
 const c=await connect(),provider=new c.auth.GoogleAuthProvider();
 provider.setCustomParameters({prompt:'select_account'});
 try{
   const {user}=await c.auth.signInWithPopup(c.authentication,provider);
   if(!isAdmin(user)){await c.auth.signOut(c.authentication);throw Error('This Google account is not linked to the class admin. Sign in with email/password and use Link Google account first.')}
 }catch(e){
   if(e.code==='auth/account-exists-with-different-credential')throw Error('Sign in with email/password first, then use Link Google account.');
   if(e.code==='auth/unauthorized-domain')throw Error('This website domain must be added to Firebase Authentication → Settings → Authorized domains.');
   throw e;
 }
}
export async function linkGoogleAdmin(){
 const c=await connect(),user=c.authentication.currentUser;
 if(!isAdmin(user))throw Error('Sign in as the class admin first.');
 if(user.providerData.some(p=>p.providerId==='google.com'))return;
 const provider=new c.auth.GoogleAuthProvider();
 provider.setCustomParameters({prompt:'select_account',login_hint:user.email||''});
 try{await c.auth.linkWithPopup(user,provider);await user.reload()}
 catch(e){
   if(e.code==='auth/provider-already-linked')return;
   if(e.code==='auth/credential-already-in-use')throw Error('That Google account is already linked to a different Firebase user. Keep your original admin account and contact the project owner.');
   if(e.code==='auth/unauthorized-domain')throw Error('Add this website domain under Firebase Authentication → Settings → Authorized domains.');
   throw e;
 }
}
export async function signOut(){const c=await connect();await c.auth.signOut(c.authentication)}
export async function writeTest(id,data){
 const c=await connect();if(!isAdmin(c.authentication.currentUser))throw Error('Admin sign-in required.');
 if(id)await c.db.setDoc(c.db.doc(c.collection,id),data);else await c.db.addDoc(c.collection,data);
}
export async function deleteTest(id){const c=await connect();if(!isAdmin(c.authentication.currentUser))throw Error('Admin sign-in required.');await c.db.deleteDoc(c.db.doc(c.collection,id))}
