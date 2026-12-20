'use strict';
const assert = require('node:assert/strict');
const {initializeApp,cert,deleteApp}=require('firebase-admin/app');
const {getDatabase}=require('firebase-admin/database');
async function main(){
 const account=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
 const app=initializeApp({credential:cert(account),databaseURL:'https://kankan-session-room-default-rtdb.asia-southeast1.firebasedatabase.app'});
 try{
  const db=getDatabase(app),id='dd061bac-33b1-43a0-b3ba-b3385c1854ec';
  const fields='title,artist,chordwiki,bpm,genre1,genre2,genre3,genre4,genre5,genre6,vocal_synths,release_year,anime_year,tieup,search,lyrics,composition,arrangement'.split(',');
  const song={...Object.fromEntries(fields.map(f=>[f,''])),id,title:'TRUE LOVE',artist:'藤井フミヤ',chordwiki:'https://ja.chordwiki.org/wiki/TRUE+LOVE',bpm:'102',genre1:'J-POP',genre:'J-POP',search:'TRUE LOVE,TRUELOVE,藤井フミヤ,佐橋佳幸,J-POP',lyrics:'藤井フミヤ',arrangement:'佐橋佳幸'};
  if(process.argv.includes('--verify')){
   const live=(await db.ref('songs/'+id).get()).val();
   for(const [key,value]of Object.entries(song))assert.equal(live?.[key],value,key);
   const revision=(await db.ref('masterMeta/revision').get()).val();
   for(const path of ['songSearchMeta','songGenreMeta'])assert.equal((await db.ref(path+'/sourceRevision').get()).val(),revision);
   console.log('Verified TRUE LOVE fields and current search/filter indexes');return;
  }
  const existing=(await db.ref('songs').orderByChild('title').equalTo('TRUE LOVE').get()).val()||{};
  assert(!Object.entries(existing).some(([key,v])=>key!==id&&v.artist===song.artist),'Song already exists under another ID');
  const result=await db.ref('songs/'+id).transaction(current=>{
   if(current){for(const [key,value]of Object.entries(song))assert.equal(current[key],value,key);return;}
   return {...song,_editRevision:1,updatedAt:Date.now()};
  },undefined,false);
  if(result.committed)await db.ref('masterMeta/revision').set(db.ref('masterMeta').push().key);
  console.log(result.committed?'Added TRUE LOVE':'TRUE LOVE already matches');
 }finally{await deleteApp(app);}
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
