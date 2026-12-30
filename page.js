'use strict';
const $=id=>document.getElementById(id);
const all=selector=>[...document.querySelectorAll(selector)];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');

function setupMovie(movie){
  const video=movie.querySelector('video');
  const fallback=movie.querySelector('img');
  const still=video.poster,animation='media/'+movie.dataset.mode+'.webp';
  let visible=false;
  function sync(){
    const moving=visible&&!document.hidden&&!reduced.matches;
    if(!moving)video.pause();
    if(video.error||reduced.matches){
      fallback.src=moving?animation:still;
      fallback.hidden=false;
      return;
    }
    fallback.hidden=true;
    if(moving)video.play().catch(error=>{
      if(error.name==='AbortError'||!visible||document.hidden||reduced.matches)return;
      fallback.src=animation;
      fallback.hidden=false;
    });
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting&&entry.intersectionRatio>=.35;
    sync();
  },{threshold:[0,.35]});
  observer.observe(movie);
  document.addEventListener('visibilitychange',sync);
  reduced.addEventListener('change',sync);
  video.addEventListener('error',sync);
}
all('.movie').forEach(setupMovie);
all('[data-shot]').forEach(btn=>btn.onclick=()=>{
  all('[data-shot]').forEach(item=>item.setAttribute('aria-pressed',String(item===btn)));
  $('shot').src='media/'+btn.dataset.shot+'.png';
  $('shot').alt=btn.querySelector('strong').textContent;
  $('preview').classList.toggle('night',btn.dataset.shot==='dark');
  if(!reduced.matches)$('shot').animate([{opacity:.45,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:160});
});
for(const entry of all('[data-release]')){
  const url=window.PicDropReleases?.[entry.dataset.release];
  if(!url)continue;
  try{
    const link=new URL(url);
    if(link.protocol!=='https:')continue;
    entry.href=link.href;entry.target='_blank';entry.rel='noopener noreferrer';
    entry.removeAttribute('aria-disabled');entry.classList.add('available');
    entry.querySelector('small').textContent='前往安装 ↗';
  }catch{}
}
all('.addresses button').forEach(btn=>btn.onclick=async()=>{
  const code=btn.querySelector('code');
  try{
    await navigator.clipboard.writeText(code.textContent);
    $('copyResult').textContent='已复制';
  }catch{
    const r=document.createRange();r.selectNodeContents(code);
    const sel=getSelection();sel.removeAllRanges();sel.addRange(r);
    $('copyResult').textContent='已选中，请手动复制';
  }
});
$('credits').onclick=()=>$('sources').showModal();
$('sources').querySelectorAll('a').forEach(a=>{a.target='_blank';a.rel='noopener noreferrer'});
