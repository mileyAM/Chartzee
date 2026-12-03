const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's crop out several regions of brand-board.jpg to see what they contain
  const regions = [
    { name: 'sec01_primary', x: 20, y: 30, w: 280, h: 320 },
    { name: 'sec02_icons', x: 300, y: 30, w: 260, h: 220 },
    { name: 'bottom_dark', x: 20, y: 370, w: 320, h: 280 },
    { name: 'palette_area', x: 340, y: 370, w: 660, h: 280 },
    { name: 'top_right', x: 570, y: 30, w: 430, h: 320 }
  ];

  await page.evaluate((regs) => {
    const img = document.querySelector('img');
    for (const r of regs) {
      const c = document.createElement('canvas');
      c.width = r.w;
      c.height = r.h;
      const ctx = c.getContext('2d');
      ctx.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
      window[r.name] = c.toDataURL('image/png');
    }
  }, regions);

  for (const r of regions) {
    const dataUrl = await page.evaluate((n) => window[n], r.name);
    const b64 = dataUrl.replace(/^data:image\/png;base64,/, '');
    fs.writeFileSync(`public/board_${r.name}.png`, Buffer.from(b64, 'base64'));
    console.log(`Saved public/board_${r.name}.png`);
  }

  await browser.close();
})();
