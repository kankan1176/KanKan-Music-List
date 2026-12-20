(() => {
 'use strict';
 const el=id=>document.getElementById(id);
 // Generated instrument illustrations; each SVG frames one instrument from the shared sheet.
 const instruments={
  '🎤':['ボーカル','25 235 185 250'],
  '🎸':['ギター','250 170 160 355'],
  '🎸ベース':['ベース','470 170 155 355'],
  '🎹':['鍵盤','665 295 260 145'],
  '🥁':['ドラム','930 225 325 275'],
  '🎺':['管楽器','1265 300 285 130'],
  '🎻':['弦楽器','1585 195 210 325'],
  '🎵':['その他','1810 255 230 220']
 };
 function parts(){
  el('detailPersonalControls')?.querySelectorAll('.detail-part-icons button').forEach(button=>{
   const value=instruments[button.dataset.part||button.textContent.trim()];if(!value)return;
   const [label,viewBox]=value;
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.classList.add('sl-instrument-illustration');
   svg.setAttribute('viewBox',viewBox);svg.setAttribute('aria-hidden','true');
   const image=document.createElementNS(svg.namespaceURI,'image');
   image.setAttribute('href','assets/instrument-silhouettes.webp?v=20261109-1');
   image.setAttribute('width','2048');image.setAttribute('height','683');
   const defs=document.createElementNS(svg.namespaceURI,'defs'),clip=document.createElementNS(svg.namespaceURI,'clipPath'),rect=document.createElementNS(svg.namespaceURI,'rect');
   const clipId='sl-instrument-'+Object.keys(instruments).indexOf(button.dataset.part||button.textContent.trim());
   clip.id=clipId;clip.setAttribute('clipPathUnits','userSpaceOnUse');
   viewBox.split(' ').forEach((v,i)=>rect.setAttribute(['x','y','width','height'][i],v));
   clip.append(rect);defs.append(clip);image.setAttribute('clip-path','url(#'+clipId+')');svg.append(defs,image);
   const caption=document.createElement('span');caption.className='sl-part-caption';caption.textContent=label;
   button.replaceChildren(svg,caption);
  });
 }
 let memberPage=0;
 function memberPages(){
  const rows=[...el('detailRoomMembers').children],size=innerHeight<500?2:4,pages=Math.max(1,Math.ceil(rows.length/size));
  memberPage=Math.min(memberPage,pages-1);
  rows.forEach((row,i)=>{row.hidden=i<memberPage*size||i>=(memberPage+1)*size;row.title=row.textContent});
  el('detailMemberPage').textContent=(memberPage+1)+' / '+pages;
  el('detailMemberPrev').disabled=memberPage===0;el('detailMemberNext').disabled=memberPage===pages-1;
  el('detailMemberPages').hidden=pages===1;
 }
 const subpages=[];
 function addPages(paneId,groups,before){
  const nav=document.createElement('nav');nav.className='sl-detail-subpages';nav.setAttribute('aria-label','表示ページ');
  const previous=document.createElement('button'),next=document.createElement('button'),label=document.createElement('span');
  previous.type=next.type='button';previous.textContent='←';next.textContent='→';
  previous.setAttribute('aria-label','前のページ');next.setAttribute('aria-label','次のページ');
  nav.append(previous,label,next);el(paneId).insertBefore(nav,before||null);
  const state={nav,groups,index:0,previous,next,label};subpages.push(state);
  previous.onclick=()=>{state.index--;fitPages()};next.onclick=()=>{state.index++;fitPages()};
 }
 function fitPages(){
  const compact=innerHeight<=700;
  for(const state of subpages){
   const groups=state.groups.filter(group=>group.some(id=>el(id).style.display!=='none'&&!el(id).dataset.originallyHidden));
   state.index=Math.max(0,Math.min(state.index,groups.length-1));
   for(const group of state.groups)for(const id of group){
    const node=el(id);
    if(node.dataset.pageHidden){node.hidden=false;delete node.dataset.pageHidden;}
   }
   state.nav.hidden=!compact||groups.length<2;
   if(compact)for(const [i,group]of groups.entries())for(const id of group)if(i!==state.index&&!el(id).dataset.originallyHidden&&el(id).style.display!=='none'){el(id).hidden=true;el(id).dataset.pageHidden='true';}
   state.label.textContent=(state.index+1)+' / '+groups.length;
   state.previous.disabled=state.index===0;state.next.disabled=state.index>=groups.length-1;
  }
 }
 function tab(value){
  fitPages();
  const selected=['play','members'].includes(value)?value:'info';el('songDetailsModal').dataset.detailTab=selected;
  for(const [key,id]of [['info','detailInfoTab'],['play','detailPlayTab'],['members','detailMembersTab']]){
   const button=el(id);button.setAttribute('aria-selected',String(key===selected));button.tabIndex=key===selected?0:-1;
  }
 }
 function render(song,loggedIn){
  for(const state of subpages)for(const group of state.groups)for(const id of group){
   const node=el(id);if(node.dataset.pageHidden){node.hidden=false;delete node.dataset.pageHidden;}
  }
  const year=String(song.release_year||'').trim();el('detailYear').textContent=year?year+'年':'';el('detailYearBadge').hidden=!year;
  el('detailTieup').textContent=[song['タイアップ情報'],song.anime_year?'作品公開：'+song.anime_year+'年':''].filter(Boolean).join('\n');el('detailTieupSection').hidden=!el('detailTieup').textContent.trim();
  el('detailGenre6').textContent=window.SLSongGenres?.value(song,'genre6')||'';
  const seen=new Set();for(let i=1;i<=6;i++){const node=el('detailGenre'+i),value=node.textContent.trim();node.hidden=!value||value==='-'||seen.has(value);if(!node.hidden)seen.add(value);}
  el('detailGenreSection').hidden=!seen.size;
  for(const tag of el('detailGenreSection').querySelectorAll('.sl-detail-tags>span'))tag.title=tag.textContent;
  el('detailLoginNote').hidden=loggedIn;el('detailNoScore').hidden=el('detailKeyArea').style.display!=='none';
  for(const id of ['detailTitle','detailArtist','detailLyricist','detailComposer','detailArranger','detailTieup'])el(id).title=el(id).textContent;
  el('detailMembersTab').hidden=el('detailRoomShared').style.display==='none';
  for(const state of subpages){
   state.index=0;
   for(const group of state.groups)for(const id of group){
    const node=el(id);
    if(node.hidden)node.dataset.originallyHidden='true';else delete node.dataset.originallyHidden;
   }
  }
  memberPage=0;memberPages();
  parts();tab('info');el('songDetailsModal').querySelector('.modal').scrollTop=0;
 }
 el('songDetailsModal').querySelector('.sl-detail-credits').id='detailCredits';
 addPages('detailInfoPane',[['detailCredits'],['detailGenreSection'],['detailTieupSection']],el('detailInfoPane').querySelector('.sl-detail-actions'));
 addPages('detailPlayPane',[['detailKeyArea','detailNoScore'],['detailPersonalEdit','detailLoginNote']]);
 window.addEventListener('resize',()=>{fitPages();memberPages()});
 window.SLDetailView={render,parts,tab};
 el('detailMemberPrev').onclick=()=>{memberPage--;memberPages()};
 el('detailMemberNext').onclick=()=>{memberPage++;memberPages()};
 document.addEventListener('keydown',event=>{
  if(!event.target.closest('#songDetailsModal [role=tab]')||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
  event.preventDefault();
  const buttons=[el('detailInfoTab'),el('detailPlayTab'),el('detailMembersTab')].filter(b=>!b.hidden&&b.getClientRects().length);
  const current=buttons.indexOf(document.activeElement);
  const next=event.key==='Home'?0:event.key==='End'?buttons.length-1:(current+(event.key==='ArrowLeft'?-1:1)+buttons.length)%buttons.length;
  buttons[next].click();buttons[next].focus();
 });
})();
