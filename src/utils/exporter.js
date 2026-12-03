// src/utils/exporter.js

const SVG_STYLE_ATTRS = [
  'fill',
  'stroke',
  'stop-color',
  'color',
  'flood-color',
  'lighting-color',
  'style'
];

/**
 * Resolves CSS custom property references (`var(--token, fallback)`) in a value string,
 * handling nested parentheses (e.g. `rgba(...)`) and nested `var(...)` fallbacks.
 *
 * @param {string} value - Raw attribute or CSS value string.
 * @param {CSSStyleDeclaration} computedStyle - Computed styles from the document root.
 * @returns {string} Value with all resolvable `var(...)` tokens substituted.
 */
function resolveCssVarValue(value, computedStyle) {
  if (!value || !value.includes('var(')) return value;

  let current = value;
  for (let pass = 0; pass < 5 && current.includes('var('); pass++) {
    let result = '';
    let idx = 0;

    while (idx < current.length) {
      const start = current.indexOf('var(', idx);
      if (start === -1) {
        result += current.slice(idx);
        break;
      }

      result += current.slice(idx, start);

      // Find matching closing parenthesis for this var(...)
      let depth = 0;
      let end = -1;
      for (let i = start + 3; i < current.length; i++) {
        if (current[i] === '(') depth++;
        else if (current[i] === ')') {
          depth--;
          if (depth === 0) {
            end = i;
            break;
          }
        }
      }

      if (end === -1) {
        // Malformed var(), copy remainder as-is
        result += current.slice(start);
        break;
      }

      const inner = current.slice(start + 4, end).trim();
      // Split at the first top-level comma into token name and optional fallback
      let commaIdx = -1;
      let innerDepth = 0;
      for (let i = 0; i < inner.length; i++) {
        if (inner[i] === '(') innerDepth++;
        else if (inner[i] === ')') innerDepth--;
        else if (inner[i] === ',' && innerDepth === 0) {
          commaIdx = i;
          break;
        }
      }

      const tokenName = (commaIdx === -1 ? inner : inner.slice(0, commaIdx)).trim();
      const fallback = commaIdx === -1 ? '' : inner.slice(commaIdx + 1).trim();

      const resolved = tokenName.startsWith('--')
        ? computedStyle.getPropertyValue(tokenName).trim()
        : '';

      if (resolved) {
        result += resolved;
      } else if (fallback) {
        result += fallback;
      } else {
        result += current.slice(start, end + 1);
      }

      idx = end + 1;
    }

    if (result === current) break;
    current = result;
  }

  return current;
}

/**
 * Resolves all CSS custom properties (`var(--token, fallback)`) on a cloned SVG tree
 * using the active document theme so standalone SVG/PNG exports preserve exact Dark or Light colors.
 *
 * @param {SVGElement} svgClone - Cloned SVG element to mutate in place.
 * @returns {SVGElement} The mutated SVG clone with resolved inline color values.
 */
export function inlineSvgStyles(svgClone) {
  if (!svgClone || typeof window === 'undefined' || !document?.documentElement) {
    return svgClone;
  }

  const computedStyle = window.getComputedStyle(document.documentElement);
  const elements = [svgClone, ...svgClone.querySelectorAll('*')];

  for (const el of elements) {
    for (const attr of SVG_STYLE_ATTRS) {
      const rawVal = el.getAttribute(attr);
      if (rawVal && rawVal.includes('var(')) {
        const resolved = resolveCssVarValue(rawVal, computedStyle);
        if (resolved !== rawVal) {
          el.setAttribute(attr, resolved);
        }
      }
    }

    if (el.tagName && el.tagName.toLowerCase() === 'style' && el.textContent?.includes('var(')) {
      el.textContent = resolveCssVarValue(el.textContent, computedStyle);
    }
  }

  return svgClone;
}

/**
 * Clones and serializes an SVG DOM element into a standalone, theme-resolved SVG string.
 *
 * @param {SVGElement} svgElement - Live SVG element from the workspace.
 * @param {{ width?: number, height?: number, includeXmlDeclaration?: boolean }} [options]
 * @returns {string | null} Serialized SVG markup or null if invalid.
 */
function prepareSerializedSvg(svgElement, options = {}) {
  if (!svgElement) return null;

  const clone = svgElement.cloneNode(true);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  if (options.width) clone.setAttribute('width', String(options.width));
  if (options.height) clone.setAttribute('height', String(options.height));

  // Embed essential typography and hide interactive tooltips in exported graphics
  const styleElement = document.createElementNS('http://www.w3.org/2000/svg', 'style');
  styleElement.textContent = `
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Inter, sans-serif; }
    .chartzee-tooltip { display: none; }
  `;
  clone.insertBefore(styleElement, clone.firstChild);

  inlineSvgStyles(clone);

  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(clone);

  if (options.includeXmlDeclaration && !svgString.startsWith('<?xml')) {
    svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  }

  return svgString;
}

/**
 * Rasterizes an SVG element onto an offscreen canvas at the requested scale and returns a PNG Blob.
 *
 * @param {SVGElement} svgElement - Live SVG element from the workspace.
 * @param {{ width?: number, height?: number, scale?: number, background?: string }} [options]
 * @returns {Promise<Blob | null>} Resolves with PNG Blob, or null on failure.
 */
function renderSvgToPngBlob(svgElement, options = {}) {
  return new Promise((resolve) => {
    if (!svgElement) {
      resolve(null);
      return;
    }

    let url = null;
    try {
      const bbox = svgElement.getBoundingClientRect();
      const width = options.width || (bbox.width > 0 ? Math.round(bbox.width) : 1000);
      const height = options.height || (bbox.height > 0 ? Math.round(bbox.height) : 650);
      const scale = options.scale || 2;
      const bgColor = options.background !== undefined ? options.background : '#071426';

      const svgString = prepareSerializedSvg(svgElement, { width, height });
      if (!svgString) {
        resolve(null);
        return;
      }

      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      url = URL.createObjectURL(blob);

      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }

          ctx.scale(scale, scale);

          if (bgColor && bgColor !== 'transparent') {
            ctx.fillStyle = bgColor;
            ctx.fillRect(0, 0, width, height);
          }

          ctx.drawImage(img, 0, 0, width, height);
          URL.revokeObjectURL(url);

          canvas.toBlob((pngBlob) => {
            resolve(pngBlob || null);
          }, 'image/png');
        } catch {
          if (url) URL.revokeObjectURL(url);
          resolve(null);
        }
      };

      img.onerror = () => {
        if (url) URL.revokeObjectURL(url);
        resolve(null);
      };

      img.src = url;
    } catch {
      if (url) URL.revokeObjectURL(url);
      resolve(null);
    }
  });
}

/**
 * Downloads an SVG element as a crisp, standalone `.svg` vector file with inlined theme tokens.
 *
 * @param {SVGElement} svgElement - Live SVG element to export.
 * @param {string} [filename='chartzee-graphic.svg'] - Output filename.
 * @returns {boolean} True when the download was triggered, false otherwise.
 */
export function exportSVG(svgElement, filename = 'chartzee-graphic.svg') {
  try {
    const svgString = prepareSerializedSvg(svgElement, { includeXmlDeclaration: true });
    if (!svgString) return false;

    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    triggerDownload(blob, filename.endsWith('.svg') ? filename : `${filename}.svg`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Renders an SVG element to a high-DPI canvas and downloads it as a `.png` image.
 *
 * @param {SVGElement} svgElement - Live SVG element to rasterize.
 * @param {string} [filename='chartzee-graphic.png'] - Output filename.
 * @param {{ width?: number, height?: number, scale?: number, background?: string }} [options]
 * @returns {Promise<boolean>} Resolves to true when download succeeds, false on error.
 */
export async function exportPNG(svgElement, filename = 'chartzee-graphic.png', options = {}) {
  const pngBlob = await renderSvgToPngBlob(svgElement, options);
  if (!pngBlob) return false;

  try {
    triggerDownload(pngBlob, filename.endsWith('.png') ? filename : `${filename}.png`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Copies standalone, theme-resolved SVG markup directly to the system clipboard.
 *
 * @param {SVGElement} svgElement - Live SVG element to copy.
 * @returns {Promise<boolean>} Resolves to true on clipboard write success, false otherwise.
 */
export async function copySVGToClipboard(svgElement) {
  try {
    if (!navigator?.clipboard?.writeText) return false;
    const svgString = prepareSerializedSvg(svgElement, { includeXmlDeclaration: true });
    if (!svgString) return false;

    await navigator.clipboard.writeText(svgString);
    return true;
  } catch {
    return false;
  }
}

/**
 * Rasterizes an SVG element to a PNG image and copies it to the system clipboard.
 *
 * @param {SVGElement} svgElement - Live SVG element to copy.
 * @param {{ width?: number, height?: number, scale?: number, background?: string }} [options]
 * @returns {Promise<boolean>} Resolves to true on clipboard write success, false otherwise.
 */
export async function copyPNGToClipboard(svgElement, options = {}) {
  try {
    if (!navigator?.clipboard?.write || typeof ClipboardItem === 'undefined') {
      return false;
    }

    const pngBlob = await renderSvgToPngBlob(svgElement, options);
    if (!pngBlob) return false;

    await navigator.clipboard.write([new ClipboardItem({ 'image/png': pngBlob })]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Escapes a single cell value according to RFC-4180 CSV rules.
 *
 * @param {unknown} value - Cell value to format.
 * @returns {string} RFC-4180 escaped field string.
 */
function escapeCsvField(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);

  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports a tabular dataset as an RFC-4180 compliant `.csv` file.
 *
 * @param {string[]} columns - Ordered column header names.
 * @param {Record<string, unknown>[]} rows - Row objects keyed by column name.
 * @param {string} [filename='chartzee-data.csv'] - Output filename.
 * @returns {boolean} True when the download was triggered, false otherwise.
 */
export function exportCSV(columns, rows = [], filename = 'chartzee-data.csv') {
  if (!Array.isArray(columns) || columns.length === 0) return false;

  try {
    const headerLine = columns.map((c) => escapeCsvField(String(c))).join(',');
    const rowLines = (rows || []).map((row) =>
      columns.map((col) => escapeCsvField(row?.[col])).join(',')
    );

    const csvContent = [headerLine, ...rowLines].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.csv') ? filename : `${filename}.csv`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Exports the complete workspace project snapshot as a `.chartzee.json` file.
 *
 * @param {Record<string, unknown>} projectState - Serializable workspace state.
 * @param {string} [filename='chartzee-project.json'] - Output filename.
 * @returns {boolean} True when the download was triggered, false otherwise.
 */
export function exportProjectJSON(projectState, filename = 'chartzee-project.json') {
  try {
    const payload = {
      version: '1.0.0',
      app: 'Chartzee',
      exportedAt: new Date().toISOString(),
      ...projectState
    };

    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8;' });
    triggerDownload(blob, filename.endsWith('.json') ? filename : `${filename}.json`);
    return true;
  } catch {
    return false;
  }
}

/**
 * Triggers a browser file download for a generated Blob and immediately revokes its object URL.
 *
 * @param {Blob} blob - File content blob.
 * @param {string} filename - Suggested download filename.
 */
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
