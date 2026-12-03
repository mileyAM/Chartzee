const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  // Load primaryLogo.png and find where the icon squircle is inside it
  const pBuf = fs.readFileSync('public/primaryLogo.png');
  await page.setContent(`
    <canvas id="c" width="270" height="335"></canvas>
    <img id="im" src="data:image/png;base64,${pBuf.toString('base64')}"/>
  `);

  const pAnalysis = await page.evaluate(() => {
    const im = document.getElementById('im');
    const c = document.getElementById('c');
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0);
    const id = ctx.getImageData(0, 0, 270, 335);
    const d = id.data;

    // Check corners
    const c0 = [d[0], d[1], d[2], d[3]];
    console.log('c0:', c0);

    // Let's find rows and columns with content
    let minX = 270, maxX = 0, minY = 335, maxY = 0;
    for (let y = 0; y < 335; y++) {
      for (let x = 0; x < 270; x++) {
        const i = (y * 270 + x) * 4;
        const r = d[i], g = d[i+1], b = d[i+2], a = d[i+3];
        // If not white background (r < 240 or g < 240 or b < 240)
        if (a > 10 && (r < 240 || g < 240 || b < 240)) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return { c0, minX, maxX, minY, maxY };
  });

  console.log('primaryLogo analysis:', pAnalysis);

  // Let's also inspect what is inside brand-board.jpg
  // In brand-board.jpg, Section 01 has Primary Brandmark
  // Section 02 has Icon Variations? Or Logo on Dark?
  // Let's find out all text/headings in brand-board.jpg or crop sections 01, 02, 03, 04, 05!
  await page.goto('http://localhost:5174/brand-board.jpg');
  await page.setViewport({ width: 1024, height: 682 });
  
  // Take screenshot of brand-board.jpg so we can inspect what's on it
  const bbScreen = await page.screenshot({ encoding: 'base64' });
  console.log('brand board loaded');

  await browser.close();
})();
