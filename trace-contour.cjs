const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's trace the boundary contour of the squircle in Section 01
  const contour = await page.evaluate(() => {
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

    // Measure for every y from 52 to 201: left boundary x and right boundary x
    // Where boundary is the transition from background to squircle body
    // Background is near white/pale blue (luminance > 0.85). Squircle border has lower luminance.
    function getLum(r, g, b) {
      return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    }

    const rows = [];
    for (let y = 52; y <= 201; y++) {
      // Find left edge: transition where luminance drops below 0.8
      let left = -1, right = -1;
      for (let x = 70; x <= 160; x++) {
        const [r, g, b] = get(x, y);
        if (getLum(r, g, b) < 0.82) {
          left = x;
          break;
        }
      }
      for (let x = 245; x >= 155; x--) {
        const [r, g, b] = get(x, y);
        if (getLum(r, g, b) < 0.82) {
          right = x;
          break;
        }
      }
      rows.push({ y, left, right, width: right - left + 1 });
    }

    return rows;
  });

  console.log('Sample contour rows:');
  console.log('Top rows:', contour.slice(0, 10));
  console.log('Middle rows:', contour.slice(65, 75));
  console.log('Bottom rows:', contour.slice(-10));

  await browser.close();
})();
