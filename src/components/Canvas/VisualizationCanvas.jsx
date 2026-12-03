// src/components/Canvas/VisualizationCanvas.jsx
import React from 'react';
import {
  BarChart3,
  LayoutDashboard,
  Network,
  Calendar,
  Table,
  Maximize2,
  Minimize2,
  RotateCcw
} from 'lucide-react';

import InteractiveChart from '../Visualizers/InteractiveChart';
import DashboardView from '../Visualizers/DashboardView';
import MindMapView from '../Visualizers/MindMapView';
import TimelineView from '../Visualizers/TimelineView';
import ComparisonTableView from '../Visualizers/ComparisonTableView';
import { DEFAULT_PALETTE } from '../../constants/palettes';

export default function VisualizationCanvas({
  viewMode,
  onViewModeChange,
  dataset,
  config,
  onConfigChange,
  mindMapData,
  onMindMapChange,
  palette = DEFAULT_PALETTE,
  activeFilter,
  onSelectCategory,
  onCellEdit,
  onAddRow,
  onDeleteRow,
  selectedNodeId,
  onSelectNode,
  timelineMapping,
  svgRef,
  onRecordHistory,
  isFullscreen,
  onToggleFullscreen
}) {
  return (
    <main className={`chartzee-canvas-area ${isFullscreen ? 'is-fullscreen' : ''}`}>
      {/* Top View Mode Navigation Bar */}
      <div className="canvas-header-nav">
        <div className="view-mode-tabs" role="tablist" aria-label="Visualization views">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'chart'}
            className={`view-tab ${viewMode === 'chart' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('chart')}
          >
            <BarChart3 size={16} />
            <span>Chart</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'dashboard'}
            className={`view-tab ${viewMode === 'dashboard' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('dashboard')}
          >
            <LayoutDashboard size={16} />
            <span>Dashboard</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'mindmap'}
            className={`view-tab ${viewMode === 'mindmap' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('mindmap')}
          >
            <Network size={16} />
            <span>Mind Map</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'timeline'}
            className={`view-tab ${viewMode === 'timeline' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('timeline')}
          >
            <Calendar size={16} />
            <span>Timeline</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'table'}
            className={`view-tab ${viewMode === 'table' ? 'is-active' : ''}`}
            onClick={() => onViewModeChange('table')}
          >
            <Table size={16} />
            <span>Data Grid</span>
          </button>
        </div>

        {/* Canvas Quick Tools */}
        <div className="canvas-header-tools">
          {activeFilter && (
            <button
              type="button"
              className="btn-filter-pill-reset"
              onClick={() => onSelectCategory(null, null)}
              title="Click to clear cross-filter"
            >
              <RotateCcw size={13} />
              <span>Filter: {activeFilter.value}</span>
            </button>
          )}

          <button
            type="button"
            className="btn-tool-icon"
            onClick={onToggleFullscreen}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Canvas'}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Canvas'}
          >
            {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
          </button>
        </div>
      </div>

      {/* Main View Render Surface */}
      <div className="canvas-viewport">
        {viewMode === 'chart' && (
          <InteractiveChart
            dataset={dataset}
            config={config}
            onConfigChange={onConfigChange}
            palette={palette}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
            svgRef={svgRef}
            customWidth={880}
            customHeight={540}
          />
        )}

        {viewMode === 'dashboard' && (
          <DashboardView
            dataset={dataset}
            config={config}
            onConfigChange={onConfigChange}
            palette={palette}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
            onCellEdit={onCellEdit}
            onAddRow={onAddRow}
            onDeleteRow={onDeleteRow}
            svgRef={svgRef}
          />
        )}

        {viewMode === 'mindmap' && (
          <MindMapView
            mindMapData={mindMapData}
            onChange={onMindMapChange}
            onRecordHistory={onRecordHistory}
            selectedNodeId={selectedNodeId}
            onSelectNode={onSelectNode}
            svgRef={svgRef}
            customWidth={1000}
            customHeight={640}
          />
        )}

        {viewMode === 'timeline' && (
          <TimelineView
            dataset={dataset}
            palette={palette}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
            timelineMapping={timelineMapping}
            svgRef={svgRef}
          />
        )}

        {viewMode === 'table' && (
          <ComparisonTableView
            dataset={dataset}
            onCellEdit={onCellEdit}
            onAddRow={onAddRow}
            onDeleteRow={onDeleteRow}
            activeFilter={activeFilter}
            onSelectCategory={onSelectCategory}
          />
        )}
      </div>
    </main>
  );
}
