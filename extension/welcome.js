const $=id=>document.getElementById(id);
async function render(){
  const cfg=await Shelf.read(),t=key=>PicText.t(key,cfg.lang);
  document.documentElement.lang=PicText.language(cfg.lang);
  document.documentElement.dataset.theme=cfg.theme;
  $('practice').textContent=t('练习模式');
  $('practice').title=t('练习不会保存文件');
  $('headline').textContent=t('拖进图兜，松手即存');
  $('guide').textContent=cfg.drag?t(cfg.panel==='none'?'拖动图片后松手即可保存。':cfg.quick?'按住鼠标左键拖动，继续按住可选位置或暂存。':'拖到目标位置松手，Esc 取消。')
    :t(cfg.right&&cfg.panel!=='none'?'试着在图片上点右键。':'收图手势已关闭');
  $('hint').textContent=t(cfg.drag&&cfg.panel!=='none'&&!cfg.classify&&!cfg.notes?'可在偏好设置中开启分类和备注':cfg.right&&cfg.panel!=='none'?'按住 Shift 可用原菜单，Esc 取消':'练习不会保存文件');
  $('dest').textContent=Shelf.rootLabel(cfg.target,cfg.lang);
  $('settings').textContent=t('偏好设置');
  $('finish').textContent=t('开始使用');
  $('refresh').textContent=t('已打开的网页需刷新一次');
  document.body.removeAttribute('data-loading');
}
$('settings').onclick=()=>chrome.runtime.openOptionsPage();
$('finish').onclick=()=>window.close();
chrome.storage.onChanged.addListener(render);render();
