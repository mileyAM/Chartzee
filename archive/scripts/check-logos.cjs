const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();

  // Let's inspect primaryLogo.png
  const pBuf = fs.readFileSync('public/primaryLogo.png');
  await page.setContent(`<img id="img" src="data:image/png;base64,${pBuf.toString('base64')}"/>`);
  const pDims = await page.evaluate(() => {
    const img = document.getElementById('img');
    return { w: img.naturalWidth, h: img.naturalHeight };
  });
  console.log('primaryLogo.png dims:', pDims);

  // Let's inspect darkIcon.png
  const dBuf = fs.readFileSync('public/darkIcon.png');
  await page.setContent(`<img id="img" src="data:image/png;base64,${dBuf.toString('base64')}"/>`);
  const dDims = await page.evaluate(() => {
    const img = document.getElementById('img');
    return { w: img.naturalWidth, h: img.naturalHeight };
  });
  console.log('darkIcon.png dims:', dDims);

  // Let's check what is in brand-board.jpg Section 01, Section 02, Section 03, Section 04, Section 05
  // Let's crop Section 01, 02, 03, 04, 05 to see what symbols are in brand-board.jpg
  const bBuf = fs.readFileSync('public/brand-board.jpg');
  await page.setContent(`<img id="board" src="data:image/jpeg;base64,${bBuf.toString('base64')}"/>`);
  const boardInfo = await page.evaluate(() => {
    const img = document.getElementById('board');
    return { w: img.naturalWidth, h: img.naturalHeight };
  });
  console.log('brand-board dims:', boardInfo);

  await browser.close();
})();
