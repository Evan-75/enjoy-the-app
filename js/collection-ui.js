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
