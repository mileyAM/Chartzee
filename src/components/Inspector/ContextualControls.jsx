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
  RotateCcw,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { PALETTES } from '../../constants/palettes';

const MINDMAP_NODE_COLORS = [
  '#843CFF',
  '#1260FF',
  '#00D9EE',
  '#D5F52A',
  '#10b981',
  '#f59e0b',
  '#f43f5e',
  '#94a3b8'
];

export default function ContextualControls({
  currentView,
  dataset,
  config,
  onConfigChange,
  currentPalette,
  onPaletteChange,
  activeFilter,
  onResetFilters,
  selectedMindMapNode,
  onUpdateMindMapNode,
  timelineMapping = {},
  onTimelineMappingChange,
  isCollapsed = false,
  onToggleCollapse
}) {
  const { columns, columnMetadata } = dataset || { columns: [], columnMetadata: {} };

  const chartType = config.chartType || 'bar';
  const xCol = config.xCol || (columns.find(c => columnMetadata[c]?.type === 'category' || columnMetadata[c]?.type === 'date') || columns[0]);
  const numericCols = columns.filter(c => columnMetadata[c]?.isNumeric && c !== xCol);
  const selectedYCols = config.yCols || numericCols.slice(0, 2);

  const handleChartTypeChange = (type) => {
    if (type === 'line') {
      onConfigChange({ ...config, chartType: type, fillArea: false });
    } else {
      onConfigChange({ ...config, chartType: type });
    }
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

  const handleTimelineFieldChange = (field, value) => {
    if (!onTimelineMappingChange) return;
    onTimelineMappingChange({
      ...timelineMapping,
      [field]: value || undefined
    });
  };

  return (
    <aside className={`chartzee-inspector-panel ${isCollapsed ? 'is-collapsed' : ''}`}>
      <div
        className="inspector-header"
        style={{ justifyContent: 'space-between' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <Sliders size={16} />
          {!isCollapsed && <h4>Contextual Controls</h4>}
        </div>
        {onToggleCollapse && (
          <button
            type="button"
            className="btn-inspector-collapse"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand Inspector' : 'Collapse Inspector'}
            aria-label={isCollapsed ? 'Expand Inspector' : 'Collapse Inspector'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '4px',
              borderRadius: '6px',
              border: '1px solid var(--border-subtle, rgba(255,255,255,0.08))',
              background: 'transparent',
              color: 'var(--text-secondary, #cbd5e1)',
              cursor: 'pointer'
            }}
          >
            {isCollapsed ? <ChevronLeft size={15} /> : <ChevronRight size={15} />}
          </button>
        )}
      </div>

      {!isCollapsed && (
        <>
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
                    onClick={() => handleChartTypeChange(chartType === 'pie' ? 'pie' : 'donut')}
                    title="Donut / Pie Chart"
                  >
                    <PieChart size={16} />
                    <span>{chartType === 'pie' ? 'Pie' : 'Donut'}</span>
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

              {/* Pie / Donut Style Switcher */}
              {(chartType === 'donut' || chartType === 'pie') && (
                <div className="inspector-section">
                  <label className="inspector-label">Circular Style</label>
                  <div className="radio-button-group">
                    <button
                      type="button"
                      className={`btn-radio ${chartType === 'donut' ? 'is-active' : ''}`}
                      onClick={() => handleChartTypeChange('donut')}
                    >
                      Donut
                    </button>
                    <button
                      type="button"
                      className={`btn-radio ${chartType === 'pie' ? 'is-active' : ''}`}
                      onClick={() => handleChartTypeChange('pie')}
                    >
                      Pie
                    </button>
                  </div>
                </div>
              )}

              {/* Axes Controls */}
              <div className="inspector-section">
                <label className="inspector-label">X-Axis Dimension (Categories / Timeline)</label>
                <select
                  className="inspector-select"
                  value={xCol || ''}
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

              {/* Bar Layout Options */}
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

              {/* Display Toggles */}
              <div className="inspector-section">
                <label className="inspector-label">Display Options</label>
                <div className="metrics-checkbox-list">
                  {chartType === 'line' && (
                    <label className={`metric-check-item ${config.fillArea === true ? 'is-checked' : ''}`}>
                      <input
                        type="checkbox"
                        checked={config.fillArea === true}
                        onChange={(e) => onConfigChange({ ...config, fillArea: e.target.checked })}
                      />
                      <span className="metric-name">Fill Area Under Line</span>
                      {config.fillArea === true && <Check size={14} className="check-icon" />}
                    </label>
                  )}
                  <label className={`metric-check-item ${config.showDataLabels ? 'is-checked' : ''}`}>
                    <input
                      type="checkbox"
                      checked={Boolean(config.showDataLabels)}
                      onChange={(e) => onConfigChange({ ...config, showDataLabels: e.target.checked })}
                    />
                    <span className="metric-name">Show Data Labels</span>
                    {config.showDataLabels && <Check size={14} className="check-icon" />}
                  </label>
                </div>
              </div>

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
            <>
              {selectedMindMapNode && onUpdateMindMapNode && (
                <div className="inspector-section">
                  <label className="inspector-label">
                    Selected Node: {selectedMindMapNode.label}
                  </label>

                  <div style={{ marginBottom: '12px' }}>
                    <label
                      className="inspector-label"
                      htmlFor="mindmap-node-notes"
                      style={{ fontSize: '11px', marginBottom: '6px', display: 'block' }}
                    >
                      Node Notes
                    </label>
                    <textarea
                      id="mindmap-node-notes"
                      rows={4}
                      value={selectedMindMapNode.notes || ''}
                      onChange={(e) => onUpdateMindMapNode(selectedMindMapNode.id, { notes: e.target.value })}
                      placeholder="Add context, links, or details for this idea…"
                      style={{
                        width: '100%',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--border-subtle, rgba(255,255,255,0.12))',
                        background: 'var(--bg-input, #081729)',
                        color: 'var(--text-primary, #ffffff)',
                        fontSize: '12px',
                        fontFamily: 'var(--font-sans, Inter, sans-serif)',
                        resize: 'vertical',
                        boxSizing: 'border-box'
                      }}
                    />
                  </div>

                  <div>
                    <label
                      className="inspector-label"
                      style={{ fontSize: '11px', marginBottom: '6px', display: 'block' }}
                    >
                      Node Color
                    </label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {MINDMAP_NODE_COLORS.map(color => {
                        const isCurrent = selectedMindMapNode.color === color;
                        return (
                          <button
                            key={color}
                            type="button"
                            onClick={() => onUpdateMindMapNode(selectedMindMapNode.id, { color })}
                            title={`Set color ${color}`}
                            aria-label={`Set node color ${color}`}
                            style={{
                              width: '24px',
                              height: '24px',
                              borderRadius: '9999px',
                              backgroundColor: color,
                              border: isCurrent
                                ? '2px solid var(--text-primary, #ffffff)'
                                : '2px solid transparent',
                              boxShadow: isCurrent ? '0 0 0 2px var(--brand-primary, #1260FF)' : 'none',
                              cursor: 'pointer',
                              padding: 0
                            }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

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
            </>
          )}

          {/* Timeline Controls */}
          {currentView === 'timeline' && (
            <>
              {onTimelineMappingChange && columns.length > 0 && (
                <div className="inspector-section">
                  <label className="inspector-label">Column Mapping</label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div>
                      <label className="inspector-label" style={{ fontSize: '11px', marginBottom: '4px', display: 'block' }}>
                        Date Column
                      </label>
                      <select
                        className="inspector-select"
                        value={timelineMapping?.dateCol || ''}
                        onChange={(e) => handleTimelineFieldChange('dateCol', e.target.value)}
                      >
                        <option value="">Auto-detect</option>
                        {columns.map(col => (
                          <option key={`date-${col}`} value={col}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="inspector-label" style={{ fontSize: '11px', marginBottom: '4px', display: 'block' }}>
                        Milestone Column
                      </label>
                      <select
                        className="inspector-select"
                        value={timelineMapping?.milestoneCol || ''}
                        onChange={(e) => handleTimelineFieldChange('milestoneCol', e.target.value)}
                      >
                        <option value="">Auto-detect</option>
                        {columns.map(col => (
                          <option key={`milestone-${col}`} value={col}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="inspector-label" style={{ fontSize: '11px', marginBottom: '4px', display: 'block' }}>
                        Category Column
                      </label>
                      <select
                        className="inspector-select"
                        value={timelineMapping?.categoryCol || ''}
                        onChange={(e) => handleTimelineFieldChange('categoryCol', e.target.value)}
                      >
                        <option value="">Auto-detect</option>
                        {columns.map(col => (
                          <option key={`cat-${col}`} value={col}>{col}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="inspector-label" style={{ fontSize: '11px', marginBottom: '4px', display: 'block' }}>
                        Status Column
                      </label>
                      <select
                        className="inspector-select"
                        value={timelineMapping?.statusCol || ''}
                        onChange={(e) => handleTimelineFieldChange('statusCol', e.target.value)}
                      >
                        <option value="">Auto-detect</option>
                        {columns.map(col => (
                          <option key={`status-${col}`} value={col}>{col}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div className="inspector-section">
                <label className="inspector-label">Timeline Tips</label>
                <div className="tips-card">
                  <p>• Filter events by <strong>Category pills</strong> or <strong>Status buttons</strong>.</p>
                  <p>• Click any milestone card to open the <strong>Detailed Drawer</strong>.</p>
                  <p>• Events are automatically ordered by chronological date.</p>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </aside>
  );
}
