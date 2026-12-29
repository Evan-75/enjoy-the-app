function save(){localStorage.setItem('bandrom-data',JSON.stringify(data));if(remoteReady)scheduleRemoteSave();scheduleSpotifySync()}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function song(id){return data.songs.find(s=>s.id===id)}
function toast(msg){const root=document.getElementById('toastRoot');root.innerHTML=`<div class="toast">${esc(msg)}</div>`;setTimeout(()=>root.innerHTML='',1900)}
function setPage(p){page=p;document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.page===p));render()}
function render(){updateSpotifyHomeStatus();if(page==='home')home();if(page==='songs')songsPage();if(page==='setlists')setlistsPage();if(page==='events')eventsPage();if(page==='song')songDetailPage()}
function formatDateNO(iso){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');return m?m[3]+'.'+m[2]+'.'+m[1]:(iso||'')}
function openModal(title,body,actions=''){const headerHeight=document.querySelector('.app-header')?.getBoundingClientRect().height||0;document.documentElement.style.setProperty('--app-header-height',`${headerHeight}px`);document.getElementById('modalRoot').innerHTML=`<div class="modal-wrap"><section class="modal"><div class="modal-top"><div>${title}</div></div>${body}${actions}</section></div>`}
function confirmAppDelete(title,message,label='Slett'){
  return new Promise(resolve=>{
    const dialog=document.createElement('dialog');
    dialog.className='delete-confirm';
    dialog.setAttribute('aria-labelledby','deleteConfirmTitle');
    dialog.setAttribute('aria-describedby','deleteConfirmMessage');
    dialog.innerHTML='<form method="dialog"><h2 id="deleteConfirmTitle"></h2><p id="deleteConfirmMessage"></p><div class="modal-actions"><button class="button ghost" value="cancel" autofocus>Avbryt</button><button class="delete-button" value="delete"></button></div></form>';
    dialog.querySelector('h2').textContent=title;
    dialog.querySelector('p').textContent=message;
    dialog.querySelector('[value="delete"]').textContent=label;
    dialog.addEventListener('close',()=>{const confirmed=dialog.returnValue==='delete';dialog.remove();resolve(confirmed)},{once:true});
    document.body.append(dialog);dialog.showModal();
  });
}
function closeModal(){document.getElementById('modalRoot').innerHTML=''}
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function nextMondayISO(){const d=new Date();d.setHours(12,0,0,0);let days=(8-d.getDay())%7;if(days===0)days=7;d.setDate(d.getDate()+days);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function formatGigName(iso){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');if(!m)return '';const d=new Date(Number(m[1]),Number(m[2])-1,Number(m[3]),12);const label=new Intl.DateTimeFormat('nb-NO',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);return label.charAt(0).toLocaleUpperCase('nb-NO')+label.slice(1)}
function homeSpotifyLink(gig,position){const id=gig?.spotifyPlaylist?.id;if(!/^[A-Za-z0-9]{22}$/.test(id||''))return '';return `<a class="home-spotify-link home-spotify-${position}" href="https://open.spotify.com/playlist/${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer" aria-label="Åpne spillelisten i Spotify">Spotify <svg aria-hidden="true" viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h7v7M13 3 6 10"/><path d="M11 12v1H3V5h2"/></svg></a>`}
function home(){header('Enjoy The App','');const today=todayISO(),dated=data.events.filter(e=>e.date&&e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)),next=dated[0]||data.events.find(e=>!e.date),practice=next?.practiceSongIds||data.setlists.find(l=>l.event===next?.text)?.songIds||[],dateLabel=next?.date?new Intl.DateTimeFormat('no-NO',{day:'numeric',month:'long',year:'numeric'}).format(new Date(next.date+'T12:00:00')):'';document.getElementById('main').innerHTML=`<div class="grid"><section class="card wide home-hero"><div class="home-heading"><div class="event-big" style="margin:3px 0 12px">${esc(next?.text||'Ingen kommende Gig')}</div>${dateLabel?`<div class="home-date">${esc(dateLabel)}${next?.time?` · kl. ${esc(next.time)}`:''}</div>`:''}${homeSpotifyLink(next,'mobile')}</div><div class="detail-section" style="margin-top:0;padding-top:0">${practice.length?practice.map((id,i)=>song(id)?`<div class="setlist-row song-link" onclick="songDetail('${id}')"><span class="num">${String(i+1).padStart(2,'0')}</span><div><div class="songname">${esc(song(id).title)}</div><div class="songartist">${esc(song(id).artist)}</div></div><span class="rowmeta">${esc(song(id).key_band||song(id).key_original||'—')} · ${song(id).bpm||'—'} BPM</span></div>`:'').join(''):'<div class="empty">Ingen låter lagt til ennå.</div>'}</div>${homeSpotifyLink(next,'desktop')}</section></div>`}
