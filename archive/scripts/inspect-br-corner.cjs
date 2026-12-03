const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's inspect the bottom-right corner of the squircle body on the board
  const brCorner = await page.evaluate(() => {
    const img = document.querySelector('img');
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 682;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, 1024, 682).data;

    function get(x, y) {
      const idx = (y * 1024 + x) * 4;
      return [d[idx], d[idx+1], d[idx+2]];
    }

    // Bottom-right corner is around x = 210..235, y = 180..205
    // Let's print pixels along diagonal x = y + 25 (e.g. y=185 -> x=210, y=195 -> x=220)
    const diag = [];
    for (let y = 180; y <= 205; y++) {
      const x = Math.round(y * (152.5 / 147.5) + (157.25 - 126.75 * 152.5 / 147.5));
      diag.push({ y, x, rgb: get(x, y) });
    }
    return diag;
  });

  console.log('Bottom-right corner profile on original board:');
  console.dir(brCorner, { depth: null });

  await browser.close();
})();
