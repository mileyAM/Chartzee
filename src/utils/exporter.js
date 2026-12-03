// src/utils/exporter.js

/**
 * Downloads raw SVG element as a crisp, standalone .svg vector file
 */
export function exportSVG(svgElement, filename = 'chartzee-graphic.svg') {
  if (!svgElement) return;

  const clone = svgElement.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  // Embed essential styles
  const styleElement = document.createElement('style');
  styleElement.textContent = `
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; }
    .chartzee-tooltip { display: none; }
  `;
  clone.insertBefore(styleElement, clone.firstChild);

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(clone);
  
  // Ensure XML declaration
  if (!svgString.startsWith('<?xml')) {
    svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  }

  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, filename.endsWith('.svg') ? filename : `${filename}.svg`);
}

/**
 * Renders SVG to canvas at 2x retina density and exports as PNG
 */
export function exportPNG(svgElement, filename = 'chartzee-graphic.png', options = {}) {
  if (!svgElement) return;

  const bbox = svgElement.getBoundingClientRect();
  const width = options.width || (bbox.width > 0 ? bbox.width : 1000);
  const height = options.height || (bbox.height > 0 ? bbox.height : 650);
  const scale = options.scale || 2; // 2x retina resolution
  const bgColor = options.background || '#0f172a'; // dark theme default or transparent

  const clone = svgElement.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', width);
  clone.setAttribute('height', height);

  const styleElement = document.createElement('style');
  styleElement.textContent = `
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; }
  `;
  clone.insertBefore(styleElement, clone.firstChild);

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(clone);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const img = new Image();
  img.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');

    ctx.scale(scale, scale);

    if (bgColor && bgColor !== 'transparent') {
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.drawImage(img, 0, 0, width, height);
    URL.revokeObjectURL(url);

    canvas.toBlob(pngBlob => {
      if (pngBlob) {
        triggerDownload(pngBlob, filename.endsWith('.png') ? filename : `${filename}.png`);
      }
    }, 'image/png');
  };
  img.src = url;
}

/**
 * Exports tabular dataset as CSV
 */
export function exportCSV(columns, rows, filename = 'chartzee-data.csv') {
  if (!columns || columns.length === 0) return;

  const headerLine = columns.map(c => `"${c.replace(/"/g, '""')}"`).join(',');
  const rowLines = rows.map(r => {
    return columns.map(c => {
      const val = r[c];
      if (val === null || val === undefined) return '';
      if (typeof val === 'number') return val;
      return `"${String(val).replace(/"/g, '""')}"`;
    }).join(',');
  });

  const csvContent = [headerLine, ...rowLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
}

/**
 * Exports complete project snapshot as .chartzee.json
 */
export function exportProjectJSON(projectState, filename = 'chartzee-project.json') {
  const payload = {
    version: '1.0.0',
    app: 'Chartzee',
    exportedAt: new Date().toISOString(),
    ...projectState
  };

  const jsonString = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
}

function triggerDownload(blob, filename) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
