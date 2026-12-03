const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const corners = await page.evaluate(() => {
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

    // Top-left: between x=81..120, y=53..90
    // Find where the straight top edge starts curving down (where y=53 has content)
    let tlStart = -1, trEnd = -1;
    for (let x = 81; x <= 234; x++) {
      const p = get(x, 54);
      // inside if lum < 0.8
      const lum = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
      if (lum < 0.8) {
        if (tlStart === -1) tlStart = x;
        trEnd = x;
      }
    }

    // Measure on straight vertical left edge: where does it start curving in?
    let tlY = -1, blY = -1;
    for (let y = 53; y <= 201; y++) {
      const p = get(82, y);
      const lum = (0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]) / 255;
      if (lum < 0.8) {
        if (tlY === -1) tlY = y;
        blY = y;
      }
    }

    return { tlStart, trEnd, tlY, blY };
  });

  console.log('Corner transition points:', corners);
  console.log('Top-left corner spans: from x=81 to', corners.tlStart, '-> rx ~', corners.tlStart - 81);
  console.log('Top-left corner spans: from y=53 to', corners.tlY, '-> ry ~', corners.tlY - 53);

  await browser.close();
})();
