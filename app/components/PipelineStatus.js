'use client';

import { usePipeline } from '../context/PipelineContext';

const STEPS = [
    { key: 'agent1', icon: '🔬', label: 'Agent 1', sub: 'Biomarker Analysis' },
    { key: 'summarizer1', icon: '📝', label: 'Summarize', sub: 'Cluster Handoff' },
    { key: 'agent2', icon: '🗺️', label: 'Agent 2', sub: 'System Mapping' },
    { key: 'summarizer2', icon: '📝', label: 'Summarize', sub: 'System Handoff' },
    { key: 'agent3', icon: '🗓️', label: 'Agent 3', sub: 'Roadmap & Protocol' },
];

const STEP_ORDER = STEPS.map(s => s.key);

export default function PipelineStatus() {
    const { state } = usePipeline();
    const { pipelineStatus, currentStep, statusMessage, progress } = state;

    if (pipelineStatus === 'idle') return null;

    const currentIdx = STEP_ORDER.indexOf(currentStep);

    return (
        <div className="pipeline-container glass-card animate-slide-up">
            <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 'var(--space-lg)',
            }}>
                <div>
                    <h3 style={{ fontWeight: 700, fontSize: 'var(--font-size-lg)' }}>
                        🧠 Pipeline Orchestrator
                    </h3>
                    <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--text-secondary)', marginTop: 2 }}>
                        {statusMessage}
                    </p>
                </div>
                {pipelineStatus === 'running' && <div className="spinner" />}
                {pipelineStatus === 'complete' && (
                    <span className="state-badge state-stable">✓ Complete</span>
                )}
                {pipelineStatus === 'error' && (
                    <span className="state-badge state-failed">✕ Error</span>
                )}
            </div>

            <div className="pipeline-steps">
                {STEPS.map((step, idx) => {
                    const isActive = currentStep === step.key;
                    const isCompleted = pipelineStatus === 'complete' || (currentIdx > idx);
                    const progressChars = progress[step.key];

                    return (
                        <div key={step.key} className={`pipeline-step ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}>
                            <div className="pipeline-step-icon">
                                {isCompleted ? '✓' : step.icon}
                            </div>
                            <div className="pipeline-step-label">
                                {step.label}
                                <br />
                                <span style={{ fontSize: '10px', opacity: 0.7 }}>{step.sub}</span>
                                {isActive && progressChars && typeof progressChars === 'number' && (
                                    <><br /><span style={{ fontSize: '10px', color: 'var(--text-accent)' }}>
                                        {Math.round(progressChars / 1000)}K chars
                                    </span></>
                                )}
                            </div>
                            {idx < STEPS.length - 1 && (
                                <div className={`pipeline-connector ${isCompleted ? 'active' : ''}`} />
                            )}
                        </div>
                    );
                })}
            </div>

            {/* Memory indicators */}
            <div style={{
                marginTop: 'var(--space-lg)',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 'var(--space-md)',
                display: 'flex',
                gap: 'var(--space-md)',
                justifyContent: 'center',
            }}>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-xs)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--text-muted)',
                }}>
                    <span style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: state.biomarkers ? 'var(--status-optimal)' : 'var(--border-subtle)',
                        display: 'inline-block',
                    }} />
                    Long-Term Memory
                </div>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-xs)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--text-muted)',
                }}>
                    <span style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: pipelineStatus === 'running' ? 'var(--text-accent)' : 'var(--border-subtle)',
                        display: 'inline-block',
                        animation: pipelineStatus === 'running' ? 'pulse 2s infinite' : 'none',
                    }} />
                    Short-Term Memory
                </div>
                <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-xs)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--text-muted)',
                }}>
                    <span style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: 'var(--status-high-normal)',
                        display: 'inline-block',
                    }} />
                    Knowledge Store
                </div>
            </div>
        </div>
    );
}
