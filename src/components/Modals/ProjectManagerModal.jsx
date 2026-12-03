import React, { useState, useRef } from 'react';
import { FolderOpen, Save, Trash2, Upload, Clock, Plus, Check } from 'lucide-react';
import ChartzeeLogo from '../ChartzeeLogo';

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
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleSave = () => {
    if (!newProjectName.trim()) return;
    onSaveCurrentProject(newProjectName.trim());
    setNewProjectName('');
    showFeedback('Project saved successfully!');
  };

  const showFeedback = (msg) => {
    setFeedbackMsg(msg);
    setTimeout(() => setFeedbackMsg(''), 2500);
  };

  const handleFileImport = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result);
          onImportProjectJSON(parsed);
          showFeedback('Project imported successfully!');
          onClose();
        } catch {
          alert('Invalid .chartzee.json project file.');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-container modal-projects" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title-wrap">
            <ChartzeeLogo size={28} showWordmark={true} showTagline={false} />
            <h3 style={{ marginLeft: '6px' }}>Project Studio</h3>
          </div>
          <button type="button" className="btn-modal-close" onClick={onClose}>✕</button>
        </div>

        {feedbackMsg && (
          <div className="export-toast-banner">
            <Check size={16} />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {/* Save Current Workspace */}
        <div className="save-project-bar">
          <input
            type="text"
            placeholder="Save current workspace as a new project…"
            value={newProjectName}
            onChange={(e) => setNewProjectName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
            }}
          />
          <button
            type="button"
            className="btn-save-project-action"
            onClick={handleSave}
            disabled={!newProjectName.trim()}
          >
            <Save size={15} />
            <span>Save Project</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.chartzee.json"
            style={{ display: 'none' }}
            onChange={handleFileImport}
          />
          <button
            type="button"
            className="btn-import-project"
            onClick={() => fileInputRef.current?.click()}
            title="Import project from .chartzee.json file"
          >
            <Upload size={14} />
            <span>Import JSON</span>
          </button>
        </div>

        {/* Saved Projects List */}
        <div className="projects-list-section">
          <h5>Saved Local Projects ({projectsList.length})</h5>

          {projectsList.length === 0 ? (
            <div className="empty-projects-state">
              <Clock size={28} color="#64748b" />
              <p>No saved projects yet. Name and save your current workspace above.</p>
            </div>
          ) : (
            <div className="saved-projects-grid">
              {projectsList.map(proj => {
                const isCurrent = proj.id === currentProjectId;

                return (
                  <div
                    key={proj.id}
                    className={`saved-project-item ${isCurrent ? 'is-current' : ''}`}
                  >
                    <div className="proj-info" onClick={() => { onLoadProject(proj); onClose(); }}>
                      <h4 className="proj-name">
                        {proj.name}
                        {isCurrent && <span className="current-badge">Active</span>}
                      </h4>
                      <span className="proj-meta">
                        Last modified: {new Date(proj.updatedAt).toLocaleString()} • {proj.viewMode || 'chart'} view
                      </span>
                    </div>

                    <div className="proj-actions">
                      <button
                        type="button"
                        className="btn-load-proj"
                        onClick={() => { onLoadProject(proj); onClose(); }}
                        title="Load project into workspace"
                      >
                        Open
                      </button>
                      <button
                        type="button"
                        className="btn-del-proj"
                        onClick={() => onDeleteProject(proj.id)}
                        title="Delete project"
                      >
                        <Trash2 size={14} />
                      </button>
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
