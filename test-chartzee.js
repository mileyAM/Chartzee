// test-chartzee.js
import * as dataParser from './src/utils/dataParser.js';
import { SAMPLES } from './src/constants/sampleData.js';

const {
  detectInputType,
  parseDelimitedText,
  parseOutlineToMindMap,
  generateRecommendations,
  remediateMissingValues,
  serializeToCSV,
  serializeMindMapToOutline
} = dataParser;

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`  ✓ PASS: ${testName}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${testName}`);
    failed++;
  }
}

console.log('=== Running Chartzee Verification Suite ===\n');

// 1. Data Ingestion & Input Type Detection
console.log('1. Testing Input Type Detection & Parsing:');
const sampleTabular = SAMPLES[0];
const sampleRoadmap = SAMPLES[1];
const sampleMindMap = SAMPLES[2];

assert(detectInputType(sampleTabular.text) === 'tabular', 'Detects quarterly tech sales as tabular data');
assert(detectInputType(sampleRoadmap.text) === 'tabular', 'Detects roadmap CSV as tabular data');
assert(detectInputType(sampleMindMap.text) === 'mindmap', 'Detects bulleted outline as mindmap');
assert(detectInputType('') === 'empty', 'Detects empty string as empty');
assert(detectInputType('   \n\t  ') === 'empty', 'Detects whitespace-only string as empty');

// 2. Tabular Parser & Schema Inference
console.log('\n2. Testing Tabular Parsing & Value Preservation:');
const parsedSales = parseDelimitedText(sampleTabular.text);
assert(parsedSales.columns.length === 6, `Columns identified correctly: ${parsedSales.columns.join(', ')}`);
assert(parsedSales.rows.length === 8, 'Parsed 8 rows accurately');
assert(parsedSales.columnMetadata['Revenue ($M)'].isNumeric === true, 'Revenue recognized as numeric column');
assert(parsedSales.columnMetadata['Region'].type === 'category', 'Region recognized as category column');
assert(parsedSales.rows[0]['Revenue ($M)'] === 124.5, 'Exact numeric float 124.5 preserved without corruption');
assert(parsedSales.rows[0]['Region'] === 'North America', 'Exact string "North America" preserved');

// Edge cases: empty input, TSV, and Markdown table
const emptyParsed = parseDelimitedText('');
assert(emptyParsed.columns.length === 0 && emptyParsed.rows.length === 0, 'Empty delimited text returns empty dataset');

const tsvParsed = parseDelimitedText('Region\tScore\nNorth\t95\nSouth\t88');
assert(tsvParsed.columns.length === 2 && tsvParsed.rows[0].Score === 95, 'TSV delimiter parsed accurately');

const mdTableParsed = parseDelimitedText('| Metric | Value |\n| --- | --- |\n| Latency | 42 |\n| Uptime | 99.9 |');
assert(mdTableParsed.columns.length === 2 && mdTableParsed.rows.length === 2 && mdTableParsed.rows[0].Value === 42, 'Markdown pipe table parsed accurately');

// 3. Missing Value Detection & Remediation
console.log('\n3. Testing Missing Value Detection & Remediation:');
const messyData = `Product,Region,Sales,Profit
Alpha,North,100,20
Beta,, ,15
Gamma,West,140,
Delta,South,90,10`;

const parsedMessy = parseDelimitedText(messyData);
assert(parsedMessy.missingValues.length === 3, `Detected exactly 3 missing values (found: ${parsedMessy.missingValues.length})`);
assert(parsedMessy.missingValues[0].col === 'Region' && parsedMessy.missingValues[0].row === 2, 'Located missing Region on row 2');
assert(parsedMessy.missingValues[1].col === 'Sales' && parsedMessy.missingValues[1].row === 2, 'Located missing Sales on row 2');
assert(parsedMessy.missingValues[2].col === 'Profit' && parsedMessy.missingValues[2].row === 3, 'Located missing Profit on row 3');

// Test keepNull remediation
const keptNull = remediateMissingValues(parsedMessy, 'keepNull');
assert(keptNull.rows.length === 4, 'keepNull preserves all 4 rows');
assert(keptNull.rows[1].Sales === null && keptNull.rows[1].Region === null, 'keepNull preserves null cells explicitly');

// Test fillZero remediation
const filled = remediateMissingValues(parsedMessy, 'fillZero');
assert(filled.rows[1].Sales === 0, 'fillZero replaced missing numeric Sales with 0');
assert(filled.rows[1].Region === 'N/A', 'fillZero replaced missing categorical Region with N/A');
assert(filled.missingValues.length === 0, 'fillZero resolved all missing value alerts');

// Test dropRows remediation
const dropped = remediateMissingValues(parsedMessy, 'dropRows');
assert(dropped.rows.length === 2, 'dropRows cleanly removed the 2 incomplete rows');
assert(dropped.rows[0].Product === 'Alpha' && dropped.rows[1].Product === 'Delta', 'Only complete rows Alpha & Delta remain');

// 4. Mind Map Outline Parser, Hierarchy & Direct JSON Parsing
console.log('\n4. Testing Mind Map Outline Parser & Direct JSON:');
const parsedMap = parseOutlineToMindMap(sampleMindMap.text);
assert(parsedMap.nodes.length === 19, `Created exactly 19 nodes from sample outline (found: ${parsedMap.nodes.length})`);
assert(
  parsedMap.edges.length === parsedMap.nodes.length - 1,
  `19-node Mind Map sample has exactly 18 connected edges (N-1) (found: ${parsedMap.edges.length})`
);
assert(
  parsedMap.nodes.every((n) => typeof n.x === 'number' && typeof n.y === 'number' && !(n.x === 0 && n.y === 0)),
  'ZERO Mind Map nodes are left unpositioned at (0,0)'
);
assert(parsedMap.nodes[0].label.includes('Chartzee Product & Growth Strategy'), 'Root node accurately extracted');
assert(parsedMap.nodes[0].x === 450 && parsedMap.nodes[0].y === 300, 'Root node centered at (450, 300)');
assert(parsedMap.nodes.some((n) => n.label === 'Core Visual Engine'), 'First-level branch node extracted');

const emptyMap = parseOutlineToMindMap('');
assert(emptyMap.nodes.length === 0 && emptyMap.edges.length === 0 && emptyMap.rootId === null, 'Empty mind map outline returns empty graph');

// Direct JSON Mind Map parsing
const directJsonMap = JSON.stringify({
  nodes: [
    { id: 'n1', label: 'Root Topic', parentId: null, level: 0 },
    { id: 'n2', label: 'Branch Alpha', parentId: 'n1', level: 1 },
    { id: 'n3', label: 'Leaf Detail', parentId: 'n2', level: 2 }
  ],
  edges: [
    { id: 'e1', source: 'n1', target: 'n2' },
    { id: 'e2', source: 'n2', target: 'n3' }
  ]
});
assert(detectInputType(directJsonMap) === 'mindmap', 'Detects direct JSON {nodes, edges} as mindmap');
const parsedJsonMap = parseOutlineToMindMap(directJsonMap);
assert(
  parsedJsonMap.nodes.length === 3 && parsedJsonMap.edges.length === 2,
  `Direct JSON mind map parsed 3 nodes and 2 edges (found: ${parsedJsonMap.nodes.length} nodes, ${parsedJsonMap.edges.length} edges)`
);
assert(
  parsedJsonMap.nodes.every((n) => typeof n.x === 'number' && typeof n.y === 'number' && !(n.x === 0 && n.y === 0)),
  'Direct JSON mind map computes non-(0,0) coordinates when coordinates are missing'
);

// 5. RFC-4180 CSV Serialization & Mind Map Outline Round-Trip
console.log('\n5. Testing Serialization & Round-Trip Integrity:');
if (typeof serializeToCSV === 'function') {
  const specialColumns = ['Region', 'Note', 'Value'];
  const specialRows = [
    { _id: 1, Region: 'North, America', Note: 'Said "Hello"', Value: 42 },
    { _id: 2, Region: 'Europe', Note: 'Line 1\nLine 2', Value: null }
  ];
  const csvOut = serializeToCSV(specialColumns, specialRows);
  assert(csvOut.includes('"North, America"'), 'serializeToCSV quotes values containing commas');
  assert(csvOut.includes('"Said ""Hello"""'), 'serializeToCSV escapes embedded double quotes per RFC-4180');
  assert(csvOut.includes('"Line 1\nLine 2"'), 'serializeToCSV quotes values containing newlines');

  const roundTripSingleLine = serializeToCSV(
    ['Region', 'Note', 'Value'],
    [{ _id: 1, Region: 'North, America', Note: 'Said "Hello"', Value: 42 }]
  );
  const reparsed = parseDelimitedText(roundTripSingleLine);
  assert(
    reparsed.rows[0].Region === 'North, America' && reparsed.rows[0].Note === 'Said "Hello"' && reparsed.rows[0].Value === 42,
    'RFC-4180 CSV round-trip preserves commas, quotes, and numeric values'
  );
} else {
  console.log('  ⊘ SKIP: serializeToCSV not yet exported by dataParser.js');
}

if (typeof serializeMindMapToOutline === 'function') {
  const outlineText = serializeMindMapToOutline(parsedMap);
  assert(typeof outlineText === 'string' && outlineText.includes('Chartzee Product & Growth Strategy'), 'serializeMindMapToOutline outputs markdown outline with root label');
  const reparsedMap = parseOutlineToMindMap(outlineText);
  assert(
    reparsedMap.nodes.length === parsedMap.nodes.length && reparsedMap.edges.length === parsedMap.edges.length,
    `Mind Map outline round-trip preserved ${reparsedMap.nodes.length} nodes and ${reparsedMap.edges.length} edges`
  );
} else {
  console.log('  ⊘ SKIP: serializeMindMapToOutline not yet exported by dataParser.js');
}

// 6. Plain-English Recommendations
console.log('\n6. Testing Plain-English Recommendations:');
const recsForSales = generateRecommendations(parsedSales, 'tabular');
assert(recsForSales.length >= 3, `Generated ${recsForSales.length} recommendation cards`);
assert(recsForSales.some((r) => r.title.includes('Bar Chart')), 'Recommended Bar Chart for categorical/metric comparison');
assert(recsForSales.some((r) => r.title.includes('Dashboard')), 'Recommended Unified Exploration Dashboard');
assert(recsForSales[0].reason.length > 20, 'Includes descriptive plain-English reason');

const recsForMindMap = generateRecommendations(null, 'mindmap');
assert(recsForMindMap[0].view === 'mindmap', 'Recommended Mind Map view for outline');

// 7. Verification Summary
console.log('\n========================================');
console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('========================================\n');

if (failed > 0) process.exit(1);
