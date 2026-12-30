import {PINYINS,UNIHANS,EXCEPTIONS} from './pinyin-data.js';
import {nextIndex} from './library.js';

// Translate common folder names locally. For personal names or uncommon
// terms, use romanization instead of sending folder names to a translation API.
const words={
  下载:'Downloads',图兜:'PicDrop',灵感:'Inspiration',创意:'Creative',设计:'Design',壁纸:'Wallpapers',摄影:'Photography',
  收藏夹:'Favorites',收藏:'Favorites',相册:'Album',相片:'Photos',照片:'Photos',图片:'Pictures',素材:'Assets',
  头像:'Avatars',插画:'Illustration',插图:'Illustration',绘画:'Painting',绘图:'Drawing',艺术:'Art',海报:'Poster',
  平面:'Graphic',排版:'Layout',配色:'Colors',色彩:'Color',字体:'Type',字形:'Glyphs',图形:'Graphics',
  图标:'Icons',界面:'UI',网页:'Web',网站:'Web',产品:'Product',品牌:'Brand',包装:'Packaging',建筑:'Architecture',
  参考:'Reference',资料:'Resources',精选:'Picks',自定义:'Custom',临时:'Temp',默认:'Default',新建文件夹:'NewFolder',
  城市:'City',旅行:'Travel',旅游:'Travel',风景:'Landscape',风光:'Scenery',自然:'Nature',人像:'Portraits',人物:'People',
  植物:'Plants',动物:'Animals',宠物:'Pets',海边:'Coast',海岸:'Coast',海洋:'Ocean',大海:'Sea',天空:'Sky',日落:'Sunset',
  美食:'Food',咖啡:'Coffee',生活:'Life',日常:'Daily',穿搭:'Outfits',时尚:'Fashion',家居:'Home',室内:'Interior',
  工作:'Work',学习:'Study',项目:'Projects',笔记:'Notes',截图:'Screenshots',手绘:'Sketches',绘本:'Books',
  表情包:'Stickers',动漫:'Anime',游戏:'Games',电影:'Movies',音乐:'Music',汽车:'Cars',运动:'Sports',
  小红书:'XHS',微博:'Weibo',抖音:'Douyin',手机:'Phone',电脑:'Desktop',桌面:'Desktop',背景:'Backgrounds'
};
const tokens=Object.keys(words).sort((a,b)=>b.length-a.length);
const collator=new Intl.Collator('zh-Hans-CN-u-co-pinyin');
function spell(c){
  let lo=0,hi=UNIHANS.length;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(collator.compare(UNIHANS[mid],c)<=0)lo=mid+1;
    else hi=mid;
  }
  const syllable=EXCEPTIONS[c]||PINYINS[lo-1]||'';
  return syllable.slice(0,1)+syllable.slice(1).toLowerCase();
}
export function folderPrefix(target,category=''){
  const name=category||(target.type==='directory'?target.name:target.path.split('/').at(-1))||'Downloads';
  if(name.toLowerCase()==='picdrop')return 'PicDrop';
  const text=name.normalize('NFKD').replace(/\p{M}/gu,'');
  let prefix='';
  for(let i=0;i<text.length;){
    const word=tokens.find(k=>text.startsWith(k,i));
    if(word){prefix+=words[word];i+=word.length;continue}
    const c=text[i++];
    if(/[\u4e00-\u9fff]/u.test(c))prefix+=spell(c);
    else if(/[a-z0-9]/i.test(c))prefix+=c;
    else if(prefix&&!prefix.endsWith('-'))prefix+='-';
  }
  return prefix.replace(/[^a-z0-9-]/gi,'').slice(0,48).replace(/-+$/,'')||'PicDrop';
}
export function timestamp(date){
  const pad=n=>String(n).padStart(2,'0');
  return date.getFullYear()+[date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes(),date.getSeconds()].map(pad).join('');
}
export function formatName(ext,mode,stem,prefix,time,index){
  if(mode==='original'&&stem)return stem+'.'+ext;
  if(mode==='date')return time.replace(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)$/,'$1-$2-$3_$4-$5-$6')+'.'+ext;
  return prefix+'_'+time+'_'+String(index).padStart(3,'0')+'.'+ext;
}
export async function imageName({target,category,naming},ext,stem,reserve=true){
  const time=timestamp(new Date());
  const serial=naming==='auto'||(naming==='original'&&!stem);
  const index=serial?await nextIndex(target,category,time.slice(0,8),reserve):1;
  return formatName(ext,naming,stem,folderPrefix(target,category),time,index);
}
