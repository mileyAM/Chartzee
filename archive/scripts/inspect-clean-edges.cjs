const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  const b64 = fs.readFileSync('public/logoEnhanced.png').toString('base64');
  await page.setContent(`<img id="im" src="data:image/png;base64,${b64}"/>`);

  const report = await page.evaluate(() => {
    const im = document.getElementById('im');
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0);
    const d = ctx.getImageData(0, 0, 160, 160).data;

    function get(x, y) {
      const i = (y * 160 + x) * 4;
      return [d[i], d[i+1], d[i+2], d[i+3]];
    }

    // Check right edge at y=80
    const rightSlice = [];
    for (let x = 150; x < 160; x++) {
      rightSlice.push({ x, p: get(x, 80) });
    }

    // Check bottom edge at x=80
    const bottomSlice = [];
    for (let y = 150; y < 160; y++) {
      bottomSlice.push({ y, p: get(80, y) });
    }

    // Check bottom-right corner at x=140..155, y=140..155
    const cornerDiag = [];
    for (let i = 135; i < 155; i++) {
      cornerDiag.push({ pos: i, p: get(i, i) });
    }

    return { rightSlice, bottomSlice, cornerDiag };
  });

  console.log('Right edge slice (x=150..159):', report.rightSlice);
  console.log('Bottom edge slice (y=150..159):', report.bottomSlice);
  console.log('Corner diagonal slice:', report.cornerDiag);

  await browser.close();
})();
