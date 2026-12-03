const puppeteer = require('puppeteer-core');
const fs = require('fs');

(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new'
  });
  const page = await browser.newPage();
  await page.goto('http://localhost:5174/brand-board.jpg');

  const base64 = await page.evaluate(() => {
    const img = document.querySelector('img');
    const canvas = document.createElement('canvas');
    const width = 164;
    const height = 164;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Source coordinates from Section 01:
    // Left: 79, Top: 51, Width: 164, Height: 164
    // Bottom edge is 51 + 164 = 215. The "CHARTZEE" letters start at y=218.
    ctx.drawImage(img, 79, 51, width, height, 0, 0, width, height);

    // Now let's make background outside the squircle transparent.
    // The background of section 01 is light grayish white (r > 245, g > 245, b > 245).
    // Flood fill from the 4 corners to remove outer background.
    const imgData = ctx.getImageData(0, 0, width, height);
    const data = imgData.data;

    const visited = new Uint8Array(width * height);
    const queue = [];

    function isBg(x, y) {
      if (x < 0 || x >= width || y < 0 || y >= height) return false;
      const idx = (y * width + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      // The background in section 01 is r > 242, g > 242, b > 242
      return r >= 242 && g >= 242 && b >= 242;
    }

    // Add 4 corners to queue if they are background
    const corners = [[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]];
    for (const [cx, cy] of corners) {
      if (isBg(cx, cy)) {
        queue.push(cx, cy);
        visited[cy * width + cx] = 1;
      }
    }

    // Also check all 4 borders
    for (let x = 0; x < width; x++) {
      if (isBg(x, 0) && !visited[0 * width + x]) {
        queue.push(x, 0);
        visited[0 * width + x] = 1;
      }
      if (isBg(x, height - 1) && !visited[(height - 1) * width + x]) {
        queue.push(x, height - 1);
        visited[(height - 1) * width + x] = 1;
      }
    }
    for (let y = 0; y < height; y++) {
      if (isBg(0, y) && !visited[y * width + 0]) {
        queue.push(0, y);
        visited[y * width + 0] = 1;
      }
      if (isBg(width - 1, y) && !visited[y * width + width - 1]) {
        queue.push(width - 1, y);
        visited[y * width + width - 1] = 1;
      }
    }

    let head = 0;
    while (head < queue.length) {
      const qx = queue[head++];
      const qy = queue[head++];
      const idx = (qy * width + qx) * 4;

      // Make transparent
      data[idx + 3] = 0;

      // 4-neighborhood
      const neighbors = [
        [qx + 1, qy],
        [qx - 1, qy],
        [qx, qy + 1],
        [qx, qy - 1]
      ];
      for (const [nx, ny] of neighbors) {
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const vIdx = ny * width + nx;
          if (!visited[vIdx] && isBg(nx, ny)) {
            visited[vIdx] = 1;
            queue.push(nx, ny);
          }
        }
      }
    }

    // Double check bottom 4 rows: make sure no black/dark text pixels exist at all
    for (let y = height - 4; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const r = data[idx], g = data[idx + 1], b = data[idx + 2];
        if (r < 100 && g < 100 && b < 100) {
          data[idx + 3] = 0; // zero out any dark pixel if any exists
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas.toDataURL('image/png');
  });

  const base64Data = base64.replace(/^data:image\/png;base64,/, '');
  fs.writeFileSync('public/logoGlyph.png', base64Data, 'base64');
  console.log('Successfully generated clean public/logoGlyph.png without text artifacts.');
  await browser.close();
})();
