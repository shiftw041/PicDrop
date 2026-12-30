// Add an XMP exif:UserComment without decoding the compressed image. If a file
// already has a competing comment, leave it intact and report the skipped note.
const utf8=new TextEncoder();
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const starts=(b,i,s)=>i+s.length<=b.length&&[...s].every((c,k)=>b[i+k]===c.charCodeAt(0));
function join(...parts){
  const result=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let i=0;
  for(const part of parts){result.set(part,i);i+=part.length}
  return result;
}
function packet(text){
  const safe=text.replace(/\r\n?/g,'\n').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  return utf8.encode('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">'
    +'<rdf:Description rdf:about="" xmlns:exif="http://ns.adobe.com/exif/1.0/">'
    +'<exif:UserComment><rdf:Alt><rdf:li xml:lang="x-default">'+safe+'</rdf:li></rdf:Alt></exif:UserComment>'
    +'</rdf:Description></rdf:RDF></x:xmpmeta>');
}

// Read only the primary TIFF directory and its Exif subdirectory. Never
// rewrite offsets, orientation, thumbnails, color profiles or existing text.
function clearExif(bytes){
  const data=starts(bytes,0,'Exif\0\0')?bytes.subarray(6):bytes;
  const le=starts(data,0,'II');
  if(!le&&!starts(data,0,'MM'))return false;
  const d=view(data);
  const u16=i=>d.getUint16(i,le),u32=i=>d.getUint32(i,le);
  if(u16(2)!==42)return false;
  function inspect(at,primary){
    if(at<8)return false;
    const count=u16(at);
    if(at+2+12*count+4>data.length)return false;
    for(let i=0;i<count;i++){
      const entry=at+2+i*12,tag=u16(entry);
      if([40092,37510,700].includes(tag))return false;
      if(tag===0x8769&&(!primary||!inspect(u32(entry+8),false)))return false;
    }
    return true;
  }
  return inspect(u32(4),true);
}

// Extend a conventional, writable UTF-8 packet without serializing unrelated
// fields. Preserve creator, rights, source and all original XML verbatim.
function mergeXmp(original,addition){
  if(!globalThis.DOMParser||original.length>1024*1024)return null;
  const decoder=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true});
  const text=decoder.decode(original);
  if(/<!DOCTYPE|<!ENTITY|HasExtendedXMP|UserComment|XPComment|<\?xpacket[^?]*end\s*=\s*["']r|<\?xml[^?]*encoding\s*=\s*["'](?!utf-8)/i.test(text))return null;
  const xml=new DOMParser().parseFromString(text,'application/xml');
  const roots=xml.getElementsByTagNameNS('http://www.w3.org/1999/02/22-rdf-syntax-ns#','RDF');
  if(xml.querySelector('parsererror')||roots.length!==1||roots[0].nodeName!=='rdf:RDF')return null;
  const closing='</rdf:RDF>',offset=text.indexOf(closing);
  if(offset<0||offset!==text.lastIndexOf(closing))return null;
  const added=decoder.decode(addition);
  const block=added.slice(added.indexOf('<rdf:Description'),added.indexOf(closing));
  const merged=text.slice(0,offset)+block+text.slice(offset);
  const check=new DOMParser().parseFromString(merged,'application/xml');
  if(check.querySelector('parsererror')||check.getElementsByTagNameNS('http://ns.adobe.com/exif/1.0/','UserComment').length!==1)return null;
  return utf8.encode(merged);
}

function jpeg(b,xmp){
  if(!starts(b,0,'\xff\xd8')||!starts(b,b.length-2,'\xff\xd9'))return null;
  let at=2,insert=2,resume=0;
  const token='http://ns.adobe.com/xap/1.0/\0';
  const d=view(b);
  while(at+4<=b.length){
    if(b[at++]!==255)return null;
    while(b[at]===255)at++;
    const marker=b[at++],len=d.getUint16(at),end=at+len;
    if(len<2||end>b.length)return null;
    if(marker===0xda){
      const name=utf8.encode(token);
      if(2+name.length+xmp.length>65535)return null;
      const head=new Uint8Array([255,225,0,0]);
      view(head).setUint16(2,2+name.length+xmp.length);
      return join(b.subarray(0,insert),head,name,xmp,b.subarray(resume||insert));
    }
    if(marker===0xe1){
      const section=b.subarray(at+2,end);
      if(starts(section,0,token)){
        if(resume)return null;
        xmp=mergeXmp(section.subarray(token.length),xmp);
        if(!xmp)return null;
        insert=at-2;resume=end;
      }else if(!starts(section,0,'Exif\0\0')||!clearExif(section))return null;
    }
    if(marker===0xeb||(marker===0xe2&&starts(b,at+2,'MPF\0')))return null;
    if(!resume&&(marker===0xe0||marker===0xe1))insert=end;
    at=end;
  }
  return null;
}

// PNG CRC covers the type and data of the new iTXt chunk only.
function crc32(bytes){
  let crc=0xffffffff;
  for(const byte of bytes){
    crc^=byte;
    for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);
  }
  return (crc^0xffffffff)>>>0;
}
function png(b,xmp){
  const d=view(b);
  if(!starts(b,0,'\x89PNG\r\n\x1a\n')||d.getUint32(8)!==13||!starts(b,12,'IHDR'))return null;
  let pixels=false,insert=33,resume=0;
  const token='XML:com.adobe.xmp\0\0\0\0\0';
  for(let at=8;at+12<=b.length;){
    const size=d.getUint32(at),start=at+8,end=start+size;
    if(end+4>b.length)return null;
    const type=String.fromCharCode(...b.subarray(at+4,start));
    if(type==='caBX')return null;
    if(type==='eXIf'&&!clearExif(b.subarray(start,end)))return null;
    if(['iTXt','tEXt','zTXt'].includes(type)){
      if(starts(b,start,'Comment\0'))return null;
      if(starts(b,start,'XML:com.adobe.xmp\0')){
        if(resume||type!=='iTXt'||!starts(b,start,token)||crc32(b.subarray(at+4,end))!==d.getUint32(end))return null;
        xmp=mergeXmp(b.subarray(start+token.length,end),xmp);
        if(!xmp)return null;
        insert=at;resume=end+4;
      }
    }
    if(type==='IDAT')pixels=true;
    if(type==='IEND'&&pixels&&size===0&&end+4===b.length){
      const chunk=join(utf8.encode('iTXt'+token),xmp);
      const length=new Uint8Array(4),crc=new Uint8Array(4);
      view(length).setUint32(0,chunk.length-4);
      view(crc).setUint32(0,crc32(chunk));
      return join(b.subarray(0,insert),length,chunk,crc,b.subarray(resume||insert));
    }
    at=end+4;
  }
  return null;
}

// For a simple WebP, derive the VP8X canvas from the existing VP8 or VP8L
// frame. Extended files keep their ICC, alpha, animation and EXIF chunks.
function webp(b,xmp){
  const d=view(b);
  if(!starts(b,0,'RIFF')||!starts(b,8,'WEBP')||d.getUint32(4,true)!==b.length-8)return null;
  const extended=starts(b,12,'VP8X');
  let at=12,pixels=false,insert=b.length,resume=b.length;
  while(at+8<=b.length){
    const size=d.getUint32(at+4,true),end=at+8+size;
    if(end>b.length)return null;
    const type=String.fromCharCode(...b.subarray(at,at+4));
    if(type==='C2PA')return null;
    if(type==='XMP '){
      if(!extended||!(b[20]&4)||insert!==b.length)return null;
      xmp=mergeXmp(b.subarray(at+8,end),xmp);
      if(!xmp)return null;
      insert=at;resume=end+(size&1);
    }
    if(type==='VP8X'&&(at!==12||size!==10))return null;
    if(type==='EXIF'&&!clearExif(b.subarray(at+8,end)))return null;
    if(['VP8 ','VP8L','ANMF'].includes(type))pixels=true;
    at=end+(size&1);
    if(!extended&&at!==b.length)return null;
  }
  if(!pixels||at!==b.length||(extended&&(b[20]&4)&&insert===b.length))return null;
  const extra=new Uint8Array(extended?0:18);
  if(!extended){
    let w,h,alpha=false;
    if(starts(b,12,'VP8 ')&&starts(b,23,'\x9d\x01\x2a')){
      w=d.getUint16(26,true)&0x3fff;h=d.getUint16(28,true)&0x3fff;
    }else if(starts(b,12,'VP8L')&&b[20]===0x2f){
      const bits=d.getUint32(21,true);
      if(bits>>>29)return null;
      w=(bits&0x3fff)+1;h=((bits>>>14)&0x3fff)+1;alpha=!!(bits&0x10000000);
    }
    if(!w||!h)return null;
    extra.set(utf8.encode('VP8X'));
    extra[4]=10;extra[8]=alpha?16:0;
    view(extra).setUint16(12,w-1,true);view(extra).setUint16(15,h-1,true);
  }
  const header=new Uint8Array(8);
  header.set(utf8.encode('XMP '));view(header).setUint32(4,xmp.length,true);
  const out=join(b.subarray(0,12),extra,b.subarray(12,insert),header,xmp,new Uint8Array(xmp.length&1),b.subarray(resume));
  out[20]|=4;
  view(out).setUint32(4,out.length-8,true);
  return out;
}

export function embedComment(bytes,ext,note){
  if(!note||note.length>500||/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff\ud800-\udfff]/u.test(note))return null;
  try{
    const handler={jpg:jpeg,png,webp}[ext];
    return handler?handler(bytes,packet(note)):null;
  }catch{
    // Out-of-bounds reads on malformed input must never cause a partial write.
    return null;
  }
}
