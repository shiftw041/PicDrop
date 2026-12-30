// PicDrop userscript build. Keep the readable implementation in one file without remote code.
const fs = require('node:fs');
const path = require('node:path');
const base = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(base, file), 'utf8').replace(/\r\n/g, '\n').trim();
const ext = file => read('extension/' + file);
const version = JSON.parse(ext('manifest.json')).version;
const header = [
  '// ==UserScript==',
  '// @name         图兜 PicDrop',
  '// @name:en      PicDrop',
  '// @namespace    https://github.com/shiftw041/PicDrop',
  '// @version      ' + version,
  '// @author       shiftw041',
  '// @description  轻拖网页图片存到本地，继续按住可选择分类。支持右键收图、当前页面暂存、自动命名和图片备注。',
  '// @description:en Drag to save web images locally. Hold to organize, stage multiple images on this page, rename files or embed notes.',
  '// @license      MIT',
  '// @homepageURL  https://shiftw041.github.io/PicDrop/',
  '// @supportURL   https://github.com/shiftw041/PicDrop/issues',
  '// @icon         https://shiftw041.github.io/PicDrop/media/logo.png',
  '// @match        https://*/*',
  '// @match        http://*/*',
  '// @noframes',
  '// @run-at       document-idle',
  '// @sandbox      DOM',
  '// @grant        GM_getValue',
  '// @grant        GM_setValue',
  '// @grant        GM_addValueChangeListener',
  '// @grant        GM_registerMenuCommand',
  '// @grant        GM_download',
  '// @grant        GM_xmlhttpRequest',
  '// @grant        GM_info',
  '// @connect      *',
  '// ==/UserScript=='
].join('\n');

const sources = [
  header, '/*\n' + read('LICENSE') + '\n*/',
  '(function picDrop() {\n"use strict";\nif (window.top !== window.self) return;',
  'const chrome = createAdapter();\nconst shared = {navigator};',
  ext('i18n.js').replaceAll('globalThis.', 'shared.')
    .replaceAll('已暂存，点击工具栏图标查看','已暂存，在油猴菜单打开图兜')
    .replaceAll('暂存后从工具栏批量保存','本页暂存，从油猴菜单批量保存')
    .replace('Held. Open PicDrop to view','Held on this page. Open PicDrop in the userscript menu')
    .replace('Hold for batch saving from the toolbar','Hold on this page for batch saving'),
  ext('shared.js').replaceAll('globalThis.', 'shared.'),
  'const {Shelf, PicText} = shared;',
  ext('metadata.js').replace(/^export /gm, ''),
  ext('pinyin-data.js').replace(/\nexport \{[^}]+\}\s*$/, ''),
  ext('naming.js').replace(/^import .+;\n/gm, '').replace(/^export /gm, ''),
  read('userscript/adapter.js'),
  read('userscript/preferences.js'),
  ext('content.js'),
  '})();'
];
const output = sources.join('\n\n') + '\n';
if (/^import |^export /m.test(output)) throw Error('Unresolved module in build');
const target = path.join(base, 'site/picdrop.user.js');
if (process.argv.includes('--check')) {
  if (read('site/picdrop.user.js') !== output.trim()) throw Error('Run npm run userscript');
} else fs.writeFileSync(target, output);
