/* Per-song history and restoration through the audited edit service. */
(()=>{
 'use strict';
 const dialog=document.createElement('dialog');
 dialog.setAttribute('aria-labelledby','userSongHistoryTitle');
 dialog.style.cssText='box-sizing:border-box;overflow-wrap:anywhere;max-width:760px;width:90vw;max-height:85vh;overflow:auto;background:var(--bg-color,#fff);color:var(--text-color,#222);border:1px solid #888;border-radius:12px;padding:20px';
 dialog.innerHTML='<h2 id="userSongHistoryTitle">楽曲の編集履歴</h2><p role="status"></p><div class="history-records"></div><button type="button">閉じる</button>';
 document.body.append(dialog);
 const status=dialog.querySelector('p'),host=dialog.querySelector('.history-records');
 let generation=0,busy=false;
 const authorized=user=>auth.currentUser?.uid===user?.uid&&isGoogleSongEditor();
 dialog.querySelector('button').onclick=()=>dialog.close();
 dialog.addEventListener('close',()=>generation++);
 const button=document.createElement('button');button.type='button';button.textContent='編集履歴・過去の内容に戻す';
 document.querySelector('#songDetailsModal .sl-detail-actions').append(button);
 auth.onAuthStateChanged(user=>{button.disabled=!user||user.isAnonymous;if(dialog.open){generation++;dialog.close();}});
 button.disabled=!auth.currentUser||auth.currentUser.isAnonymous;
 button.onclick=async()=>{
  const user=auth.currentUser,songId=currentDetailSongId;
  if(!authorized(user)){alert('編集履歴の確認にはGoogleログインが必要です。');return;}
  const version=++generation;host.replaceChildren();status.textContent='履歴を読み込み中…';dialog.showModal();
  try{
   const snapshot=await db.ref('songEditLogs').orderByChild('songId').equalTo(songId).once('value');
   if(version!==generation||!authorized(user))return;
   const records=[];snapshot.forEach(s=>records.push({...s.val(),id:s.key}));
   records.sort((a,b)=>(b.revision||0)-(a.revision||0)||(b.editedAt||0)-(a.editedAt||0));
   status.textContent=records.length?records.length+'件の履歴。選択した更新後の内容へ戻せます。':'この曲の履歴はまだありません。';
   for(const record of records){
    const article=document.createElement('article');article.style.cssText='padding:12px 0;border-bottom:1px solid #8885';
    const heading=document.createElement('h3');heading.textContent=new Date(record.editedAt).toLocaleString()+' ／ '+(record.editorName||'ユーザー');
    const list=document.createElement('ul');
    for(const [field,value]of Object.entries(record.changes||{})){
     const li=document.createElement('li');li.textContent=(SLSongEditService.labels[field]||field)+'：'+value.before+' → '+value.after;list.append(li);
    }
    const restore=document.createElement('button');restore.type='button';restore.textContent='この更新後の内容に戻す';
    restore.onclick=async()=>{
     if(busy||!authorized(user))return;
     if(!confirm('この更新後の楽曲情報に戻しますか？復元操作も履歴に記録されます。'))return;
     busy=true;restore.disabled=true;
     try{
      const current=(await db.ref('songs/'+songId).once('value')).val();
      if(!current)throw Error('楽曲が見つかりません。');
      const latest=records[0];
      if(current._lastEditId!==latest.id)throw Error('新しい更新があります。履歴を開き直してください。');
      let expected=Number(current._editRevision);
      const target={...current};
      for(const newer of records){
       if(Number(newer.revision)!==expected--)throw Error('履歴が連続していないため復元できません。');
       if(newer.id===record.id)break;
       for(const [field,value]of Object.entries(newer.changes||{}))target[field]=value.before;
      }
      const fields=SLSongChange.fields;
      const before=Object.fromEntries(fields.map(key=>[key,String(key==='genre1'?current.genre1??current.genre??'':current[key]??'')]));
      const after=Object.fromEntries(fields.map(key=>[key,String(key==='genre1'?target.genre1??target.genre??'':target[key]??'')]));
      const changes=SLSongChange.changes(before,after);
      if(!Object.keys(changes).length)throw Error('現在と同じ内容です。');
      await SLSongEditService.save({database:db,songId,changes,actor:user,action:'undo',sourceLogId:record.id,isAuthorized:()=>authorized(user)});
      status.textContent='過去の内容へ戻し、履歴に記録しました。';
      // Reload the normal list entry point so details use the saved master.
      const saved=(await db.ref('songs/'+songId).once('value')).val();
      const local=allData.find(row=>row._id===songId);
      if(local&&saved){
       for(const [field,label]of Object.entries(REQUEST_EDIT_FIELDS))local[label]=saved[field]??'';
       Object.assign(local,saved);local._searchText=SLSongSearch.text(local);
      }
      renderTable();
     }catch(e){status.textContent=e.message;}finally{busy=false;restore.disabled=false;}
    };
    article.append(heading,list,restore);host.append(article);
   }
  }catch(e){if(version===generation)status.textContent='履歴を取得できません：'+e.message;}
 };
})();
