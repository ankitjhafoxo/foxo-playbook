'use client';

import { useState } from 'react';
import { PipelineProvider, usePipeline } from './context/PipelineContext';
import Header from './components/Header';
import InputPanel from './components/InputPanel';
import PipelineStatus from './components/PipelineStatus';
import Sheet3Viewer from './components/Sheet3Viewer';
import Sheet4Viewer from './components/Sheet4Viewer';
import Sheet5Viewer from './components/Sheet5Viewer';
import ExportButton from './components/ExportButton';

function Dashboard() {
  const { state, startPipeline } = usePipeline();
  const [activeSheet, setActiveSheet] = useState(null);

  const canGenerate = state.biomarkers && state.clinicalHistory && state.pipelineStatus === 'idle';
  const isRunning = state.pipelineStatus === 'running';
  const isComplete = state.pipelineStatus === 'complete';
  const hasError = state.pipelineStatus === 'error';

  const sheetToShow = activeSheet || state.activeSheet;

  return (
    <div className="app-container">
      <Header />
      <div className="main-layout">
        <InputPanel />
        <div className="main-content">
          {/* Hero / Generate Section */}
          {!sheetToShow && !isRunning && (
            <div className="hero-section">
              <div style={{ marginBottom: 'var(--space-xl)' }}>
                <div style={{ fontSize: '72px', marginBottom: 'var(--space-md)' }}>🧬</div>
                <h1 className="hero-title">FOXO Playbook</h1>
                <p className="hero-subtitle">
                  Preventive longevity intelligence powered by the MODE Engine.
                  Upload biomarkers, provide clinical history, and generate your personalised playbook.
                </p>
              </div>

              {/* Architecture visualization */}
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                gap: 'var(--space-md)',
                flexWrap: 'wrap',
                marginBottom: 'var(--space-2xl)',
              }}>
                {[
                  { icon: '📥', label: 'Input', sub: 'Sheet 2 + History' },
                  { icon: '→', label: '', sub: '' },
                  { icon: '🔬', label: 'Agent 1', sub: 'Analysis' },
                  { icon: '📝', label: 'Summarize', sub: '' },
                  { icon: '🗺️', label: 'Agent 2', sub: 'Systems' },
                  { icon: '📝', label: 'Summarize', sub: '' },
                  { icon: '🗓️', label: 'Agent 3', sub: 'Roadmap' },
                  { icon: '→', label: '', sub: '' },
                  { icon: '📕', label: 'Playbook', sub: 'Sheets 3-5' },
                ].map((item, i) => (
                  <div key={i} style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: 4,
                    opacity: item.label ? 1 : 0.4,
                    fontSize: item.label ? 'inherit' : '24px',
                  }}>
                    <span style={{ fontSize: item.label ? '28px' : '18px' }}>{item.icon}</span>
                    {item.label && <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 600 }}>{item.label}</span>}
                    {item.sub && <span style={{ fontSize: '10px', color: 'var(--text-muted)' }}>{item.sub}</span>}
                  </div>
                ))}
              </div>

              <button
                className="btn btn-primary btn-lg"
                disabled={!canGenerate}
                onClick={startPipeline}
                style={{ minWidth: 280 }}
              >
                {isRunning ? (
                  <><div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Generating...</>
                ) : (
                  '🚀 Generate Playbook'
                )}
              </button>

              {!state.biomarkers && (
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)', marginTop: 'var(--space-md)' }}>
                  ← Upload biomarker data to get started
                </p>
              )}
              {state.biomarkers && !state.clinicalHistory && (
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--status-high-normal)', marginTop: 'var(--space-md)' }}>
                  ← Fill and save clinical history to enable generation
                </p>
              )}

              {hasError && (
                <div style={{
                  marginTop: 'var(--space-lg)',
                  padding: 'var(--space-md)',
                  background: 'var(--status-elevated-bg)',
                  border: '1px solid var(--status-elevated)',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--status-elevated)',
                  fontSize: 'var(--font-size-sm)',
                  maxWidth: 500,
                  margin: 'var(--space-lg) auto 0',
                }}>
                  ⚠️ {state.error}
                </div>
              )}
            </div>
          )}

          {/* Pipeline Status */}
          <PipelineStatus />

          {/* Sheet Tabs */}
          {(isComplete || state.sheet3 || state.sheet4 || state.sheet5) && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div className="sheet-tabs">
                  <button
                    className={`sheet-tab ${sheetToShow === 3 ? 'active' : ''}`}
                    onClick={() => setActiveSheet(3)}
                    disabled={!state.sheet3}
                  >
                    <span className="sheet-tab-number">Sheet 3</span>
                    🔬 Analysis
                  </button>
                  <button
                    className={`sheet-tab ${sheetToShow === 4 ? 'active' : ''}`}
                    onClick={() => setActiveSheet(4)}
                    disabled={!state.sheet4}
                  >
                    <span className="sheet-tab-number">Sheet 4</span>
                    🗺️ Systems
                  </button>
                  <button
                    className={`sheet-tab ${sheetToShow === 5 ? 'active' : ''}`}
                    onClick={() => setActiveSheet(5)}
                    disabled={!state.sheet5}
                  >
                    <span className="sheet-tab-number">Sheet 5</span>
                    🗓️ Roadmap
                  </button>
                </div>
                <ExportButton />
              </div>

              {/* Sheet Content */}
              <div>
                {sheetToShow === 3 && <Sheet3Viewer />}
                {sheetToShow === 4 && <Sheet4Viewer />}
                {sheetToShow === 5 && <Sheet5Viewer />}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <PipelineProvider>
      <Dashboard />
    </PipelineProvider>
  );
}
