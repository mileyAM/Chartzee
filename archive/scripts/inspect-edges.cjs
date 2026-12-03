const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  const b64 = fs.readFileSync('public/logoGlyph.png').toString('base64');
  await page.setContent(`<img id="im" src="data:image/png;base64,${b64}"/>`);

  const edgeReport = await page.evaluate(() => {
    const im = document.getElementById('im');
    const c = document.createElement('canvas');
    c.width = 164;
    c.height = 164;
    const ctx = c.getContext('2d');
    ctx.drawImage(im, 0, 0);
    const d = ctx.getImageData(0, 0, 164, 164).data;

    function get(x, y) {
      const i = (y * 164 + x) * 4;
      return [d[i], d[i+1], d[i+2], d[i+3]];
    }

    // Check right edge x=160..163
    const rightEdge = [];
    for (let y = 60; y < 110; y += 5) {
      rightEdge.push({ y, p160: get(160, y), p161: get(161, y), p162: get(162, y), p163: get(163, y) });
    }

    // Check bottom edge y=160..163
    const bottomEdge = [];
    for (let x = 60; x < 110; x += 5) {
      bottomEdge.push({ x, p160: get(x, 160), p161: get(x, 161), p162: get(x, 162), p163: get(x, 163) });
    }

    return { rightEdge, bottomEdge };
  });

  console.log('Right edge sample:');
  console.dir(edgeReport.rightEdge, { depth: null });
  console.log('Bottom edge sample:');
  console.dir(edgeReport.bottomEdge, { depth: null });

  await browser.close();
})();
