const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  for (const name of ['darkIcon.png', 'lightIcon.png', 'primaryLogo.png']) {
    const b64 = fs.readFileSync(`public/${name}`).toString('base64');
    await page.setContent(`<img id="im" src="data:image/png;base64,${b64}"/>`);
    const info = await page.evaluate(() => {
      const im = document.getElementById('im');
      const c = document.createElement('canvas');
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      const ctx = c.getContext('2d');
      ctx.drawImage(im, 0, 0);
      const d = ctx.getImageData(0, 0, c.width, c.height).data;

      // check outer pixels (e.g. corners)
      const c0 = [d[0], d[1], d[2], d[3]];
      const cRight = [d[(c.width - 1) * 4], d[(c.width - 1) * 4 + 1], d[(c.width - 1) * 4 + 2], d[(c.width - 1) * 4 + 3]];
      return { w: c.width, h: c.height, c0, cRight };
    });
    console.log(name, info);
  }

  await browser.close();
})();
