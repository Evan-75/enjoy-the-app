const ENJOY_SPOTIFY_CLIENT='9d8164b55839449ab6df76d9a9431c2a', ENJOY_SPOTIFY_REDIRECT='https://evan-75.github.io/enjoy-the-app/';
const spotifyStatuses=new Map(),spotifyFailures=new Map(),spotifyTrackCache=new Map();
let spotifyTimer,spotifyRunning=false,spotifyQueued=false,spotifyRefreshPromise=null;
const spotifyRetryCounts=new Map();
function spotifyRecord(type,id){return data[type]?.find(r=>r.id===id)}

function spotifyIds(type,r){return type==='events'?eventSongIds(r):(r.songIds||[])}

function spotifySignature(type,r){return JSON.stringify([type==='events'?r.text:r.name,spotifyIds(type,r).map(id=>{const s=song(id);return [id,s?.title,s?.artist,s?.spotify_url]})])}

function spotifyToken(){try{return JSON.parse(localStorage.getItem('enjoy-spotify-token')||'null')}catch{return null}}

function spotifyConnected(){return !!spotifyToken()?.refresh_token}

function updateSpotifyHomeStatus(){const el=document.getElementById('spotifyHomeStatus');if(!el)return;el.hidden=page!=='home';el.querySelector('button').textContent=spotifyConnected()?'Spotify tilkoblet':'Koble til Spotify'}

function spotifyPlaylistName(type,r){return ((type==='events'?'Enjoy the Gig - ':'Enjoy the Setlist - ')+(type==='events'?r.text:r.name||'')).slice(0,100)}

function spotifyRecordControls(type,r){const p=r.spotifyPlaylist,st=spotifyStatuses.get(type+':'+r.id),ok=st==='Synkronisert med Spotify.',busy=st==='Synkroniserer …';return `<div class="spotify-controls" aria-label="Spotify">${p?.id?`<a class="button tiny spotify-open" href="https://open.spotify.com/playlist/${encodeURIComponent(p.id)}" target="_blank" rel="noopener noreferrer">Spotify ↗</a>`:''}${!p?.id||(!ok&&!busy&&st)?`<button class="button tiny" onclick="requestSpotifySync('${type}','${esc(r.id)}')">${p?.id?'Prøv igjen':'Opprett Spotify-spilleliste'}</button>`:''}${st?`<small class="${ok||busy?'spotify-ok':'spotify-message'}" role="status">${esc(ok?'✓ Synkronisert':st)}</small>`:''}</div>`}

function openSpotifyConnection(){openModal('Spotify',`<h2>Spotify-tilkobling</h2><p>Logg inn med Spotify for å opprette og oppdatere offentlige spillelister for Gigs og setlister. Spillelistene blir synlige for andre med lenken.</p><p>Automatisk synkronisering skjer når appen er åpen i nettleseren som er koblet til Spotify.</p>`,`<div class="modal-actions"><button class="button ghost" onclick="closeModal()">Avbryt</button>${spotifyConnected()?`<button class="button" onclick="disconnectSpotify()">Koble fra denne enheten</button>`:`<button class="button primary" onclick="connectSpotify()">Logg inn med Spotify</button>`}</div>`)}

function spotifyB64(bytes){return btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}

async function connectSpotify(){try{const verifier=spotifyB64(crypto.getRandomValues(new Uint8Array(64))),state=spotifyB64(crypto.getRandomValues(new Uint8Array(24)));const challenge=spotifyB64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));sessionStorage.setItem('enjoy-spotify-pkce',JSON.stringify({verifier,state}));const q=new URLSearchParams({client_id:ENJOY_SPOTIFY_CLIENT, response_type:'code',redirect_uri:ENJOY_SPOTIFY_REDIRECT,scope:'playlist-modify-public',state,code_challenge_method:'S256',code_challenge:challenge});location.assign('https://accounts.spotify.com/authorize?'+q)}catch(e){toast('Kunne ikke starte Spotify-innlogging')}}

async function spotifyTokenRequest(params){const res=await fetch('https://accounts.spotify.com/api/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({...params,client_id:ENJOY_SPOTIFY_CLIENT})});if(!res.ok)throw new Error('Spotify-innloggingen mislyktes. Koble til på nytt.');const t=await res.json(),old=spotifyToken();const token={...t,refresh_token:t.refresh_token||old?.refresh_token,expires_at:Date.now()+t.expires_in*1000};localStorage.setItem('enjoy-spotify-token',JSON.stringify(token));return token}

async function spotifyAccess(){const t=spotifyToken();if(!t?.refresh_token)throw new Error('Koble til Spotify først.');if(t.expires_at>Date.now()+60000)return t.access_token;if(!spotifyRefreshPromise)spotifyRefreshPromise=spotifyTokenRequest({grant_type:'refresh_token',refresh_token:t.refresh_token}).finally(()=>spotifyRefreshPromise=null);try{return (await spotifyRefreshPromise).access_token}catch(e){localStorage.removeItem('enjoy-spotify-token');throw e}}

async function spotifyApi(path,method='GET',body){const token=await spotifyAccess();let res;try{res=await fetch('https://api.spotify.com/v1'+path,{method,headers:{Authorization:'Bearer '+token,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})})}catch(e){e.retryable=true;throw e}const raw=await res.text();if(!res.ok){const e=new Error(res.status===429?'Spotify begrenser forespørsler. Prøver igjen senere.':res.status===403?'Spotify avviste tilgangen. Sjekk brukertilgang i Spotify Developer Dashboard.':`Spotify svarte med feil ${res.status}.`);e.retryable=res.status===429||res.status>=500;e.retryAfterMs=Math.max(0,Number(res.headers.get('Retry-After'))||0)*1000;throw e}if(!raw.trim())return null;try{return JSON.parse(raw)}catch{throw new Error('Spotify svarte med et uventet format.')}}

function spotifyNorm(v){return String(v||'').normalize('NFKD').replace(/[\u0300-\u036f'’‘`]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()}

function spotifyArtistNorm(v){return spotifyNorm(String(v||'').replace(/&/g,' and '))}

function spotifyArtistNames(v){const full=String(v||'').trim();return [...new Set([full,...full.split(/\s+(?:&|feat\.?|ft\.?|featuring|with|vs\.?)\s+|,\s*/i)].map(spotifyArtistNorm).filter(Boolean))]}

function spotifyTitle(v){return spotifyNorm(String(v||'').replace(/\s*[\[(](?:feat\.?|ft\.?|featuring)\s+[^\])]+[\])]/gi,''))}

function spotifyLinkInfo(value){const raw=String(value||'').trim(),uri=raw.match(/^spotify:track:([A-Za-z0-9]{22})$/);if(uri)return {uri:'spotify:track:'+uri[1]};try{const u=new URL(raw);if(u.hostname.toLowerCase()!=='open.spotify.com'||u.protocol!=='https:')return {};const parts=u.pathname.split('/').filter(Boolean);if(/^intl-/.test(parts[0]||''))parts.shift();if(parts[0]==='track'&&/^[A-Za-z0-9]{22}$/.test(parts[1]||''))return {uri:'spotify:track:'+parts[1]};if(parts[0]==='search'&&parts[1])return {query:decodeURIComponent(parts.slice(1).join('/')).trim()};return {}}catch{return {}}}

function spotifyTitleOverlap(a,b){const x=new Set(spotifyTitle(a).split(' ').filter(Boolean)),y=new Set(spotifyTitle(b).split(' ').filter(Boolean));if(!x.size||!y.size)return 0;return [...x].filter(w=>y.has(w)).length/Math.max(x.size,y.size)}

function spotifyMatch(items,s,fromLink=false){const names=spotifyArtistNames(s.artist),title=spotifyTitle(s.title);if(!names.length||!title)return null;const candidates=(items||[]).filter(t=>t?.uri&&(t.artists||[]).some(a=>names.includes(spotifyArtistNorm(a.name)))&&(spotifyTitle(t.name)===title||(fromLink&&spotifyTitleOverlap(t.name,s.title)>=0.6)));return candidates.find(t=>(t.artists||[]).some(a=>spotifyArtistNorm(a.name)===names[0]))||candidates[0]||null}

async function spotifyTrack(s){if(!s)throw new Error('En låt mangler i biblioteket.');const link=spotifyLinkInfo(s.spotify_url);if(link.uri)return link.uri;const key=JSON.stringify([s.title,s.artist,s.spotify_url]);if(spotifyTrackCache.has(key))return spotifyTrackCache.get(key);const queries=link.query?[link.query]:[`${s.title} ${s.artist||''}`];for(const q of [...new Set(queries)]){const result=await spotifyApi('/search?'+new URLSearchParams({type:'track',q,limit:'10'}));const match=spotifyMatch(result?.tracks?.items,s,q===link.query);if(match){spotifyTrackCache.set(key,match.uri);return match.uri}}throw new Error(`Kunne ikke finne ${s.title} fra Spotify-lenken. Lim inn en direkte låtlenke i låtbiblioteket for å velge versjon.`)}

function scheduleSpotifyRetry(k,sig,error){if(!error?.retryable)return;const n=spotifyRetryCounts.get(k)||0;if(n>=4)return;spotifyRetryCounts.set(k,n+1);setTimeout(()=>{if(spotifyFailures.get(k)===sig){spotifyFailures.delete(k);scheduleSpotifySync()}},Math.max(Math.min(60000,5000*2**n),error.retryAfterMs||0))}

function scheduleSpotifySync(){if(!spotifyConnected())return;if(spotifyRunning){spotifyQueued=true;return}clearTimeout(spotifyTimer);spotifyTimer=setTimeout(runSpotifySync,1200)}

function spotifyRefreshView(){updateSpotifyHomeStatus();if(['home','events','setlists'].includes(page)&&!document.getElementById('modalRoot').innerHTML.trim())render()}

async function syncSpotifyRecord(type,id){let r=spotifyRecord(type,id);if(!r||!r.spotifyEnabled)return;const sig=spotifySignature(type,r),k=type+':'+id,name=spotifyPlaylistName(type,r);if(spotifyFailures.get(k)===sig)return;if(r.spotifyPlaylist?.signature===sig&&r.spotifyPlaylist?.name===name)return;const ids=spotifyIds(type,r);if(!ids.length&&!r.spotifyPlaylist?.id){spotifyStatuses.set(k,'Legg til låter først.');return}try{spotifyStatuses.set(k,'Synkroniserer …');let p=r.spotifyPlaylist;if(p?.id&&p.signature===sig){await spotifyApi('/playlists/'+encodeURIComponent(p.id),'PUT',{name});r=spotifyRecord(type,id);if(r?.spotifyPlaylist?.id===p.id){r.spotifyPlaylist.name=name;save()}spotifyStatuses.set(k,'Synkronisert med Spotify.');return}const uris=[];for(const sid of ids)uris.push(await spotifyTrack(song(sid)));r=spotifyRecord(type,id);if(!r||spotifySignature(type,r)!==sig)return;p=r.spotifyPlaylist;if(!p?.id){const created=await spotifyApi('/me/playlists','POST',{name,public:true,description:'Opprettet fra Enjoy The App'});r=spotifyRecord(type,id);if(!r)return;if(!created?.id)throw new Error('Spotify returnerte ingen spilleliste-ID.');p={id:created.id};r.spotifyPlaylist=p;save()}await spotifyApi('/playlists/'+encodeURIComponent(p.id),'PUT',{name});await spotifyApi('/playlists/'+encodeURIComponent(p.id)+'/items','PUT',{uris:uris.slice(0,100)});for(let i=100;i<uris.length;i+=100)await spotifyApi('/playlists/'+encodeURIComponent(p.id)+'/items','POST',{uris:uris.slice(i,i+100)});r=spotifyRecord(type,id);if(r&&r.spotifyPlaylist?.id===p.id){r.spotifyPlaylist.signature=sig;r.spotifyPlaylist.name=name;save()}spotifyStatuses.set(k,'Synkronisert med Spotify.');spotifyFailures.delete(k);spotifyRetryCounts.delete(k)}catch(e){spotifyFailures.set(k,sig);spotifyStatuses.set(k,e.message||'Spotify-synkronisering mislyktes.');scheduleSpotifyRetry(k,sig,e)}}

async function runSpotifySync(){if(!spotifyConnected())return;if(spotifyRunning){spotifyQueued=true;return}spotifyRunning=true;spotifyQueued=false;try{for(const type of ['events','setlists'])for(const r of [...data[type]])if(r.spotifyEnabled)await syncSpotifyRecord(type,r.id)}finally{spotifyRunning=false;spotifyRefreshView();if(spotifyQueued){spotifyQueued=false;scheduleSpotifySync()}}}

function requestSpotifySync(type,id){if(!spotifyConnected()){openSpotifyConnection();return}const r=spotifyRecord(type,id);if(!r)return;r.spotifyEnabled=true;delete r.spotifyPlaylist?.signature;spotifyFailures.delete(type+':'+id);save();scheduleSpotifySync();toast('Spotify-synkronisering startet')}

function disconnectSpotify(){localStorage.removeItem('enjoy-spotify-token');clearTimeout(spotifyTimer);spotifyTrackCache.clear();closeModal();spotifyRefreshView();toast('Spotify koblet fra denne enheten')}

async function initializeSpotify(){const url=new URL(location.href),code=url.searchParams.get('code'),error=url.searchParams.get('error'),state=url.searchParams.get('state');if(code||error){let pkce;try{pkce=JSON.parse(sessionStorage.getItem('enjoy-spotify-pkce')||'null')}catch{}sessionStorage.removeItem('enjoy-spotify-pkce');for(const k of ['code','error','state','error_description'])url.searchParams.delete(k);history.replaceState(null,'',url.pathname+url.search+url.hash);try{if(error||!pkce||state!==pkce.state)throw new Error('Spotify-innlogging avbrutt eller ugyldig.');await spotifyTokenRequest({grant_type:'authorization_code',code,redirect_uri:ENJOY_SPOTIFY_REDIRECT,code_verifier:pkce.verifier});toast('Spotify er tilkoblet');spotifyRefreshView()}catch(e){toast(e.message)}}scheduleSpotifySync()}
