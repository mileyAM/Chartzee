const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const targets = [
    { name: 'cluster1_sec01', x: 50, y: 30, w: 220, h: 220 },
    { name: 'cluster2_dark', x: 340, y: 35, w: 100, h: 100 },
    { name: 'cluster3_light', x: 460, y: 35, w: 100, h: 100 },
    { name: 'cluster4_mid', x: 480, y: 180, w: 160, h: 140 },
    { name: 'cluster5_topright', x: 880, y: 0, w: 144, h: 140 }
  ];

  await page.evaluate((tgts) => {
    const img = document.querySelector('img');
    for (const t of tgts) {
      const c = document.createElement('canvas');
      c.width = t.w;
      c.height = t.h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, t.x, t.y, t.w, t.h, 0, 0, t.w, t.h);
      window[t.name] = c.toDataURL('image/png');
    }
  }, targets);

  for (const t of targets) {
    const dataUrl = await page.evaluate((n) => window[n], t.name);
    const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(`public/crop_${t.name}.png`, Buffer.from(b64, 'base64'));
    console.log(`Saved public/crop_${t.name}.png`);
  }

  await browser.close();
})();
