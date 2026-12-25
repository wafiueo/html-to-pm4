const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');

(async () => {
  const htmlFile = process.env.HTML_FILE;
  const durationSec = Number(process.env.DURATION || 10);
  const width = Number(process.env.WIDTH || 1080);
  const height = Number(process.env.HEIGHT || 1920);

  if (!htmlFile) {
    throw new Error('Nama file HTML belum diisi.');
  }

  const htmlPath = path.resolve(htmlFile);
  if (!fs.existsSync(htmlPath)) {
    throw new Error(`File tidak ditemukan: ${htmlFile}. Cek ejaan & huruf besar/kecil.`);
  }

  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error('Durasi harus berupa angka lebih dari 0.');
  }
  if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
    throw new Error('Lebar dan tinggi harus berupa angka lebih dari 0.');
  }

  fs.mkdirSync('tmp_video', { recursive: true });
  fs.mkdirSync('output', { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width, height },
    recordVideo: {
      dir: 'tmp_video',
      size: { width, height },
    },
  });

  const page = await context.newPage();
  const video = page.video();

  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: 'load' });
  await page.waitForTimeout(durationSec * 1000);

  await context.close();
  const webmPath = await video.path();
  await browser.close();

  const outName = path.basename(htmlFile, path.extname(htmlFile)) + '.mp4';
  const outPath = path.join('output', outName);

  execFileSync('ffmpeg', [
    '-y',
    '-i', webmPath,
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
    '-r', '30',
    '-movflags', '+faststart',
    outPath,
  ], { stdio: 'inherit' });

  console.log(`Selesai: ${outPath}`);
})();
