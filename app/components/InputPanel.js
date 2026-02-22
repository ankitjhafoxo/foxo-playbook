'use client';

import { useState } from 'react';
import ReportUpload from './ReportUpload';
import ClinicalForm from './ClinicalForm';
import { usePipeline } from '../context/PipelineContext';

export default function InputPanel() {
    const [activeTab, setActiveTab] = useState('reports');
    const { state } = usePipeline();

    const hasBiomarkers = !!state.biomarkers && state.biomarkers.length > 0;
    const hasClinical = !!state.clinicalHistory;

    return (
        <div className="sidebar">
            <div>
                <h2 style={{
                    fontSize: 'var(--font-size-lg)',
                    fontWeight: 700,
                    marginBottom: 'var(--space-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)',
                }}>
                    📥 Input Data
                </h2>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-muted)', lineHeight: 1.4 }}>
                    Upload your lab reports and clinical summary to generate the FOXO Playbook.
                </p>
            </div>

            {/* Status indicators */}
            <div style={{ display: 'flex', gap: 'var(--space-sm)' }}>
                <div style={{
                    flex: 1,
                    padding: 'var(--space-sm) var(--space-md)',
                    borderRadius: 'var(--radius-md)',
                    background: hasBiomarkers ? 'var(--status-optimal-bg)' : 'var(--bg-tertiary)',
                    border: `1px solid ${hasBiomarkers ? 'var(--status-optimal)' : 'var(--border-subtle)'}`,
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 600,
                    color: hasBiomarkers ? 'var(--status-optimal)' : 'var(--text-muted)',
                    textAlign: 'center',
                }}>
                    {hasBiomarkers ? `✓ ${state.biomarkerStats?.total} Markers` : '○ Reports'}
                </div>
                <div style={{
                    flex: 1,
                    padding: 'var(--space-sm) var(--space-md)',
                    borderRadius: 'var(--radius-md)',
                    background: hasClinical ? 'var(--status-optimal-bg)' : 'var(--bg-tertiary)',
                    border: `1px solid ${hasClinical ? 'var(--status-optimal)' : 'var(--border-subtle)'}`,
                    fontSize: 'var(--font-size-xs)',
                    fontWeight: 600,
                    color: hasClinical ? 'var(--status-optimal)' : 'var(--text-muted)',
                    textAlign: 'center',
                }}>
                    {hasClinical ? '✓ Clinical' : '○ Clinical'}
                </div>
            </div>

            {/* Tab navigation */}
            <div className="tab-nav">
                <button
                    className={`tab-btn ${activeTab === 'reports' ? 'active' : ''}`}
                    onClick={() => setActiveTab('reports')}
                >
                    🩸 Lab Reports
                </button>
                <button
                    className={`tab-btn ${activeTab === 'clinical' ? 'active' : ''}`}
                    onClick={() => setActiveTab('clinical')}
                >
                    📋 Clinical Summary
                </button>
            </div>

            {/* Tab content */}
            <div style={{ flex: 1, overflow: 'auto' }}>
                {activeTab === 'reports' && <ReportUpload />}
                {activeTab === 'clinical' && <ClinicalForm />}
            </div>
        </div>
    );
}
