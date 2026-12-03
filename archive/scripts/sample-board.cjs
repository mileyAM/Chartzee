const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's inspect regions on brand-board.jpg
  // brand-board is 1024 x 682
  // Let's divide into a few slices or examine where colors and icons are.
  const info = await page.evaluate(() => {
    const img = document.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 682;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    // Let's find dark regions or colored regions in the board
    // Specifically looking for icons, logos, dark mode versions, etc.
    const id = ctx.getImageData(0, 0, 1024, 682);
    const d = id.data;

    function getPixel(x, y) {
      const idx = (y * 1024 + x) * 4;
      return [d[idx], d[idx + 1], d[idx + 2], d[idx + 3]];
    }

    return {
      sec01Sample: getPixel(161, 132), // inside Section 01 squircle icon
      sec02Sample1: getPixel(379, 122), // inside darkIcon
      sec02Sample2: getPixel(496, 122), // inside lightIcon
      bottomLeft: getPixel(100, 500),
      bottomMid: getPixel(500, 500),
      bottomRight: getPixel(900, 500),
      topRight: getPixel(800, 100)
    };
  });

  console.log('Brand board sample pixels:', info);

  await browser.close();
})();
