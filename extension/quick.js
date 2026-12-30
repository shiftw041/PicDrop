// Static artwork and controls. Dynamic file and folder names use textContent.
const paths={
  back:'M20 12H4m7-7-7 7 7 7',
  right:'m9 6 6 6-6 6',
  down:'m6 9 6 6 6-6',
  help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2c-1.1.8-2 1.4-2 2.8m0 3h.01',
  settings:'m9.8 2-.6 2.4a8 8 0 0 0-2.2 1.3l-2.4-.6L2.4 9l1.8 1.7a8 8 0 0 0 0 2.6L2.4 15l2.2 3.9 2.4-.6a8 8 0 0 0 2.2 1.3l.6 2.4h4.4l.6-2.4a8 8 0 0 0 2.2-1.3l2.4.6 2.2-3.9-1.8-1.7a8 8 0 0 0 0-2.6L21.6 9l-2.2-3.9-2.4.6a8 8 0 0 0-2.2-1.3L14.2 2zM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
  folder:'M3 8h18v10.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5V5.7C3 4.8 3.7 4 4.5 4H10l3 4',
  drag:'m4 3 17 7-7 3-3 8zM15 15l5 5',
  quick:'M14 2 4 14h7l-1 8 10-12h-7z',
  mouse:'M5 9a7 7 0 1 1 14 0v6a7 7 0 0 1-14 0zM5 10h14m-7-8v8m3-4v1',
  display:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M2 9h20M6 6.5h.1',
  save:'M3 12v7q0 2 2 2h14q2 0 2-2v-7M3 14h5l2 3h4l2-3h5M12 2v10m-4-4 4 4 4-4',
  check:'m4 12 5 5L20 6',up:'M12 20V4m-6 6 6-6 6 6',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  edit:'m15 5 4 4M4 20l5-1L21 7a1.5 1.5 0 0 0 0-2l-2-2a1.5 1.5 0 0 0-2 0L5 15Z',
  off:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M6 6l12 12',
  list:'M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1',
  close:'M6 6l12 12M6 18 18 6'
};
export const icon=name=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[name]+'"/></svg>';
export function controls(t,full){
  const btn=(id,k,label)=>'<button type="button" class="ico" id="'+id+'" title="'+t(label)+'" aria-label="'+t(label)+'">'+icon(k)+'</button>';
  const row=(key,label,glyph='',extra='')=>`<div class="item" id="${key}Row">
    <label for="${key}">${glyph?icon(glyph):''}<span>${t(label)}</span></label>${extra}
    <input type="checkbox" role="switch" id="${key}"></div>`;
  const select=(key,label,items=[])=>`<div class="item" id="${key}Row"><label for="${key}">${t(label)}</label>
    <div class="select"><select id="${key}">${items.map(([id,text])=>'<option value="'+id+'">'+t(text)+'</option>').join('')}</select>${icon('down')}</div></div>`;
  const tiles=(key,label,items)=>`<div class="tiles" role="group" aria-label="${t(label)}">${items.map(([id,text])=>`
    <button type="button" class="choice" data-key="${key}" data-id="${id}" aria-pressed="false">
      <span class="art ${key} ${id}">${key==='theme'?'<i class="screen"><i></i><i></i><i></i></i>':
        id==='none'?icon('off'):'<i class="pane"><i></i></i>'}</span><span>${t(text)}</span>
    </button>`).join('')}</div>`;
  return `<header id="homeTop">
    <div class="brand"><img width="32" height="32" src="icons/48.png" alt=""><strong>图兜</strong> PicDrop</div>
    <div class="actions">${btn('help','help','使用教程')}${full?'':btn('preferences','settings','偏好设置')}</div>
  </header>
  ${full?'':'<header id="prefTop" hidden>'+btn('back','back','返回')+'<h1>'+t('偏好设置')+'</h1></header>'}
  <div class="columns"><div id="home">
    <section class="panel gestures">
    ${row('drag','拖动收图','drag')}
    ${row('quick','短拖快存','quick')}
    ${select('favorite','默认收藏夹')}
    ${row('right','右键收图','mouse')}
    </section>
    <section class="panel tray" id="tray" hidden>
      <div class="trayTitle"><strong>${t('图片暂存')} <small id="trayCount"></small></strong>
        <div class="select"><select id="trayCategory" aria-label="${t('暂存位置')}"></select>${icon('down')}</div>
      </div>
      <div id="strip"></div>
      <div class="traySave"><input id="batchNote" type="text" maxlength="500" autocomplete="off" placeholder="${t('统一备注（选填）')}" aria-label="${t('统一备注（选填）')}">
        <button id="saveTray" class="primary">${t('全部保存')}</button></div>
    </section>
    <section class="panel storage" id="storage">
      <button id="settings" type="button" class="fileLink" title="${t('管理存储路径')}" aria-label="${t('管理存储路径')}">
        ${icon('folder')}<span id="dest"></span>${icon(full?'edit':'right')}
      </button>
      ${full?`<div id="pathEdit" hidden>
        <form id="downloads" class="field"><span>${t('下载')} /</span><input id="path" autocomplete="off" maxlength="128" aria-label="${t('下载子目录')}"><button class="primary">${t('应用')}</button></form>
        <div class="row"><button id="pick" class="line">${t('选择文件夹')}…</button><button class="plain" id="reauth" hidden>${t('重新授权')}</button><small id="state"></small></div>
      </div>`:''}
    </section>
    ${full?`<section id="folders" class="panel" hidden><div class="folderHead">${icon('list')}<strong>${t('管理分类')}</strong><small id="amount"></small></div>
      <div id="list"></div>
      <form id="newFolder" class="field"><input id="folder" autocomplete="off" required maxlength="32" aria-label="${t('新分类')}" placeholder="${t('新分类名称')}"><button class="primary" aria-label="${t('添加')}">${icon('plus')}</button></form>
      <small>${t('仅影响今后的保存')}</small>
    </section>`:''}
  </div>
  <div id="prefs" ${full?'':'hidden'}>
    <h2>${icon('display')}${t('界面设置')}</h2>
    <section class="panel">
      ${tiles('theme','界面设置',[['light','浅色'],['dark','深色'],['system','跟随系统']])}
      ${select('lang','语言',[['auto','跟随浏览器'],['zh','简体中文'],['en','English']])}
    </section>
    <h2>${icon('save')}${t('收藏设置')}</h2>
    <section class="panel">
      ${tiles('panel','弹窗类型',[['float','弹窗式'],['dock','吸底式'],['none','禁用']])}
      <p id="noneHint" class="explain" hidden>${t('关闭弹窗后，拖动直存，右键使用原菜单')}</p>
      ${row('classify','分类收藏','',full?'':'<button hidden class="plain" id="manage">'+t('管理')+'</button>')}
      ${row('notes','保存时备注')}
      <p id="noteHint" class="explain" hidden>${t('备注随图片分享，快存跳过')}</p>
      ${select('naming','图片命名',[['original','原始文件名'],['auto','自动命名'],['date','日期时间']])}
      <small id="example"></small>
    </section>
    ${full?'':'<button class="fileLink bottom" id="location">'+icon('folder')+'<span>'+t('存储路径')+'</span><small id="where"></small>'+icon('right')+'</button>'}
  </div></div>`;
}
