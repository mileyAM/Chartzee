// src/components/Modals/ProjectManagerModal.jsx
import React, { useState, useRef, useEffect } from 'react';
import { Save, Trash2, Upload, Clock, Check, AlertCircle, RefreshCw } from 'lucide-react';
import ChartzeeLogo from '../ChartzeeLogo';

/**
 * Validates that a parsed JSON payload conforms to the minimum Chartzee project schema.
 *
 * @param {unknown} data - Parsed JSON value from an imported file.
 * @returns {boolean} True if valid Chartzee project object.
 */
function isValidProjectPayload(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return false;
  }

  const hasRawText = typeof data.rawText === 'string';
  const hasMindMap =
    data.mindMapData !== null &&
    data.mindMapData !== undefined &&
    typeof data.mindMapData === 'object';
  const hasName = typeof data.name === 'string' && data.name.trim().length > 0;

  return hasRawText || hasMindMap || hasName;
}

/**
 * Modal dialog for saving, updating, loading, deleting, and importing local Chartzee projects.
 */
export default function ProjectManagerModal({
  isOpen,
  onClose,
  projectsList,
  currentProjectId,
  onSaveCurrentProject,
  onLoadProject,
  onDeleteProject,
  onImportProjectJSON
}) {
  const [newProjectName, setNewProjectName] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const fileInputRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const handleClose = () => {
    setConfirmDeleteId(null);
    setErrorMsg('');
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setConfirmDeleteId(null);
        setErrorMsg('');
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    };
  }, []);

  if (!isOpen) return null;

  const activeProject = projectsList.find((p) => p.id === currentProjectId) || null;

  const showFeedback = (msg) => {
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    setErrorMsg('');
    setFeedbackMsg(msg);
    feedbackTimerRef.current = setTimeout(() => setFeedbackMsg(''), 2500);
  };

  const handleSaveAsNew = () => {
    const trimmed = newProjectName.trim();
    if (!trimmed) return;
    onSaveCurrentProject(trimmed, true);
    setNewProjectName('');
    showFeedback(`Saved new project "${trimmed}"!`);
  };

  const handleUpdateActive = () => {
    if (!currentProjectId) return;
    const targetName = newProjectName.trim() || activeProject?.name || 'Untitled Project';
    onSaveCurrentProject(targetName, false);
    setNewProjectName('');
    showFeedback(`Updated "${targetName}"!`);
  };

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const resetInput = () => {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    };

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(String(event.target?.result ?? ''));
        if (!isValidProjectPayload(parsed)) {
          setErrorMsg(
            'Invalid .chartzee.json schema: expected an object containing rawText, mindMapData, or name.'
          );
          setFeedbackMsg('');
          return;
        }
        setErrorMsg('');
        onImportProjectJSON(parsed);
        showFeedback('Project imported successfully!');
        handleClose();
      } catch {
        setErrorMsg('Invalid .chartzee.json file: unable to parse JSON.');
        setFeedbackMsg('');
      } finally {
        resetInput();
      }
    };

    reader.onerror = () => {
      setErrorMsg('Failed to read the selected file. Please try again.');
      setFeedbackMsg('');
      resetInput();
    };

    reader.readAsText(file);
  };

  const handleConfirmDelete = (projectId) => {
    onDeleteProject(projectId);
    setConfirmDeleteId(null);
    showFeedback('Project deleted.');
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal-container modal-projects"
        role="dialog"
        aria-modal="true"
        aria-labelledby="projects-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div className="modal-title-wrap">
            <ChartzeeLogo size={28} showWordmark={true} showTagline={false} />
            <h3 id="projects-modal-title" style={{ marginLeft: '6px' }}>
              Project Studio
            </h3>
          </div>
          <button
            type="button"
            className="btn-modal-close"
            onClick={handleClose}
            aria-label="Close project studio modal"
          >
            ✕
          </button>
        </div>

        {feedbackMsg && (
          <div className="export-toast-banner" role="status" aria-live="polite">
            <Check size={16} aria-hidden="true" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div
            className="export-toast-banner"
            role="alert"
            style={{
              background: 'rgba(244, 63, 94, 0.14)',
              color: '#f43f5e',
              borderColor: 'rgba(244, 63, 94, 0.4)'
            }}
          >
            <AlertCircle size={16} aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Save / Update Current Workspace */}
        <div className="save-project-bar" style={{ flexWrap: 'wrap' }}>
          <input
            type="text"
            aria-label="Project name"
            placeholder={
              activeProject
                ? `Name for new project (or rename "${activeProject.name}")…`
                : 'Save current workspace as a new project…'
            }
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSaveAsNew();
            }}
          />

          {currentProjectId && (
            <button
              type="button"
              className="btn-import-project"
              onClick={handleUpdateActive}
              aria-label="Update active project"
              title={
                activeProject
                  ? `Overwrite "${activeProject.name}" with current workspace`
                  : 'Update active project'
              }
            >
              <RefreshCw size={14} aria-hidden="true" />
              <span>Update Active Project</span>
            </button>
          )}

          <button
            type="button"
            className="btn-save-project-action"
            onClick={handleSaveAsNew}
            disabled={!newProjectName.trim()}
            aria-label="Save as new project"
          >
            <Save size={15} aria-hidden="true" />
            <span>Save as New Project</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.chartzee.json"
            style={{ display: 'none' }}
            onChange={handleFileImport}
            aria-label="Import Chartzee JSON project file"
          />
          <button
            type="button"
            className="btn-import-project"
            onClick={() => fileInputRef.current?.click()}
            title="Import project from .chartzee.json file"
            aria-label="Import project JSON"
          >
            <Upload size={14} aria-hidden="true" />
            <span>Import JSON</span>
          </button>
        </div>

        {/* Saved Projects List */}
        <div className="projects-list-section">
          <h5>Saved Local Projects ({projectsList.length})</h5>

          {projectsList.length === 0 ? (
            <div className="empty-projects-state">
              <Clock size={28} color="#64748b" aria-hidden="true" />
              <p>No saved projects yet. Name and save your current workspace above.</p>
            </div>
          ) : (
            <div className="saved-projects-grid">
              {projectsList.map((proj) => {
                const isCurrent = proj.id === currentProjectId;
                const isConfirmingDelete = confirmDeleteId === proj.id;

                return (
                  <div
                    key={proj.id}
                    className={`saved-project-item ${isCurrent ? 'is-current' : ''}`}
                  >
                    <div
                      className="proj-info"
                      onClick={() => {
                        onLoadProject(proj);
                        handleClose();
                      }}
                    >
                      <h4 className="proj-name">
                        {proj.name}
                        {isCurrent && <span className="current-badge">Active</span>}
                      </h4>
                      <span className="proj-meta">
                        Last modified: {new Date(proj.updatedAt).toLocaleString()} •{' '}
                        {proj.viewMode || 'chart'} view
                      </span>
                    </div>

                    <div className="proj-actions">
                      {isConfirmingDelete ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(proj.id)}
                            aria-label={`Confirm delete ${proj.name}`}
                            style={{
                              background: '#f43f5e',
                              color: '#FFFFFF',
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '4px 10px',
                              borderRadius: '4px'
                            }}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label={`Cancel delete ${proj.name}`}
                            style={{
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border-medium)',
                              color: 'var(--text-secondary)',
                              fontSize: '11px',
                              fontWeight: 500,
                              padding: '4px 10px',
                              borderRadius: '4px'
                            }}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn-load-proj"
                            onClick={() => {
                              onLoadProject(proj);
                              onClose();
                            }}
                            title="Load project into workspace"
                            aria-label={`Open project ${proj.name}`}
                          >
                            Open
                          </button>
                          <button
                            type="button"
                            className="btn-del-proj"
                            onClick={() => setConfirmDeleteId(proj.id)}
                            title="Delete project"
                            aria-label={`Delete project ${proj.name}`}
                          >
                            <Trash2 size={14} aria-hidden="true" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
