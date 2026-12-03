const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  // Let's inspect Section 01, Section 02, and all text on the board
  // In Section 01:
  // Squircle icon is approximately 154 x 154 pixels.
  // In Section 02:
  // Dark icon and light icon are smaller (around 80x80).
  // Is there any larger logo on the board?
  // Let's scan for any other symbols or high-resolution sections on brand-board.jpg (1024x682).
  const analysis = await page.evaluate(() => {
    const img = document.querySelector('img');
    return {
      naturalWidth: img.naturalWidth,
      naturalHeight: img.naturalHeight
    };
  });
  console.log('brand-board.jpg size:', analysis);
  await browser.close();
})();
