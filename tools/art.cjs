// Rebuild the extension's original icon and practice illustration with sharp.
const sharp=require('sharp');
const fs=require('node:fs');
const path=require('node:path');
const out=path.join(__dirname,'../extension/icons');
fs.mkdirSync(out,{recursive:true});
const tile=fs.readFileSync(path.join(__dirname,'picdrop.svg'));
const art=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 360" width="900" height="360">
 <defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#8ac9ff"/><stop offset="1" stop-color="#fff3cf"/></linearGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#479ef8"/><stop offset="1" stop-color="#1e5ebd"/></linearGradient>
 </defs>
 <rect width="900" height="220" fill="url(#sky)"/><circle cx="225" cy="100" r="59" fill="#fe875d"/>
 <path fill="#fff1db" d="M0 107l89-9 65-23 49 8 25 17 197 7zm470-46 136-6 39-25 45 8 21 17 190 6z"/>
 <path fill="#6e9ed2" d="M0 139l65 14 81 38 71 20h-217zm236 73 105-28 66 5 72-38 46 8 120 53z"/>
 <path fill="url(#sea)" d="M0 207h900v153H0z"/>
 <path fill="none" stroke="#fbe9b0" stroke-width="3" d="M196 215h55m-82 7h60m-10 11h48m-89 10h77m-24 11h20m-89 17h49m-49 35h52m32-21h27m125-44h94m-73 41h40m88 25h150m-296 12h36"/>
 <path fill="#203e79" d="M441 260l67-41 92-33 82-36 85 2 133-60v268H754l-40-35-65 2-46-66-57-14z"/>
 <path fill="#467bb7" d="M448 253l58-42 109-39 58-30 76 4 151-66v45l-182 61-88 11z"/>
 <path fill="#efcd77" d="M491 224l93-59 86-34 78 11-64 14-60 8z"/>
 <path fill="#fff7df" d="M641 153l11-92h25l11 92z"/><path fill="#f56043" d="M648 91h32l3 21h-38zm-6-52 22-18 22 18z"/>
 <path fill="#194449" d="M642 57h44v6h-44zm10-18h25v20h-25zm12 84h8v19h-8z"/>
 <path fill="#ffdd83" d="M657 43h5v11h-5zm9 0h5v11h-5z"/>
 <path fill="#fffce6" d="M335 283v-89l-51 89z"/><path fill="#f95f40" d="M341 211l37 72h-37z"/>
 <path fill="#152e59" d="M282 288h104l-17 14h-73zM0 316l138 27 31 17H0z"/>
 <path fill="none" stroke="#264f52" stroke-width="3" d="M359 81l12 6 14-12m53 39 10 7 14-11m20-26 9 4 13-9"/>
 <path fill="#29517e" d="M27 316l31-93 35 100h-21l28 24H8l32-31zm752-182 33-76 21 62zm57-15 35-93 24 69z"/>
 </svg>`;
(async()=>{
 for(const n of [16,32,48,128])await sharp(tile).resize(n).png().toFile(path.join(out,n+'.png'));
 await sharp(Buffer.from(art)).png().toFile(path.join(out,'practice.png'));
})();
