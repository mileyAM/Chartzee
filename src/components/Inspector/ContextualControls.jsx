// src/components/Inspector/ContextualControls.jsx
import React from 'react';
import {
  Sliders,
  BarChart3,
  LineChart,
  PieChart,
  ScatterChart,
  Palette,
  Check,
  RotateCcw
} from 'lucide-react';
import { PALETTES } from '../../constants/palettes';

export default function ContextualControls({
  currentView,
  dataset,
  config,
  onConfigChange,
  currentPalette,
  onPaletteChange,
  activeFilter,
  onResetFilters
}) {
  const { columns, columnMetadata } = dataset || { columns: [], columnMetadata: {} };

  const chartType = config.chartType || 'bar';
  const xCol = config.xCol || (columns.find(c => columnMetadata[c]?.type === 'category' || columnMetadata[c]?.type === 'date') || columns[0]);
  const numericCols = columns.filter(c => columnMetadata[c]?.isNumeric && c !== xCol);
  const selectedYCols = config.yCols || numericCols.slice(0, 2);

  const handleChartTypeChange = (type) => {
    onConfigChange({ ...config, chartType: type });
  };

  const handleXColChange = (newX) => {
    onConfigChange({ ...config, xCol: newX });
  };

  const handleToggleYCol = (col) => {
    let next;
    if (selectedYCols.includes(col)) {
      if (selectedYCols.length > 1) {
        next = selectedYCols.filter(c => c !== col);
      } else {
        return; // maintain at least one
      }
    } else {
      next = [...selectedYCols, col];
    }
    onConfigChange({ ...config, yCols: next });
  };

  return (
    <aside className="chartzee-inspector-panel">
      <div className="inspector-header">
        <Sliders size={16} />
        <h4>Contextual Controls</h4>
      </div>

      {/* Cross-Filter Reset Button if active */}
      {activeFilter && (
        <div className="inspector-section filter-reset-section">
          <div className="active-filter-callout">
            <span className="callout-label">Cross-Filter Active</span>
            <span className="callout-value">{activeFilter.column}: {activeFilter.value}</span>
          </div>
          <button
            type="button"
            className="btn-inspector-reset"
            onClick={onResetFilters}
          >
            <RotateCcw size={13} />
            <span>Clear Active Filter</span>
          </button>
        </div>
      )}

      {/* Chart Specific Controls */}
      {(currentView === 'chart' || currentView === 'dashboard') && (
        <>
          {/* Chart Type Selector */}
          <div className="inspector-section">
            <label className="inspector-label">Chart Type</label>
            <div className="chart-type-grid">
              <button
                type="button"
                className={`chart-type-btn ${chartType === 'bar' ? 'is-active' : ''}`}
                onClick={() => handleChartTypeChange('bar')}
                title="Bar Chart"
              >
                <BarChart3 size={16} />
                <span>Bar</span>
              </button>

              <button
                type="button"
                className={`chart-type-btn ${chartType === 'line' ? 'is-active' : ''}`}
                onClick={() => handleChartTypeChange('line')}
                title="Line Chart"
              >
                <LineChart size={16} />
                <span>Line</span>
              </button>

              <button
                type="button"
                className={`chart-type-btn ${chartType === 'area' ? 'is-active' : ''}`}
                onClick={() => handleChartTypeChange('area')}
                title="Area Chart"
              >
                <BarChart3 size={16} style={{ transform: 'rotate(180deg)' }} />
                <span>Area</span>
              </button>

              <button
                type="button"
                className={`chart-type-btn ${chartType === 'donut' || chartType === 'pie' ? 'is-active' : ''}`}
                onClick={() => handleChartTypeChange('donut')}
                title="Donut / Pie Chart"
              >
                <PieChart size={16} />
                <span>Donut</span>
              </button>

              <button
                type="button"
                className={`chart-type-btn ${chartType === 'scatter' ? 'is-active' : ''}`}
                onClick={() => handleChartTypeChange('scatter')}
                title="Scatter Plot"
              >
                <ScatterChart size={16} />
                <span>Scatter</span>
              </button>
            </div>
          </div>

          {/* Axes Controls */}
          <div className="inspector-section">
            <label className="inspector-label">X-Axis Dimension (Categories / Timeline)</label>
            <select
              className="inspector-select"
              value={xCol}
              onChange={(e) => handleXColChange(e.target.value)}
            >
              {columns.map(col => (
                <option key={col} value={col}>
                  {col} ({columnMetadata[col]?.type || 'text'})
                </option>
              ))}
            </select>
          </div>

          {/* Y-Axis Metrics Selection */}
          <div className="inspector-section">
            <label className="inspector-label">Y-Axis Numerical Metrics (Series)</label>
            <div className="metrics-checkbox-list">
              {numericCols.map(col => {
                const isSelected = selectedYCols.includes(col);
                return (
                  <label key={col} className={`metric-check-item ${isSelected ? 'is-checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleToggleYCol(col)}
                    />
                    <span className="metric-name">{col}</span>
                    {isSelected && <Check size={14} className="check-icon" />}
                  </label>
                );
              })}
            </div>
          </div>

          {/* Chart Display Options */}
          {chartType === 'bar' && (
            <div className="inspector-section">
              <label className="inspector-label">Bar Layout</label>
              <div className="radio-button-group">
                <button
                  type="button"
                  className={`btn-radio ${!config.isStacked ? 'is-active' : ''}`}
                  onClick={() => onConfigChange({ ...config, isStacked: false })}
                >
                  Grouped
                </button>
                <button
                  type="button"
                  className={`btn-radio ${config.isStacked ? 'is-active' : ''}`}
                  onClick={() => onConfigChange({ ...config, isStacked: true })}
                >
                  Stacked
                </button>
              </div>
            </div>
          )}

          {/* Color Palette Selector */}
          <div className="inspector-section">
            <label className="inspector-label">
              <Palette size={14} />
              <span>Color Palette</span>
            </label>
            <div className="palettes-picker-grid">
              {Object.values(PALETTES).map(pal => {
                const isSelected = currentPalette?.id === pal.id;
                return (
                  <button
                    key={pal.id}
                    type="button"
                    className={`palette-preview-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => onPaletteChange(pal)}
                    title={pal.name}
                  >
                    <div className="palette-swatches">
                      {pal.colors.slice(0, 5).map((c, i) => (
                        <div key={i} className="swatch" style={{ backgroundColor: c }} />
                      ))}
                    </div>
                    <span className="palette-title">{pal.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}

      {/* Mind Map Specific Controls */}
      {currentView === 'mindmap' && (
        <div className="inspector-section">
          <label className="inspector-label">Mind Map Tips</label>
          <div className="tips-card">
            <p>• <strong>Drag</strong> any node to reposition.</p>
            <p>• <strong>Click</strong> to reveal actions (+ Child, Sibling, Rename, Delete).</p>
            <p>• <strong>Double-click</strong> to rename instantly.</p>
            <p>• <strong>Scroll wheel</strong> to zoom in/out.</p>
            <p>• <strong>Auto-Layout</strong> re-aligns branches in a neat radial tree.</p>
          </div>
        </div>
      )}

      {/* Timeline Controls */}
      {currentView === 'timeline' && (
        <div className="inspector-section">
          <label className="inspector-label">Timeline Tips</label>
          <div className="tips-card">
            <p>• Filter events by <strong>Category pills</strong> or <strong>Status buttons</strong>.</p>
            <p>• Click any milestone card to open the <strong>Detailed Drawer</strong>.</p>
            <p>• Events are automatically ordered by chronological date.</p>
          </div>
        </div>
      )}
    </aside>
  );
}
