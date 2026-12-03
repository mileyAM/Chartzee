// src/components/Visualizers/DashboardView.jsx
import React, { useMemo } from 'react';
import { TrendingUp, Award, Layers, Hash } from 'lucide-react';
import InteractiveChart from './InteractiveChart';
import ComparisonTableView from './ComparisonTableView';
import { DEFAULT_PALETTE } from '../../constants/palettes';

export default function DashboardView({
  dataset,
  config,
  palette = DEFAULT_PALETTE,
  activeFilter,
  onSelectCategory,
  onCellEdit,
  svgRef,
  onAddRow,
  onDeleteRow
}) {
  const { columns, columnMetadata, rows } = dataset || { columns: [], columnMetadata: {}, rows: [] };

  const xCol = config.xCol || (columns.find(c => columnMetadata[c]?.type === 'category' || columnMetadata[c]?.type === 'date') || columns[0]);
  const numericCols = useMemo(() => {
    return columns.filter(c => columnMetadata[c]?.isNumeric && c !== xCol);
  }, [columns, columnMetadata, xCol]);

  const primaryMetric = config.yCols && config.yCols[0] ? config.yCols[0] : numericCols[0];
  const secondaryMetric = numericCols.length > 1 ? (config.yCols?.[1] || numericCols[1]) : primaryMetric;

  // Filtered rows
  const displayRows = useMemo(() => {
    if (!rows || rows.length === 0) return [];
    if (!activeFilter || !activeFilter.column) return rows;
    return rows.filter(r => String(r[activeFilter.column]) === String(activeFilter.value));
  }, [rows, activeFilter]);

  // KPI Calculations
  const kpis = useMemo(() => {
    if (displayRows.length === 0 || !primaryMetric) {
      return { total: 0, avg: 0, max: 0, min: 0, count: 0 };
    }

    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    let validCount = 0;

    displayRows.forEach(r => {
      const val = Number(r[primaryMetric]);
      if (!isNaN(val)) {
        sum += val;
        validCount++;
        if (val > max) max = val;
        if (val < min) min = val;
      }
    });

    return {
      total: sum,
      avg: validCount > 0 ? (sum / validCount).toFixed(1) : 0,
      max: max !== -Infinity ? max : 0,
      min: min !== Infinity ? min : 0,
      count: displayRows.length
    };
  }, [displayRows, primaryMetric]);

  if (!rows || rows.length === 0) {
    return (
      <div className="empty-state-canvas">
        <div className="empty-state-icon">📈</div>
        <h3>No Data for Dashboard</h3>
        <p>Supply structured tabular data on the left to generate the unified dashboard.</p>
      </div>
    );
  }

  return (
    <div className="dashboard-view-container">
      {/* Active Cross-Filter Banner */}
      {activeFilter && (
        <div className="dashboard-filter-banner">
          <div className="filter-banner-text">
            <span>Linked Cross-Filter Active:</span>
            <strong>{activeFilter.column} = "{activeFilter.value}"</strong>
            <span className="filter-count">({displayRows.length} of {rows.length} rows)</span>
          </div>
          <button
            type="button"
            className="btn-clear-dashboard-filter"
            onClick={() => onSelectCategory && onSelectCategory(null, null)}
          >
            ✕ Reset Filter to Show All Data
          </button>
        </div>
      )}

      {/* Row 1: KPI Summary Cards */}
      <div className="kpi-cards-grid">
        <div className="kpi-card">
          <div className="kpi-icon-wrapper kpi-icon-purple">
            <TrendingUp size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Total {primaryMetric}</span>
            <span className="kpi-value">{kpis.total.toLocaleString()}</span>
            <span className="kpi-subtitle">Sum of current selection</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrapper kpi-icon-cyan">
            <Award size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Average {primaryMetric}</span>
            <span className="kpi-value">{kpis.avg}</span>
            <span className="kpi-subtitle">Mean per {xCol}</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrapper kpi-icon-green">
            <Layers size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Max / Peak Value</span>
            <span className="kpi-value">{kpis.max.toLocaleString()}</span>
            <span className="kpi-subtitle">Highest recorded entry</span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-icon-wrapper kpi-icon-amber">
            <Hash size={20} />
          </div>
          <div className="kpi-content">
            <span className="kpi-title">Active Records</span>
            <span className="kpi-value">{kpis.count}</span>
            <span className="kpi-subtitle">Rows matching filter</span>
          </div>
        </div>
      </div>

      {/* Row 2: Linked Visualizations */}
      <div className="dashboard-charts-grid">
        {/* Widget 1: Primary Comparison Chart */}
        <div className="dashboard-widget-card widget-primary">
          <div className="widget-header">
            <h4>Primary Trend: {primaryMetric} by {xCol}</h4>
            <span className="widget-tag">Click bar to cross-filter</span>
          </div>
          <div className="widget-body">
            <InteractiveChart
              dataset={dataset}
              config={{
                ...config,
                chartType: config.chartType === 'donut' || config.chartType === 'pie' ? 'bar' : (config.chartType || 'bar'),
                xCol,
                yCols: [primaryMetric]
              }}
              palette={palette}
              activeFilter={activeFilter}
              onSelectCategory={onSelectCategory}
              svgRef={svgRef}
              customWidth={560}
              customHeight={320}
            />
          </div>
        </div>

        {/* Widget 2: Proportional Donut Breakdown */}
        <div className="dashboard-widget-card widget-secondary">
          <div className="widget-header">
            <h4>Proportional Share ({secondaryMetric})</h4>
            <span className="widget-tag">Click slice to cross-filter</span>
          </div>
          <div className="widget-body">
            <InteractiveChart
              dataset={dataset}
              config={{
                ...config,
                chartType: 'donut',
                xCol,
                yCols: [secondaryMetric]
              }}
              palette={palette}
              activeFilter={activeFilter}
              onSelectCategory={onSelectCategory}
              customWidth={420}
              customHeight={320}
            />
          </div>
        </div>
      </div>

      {/* Row 3: Synchronized Comparison Table */}
      <div className="dashboard-table-card">
        <div className="widget-header">
          <h4>Synchronized Data Explorer</h4>
          <span className="widget-tag">Double-click any cell to edit &amp; update charts live</span>
        </div>
        <div className="dashboard-table-body">
          <ComparisonTableView
            dataset={{
              columns,
              columnMetadata,
              rows: displayRows
            }}
            onCellEdit={onCellEdit}
            onAddRow={onAddRow}
            onDeleteRow={onDeleteRow}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
            isCompact={true}
          />
        </div>
      </div>
    </div>
  );
}
