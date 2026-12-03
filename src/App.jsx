// src/App.jsx
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import './App.css';
import Header from './components/Header';
import SourcePanel from './components/Sidebar/SourcePanel';
import VisualizationCanvas from './components/Canvas/VisualizationCanvas';
import ContextualControls from './components/Inspector/ContextualControls';
import ExamplesModal from './components/Modals/ExamplesModal';
import ExportModal from './components/Modals/ExportModal';
import ProjectManagerModal from './components/Modals/ProjectManagerModal';
import ErrorBoundary from './components/ErrorBoundary';

import {
  detectInputType,
  parseDelimitedText,
  analyzeDataset,
  parseOutlineToMindMap,
  serializeToCSV,
  serializeMindMapToOutline,
  generateRecommendations,
  remediateMissingValues
} from './utils/dataParser';
import { SAMPLES } from './constants/sampleData';
import { PALETTES, DEFAULT_PALETTE } from './constants/palettes';

const STORAGE_PROJECTS_KEY = 'chartzee_saved_projects_v1';
const STORAGE_CURRENT_KEY = 'chartzee_workspace_state_v1';

const DEFAULT_CHART_CONFIG = {
  chartType: 'bar',
  xCol: 'Quarter',
  yCols: ['Revenue ($M)', 'Net Profit ($M)'],
  isStacked: false,
  fillArea: true
};

const EMPTY_TIMELINE_MAPPING = {
  dateCol: '',
  milestoneCol: '',
  categoryCol: '',
  statusCol: ''
};

/**
 * Loads the persisted workspace state from localStorage with safe fallback.
 */
function loadInitialWorkspace() {
  try {
    const raw = localStorage.getItem(STORAGE_CURRENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

/**
 * Formats the current local timestamp for the header save indicator.
 */
function formatSaveTimestamp() {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

/**
 * Safely writes a serialized JSON payload to localStorage.
 * Returns true only when persistence succeeds (guards against quota errors).
 */
function safeLocalStorageSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/**
 * Root Chartzee application shell coordinating state, persistence, history,
 * keyboard shortcuts, and 3-column studio panels.
 */
export default function App() {
  const initialWorkspace = useMemo(() => loadInitialWorkspace(), []);

  // Theme state
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('chartzee_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  // Project identity
  const [projectName, setProjectName] = useState(
    () => initialWorkspace?.projectName || 'Quarterly Revenue & Margin'
  );
  const [currentProjectId, setCurrentProjectId] = useState(
    () => initialWorkspace?.currentProjectId || null
  );
  const [lastSavedTime, setLastSavedTime] = useState(null);
  const [saveToast, setSaveToast] = useState(null);

  // Raw Input & Parsed Data
  const [rawText, setRawText] = useState(
    () => (typeof initialWorkspace?.rawText === 'string' ? initialWorkspace.rawText : SAMPLES[0].text)
  );
  const [detectedType, setDetectedType] = useState(() => {
    const initialText = typeof initialWorkspace?.rawText === 'string' ? initialWorkspace.rawText : SAMPLES[0].text;
    return detectInputType(initialText);
  });
  const [dataset, setDataset] = useState(() => {
    const initialText = typeof initialWorkspace?.rawText === 'string' ? initialWorkspace.rawText : SAMPLES[0].text;
    return detectInputType(initialText) === 'mindmap'
      ? { columns: [], columnMetadata: {}, rows: [], missingValues: [], rawCount: 0 }
      : parseDelimitedText(initialText);
  });
  const [mindMapData, setMindMapData] = useState(() => {
    if (initialWorkspace?.mindMapData?.nodes) {
      return initialWorkspace.mindMapData;
    }
    const initialText = typeof initialWorkspace?.rawText === 'string' ? initialWorkspace.rawText : SAMPLES[0].text;
    return detectInputType(initialText) === 'mindmap'
      ? parseOutlineToMindMap(initialText)
      : parseOutlineToMindMap('');
  });

  // Active View & Configuration
  const [viewMode, setViewMode] = useState(
    () => initialWorkspace?.viewMode || 'chart'
  );
  const [chartConfig, setChartConfig] = useState(
    () => initialWorkspace?.chartConfig || DEFAULT_CHART_CONFIG
  );
  const [palette, setPalette] = useState(() => {
    const savedId = initialWorkspace?.paletteId;
    return (savedId && PALETTES[savedId]) ? PALETTES[savedId] : DEFAULT_PALETTE;
  });
  const [activeFilter, setActiveFilter] = useState(null); // { column, value }
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Mind Map selection & Timeline column mapping
  const [selectedMindMapNodeId, setSelectedMindMapNodeId] = useState(null);
  const [timelineMapping, setTimelineMapping] = useState(
    () => initialWorkspace?.timelineMapping || EMPTY_TIMELINE_MAPPING
  );

  // Collapsible side panels
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [rightCollapsed, setRightCollapsed] = useState(false);

  // Modals & Saved Projects List
  const [isSamplesModalOpen, setIsSamplesModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);
  const [projectsList, setProjectsList] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROJECTS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Undo / Redo History Stack
  const [history, setHistory] = useState({
    past: [],
    future: []
  });

  const svgRef = useRef(null);
  const hasMountedRef = useRef(false);
  const toastTimerRef = useRef(null);

  // Sync theme attribute to HTML root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('chartzee_theme', theme);
    } catch {
      // ignore storage quota errors
    }
  }, [theme]);

  // Clear toast timeout on unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Persist current workspace snapshot to localStorage
  const persistWorkspace = useCallback((showToast = false) => {
    const payload = {
      projectName,
      currentProjectId,
      rawText,
      viewMode,
      chartConfig,
      mindMapData,
      paletteId: palette.id,
      timelineMapping
    };
    const saved = safeLocalStorageSet(STORAGE_CURRENT_KEY, payload);
    if (saved) {
      setLastSavedTime(formatSaveTimestamp());
      if (showToast) {
        setSaveToast('Workspace saved locally');
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        toastTimerRef.current = setTimeout(() => setSaveToast(null), 2000);
      }
    } else if (showToast) {
      setSaveToast('Unable to save (storage quota exceeded)');
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => setSaveToast(null), 2800);
    }
    return saved;
  }, [projectName, currentProjectId, rawText, viewMode, chartConfig, mindMapData, palette.id, timelineMapping]);

  // Debounced auto-save whenever workspace state changes
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return undefined;
    }
    const timer = setTimeout(() => {
      persistWorkspace(false);
    }, 450);
    return () => clearTimeout(timer);
  }, [persistWorkspace]);

  // Helper to push current state snapshot onto Undo stack
  const pushHistory = useCallback(() => {
    setHistory(prev => ({
      past: [...prev.past.slice(-20), { rawText, viewMode, chartConfig, mindMapData, projectName }],
      future: []
    }));
  }, [rawText, viewMode, chartConfig, mindMapData, projectName]);

  // Chart config updater that records Undo history
  const handleChartConfigChange = useCallback((nextConfigOrUpdater) => {
    pushHistory();
    setChartConfig(prev =>
      typeof nextConfigOrUpdater === 'function'
        ? nextConfigOrUpdater(prev)
        : nextConfigOrUpdater
    );
  }, [pushHistory]);

  // Parse raw text whenever it changes
  const handleRawTextChange = useCallback((text, shouldRecordHistory = true) => {
    if (shouldRecordHistory) {
      pushHistory();
    }

    setRawText(text);
    const type = detectInputType(text);
    setDetectedType(type);

    if (type === 'mindmap') {
      const map = parseOutlineToMindMap(text);
      setDataset({ columns: [], columnMetadata: {}, rows: [], missingValues: [], rawCount: 0 });
      setMindMapData(map);
      setSelectedMindMapNodeId(null);
      setViewMode('mindmap');
    } else {
      const data = parseDelimitedText(text);
      setDataset(data);
      setTimelineMapping(EMPTY_TIMELINE_MAPPING);
      // Auto-set axes if needed
      if (data.columns && data.columns.length > 0) {
        const x = data.columns.find(c => data.columnMetadata[c]?.type === 'category' || data.columnMetadata[c]?.type === 'date') || data.columns[0];
        const numCols = data.columns.filter(c => data.columnMetadata[c]?.isNumeric && c !== x);
        setChartConfig(prev => ({
          ...prev,
          xCol: x,
          yCols: numCols.length > 0 ? numCols.slice(0, 2) : []
        }));
      }
    }
  }, [pushHistory]);

  // Handle cell edit in Data Table (pure state updates, RFC-4180 CSV sync, re-analyzed metadata)
  const handleCellEdit = useCallback((rowId, col, newValue) => {
    pushHistory();

    const newRows = dataset.rows.map(r => {
      if (r._id === rowId) {
        const strVal = newValue === null || newValue === undefined ? '' : String(newValue);
        const trimmed = strVal.trim();
        if (trimmed === '') {
          return { ...r, [col]: null };
        }
        const cleanNum = trimmed.replace(/[$,€£%]/g, '').replace(/,/g, '').trim();
        const parsed = cleanNum !== '' && !isNaN(Number(cleanNum)) ? Number(cleanNum) : trimmed;
        return { ...r, [col]: parsed };
      }
      return r;
    });

    const analyzed = analyzeDataset(dataset.columns, newRows);
    setDataset(analyzed);
    setRawText(serializeToCSV(analyzed.columns, analyzed.rows));
  }, [dataset, pushHistory]);

  // Add a new row to the tabular dataset
  const handleAddRow = useCallback(() => {
    if (!dataset?.columns || dataset.columns.length === 0) return;
    pushHistory();

    const maxId = dataset.rows.reduce((max, r) => Math.max(max, Number(r._id) || 0), 0);
    const newRow = { _id: maxId + 1 };
    dataset.columns.forEach(col => {
      newRow[col] = dataset.columnMetadata[col]?.isNumeric ? 0 : '';
    });

    const analyzed = analyzeDataset(dataset.columns, [...dataset.rows, newRow]);
    setDataset(analyzed);
    setRawText(serializeToCSV(analyzed.columns, analyzed.rows));
  }, [dataset, pushHistory]);

  // Delete a row from the tabular dataset
  const handleDeleteRow = useCallback((rowId) => {
    if (!dataset?.columns || dataset.columns.length === 0) return;
    pushHistory();

    const remainingRows = dataset.rows.filter(r => r._id !== rowId);
    const analyzed = analyzeDataset(dataset.columns, remainingRows);
    setDataset(analyzed);
    setRawText(serializeToCSV(analyzed.columns, analyzed.rows));
  }, [dataset, pushHistory]);

  // Handle Mind Map Edits (sync structural/label edits back to rawText outline)
  const handleMindMapChange = useCallback((newMapData) => {
    setMindMapData(newMapData);
    if (detectedType === 'mindmap' && Array.isArray(newMapData?.nodes) && newMapData.nodes.length > 0) {
      const nextOutline = serializeMindMapToOutline(newMapData);
      if (nextOutline && nextOutline !== rawText) {
        setRawText(nextOutline);
      }
    }
  }, [detectedType, rawText]);

  // Update a single Mind Map node's properties (notes, color, label)
  const handleUpdateMindMapNode = useCallback((nodeId, patch) => {
    if (!nodeId || !patch) return;
    pushHistory();

    const nextNodes = (mindMapData.nodes || []).map(n =>
      n.id === nodeId ? { ...n, ...patch } : n
    );
    const nextMap = { ...mindMapData, nodes: nextNodes };
    setMindMapData(nextMap);

    if (patch.label !== undefined && detectedType === 'mindmap') {
      const nextOutline = serializeMindMapToOutline(nextMap);
      if (nextOutline && nextOutline !== rawText) {
        setRawText(nextOutline);
      }
    }
  }, [mindMapData, detectedType, rawText, pushHistory]);

  const recordMindMapHistory = useCallback(() => {
    pushHistory();
  }, [pushHistory]);

  // Selected Mind Map node object for ContextualControls
  const selectedMindMapNode = useMemo(() => {
    if (!selectedMindMapNodeId || !Array.isArray(mindMapData?.nodes)) return null;
    return mindMapData.nodes.find(n => n.id === selectedMindMapNodeId) || null;
  }, [mindMapData, selectedMindMapNodeId]);

  // Undo / Redo Handlers
  const handleUndo = useCallback(() => {
    if (history.past.length === 0) return;
    const previous = history.past[history.past.length - 1];
    const newPast = history.past.slice(0, -1);

    setHistory(prev => ({
      past: newPast,
      future: [{ rawText, viewMode, chartConfig, mindMapData, projectName }, ...prev.future]
    }));

    setRawText(previous.rawText);
    setViewMode(previous.viewMode);
    setChartConfig(previous.chartConfig);
    setMindMapData(previous.mindMapData);
    setProjectName(previous.projectName);

    const type = detectInputType(previous.rawText);
    setDetectedType(type);
    if (type !== 'mindmap') {
      setDataset(parseDelimitedText(previous.rawText));
    }
  }, [history, rawText, viewMode, chartConfig, mindMapData, projectName]);

  const handleRedo = useCallback(() => {
    if (history.future.length === 0) return;
    const next = history.future[0];
    const newFuture = history.future.slice(1);

    setHistory(prev => ({
      past: [...prev.past, { rawText, viewMode, chartConfig, mindMapData, projectName }],
      future: newFuture
    }));

    setRawText(next.rawText);
    setViewMode(next.viewMode);
    setChartConfig(next.chartConfig);
    setMindMapData(next.mindMapData);
    setProjectName(next.projectName);

    const type = detectInputType(next.rawText);
    setDetectedType(type);
    if (type !== 'mindmap') {
      setDataset(parseDelimitedText(next.rawText));
    }
  }, [history, rawText, viewMode, chartConfig, mindMapData, projectName]);

  // Global keyboard shortcuts (Undo, Redo, Quick Save, Escape)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target?.tagName;
      const isEditable =
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        Boolean(e.target?.isContentEditable);

      if (e.key === 'Escape') {
        if (isSamplesModalOpen || isExportModalOpen || isProjectsModalOpen) {
          setIsSamplesModalOpen(false);
          setIsExportModalOpen(false);
          setIsProjectsModalOpen(false);
        } else if (isFullscreen) {
          setIsFullscreen(false);
        }
        return;
      }

      const isMod = e.ctrlKey || e.metaKey;
      if (!isMod) return;

      const key = e.key.toLowerCase();

      if (key === 's') {
        e.preventDefault();
        persistWorkspace(true);
        return;
      }

      if (isEditable) return;

      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      } else if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        handleRedo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isSamplesModalOpen,
    isExportModalOpen,
    isProjectsModalOpen,
    isFullscreen,
    persistWorkspace,
    handleUndo,
    handleRedo
  ]);

  // Recommendations calculation
  const recommendations = useMemo(() => {
    return generateRecommendations(dataset, detectedType);
  }, [dataset, detectedType]);

  // Apply recommendation
  const handleApplyRecommendation = useCallback((recView, recChartType) => {
    setViewMode(recView);
    if (recChartType) {
      handleChartConfigChange(prev => ({ ...prev, chartType: recChartType }));
    }
  }, [handleChartConfigChange]);

  // Missing Value Remediation (with Undo history & RFC-4180 CSV serialization)
  const handleRemediate = useCallback((strategy) => {
    pushHistory();
    const remediated = remediateMissingValues(dataset, strategy);
    setDataset(remediated);
    setRawText(serializeToCSV(remediated.columns, remediated.rows));
  }, [dataset, pushHistory]);

  // Load a sample
  const handleSelectSample = useCallback((sample) => {
    pushHistory();
    setProjectName(sample.name);
    setRawText(sample.text);
    const type = detectInputType(sample.text);
    setDetectedType(type);
    setTimelineMapping(EMPTY_TIMELINE_MAPPING);
    setSelectedMindMapNodeId(null);

    if (type === 'mindmap') {
      const map = parseOutlineToMindMap(sample.text);
      setDataset({ columns: [], columnMetadata: {}, rows: [], missingValues: [], rawCount: 0 });
      setMindMapData(map);
      setViewMode('mindmap');
    } else {
      const parsed = parseDelimitedText(sample.text);
      setDataset(parsed);
      setViewMode(sample.recommendedView || 'chart');

      const x = parsed.columns.find(c => parsed.columnMetadata[c]?.type === 'category' || parsed.columnMetadata[c]?.type === 'date') || parsed.columns[0];
      const numCols = parsed.columns.filter(c => parsed.columnMetadata[c]?.isNumeric && c !== x);
      setChartConfig({
        chartType: 'bar',
        xCol: x,
        yCols: numCols.slice(0, 2),
        isStacked: false,
        fillArea: true
      });
    }

    setActiveFilter(null);
  }, [pushHistory]);

  // Save current project locally (supports Update Active or Save as New)
  const handleSaveCurrentProject = useCallback((name, asNew = false) => {
    const newId = (!asNew && currentProjectId) ? currentProjectId : `proj_${Date.now()}`;
    const newProj = {
      id: newId,
      name,
      updatedAt: new Date().toISOString(),
      rawText,
      viewMode,
      chartConfig,
      mindMapData,
      paletteId: palette.id,
      timelineMapping
    };

    const updatedList = [newProj, ...projectsList.filter(p => p.id !== newId)];
    const saved = safeLocalStorageSet(STORAGE_PROJECTS_KEY, updatedList);
    if (saved) {
      setProjectsList(updatedList);
      setCurrentProjectId(newId);
      setProjectName(name);
      setLastSavedTime(formatSaveTimestamp());
    }
  }, [currentProjectId, rawText, viewMode, chartConfig, mindMapData, palette.id, timelineMapping, projectsList]);

  // Load saved project
  const handleLoadProject = useCallback((proj) => {
    setCurrentProjectId(proj.id);
    setProjectName(proj.name);
    setRawText(proj.rawText || '');
    setViewMode(proj.viewMode || 'chart');
    if (proj.chartConfig) setChartConfig(proj.chartConfig);
    if (proj.mindMapData) setMindMapData(proj.mindMapData);
    setPalette((proj.paletteId && PALETTES[proj.paletteId]) ? PALETTES[proj.paletteId] : DEFAULT_PALETTE);
    setActiveFilter(null);
    setSelectedMindMapNodeId(null);
    setTimelineMapping(proj.timelineMapping || EMPTY_TIMELINE_MAPPING);

    const type = detectInputType(proj.rawText || '');
    setDetectedType(type);
    if (type !== 'mindmap') {
      setDataset(parseDelimitedText(proj.rawText || ''));
    }
  }, []);

  // Delete project
  const handleDeleteProject = useCallback((projId) => {
    const nextList = projectsList.filter(p => p.id !== projId);
    setProjectsList(nextList);
    safeLocalStorageSet(STORAGE_PROJECTS_KEY, nextList);
    if (currentProjectId === projId) {
      setCurrentProjectId(null);
    }
  }, [projectsList, currentProjectId]);

  // Import JSON project
  const handleImportProjectJSON = useCallback((imported) => {
    if (imported.name) setProjectName(imported.name);
    if (typeof imported.rawText === 'string') {
      setRawText(imported.rawText);
      const type = detectInputType(imported.rawText);
      setDetectedType(type);
      if (type !== 'mindmap') {
        setDataset(parseDelimitedText(imported.rawText));
      }
    }
    if (imported.mindMapData) setMindMapData(imported.mindMapData);
    if (imported.viewMode) setViewMode(imported.viewMode);
    if (imported.chartConfig) setChartConfig(imported.chartConfig);
    if (imported.paletteId && PALETTES[imported.paletteId]) {
      setPalette(PALETTES[imported.paletteId]);
    }
    setActiveFilter(null);
    setSelectedMindMapNodeId(null);
    setTimelineMapping(imported.timelineMapping || EMPTY_TIMELINE_MAPPING);
  }, []);

  // New clean project
  const handleNewProject = useCallback(() => {
    pushHistory();
    setProjectName('Untitled Visualization');
    setCurrentProjectId(null);
    setRawText('');
    setDataset({ columns: [], columnMetadata: {}, rows: [], missingValues: [], rawCount: 0 });
    setMindMapData({ nodes: [], edges: [], rootId: null });
    setActiveFilter(null);
    setSelectedMindMapNodeId(null);
    setTimelineMapping(EMPTY_TIMELINE_MAPPING);
    setDetectedType('empty');
  }, [pushHistory]);

  // Cross filter category selection
  const handleSelectCategory = useCallback((column, value) => {
    if (!column || !value) {
      setActiveFilter(null);
    } else {
      setActiveFilter({ column, value });
    }
  }, []);

  // Full project state object for export
  const currentProjectState = useMemo(() => ({
    name: projectName,
    rawText,
    viewMode,
    chartConfig,
    mindMapData,
    paletteId: palette.id,
    timelineMapping,
    activeFilter
  }), [projectName, rawText, viewMode, chartConfig, mindMapData, palette.id, timelineMapping, activeFilter]);

  return (
    <div className={`chartzee-app-root theme-${theme}`}>
      {/* Global Header */}
      <Header
        projectName={projectName}
        onProjectNameChange={setProjectName}
        lastSavedTime={lastSavedTime}
        canUndo={history.past.length > 0}
        canRedo={history.future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onOpenSamples={() => setIsSamplesModalOpen(true)}
        onOpenProjects={() => setIsProjectsModalOpen(true)}
        onOpenExport={() => setIsExportModalOpen(true)}
        onNewProject={handleNewProject}
        theme={theme}
        onToggleTheme={() => setTheme(t => (t === 'dark' ? 'light' : 'dark'))}
        onResetFilters={() => setActiveFilter(null)}
        activeFilter={activeFilter}
      />

      {/* Subtle Quick-Save Toast */}
      {saveToast && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            bottom: '20px',
            right: '20px',
            zIndex: 1200,
            padding: '8px 14px',
            borderRadius: '10px',
            background: 'var(--bg-card, #0f1f38)',
            border: '1px solid var(--border-subtle, rgba(255,255,255,0.14))',
            color: 'var(--text-primary, #f8fafc)',
            fontSize: '0.8rem',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)'
          }}
        >
          {saveToast}
        </div>
      )}

      {/* Main 3-Column Studio Layout */}
      <ErrorBoundary fallbackTitle="Workspace encountered an error" onReset={handleNewProject}>
        <div className="chartzee-workspace-layout">
          {/* Left Column: Source Information & Raw Input */}
          <SourcePanel
            rawText={rawText}
            onRawTextChange={handleRawTextChange}
            detectedType={detectedType}
            dataset={dataset}
            recommendations={recommendations}
            currentView={viewMode}
            currentChartType={chartConfig.chartType}
            onApplyRecommendation={handleApplyRecommendation}
            onRemediate={handleRemediate}
            onFileUpload={(content, filename) => {
              setProjectName(filename.replace(/\.[^/.]+$/, ''));
              handleRawTextChange(content);
            }}
            isCollapsed={leftCollapsed}
            onToggleCollapse={() => setLeftCollapsed(v => !v)}
          />

          {/* Center Column: Interactive Visualization Canvas */}
          <ErrorBoundary fallbackTitle="Visualization failed to render" onReset={() => setViewMode('table')}>
            <VisualizationCanvas
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              dataset={dataset}
              config={chartConfig}
              onConfigChange={handleChartConfigChange}
              mindMapData={mindMapData}
              onMindMapChange={handleMindMapChange}
              palette={palette}
              activeFilter={activeFilter}
              onSelectCategory={handleSelectCategory}
              onCellEdit={handleCellEdit}
              onAddRow={handleAddRow}
              onDeleteRow={handleDeleteRow}
              selectedNodeId={selectedMindMapNodeId}
              onSelectNode={setSelectedMindMapNodeId}
              timelineMapping={timelineMapping}
              svgRef={svgRef}
              onRecordHistory={recordMindMapHistory}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => setIsFullscreen(f => !f)}
            />
          </ErrorBoundary>

          {/* Right Column: Contextual Inspector */}
          <ContextualControls
            currentView={viewMode}
            dataset={dataset}
            config={chartConfig}
            onConfigChange={handleChartConfigChange}
            currentPalette={palette}
            onPaletteChange={setPalette}
            activeFilter={activeFilter}
            onResetFilters={() => setActiveFilter(null)}
            selectedMindMapNode={selectedMindMapNode}
            onUpdateMindMapNode={handleUpdateMindMapNode}
            timelineMapping={timelineMapping}
            onTimelineMappingChange={setTimelineMapping}
            isCollapsed={rightCollapsed}
            onToggleCollapse={() => setRightCollapsed(v => !v)}
          />
        </div>
      </ErrorBoundary>

      {/* Modals */}
      <ExamplesModal
        isOpen={isSamplesModalOpen}
        onClose={() => setIsSamplesModalOpen(false)}
        onSelectSample={handleSelectSample}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        projectName={projectName}
        svgRef={svgRef}
        dataset={dataset}
        currentProjectState={currentProjectState}
        viewMode={viewMode}
        theme={theme}
      />

      <ProjectManagerModal
        isOpen={isProjectsModalOpen}
        onClose={() => setIsProjectsModalOpen(false)}
        projectsList={projectsList}
        currentProjectId={currentProjectId}
        onSaveCurrentProject={handleSaveCurrentProject}
        onLoadProject={handleLoadProject}
        onDeleteProject={handleDeleteProject}
        onImportProjectJSON={handleImportProjectJSON}
      />
    </div>
  );
}
