const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  for (const name of ['crop_cluster1_sec01', 'crop_cluster2_dark', 'crop_cluster3_light', 'crop_cluster4_mid', 'crop_cluster5_topright']) {
    const b64 = fs.readFileSync(`public/${name}.png`).toString('base64');
    await page.setContent(`<img id="im" src="data:image/png;base64,${b64}"/>`);
    const details = await page.evaluate(() => {
      const im = document.getElementById('im');
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(im, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;

      // Find bounding box of non-background
      // Also get dominant colors
      let minX = c.width, maxX = 0, minY = c.height, maxY = 0;
      for (let y = 0; y < c.height; y++) {
        for (let x = 0; x < c.width; x++) {
          const i = (y * c.width + x) * 4;
          const r = d[i], g = d[i+1], b = d[i+2];
          // Check if not white/near white (r < 240 or g < 240 or b < 240)
          if (r < 235 || g < 235 || b < 235) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
      return { w: c.width, h: c.height, bbox: { minX, maxX, minY, maxY, width: maxX - minX + 1, height: maxY - minY + 1 } };
    });
    console.log(name, details);
  }

  await browser.close();
})();
