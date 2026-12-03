// src/components/ErrorBoundary.jsx
import React from 'react';
import { AlertTriangle, RotateCcw, RefreshCw } from 'lucide-react';

/**
 * React ErrorBoundary providing a resilient fallback UI with recovery actions.
 * Prevents unexpected rendering errors in visualizers or workspace panels from
 * crashing the entire application shell.
 */
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: ''
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.'
    };
  }

  componentDidCatch(error) {
    if (typeof this.props.onError === 'function') {
      this.props.onError(error);
    }
  }

  handleResetView = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  };

  handleReloadWorkspace = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const title = this.props.fallbackTitle || 'Something went wrong';
      return (
        <div
          className="error-boundary-card"
          role="alert"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
            padding: '32px 24px',
            margin: '24px auto',
            maxWidth: '480px',
            borderRadius: '14px',
            background: 'var(--bg-card, #0f1f38)',
            border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.12))',
            color: 'var(--text-primary, #f8fafc)',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'rgba(244, 63, 94, 0.14)',
              color: '#f43f5e'
            }}
          >
            <AlertTriangle size={22} />
          </div>

          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 600 }}>{title}</h3>

          <p
            style={{
              margin: 0,
              fontSize: '0.85rem',
              lineHeight: 1.5,
              color: 'var(--text-secondary, #94a3b8)',
              wordBreak: 'break-word'
            }}
          >
            {this.state.errorMessage}
          </p>

          <div style={{ display: 'flex', gap: '10px', marginTop: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-header"
              onClick={this.handleResetView}
            >
              <RotateCcw size={14} />
              <span>Reset View</span>
            </button>

            <button
              type="button"
              className="btn-header btn-header-export"
              onClick={this.handleReloadWorkspace}
            >
              <RefreshCw size={14} />
              <span>Reload Workspace</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
