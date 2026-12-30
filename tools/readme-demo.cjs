// Bake the rounded frame into the animation so it works without CSS on GitHub.
const path = require('node:path');
const sharp = require('sharp');
const { createCanvas, ImageData } = require('@napi-rs/canvas');

async function render() {
  const source = sharp(path.join(__dirname, '../site/media/quick.webp'), { animated: true });
  const { width, pageHeight: height, pages, delay, loop } = await source.metadata();
  if (!height || pages < 2) throw new Error('Expected an animated WebP');
  const pixels = await source.ensureAlpha().raw().toBuffer();
  const bytes = width * height * 4;
  const inset = 9, radius = 26;
  const frame = createCanvas(width + inset * 2, height + inset * 2);
  const layer = createCanvas(width, height);
  const ctx = frame.getContext('2d');
  ctx.beginPath();
  ctx.roundRect(1, 1, frame.width - 2, frame.height - 2, radius);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#cbd7e5';
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(inset, inset, width, height, radius - inset);
  ctx.clip();

  const stride = frame.width * frame.height * 4;
  const output = Buffer.alloc(pages * stride);
  for (let i = 0; i < pages; i++) {
    const data = new Uint8ClampedArray(pixels.buffer, pixels.byteOffset + i * bytes, bytes);
    layer.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
    ctx.clearRect(inset, inset, width, height);
    ctx.drawImage(layer, inset, inset);
    output.set(ctx.getImageData(0, 0, frame.width, frame.height).data, i * stride);
  }
  const raw = {width: frame.width, height: frame.height * pages, pageHeight: frame.height, channels: 4};
  await sharp(output, {raw}).webp({quality: 85, alphaQuality: 100, minSize: true, delay, loop})
    .toFile(path.join(__dirname, '../docs/quick.webp'));
}
render().catch(error => { console.error(error); process.exitCode = 1 });
