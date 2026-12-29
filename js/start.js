document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>setPage(b.dataset.page));
render();
initializeSharedData();
void initializeSpotify();
