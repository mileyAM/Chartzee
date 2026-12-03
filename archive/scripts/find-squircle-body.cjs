const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's measure the squircle shape itself vs its drop shadow
  // The squircle border/body has distinct colors (navy/blue: r: 0..40, g: 20..80, b: 60..200)
  // Drop shadow is a faint alpha blur of the background (r: 180..245, g: 190..248, b: 210..255)
  const squircleBody = await page.evaluate(() => {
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

    // Body pixels: where color is definitely part of the icon (not the soft shadow on the white card)
    // The squircle background is dark midnight navy or blue
    let minX = 1000, maxX = 0, minY = 1000, maxY = 0;
    for (let y = 45; y <= 215; y++) {
      for (let x = 70; x <= 250; x++) {
        const [r, g, b] = get(x, y);
        // If it's the squircle body (dark navy or vibrant color or bright lime):
        // Bright lime: r > 180, g > 200, b < 100
        // Squircle body dark: r < 140 && g < 140 && b < 180
        // Vibrant blue/cyan: (b - r > 40) && b < 240
        const isBody = (r < 130 && g < 130 && b < 190) ||
                       (r > 160 && g > 180 && b < 100) ||
                       (b > 180 && b - r > 50 && r < 150);
        if (isBody) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    return {
      minX, maxX, minY, maxY,
      width: maxX - minX + 1,
      height: maxY - minY + 1,
      centerX: (minX + maxX) / 2,
      centerY: (minY + maxY) / 2
    };
  });

  console.log('Squircle body dimensions (excluding outer drop shadow):', squircleBody);

  await browser.close();
})();
