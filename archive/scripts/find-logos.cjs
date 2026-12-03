const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's render the full board on canvas and find all squircle icons!
  const icons = await page.evaluate(() => {
    const img = document.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 682;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const d = ctx.getImageData(0, 0, 1024, 682).data;

    function getRGB(x, y) {
      const i = (y * 1024 + x) * 4;
      return [d[i], d[i+1], d[i+2]];
    }

    // Let's sample along horizontal lines in Section 01 and Section 02
    // Lime dot is very unique: high green, high red (lime: r ~ 200..230, g ~ 240..255, b < 70)
    const limePixels = [];
    for (let y = 0; y < 682; y++) {
      for (let x = 0; x < 1024; x++) {
        const [r, g, b] = getRGB(x, y);
        if (r > 180 && g > 220 && b < 80) {
          limePixels.push({ x, y, r, g, b });
        }
      }
    }

    return {
      limePixelCount: limePixels.length,
      // Cluster the lime pixels to find where every logo icon is on the entire board!
      samples: limePixels.filter((_, idx) => idx % 20 === 0)
    };
  });

  console.log('Lime dot clusters:', icons);

  await browser.close();
})();
