const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's test radius = 33, 34, 35, 36 to see which matches y=190.5, x=223.5 exactly
  const result = await page.evaluate(() => {
    function sdfRoundedBox(px, py, w, h, r) {
      const qx = Math.abs(px) - (w - r);
      const qy = Math.abs(py) - (h - r);
      const outerX = Math.max(qx, 0);
      const outerY = Math.max(qy, 0);
      const innerX = Math.min(Math.max(qx, qy), 0);
      return Math.hypot(outerX, outerY) + innerX - r;
    }

    const halfW = 75.5;
    const halfH = 73.25;

    // Corner point is x = 223.5 - 157.25 = 66.25
    // y = 190.5 - 126.75 = 63.75
    const px = 66.25;
    const py = 63.75;

    const radii = [30, 32, 34, 35, 36, 37, 38];
    return radii.map(r => ({ r, dist: sdfRoundedBox(px, py, halfW, halfH, r) }));
  });

  console.log('Distances at edge point for different radii:');
  console.log(result);

  await browser.close();
})();
