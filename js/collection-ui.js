// Shared heading for expandable Gig and setlist cards.
function collectionCardHeader({expanded,action,id,title,subtitle,meta='',titleClass='songname'}){
  return `<div class="setlist-row event-row collection-card-toggle ${expanded?'expanded':''}" role="button" tabindex="0" aria-expanded="${expanded}" onclick="${action}('${id}')" onkeydown="collectionToggleKey(event)"><div class="collection-card-title"><div class="${titleClass}">${esc(title)}</div><div class="songartist">${subtitle}</div></div>${meta?`<div class="event-date">${meta}</div>`:''}</div>`;
}
function collectionToggleKey(event){
  if(event.key==='Enter'||event.key===' '){
    event.preventDefault();
    if(!event.repeat)event.currentTarget.click();
  }
}

function collectionSongRow(id,index,moveAction,recordId){
  const s=song(id);
  if(!s)return '';
  return `<div class="setlist-row event-song-row"><div class="collection-song-title" role="button" tabindex="0" onclick="songDetail('${id}')" onkeydown="collectionToggleKey(event)"><div class="songname">${esc(s.title)}</div><div class="songartist">${esc(s.artist)}${s.year?` · ${esc(s.year)}`:''}</div></div><span class="order-tools"><button class="reorder" title="Flytt opp" aria-label="Flytt opp" onclick="${moveAction}('${recordId}',${index},-1)">↑</button><button class="reorder" title="Flytt ned" aria-label="Flytt ned" onclick="${moveAction}('${recordId}',${index},1)">↓</button></span></div>`;
}
