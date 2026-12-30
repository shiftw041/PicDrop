const {test}=require('node:test');
const assert=require('node:assert/strict');
const sharp=require('sharp');
const {embedComment}=require('../extension/metadata.js');
const sample=()=>sharp({create:{width:157,height:89,channels:3,background:'#257fff'}});
const raw=b=>sharp(b).raw().toBuffer();

for(const [name,ext,create] of [
  ['JPEG','jpg',()=>sample().jpeg()],
  ['JPEG with EXIF','jpg',()=>sample().withMetadata({orientation:6}).jpeg()],
  ['PNG','png',()=>sample().png()],
  ['WebP lossy','webp',()=>sample().webp()],
  ['WebP lossless','webp',()=>sample().ensureAlpha(.36).webp({lossless:true})],
  ['WebP extended','webp',()=>sample().ensureAlpha(.42).webp()]
]){
  test(name+' 备注保留像素、方向和其他元数据，已有 XMP 时回退',async()=>{
    const b=await create().toBuffer(),before=Buffer.from(b);
    const output=embedComment(b,ext,'海岸 <日落> & 旅行🌊\n第二行');
    assert.ok(output);
    assert.deepEqual(b,before);
    const [meta,original]=await Promise.all([sharp(output).metadata(),sharp(b).metadata()]);
    assert.deepEqual([meta.width,meta.height,meta.orientation],[157,89,original.orientation]);
    assert.deepEqual(meta.exif,original.exif);
    assert.deepEqual(meta.icc,original.icc);
    assert.ok(meta.xmp.toString().includes('海岸 &lt;日落&gt; &amp; 旅行🌊\n第二行'));
    assert.deepEqual(await raw(output),await raw(b));
    assert.equal(embedComment(output,ext,'other'),null);
  });
}
test('无备注、字节不足、损坏数据和不支持的格式不改写',async()=>{
  for(const ext of ['jpg','png','webp','gif','avif','bmp']){
    const data=await sample().png().toBuffer();
    assert.equal(embedComment(data,ext,''),null);
    assert.equal(embedComment(data,ext,'\u0001'),null);
    assert.equal(embedComment(data.subarray(0,21),ext,'备注'),null);
    assert.equal(embedComment(data,ext,'a'.repeat(501)),null);
    if(ext!=='png')assert.equal(embedComment(data,ext,'备注'),null);
  }
});
