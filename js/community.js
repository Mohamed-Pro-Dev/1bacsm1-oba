import {connect,isAdmin} from './firebase.js';
import {esc,options,subject} from './core.js';
import {language} from './locale.js';

const t=(fr,en)=>language==='fr'?fr:en;
const types=()=>({note:t('Fiche de cours','Course note'),photo:t('Photo du tableau','Board photo'),question:t('Question','Question')});
export async function compress(file){
 if(!file || !file.size || file.size>20*1024*1024) throw Error(t('Choisissez une image de moins de 20 Mo.','Choose an image smaller than 20 MB.'));
 const image=await createImageBitmap(file);
 try {
  const scale=Math.min(1,2200/Math.max(image.width,image.height));
  const canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  for(const quality of [.85,.68,.50,.36]){
   const url=canvas.toDataURL('image/jpeg',quality);
   if(url.length<=800000)return url;
  }
  throw Error(t('Recadrez le tableau puis réessayez.','Crop the board and try again.'));
 }finally{image.close()}
}
