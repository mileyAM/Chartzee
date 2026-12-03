// src/utils/dataParser.js

/**
 * Parses raw text input (CSV, TSV, Markdown table, JSON, or outlines)
 * preserving exact supplied values without fabricating missing data.
 */

export function detectInputType(rawText) {
  if (!rawText || !rawText.trim()) return 'empty';
  const trimmed = rawText.trim();

  // JSON detection
  if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed) && parsed.length > 0 && typeof parsed[0] === 'object') {
        return 'tabular';
      }
      if (parsed.nodes && parsed.edges) {
        return 'mindmap';
      }
    } catch {
      // not valid JSON, proceed
    }
  }

  // Outline / Mind Map detection: lines starting with #, -, *, or indented hierarchies without commas
  const lines = trimmed.split(/\r?\n/).filter(l => l.trim().length > 0);
  const bulletLines = lines.filter(l => /^\s*[-*#]\s+/.test(l));
  const delimiterLines = lines.filter(l => l.includes(',') || l.includes('\t') || l.includes('|'));

  if (bulletLines.length >= 3 && bulletLines.length / lines.length > 0.6) {
    return 'mindmap';
  }

  // Markdown table detection: contains | and at least one header separator line |---|
  if (lines.some(l => /\|?\s*[-:]+[-| :]*\s*\|?/.test(l))) {
    return 'tabular';
  }

  if (delimiterLines.length >= 2) {
    return 'tabular';
  }

  // If mostly freeform notes with indentation
  if (lines.some(l => /^\s{2,}/.test(l))) {
    return 'mindmap';
  }

  return 'tabular'; // default attempt
}

/**
 * Parse Delimited Text (CSV, TSV, Markdown Table)
 */
export function parseDelimitedText(text) {
  if (!text || !text.trim()) {
    return { columns: [], rows: [], missingValues: [], rawCount: 0 };
  }

  const trimmed = text.trim();

  // Handle JSON
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const data = JSON.parse(trimmed);
      if (Array.isArray(data) && data.length > 0) {
        const columns = Object.keys(data[0]);
        const rows = data.map((item, idx) => {
          const rowObj = { _id: idx + 1 };
          columns.forEach(col => {
            rowObj[col] = item[col] !== undefined ? item[col] : null;
          });
          return rowObj;
        });
        return analyzeDataset(columns, rows);
      }
    } catch {
      // ignore
    }
  }

  const lines = trimmed.split(/\r?\n/).filter(l => l.trim().length > 0);
  if (lines.length === 0) return { columns: [], rows: [], missingValues: [], rawCount: 0 };

  // Detect delimiter
  let delimiter = ',';
  const firstLine = lines[0];
  if (firstLine.includes('\t')) delimiter = '\t';
  else if (firstLine.includes('|')) delimiter = '|';
  else if (firstLine.includes(';') && !firstLine.includes(',')) delimiter = ';';

  // Parse lines into raw cell tokens
  const parsedGrid = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    // skip Markdown divider like |---|---|
    if (delimiter === '|' && /^\s*\|?\s*[-:]+[-| :]*\s*\|?\s*$/.test(line)) {
      continue;
    }

    let cells = [];
    if (delimiter === '|') {
      cells = line.split('|').map(c => c.trim());
      // remove leading/trailing empty cells from markdown | Col1 | Col2 |
      if (cells.length > 0 && cells[0] === '') cells.shift();
      if (cells.length > 0 && cells[cells.length - 1] === '') cells.pop();
    } else {
      // standard CSV tokenizer handling quotes
      cells = parseCSVLine(line, delimiter);
    }
    if (cells.length > 0) {
      parsedGrid.push(cells);
    }
  }

  if (parsedGrid.length === 0) return { columns: [], rows: [], missingValues: [], rawCount: 0 };

  // First line is headers
  const rawHeaders = parsedGrid[0];
  const columns = rawHeaders.map((h, idx) => {
    const cleaned = (h || `Col_${idx + 1}`).trim();
    return cleaned.length > 0 ? cleaned : `Col_${idx + 1}`;
  });

  const rows = [];
  for (let r = 1; r < parsedGrid.length; r++) {
    const gridRow = parsedGrid[r];
    const rowObj = { _id: r };
    for (let c = 0; c < columns.length; c++) {
      const colName = columns[c];
      const rawVal = gridRow[c] !== undefined ? gridRow[c].trim() : '';
      rowObj[colName] = parseCellValue(rawVal);
    }
    rows.push(rowObj);
  }

  return analyzeDataset(columns, rows);
}

function parseCSVLine(line, delimiter) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++; // skip escaped quote
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === delimiter && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result;
}

function parseCellValue(raw) {
  if (raw === '' || raw === null || raw === undefined) return null;
  // Clean currency, percent, comma thousands separators for numeric check
  const cleanNumStr = raw.replace(/[$,€£%]/g, '').replace(/,/g, '').trim();
  if (cleanNumStr !== '' && !isNaN(Number(cleanNumStr))) {
    return Number(cleanNumStr);
  }
  return raw;
}

/**
 * Analyzes columns, identifies data types, and catalogs missing values without mutating data
 */
export function analyzeDataset(columns, rows) {
  const missingValues = [];
  const columnMetadata = {};

  columns.forEach(col => {
    let numericCount = 0;
    let dateCount = 0;
    let nullCount = 0;

    rows.forEach((row, rowIdx) => {
      const val = row[col];
      if (val === null || val === undefined || val === '') {
        nullCount++;
        missingValues.push({ row: rowIdx + 1, col, value: val, rowId: row._id });
      } else if (typeof val === 'number') {
        numericCount++;
      } else if (typeof val === 'string') {
        // Test date
        if (/^\d{4}-\d{2}(-\d{2})?/.test(val) || (!isNaN(Date.parse(val)) && val.length > 4 && /\d/.test(val))) {
          dateCount++;
        }
      }
    });

    const totalValid = rows.length - nullCount;
    let inferredType = 'category';
    if (totalValid > 0) {
      if (numericCount / totalValid >= 0.7) inferredType = 'number';
      else if (dateCount / totalValid >= 0.7) inferredType = 'date';
      else inferredType = 'category';
    }

    columnMetadata[col] = {
      name: col,
      type: inferredType,
      nullCount,
      totalCount: rows.length,
      isNumeric: inferredType === 'number',
      isDate: inferredType === 'date'
    };
  });

  return {
    columns,
    columnMetadata,
    rows,
    missingValues,
    rawCount: rows.length
  };
}

/**
 * Escapes a single cell value according to RFC-4180 CSV rules.
 * Quotes any field containing commas, double quotes, or CR/LF newlines.
 */
function escapeCSVCell(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Serializes tabular columns and rows into an RFC-4180 compliant CSV string.
 * @param {string[]} columns
 * @param {Array<Record<string, unknown>>} rows
 * @returns {string}
 */
export function serializeToCSV(columns, rows) {
  if (!Array.isArray(columns) || columns.length === 0) return '';
  const headerLine = columns.map(escapeCSVCell).join(',');
  const safeRows = Array.isArray(rows) ? rows : [];
  const rowLines = safeRows.map(row =>
    columns.map(col => escapeCSVCell(row?.[col])).join(',')
  );
  return [headerLine, ...rowLines].join('\n');
}

/**
 * Serializes a Mind Map data object back into a clean indented Markdown outline.
 * @param {{ nodes?: Array<object>, edges?: Array<object>, rootId?: string | null }} mindMapData
 * @returns {string}
 */
export function serializeMindMapToOutline(mindMapData) {
  const nodes = mindMapData?.nodes;
  if (!Array.isArray(nodes) || nodes.length === 0) return '';

  const nodeById = new Map();
  nodes.forEach(n => {
    if (n && n.id) nodeById.set(n.id, n);
  });

  // Derive parentId from edges if missing on node objects
  const parentByChild = new Map();
  nodes.forEach(n => {
    if (n.parentId && nodeById.has(n.parentId)) {
      parentByChild.set(n.id, n.parentId);
    }
  });
  if (Array.isArray(mindMapData.edges)) {
    mindMapData.edges.forEach(e => {
      if (e?.source && e?.target && !parentByChild.has(e.target) && nodeById.has(e.source)) {
        parentByChild.set(e.target, e.source);
      }
    });
  }

  const childrenMap = new Map();
  nodes.forEach(n => {
    const pid = parentByChild.get(n.id);
    if (pid) {
      if (!childrenMap.has(pid)) childrenMap.set(pid, []);
      childrenMap.get(pid).push(n);
    }
  });

  const roots = nodes.filter(n => !parentByChild.has(n.id));
  if (mindMapData.rootId && nodeById.has(mindMapData.rootId)) {
    const rootIdx = roots.findIndex(r => r.id === mindMapData.rootId);
    if (rootIdx > 0) {
      const [explicitRoot] = roots.splice(rootIdx, 1);
      roots.unshift(explicitRoot);
    }
  }

  const lines = [];
  const visited = new Set();

  const walk = (node, depth) => {
    if (!node || visited.has(node.id)) return;
    visited.add(node.id);
    const label = String(node.label ?? '').replace(/\r?\n/g, ' ').trim() || 'Untitled';
    if (depth === 0) {
      lines.push(`# ${label}`);
    } else {
      const indent = '  '.repeat(depth - 1);
      lines.push(`${indent}- ${label}`);
    }
    const children = childrenMap.get(node.id) || [];
    children.forEach(child => walk(child, depth + 1));
  };

  roots.forEach(root => walk(root, 0));

  // Emit any remaining nodes (e.g. disconnected cycles) so no data is dropped
  nodes.forEach(n => {
    if (!visited.has(n.id)) {
      walk(n, 0);
    }
  });

  return lines.join('\n');
}

/**
 * Parse Markdown outline / notes or Mind Map JSON into Mind Map nodes and edges.
 * @param {string} text
 * @returns {{ nodes: Array<object>, edges: Array<object>, rootId: string | null }}
 */
export function parseOutlineToMindMap(text) {
  if (!text || !text.trim()) {
    return { nodes: [], edges: [], rootId: null };
  }

  const trimmed = text.trim();

  // Direct JSON mind map support ({ nodes, edges })
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        const parentFromEdges = new Map();
        parsed.edges.forEach(e => {
          if (e && e.source && e.target && !parentFromEdges.has(e.target)) {
            parentFromEdges.set(e.target, e.source);
          }
        });

        const normalizedNodes = parsed.nodes.map((n, idx) => {
          const id = n.id || `node_${idx + 1}`;
          const parentId = n.parentId !== undefined ? n.parentId : (parentFromEdges.get(id) ?? null);
          const level = typeof n.level === 'number' ? n.level : (parentId ? 1 : 0);
          return {
            ...n,
            id,
            label: n.label !== undefined ? String(n.label) : `Node ${idx + 1}`,
            parentId,
            level,
            x: typeof n.x === 'number' && Number.isFinite(n.x) ? n.x : null,
            y: typeof n.y === 'number' && Number.isFinite(n.y) ? n.y : null,
            color: n.color || getNodeColorByLevel(level),
            notes: typeof n.notes === 'string' ? n.notes : ''
          };
        });

        const normalizedEdges = parsed.edges
          .filter(e => e && e.source && e.target)
          .map((e, idx) => ({
            ...e,
            id: e.id || `edge_${e.source}_${e.target}_${idx}`
          }));

        const missingCoords =
          normalizedNodes.some(n => n.x === null || n.y === null) ||
          (normalizedNodes.length > 0 && normalizedNodes.every(n => n.x === 0 && n.y === 0));

        if (missingCoords) {
          layoutMindMap(normalizedNodes);
        }

        return {
          nodes: normalizedNodes,
          edges: normalizedEdges,
          rootId: parsed.rootId || (normalizedNodes.length > 0 ? normalizedNodes[0].id : null)
        };
      }
    } catch {
      // Not valid JSON; fall through to outline parser
    }
  }

  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0);
  const nodes = [];
  const edges = [];
  const stack = []; // { id, level }

  let idCounter = 1;
  let activeHeadingLevel = -1;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];

    // Markdown header check (# = level 0, ## = level 1, etc.)
    const headerMatch = rawLine.trimStart().match(/^(#{1,6})\s+(.*)$/);
    let level = 0;
    let label = rawLine.trim();

    if (headerMatch) {
      level = headerMatch[1].length - 1;
      activeHeadingLevel = level;
      label = headerMatch[2].trim();
    } else {
      // Normalize tabs to 2 spaces for indentation depth
      const expandedLine = rawLine.replace(/\t/g, '  ');
      const indentMatch = expandedLine.match(/^(\s+)/);
      const indentLevel = indentMatch ? Math.floor(indentMatch[1].length / 2) : 0;

      // When under a Markdown heading, unindented bullets attach as children of that heading
      level = activeHeadingLevel >= 0 ? activeHeadingLevel + 1 + indentLevel : indentLevel;

      // Strip bullet symbols
      label = label.replace(/^[-*•]\s+/, '').trim();
    }

    if (!label) continue;

    const nodeId = `node_${idCounter++}`;

    // Find parent in stack
    while (stack.length > 0 && stack[stack.length - 1].level >= level) {
      stack.pop();
    }

    const parentId = stack.length > 0 ? stack[stack.length - 1].id : null;

    nodes.push({
      id: nodeId,
      label,
      parentId,
      level,
      x: 0, // computed by layoutMindMap
      y: 0,
      color: getNodeColorByLevel(level),
      notes: ''
    });

    if (parentId) {
      edges.push({
        id: `edge_${parentId}_${nodeId}`,
        source: parentId,
        target: nodeId
      });
    }

    stack.push({ id: nodeId, level });
  }

  // Apply automatic radial coordinates across arbitrary depths and multi-root forests
  layoutMindMap(nodes);

  return {
    nodes,
    edges,
    rootId: nodes.length > 0 ? nodes[0].id : null
  };
}

function getNodeColorByLevel(level) {
  const levelColors = ['#863bff', '#00d2ff', '#10b981', '#f59e0b', '#ec4899', '#3b82f6'];
  return levelColors[level % levelColors.length];
}

/**
 * Computes radial coordinates for mind map nodes across arbitrary tree depths
 * and multi-root forests so no node is ever left at (0, 0).
 * @param {Array<object>} nodes
 */
export function layoutMindMap(nodes) {
  if (!nodes || nodes.length === 0) return;

  const nodeById = new Map();
  nodes.forEach(n => nodeById.set(n.id, n));

  const childrenMap = new Map();
  nodes.forEach(n => {
    if (n.parentId && nodeById.has(n.parentId) && n.parentId !== n.id) {
      if (!childrenMap.has(n.parentId)) childrenMap.set(n.parentId, []);
      childrenMap.get(n.parentId).push(n);
    }
  });

  const roots = nodes.filter(n => !n.parentId || !nodeById.has(n.parentId) || n.parentId === n.id);
  if (roots.length === 0) {
    roots.push(nodes[0]);
  }

  // Compute subtree leaf weights for proportional angular allocation
  const weightCache = new Map();
  const getWeight = (nodeId, ancestry = new Set()) => {
    if (weightCache.has(nodeId)) return weightCache.get(nodeId);
    if (ancestry.has(nodeId)) return 1;
    ancestry.add(nodeId);
    const children = childrenMap.get(nodeId) || [];
    const weight = children.length === 0
      ? 1
      : children.reduce((sum, child) => sum + getWeight(child.id, ancestry), 0);
    ancestry.delete(nodeId);
    weightCache.set(nodeId, weight);
    return weight;
  };

  const visited = new Set();
  const roundCoord = (val) => Math.round(val * 10) / 10;

  const layoutSubtree = (parent, parentAngle, startAngle, endAngle, depth) => {
    const children = (childrenMap.get(parent.id) || []).filter(c => !visited.has(c.id));
    if (children.length === 0) return;

    const radius = depth === 0 ? 200 : depth === 1 ? 145 : 120;
    const totalWeight = children.reduce((sum, c) => sum + getWeight(c.id), 0) || children.length;

    let spanStart = startAngle;
    let spanTotal = endAngle - startAngle;

    // For non-root subtrees, guarantee a readable angular fan centered on parentAngle
    if (depth > 0) {
      const minSpan = Math.min(Math.PI * 0.85, Math.max(0.45, (children.length - 1) * 0.42));
      if (spanTotal < minSpan) {
        spanTotal = minSpan;
        spanStart = parentAngle - spanTotal / 2;
      }
    }

    let cursor = spanStart;
    children.forEach((child, idx) => {
      visited.add(child.id);
      const childWeight = getWeight(child.id);
      const slice = depth === 0
        ? (spanTotal * childWeight) / totalWeight
        : children.length === 1
          ? spanTotal
          : spanTotal / children.length;

      const childAngle = depth === 0
        ? cursor + slice / 2
        : children.length === 1
          ? parentAngle
          : spanStart + (idx / (children.length - 1)) * spanTotal;

      const nextX = roundCoord(parent.x + Math.cos(childAngle) * radius);
      const nextY = roundCoord(parent.y + Math.sin(childAngle) * radius);
      child.x = (nextX === 0 && nextY === 0) ? 1 : nextX;
      child.y = nextY;

      const childStart = depth === 0 ? cursor : childAngle - slice / 2;
      const childEnd = depth === 0 ? cursor + slice : childAngle + slice / 2;
      layoutSubtree(child, childAngle, childStart, childEnd, depth + 1);
      cursor += slice;
    });
  };

  // Position each root in the forest
  const rootSpacing = 520;
  roots.forEach((root, rIdx) => {
    if (visited.has(root.id)) return;
    visited.add(root.id);
    root.x = roundCoord(450 + (rIdx - (roots.length - 1) / 2) * rootSpacing);
    root.y = 300;
    layoutSubtree(root, -Math.PI / 2, -Math.PI / 2, (3 * Math.PI) / 2, 0);
  });

  // Fallback for any nodes caught in disconnected cycles so none stay at (0, 0)
  const orphans = nodes.filter(n => !visited.has(n.id));
  orphans.forEach((node, idx) => {
    visited.add(node.id);
    const angle = (idx / Math.max(1, orphans.length)) * 2 * Math.PI - Math.PI / 2;
    node.x = roundCoord(450 + Math.cos(angle) * 260);
    node.y = roundCoord(300 + Math.sin(angle) * 260);
  });
}

/**
 * Generates plain-English recommendations based on data structure
 */
export function generateRecommendations(dataset, detectedType) {
  const recommendations = [];

  if (detectedType === 'mindmap' || (!dataset && detectedType === 'empty')) {
    recommendations.push({
      view: 'mindmap',
      title: 'Interactive Mind Map',
      badge: 'Best Match for Ideas',
      reason: 'Your text contains nested notes and concepts. A mind map lets you organize, drag, rename, and branch out connected thoughts intuitively.',
      icon: 'Network'
    });
    return recommendations;
  }

  if (!dataset || !dataset.columns || dataset.columns.length === 0) {
    return [{
      view: 'chart',
      title: 'Blank Canvas',
      badge: 'Ready',
      reason: 'Paste data or choose a sample to see instant recommendations.',
      icon: 'Sparkles'
    }];
  }

  const { columns, columnMetadata, rows } = dataset;
  const numericCols = columns.filter(c => columnMetadata[c]?.isNumeric);
  const categoryCols = columns.filter(c => columnMetadata[c]?.type === 'category');
  const dateCols = columns.filter(c => columnMetadata[c]?.isDate);

  // 1. Timeline recommendation
  if (dateCols.length >= 1 && (categoryCols.length >= 1 || columns.length >= 2)) {
    recommendations.push({
      view: 'timeline',
      title: 'Chronological Roadmap / Timeline',
      badge: 'Chronological Data',
      reason: `Found date column "${dateCols[0]}". A timeline arranges events in sequence with milestone markers, categories, and zoomable periods.`,
      icon: 'Calendar'
    });
  }

  // 2. Bar Chart recommendation
  if (categoryCols.length >= 1 && numericCols.length >= 1) {
    recommendations.push({
      view: 'chart',
      chartType: 'bar',
      title: 'Interactive Bar Chart (Grouped / Stacked)',
      badge: 'High Precision',
      reason: `Comparing "${categoryCols[0]}" across ${numericCols.length} metric(s) (${numericCols.slice(0, 2).join(', ')}). Bar charts offer clear discrete comparisons and hover inspection.`,
      icon: 'BarChart3'
    });
  }

  // 3. Line / Area Chart recommendation
  if ((dateCols.length >= 1 || categoryCols.length >= 1) && numericCols.length >= 1) {
    recommendations.push({
      view: 'chart',
      chartType: 'line',
      title: 'Interactive Line & Area Chart',
      badge: 'Trend & Continuity',
      reason: `Ideal for observing velocity and change over time across "${numericCols[0]}". Supports smooth interpolation, area fill, and togglable series.`,
      icon: 'LineChart'
    });
  }

  // 4. Donut / Pie recommendation
  if (categoryCols.length >= 1 && numericCols.length >= 1 && rows.length <= 15) {
    recommendations.push({
      view: 'chart',
      chartType: 'donut',
      title: 'Donut & Pie Share Breakdown',
      badge: 'Part-to-Whole',
      reason: `With ${rows.length} categories, a donut chart displays proportional contributions and percentage shares with interactive hover pop-outs.`,
      icon: 'PieChart'
    });
  }

  // 5. Scatter Plot recommendation
  if (numericCols.length >= 2) {
    recommendations.push({
      view: 'chart',
      chartType: 'scatter',
      title: 'Correlation Scatter Plot',
      badge: 'Correlation Explorer',
      reason: `Found 2+ numeric dimensions: "${numericCols[0]}" vs "${numericCols[1]}". A scatter plot reveals clusters, outliers, and linear trends.`,
      icon: 'ScatterChart'
    });
  }

  // 6. Multi-Widget Dashboard recommendation
  if (numericCols.length >= 1 && categoryCols.length >= 1) {
    recommendations.push({
      view: 'dashboard',
      title: 'Unified Exploration Dashboard',
      badge: 'Recommended',
      reason: 'Combines KPI summary cards, multi-series trend charts, distribution donuts, and cross-filtered tables from your same dataset.',
      icon: 'LayoutDashboard'
    });
  }

  // 7. Comparison Table recommendation
  recommendations.push({
    view: 'table',
    title: 'Editable Comparison Grid',
    badge: 'Inspect & Edit',
    reason: `Directly review, sort, search, and edit all ${rows.length} rows and ${columns.length} columns. Any edit updates your charts immediately.`,
    icon: 'Table'
  });

  return recommendations;
}

/**
 * Remediation actions for missing / invalid values
 */
export function remediateMissingValues(dataset, strategy, targetCol = null) {
  const { columns, rows, columnMetadata } = dataset;
  const newRows = [];

  rows.forEach(r => {
    const clone = { ...r };
    let shouldDrop = false;

    columns.forEach(col => {
      if (targetCol && col !== targetCol) return;
      const val = clone[col];
      const isNull = val === null || val === undefined || val === '';

      if (isNull) {
        if (strategy === 'fillZero') {
          clone[col] = columnMetadata[col]?.isNumeric ? 0 : 'N/A';
        } else if (strategy === 'dropRows') {
          shouldDrop = true;
        }
      }
    });

    if (!shouldDrop) {
      newRows.push(clone);
    }
  });

  return analyzeDataset(columns, newRows);
}
