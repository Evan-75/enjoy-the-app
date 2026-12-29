(function(){
  const root=document.documentElement;
  if(!root.classList.contains('pwa-starting')){document.getElementById('app-splash')?.remove();return}
  const splash=document.getElementById('app-splash');
  const image=splash?.querySelector('img');
  const poster=document.querySelector('.app-header .poster-art');
  if(!splash||!image||!poster){root.classList.remove('pwa-starting');splash?.remove();return}
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const reveal=async()=>{
    root.classList.remove('pwa-starting');
    splash.classList.add('reveal');
    await wait(reduced?30:500);
    splash.remove();
  };
  Promise.resolve(image.decode?.()).catch(()=>{}).then(async()=>{
    await wait(reduced?50:1800);
    if(!reduced){
      const from=image.getBoundingClientRect(),to=poster.getBoundingClientRect();
      const animation=image.animate([
        {position:'fixed',left:`${from.left}px`,top:`${from.top}px`,width:`${from.width}px`,height:`${from.height}px`,objectFit:'contain'},
        {position:'fixed',left:`${to.left}px`,top:`${to.top}px`,width:`${to.width}px`,height:`${to.height}px`,objectFit:'contain'}
      ],{duration:850,easing:'cubic-bezier(.22,.75,.25,1)',fill:'forwards'});
      try{await animation.finished}catch{}
    }
    await reveal();
  });
})();
