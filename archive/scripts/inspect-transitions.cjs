const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const analysis = await page.evaluate(() => {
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

    // Inspect straight portions of the edges:
    // Left edge (x = 79..85, y = 120..135):
    const leftEdge = [];
    for (let x = 78; x <= 85; x++) {
      leftEdge.push({ x, rgb: get(x, 126) });
    }

    // Right edge (x = 230..237, y = 126):
    const rightEdge = [];
    for (let x = 230; x <= 237; x++) {
      rightEdge.push({ x, rgb: get(x, 126) });
    }

    // Top edge (y = 50..56, x = 157):
    const topEdge = [];
    for (let y = 50; y <= 56; y++) {
      topEdge.push({ y, rgb: get(157, y) });
    }

    // Bottom edge (y = 197..204, x = 157):
    const bottomEdge = [];
    for (let y = 197; y <= 204; y++) {
      bottomEdge.push({ y, rgb: get(157, y) });
    }

    return { leftEdge, rightEdge, topEdge, bottomEdge };
  });

  console.log('Left edge at y=126:', analysis.leftEdge);
  console.log('Right edge at y=126:', analysis.rightEdge);
  console.log('Top edge at x=157:', analysis.topEdge);
  console.log('Bottom edge at x=157:', analysis.bottomEdge);

  await browser.close();
})();
