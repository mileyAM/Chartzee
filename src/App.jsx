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

import {
  detectInputType,
  parseDelimitedText,
  parseOutlineToMindMap,
  generateRecommendations,
  remediateMissingValues
} from './utils/dataParser';
import { SAMPLES } from './constants/sampleData';
import { DEFAULT_PALETTE } from './constants/palettes';

const STORAGE_PROJECTS_KEY = 'chartzee_saved_projects_v1';
const STORAGE_CURRENT_KEY = 'chartzee_workspace_state_v1';

export default function App() {
  // Theme state
  const [theme, setTheme] = useState(() => {
    return localStorage.getItem('chartzee_theme') || 'dark';
  });

  // Project identity
  const [projectName, setProjectName] = useState('Quarterly Revenue & Margin');
  const [currentProjectId, setCurrentProjectId] = useState(null);
  const [lastSavedTime, setLastSavedTime] = useState(null);

  // Raw Input & Parsed Data
  const [rawText, setRawText] = useState(SAMPLES[0].text);
  const [detectedType, setDetectedType] = useState('tabular');
  const [dataset, setDataset] = useState(() => parseDelimitedText(SAMPLES[0].text));
  const [mindMapData, setMindMapData] = useState(() => parseOutlineToMindMap(''));

  // Active View & Configuration
  const [viewMode, setViewMode] = useState('chart'); // 'chart', 'dashboard', 'mindmap', 'timeline', 'table'
  const [chartConfig, setChartConfig] = useState({
    chartType: 'bar',
    xCol: 'Quarter',
    yCols: ['Revenue ($M)', 'Net Profit ($M)'],
    isStacked: false,
    fillArea: true
  });
  const [palette, setPalette] = useState(DEFAULT_PALETTE);
  const [activeFilter, setActiveFilter] = useState(null); // { column, value }
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Modals
  const [isSamplesModalOpen, setIsSamplesModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isProjectsModalOpen, setIsProjectsModalOpen] = useState(false);
  const [projectsList, setProjectsList] = useState([]);

  // Undo / Redo History Stack
  const [history, setHistory] = useState({
    past: [],
    future: []
  });

  const svgRef = useRef(null);

  // Sync theme attribute to HTML root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chartzee_theme', theme);
  }, [theme]);

  // Load saved projects list on startup
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_PROJECTS_KEY);
      if (saved) {
        setProjectsList(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
  }, []);

  // Parse raw text whenever it changes
  const handleRawTextChange = useCallback((text, shouldRecordHistory = true) => {
    if (shouldRecordHistory) {
      setHistory(prev => ({
        past: [...prev.past.slice(-20), { rawText, viewMode, chartConfig, mindMapData, projectName }],
        future: []
      }));
    }

    setRawText(text);
    const type = detectInputType(text);
    setDetectedType(type);

    if (type === 'mindmap') {
      const map = parseOutlineToMindMap(text);
      setMindMapData(map);
      setViewMode('mindmap');
    } else {
      const data = parseDelimitedText(text);
      setDataset(data);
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

    // Auto-save timestamp
    const now = new Date();
    setLastSavedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, [rawText, viewMode, chartConfig, mindMapData, projectName]);

  // Handle cell edit in Data Table
  const handleCellEdit = useCallback((rowId, col, newValue) => {
    setHistory(prev => ({
      past: [...prev.past.slice(-20), { rawText, viewMode, chartConfig, mindMapData, projectName }],
      future: []
    }));

    setDataset(prev => {
      const newRows = prev.rows.map(r => {
        if (r._id === rowId) {
          const cleanNum = String(newValue).replace(/[$,€£%]/g, '').trim();
          const parsed = cleanNum !== '' && !isNaN(Number(cleanNum)) ? Number(cleanNum) : newValue;
          return { ...r, [col]: parsed };
        }
        return r;
      });

      // Also rebuild raw CSV string so the source panel updates in sync
      const headerLine = prev.columns.join(',');
      const rowLines = newRows.map(r => prev.columns.map(c => r[c] !== null ? r[c] : '').join(','));
      const reconstructedCSV = [headerLine, ...rowLines].join('\n');
      setRawText(reconstructedCSV);

      return {
        ...prev,
        rows: newRows
      };
    });

    const now = new Date();
    setLastSavedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, [rawText, viewMode, chartConfig, mindMapData, projectName]);

  // Handle Mind Map Edits
  const handleMindMapChange = useCallback((newMapData) => {
    setMindMapData(newMapData);
    const now = new Date();
    setLastSavedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  }, []);

  const recordMindMapHistory = useCallback(() => {
    setHistory(prev => ({
      past: [...prev.past.slice(-20), { rawText, viewMode, chartConfig, mindMapData, projectName }],
      future: []
    }));
  }, [rawText, viewMode, chartConfig, mindMapData, projectName]);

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

  // Recommendations calculation
  const recommendations = useMemo(() => {
    return generateRecommendations(dataset, detectedType);
  }, [dataset, detectedType]);

  // Apply recommendation
  const handleApplyRecommendation = (recView, recChartType) => {
    setViewMode(recView);
    if (recChartType) {
      setChartConfig(prev => ({ ...prev, chartType: recChartType }));
    }
  };

  // Missing Value Remediation
  const handleRemediate = (strategy) => {
    const remediated = remediateMissingValues(dataset, strategy);
    setDataset(remediated);

    // Reconstruct raw text
    const headerLine = remediated.columns.join(',');
    const rowLines = remediated.rows.map(r => remediated.columns.map(c => r[c] !== null ? r[c] : '').join(','));
    const reconstructedCSV = [headerLine, ...rowLines].join('\n');
    setRawText(reconstructedCSV);
  };

  // Load a sample
  const handleSelectSample = (sample) => {
    setProjectName(sample.name);
    setRawText(sample.text);
    const type = detectInputType(sample.text);
    setDetectedType(type);

    if (type === 'mindmap') {
      const map = parseOutlineToMindMap(sample.text);
      setMindMapData(map);
      setViewMode('mindmap');
    } else {
      const parsed = parseDelimitedText(sample.text);
      setDataset(parsed);
      setViewMode(sample.recommendedView || 'chart');

      const x = parsed.columns.find(c => parsed.columnMetadata[c]?.type === 'category' || parsed.columnMetadata[c]?.type === 'date') || parsed.columns[0];
      const numCols = parsed.columns.filter(c => parsed.columnMetadata[c]?.isNumeric && c !== x);
      setChartConfig({
        chartType: sample.recommendedView === 'timeline' ? 'bar' : 'bar',
        xCol: x,
        yCols: numCols.slice(0, 2),
        isStacked: false,
        fillArea: true
      });
    }

    setActiveFilter(null);
  };

  // Save current project locally
  const handleSaveCurrentProject = (name) => {
    const newId = currentProjectId || `proj_${Date.now()}`;
    const newProj = {
      id: newId,
      name,
      updatedAt: new Date().toISOString(),
      rawText,
      viewMode,
      chartConfig,
      mindMapData,
      paletteId: palette.id
    };

    const updatedList = [newProj, ...projectsList.filter(p => p.id !== newId)];
    setProjectsList(updatedList);
    setCurrentProjectId(newId);
    setProjectName(name);
    localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(updatedList));

    const now = new Date();
    setLastSavedTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  };

  // Load saved project
  const handleLoadProject = (proj) => {
    setCurrentProjectId(proj.id);
    setProjectName(proj.name);
    setRawText(proj.rawText);
    setViewMode(proj.viewMode || 'chart');
    if (proj.chartConfig) setChartConfig(proj.chartConfig);
    if (proj.mindMapData) setMindMapData(proj.mindMapData);

    const type = detectInputType(proj.rawText);
    setDetectedType(type);
    if (type !== 'mindmap') {
      setDataset(parseDelimitedText(proj.rawText));
    }
  };

  // Delete project
  const handleDeleteProject = (projId) => {
    const nextList = projectsList.filter(p => p.id !== projId);
    setProjectsList(nextList);
    localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(nextList));
    if (currentProjectId === projId) {
      setCurrentProjectId(null);
    }
  };

  // Import JSON project
  const handleImportProjectJSON = (imported) => {
    if (imported.name) setProjectName(imported.name);
    if (imported.rawText) {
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
  };

  // New clean project
  const handleNewProject = () => {
    setProjectName('Untitled Visualization');
    setCurrentProjectId(null);
    setRawText('');
    setDataset({ columns: [], columnMetadata: {}, rows: [], missingValues: [] });
    setMindMapData({ nodes: [], edges: [], rootId: null });
    setActiveFilter(null);
    setDetectedType('empty');
  };

  // Cross filter category selection
  const handleSelectCategory = (column, value) => {
    if (!column || !value) {
      setActiveFilter(null);
    } else {
      setActiveFilter({ column, value });
    }
  };

  // Full project state object for export
  const currentProjectState = useMemo(() => ({
    name: projectName,
    rawText,
    viewMode,
    chartConfig,
    mindMapData,
    paletteId: palette.id,
    activeFilter
  }), [projectName, rawText, viewMode, chartConfig, mindMapData, palette, activeFilter]);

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

      {/* Main 3-Column Studio Layout */}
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
        />

        {/* Center Column: Interactive Visualization Canvas */}
        <VisualizationCanvas
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          dataset={dataset}
          config={chartConfig}
          onConfigChange={setChartConfig}
          mindMapData={mindMapData}
          onMindMapChange={handleMindMapChange}
          palette={palette}
          activeFilter={activeFilter}
          onSelectCategory={handleSelectCategory}
          onCellEdit={handleCellEdit}
          svgRef={svgRef}
          onRecordHistory={recordMindMapHistory}
          isFullscreen={isFullscreen}
          onToggleFullscreen={() => setIsFullscreen(f => !f)}
        />

        {/* Right Column: Contextual Inspector */}
        <ContextualControls
          currentView={viewMode}
          dataset={dataset}
          config={chartConfig}
          onConfigChange={setChartConfig}
          currentPalette={palette}
          onPaletteChange={setPalette}
          activeFilter={activeFilter}
          onResetFilters={() => setActiveFilter(null)}
        />
      </div>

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
