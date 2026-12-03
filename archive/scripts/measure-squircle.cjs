const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const squircleMap = await page.evaluate(() => {
    const img = document.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 682;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, 1024, 682).data;

    function get(x, y) {
      const idx = (y * 1024 + x) * 4;
      return [d[idx], d[idx+1], d[idx+2]];
    }

    // Let's analyze the background color around Section 01:
    // Background is not pure white, it's a very pale tint:
    // Let's sample corners around the icon:
    // (60, 40), (250, 40), (60, 215), (250, 215)
    const bgSamples = [
      get(60, 40), get(70, 40), get(245, 40), get(255, 40),
      get(60, 130), get(250, 130),
      get(60, 214), get(70, 214), get(245, 214), get(255, 214)
    ];

    // For every row from y=50 to 215, find the first and last pixel that belongs to the squircle
    // The squircle body is blue / cyan / purple / lime gradient, with a soft shadow.
    // The background is pale blue-gray (r > 230, g > 240, b > 250).
    const rowBounds = [];
    for (let y = 50; y <= 214; y++) {
      let firstX = -1, lastX = -1;
      for (let x = 75; x <= 245; x++) {
        const [r, g, b] = get(x, y);
        // Background condition: high red, high green, high blue with pale tint
        // Let's check distance from local bg or if it is colored/dark
        const isNotBg = (r < 230) || (g < 240) || (b < 245) || (Math.abs(r - b) > 15);
        if (isNotBg) {
          if (firstX === -1) firstX = x;
          lastX = x;
        }
      }
      rowBounds.push({ y, firstX, lastX, span: lastX >= 0 ? lastX - firstX + 1 : 0 });
    }

    return { bgSamples, rowBounds };
  });

  console.log('Background samples around Section 01:');
  console.dir(squircleMap.bgSamples);

  console.log('Row bounds (every 10 rows):');
  for (let i = 0; i < squircleMap.rowBounds.length; i += 10) {
    console.log(squircleMap.rowBounds[i]);
  }
  console.log('Top rows:');
  console.log(squircleMap.rowBounds.slice(0, 6));
  console.log('Bottom rows:');
  console.log(squircleMap.rowBounds.slice(-8));

  await browser.close();
})();
