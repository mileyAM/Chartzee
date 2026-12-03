// src/components/Header.jsx
import React from 'react';
import {
  Undo2,
  Redo2,
  Download,
  FolderOpen,
  Sparkles,
  Sun,
  Moon,
  RotateCcw,
  PlusCircle
} from 'lucide-react';
import ChartzeeLogo from './ChartzeeLogo';

export default function Header({
  projectName,
  onProjectNameChange,
  lastSavedTime,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onOpenSamples,
  onOpenProjects,
  onOpenExport,
  onNewProject,
  theme,
  onToggleTheme,
  onResetFilters,
  activeFilter
}) {
  return (
    <header className="chartzee-header">
      {/* Brand & Project Identity */}
      <div className="header-brand-section">
        <div className="brand-logo-wrap">
          <ChartzeeLogo size={38} showWordmark={true} showTagline={false} />
          <span className="brand-name" style={{ display: 'none' }}>Chartzee</span>
        </div>

        <div className="header-divider" />

        {/* Editable Project Name */}
        <div className="project-title-box">
          <input
            type="text"
            className="project-name-input"
            value={projectName}
            onChange={(e) => onProjectNameChange(e.target.value)}
            title="Click to rename project"
            aria-label="Project name"
          />
          {lastSavedTime && (
            <span className="save-status-pill">
              <span className="save-dot" />
              <span>Saved locally {lastSavedTime}</span>
            </span>
          )}
        </div>
      </div>

      {/* Center / Actions Bar */}
      <div className="header-center-actions">
        {/* Undo / Redo */}
        <div className="btn-group undo-group">
          <button
            type="button"
            className="btn-header-icon"
            onClick={onUndo}
            disabled={!canUndo}
            title="Undo edit (Ctrl+Z)"
            aria-label="Undo edit"
          >
            <Undo2 size={16} />
          </button>
          <button
            type="button"
            className="btn-header-icon"
            onClick={onRedo}
            disabled={!canRedo}
            title="Redo edit (Ctrl+Y)"
            aria-label="Redo edit"
          >
            <Redo2 size={16} />
          </button>
        </div>

        {/* Active Filter Clear if set */}
        {activeFilter && (
          <button
            type="button"
            className="btn-header-filter-active"
            onClick={onResetFilters}
            title="Reset active category filter"
          >
            <RotateCcw size={14} />
            <span>Reset Filter</span>
          </button>
        )}
      </div>

      {/* Right Navigation & Export */}
      <div className="header-right-actions">
        <button
          type="button"
          className="btn-header"
          onClick={onNewProject}
          title="Start fresh project"
        >
          <PlusCircle size={15} />
          <span>New</span>
        </button>

        <button
          type="button"
          className="btn-header"
          onClick={onOpenSamples}
          title="Explore example datasets & mind map"
        >
          <Sparkles size={15} />
          <span>Examples</span>
        </button>

        <button
          type="button"
          className="btn-header"
          onClick={onOpenProjects}
          title="Open saved projects or import JSON"
        >
          <FolderOpen size={15} />
          <span>Projects</span>
        </button>

        <button
          type="button"
          className="btn-header btn-header-export"
          onClick={onOpenExport}
          title="Export graphic (PNG/SVG) or data (CSV/JSON)"
        >
          <Download size={15} />
          <span>Export</span>
        </button>

        <button
          type="button"
          className="btn-header-icon theme-toggle-btn"
          onClick={onToggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          aria-label={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
        </button>
      </div>
    </header>
  );
}
