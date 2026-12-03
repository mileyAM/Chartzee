const puppeteer = require('puppeteer-core');
const path = require('path');
const fs = require('fs');

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

(async () => {
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  // Load brand-board.jpg as data URL and inspect dimensions and sections
  const brandBoardBuf = fs.readFileSync('public/brand-board.jpg');
  const base64 = brandBoardBuf.toString('base64');
  
  await page.setContent(`
    <html>
      <body style="margin:0; background:#222;">
        <img id="img" src="data:image/jpeg;base64,${base64}" />
      </body>
    </html>
  `);

  const info = await page.evaluate(() => {
    const img = document.getElementById('img');
    return {
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight
    };
  });

  console.log('brand-board.jpg natural size:', info);

  // Check primaryLogo.png, darkIcon.png, lightIcon.png
  for (const f of ['public/primaryLogo.png', 'public/darkIcon.png', 'public/lightIcon.png', 'public/logoGlyph.png']) {
    if (fs.existsSync(f)) {
      const buf = fs.readFileSync(f);
      const b64 = buf.toString('base64');
      await page.setContent(`<img id="im" src="data:image/png;base64,${b64}"/>`);
      const sz = await page.evaluate(() => {
        const im = document.getElementById('im');
        return { w: im.naturalWidth, h: im.naturalHeight };
      });
      console.log(f, sz);
    }
  }

  await browser.close();
})();
