'use client';

import { useMemo } from 'react';
import { usePipeline } from '../context/PipelineContext';

export default function Sheet5Viewer() {
    const { state } = usePipeline();

    const { roadmap, protocol } = useMemo(() => {
        if (!state.sheet5) return { roadmap: [], protocol: [] };
        return parseSheet5(state.sheet5);
    }, [state.sheet5]);

    if (!state.sheet5) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🗓️</div>
                <div className="empty-state-title">Sheet 5: Roadmap & Protocol</div>
                <div className="empty-state-desc">
                    Run the pipeline to generate the quarterly roadmap and biweekly protocol with supplements.
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            {/* Part A: Quarterly Roadmap */}
            <div style={{ marginBottom: 'var(--space-2xl)' }}>
                <h3 style={{
                    fontSize: 'var(--font-size-xl)',
                    fontWeight: 700,
                    marginBottom: 'var(--space-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)',
                }}>
                    📅 Annual Roadmap
                </h3>

                {roadmap.length > 0 ? (
                    <div className="roadmap-timeline">
                        {roadmap.map((q, idx) => (
                            <div key={idx} className="roadmap-quarter">
                                <div className="roadmap-quarter-header">
                                    <div className="roadmap-quarter-label">{q.quarter}</div>
                                    <div className="roadmap-quarter-focus">{q.focusArea}</div>
                                </div>
                                <div className="roadmap-quarter-body">
                                    {q.objective && (
                                        <div className="roadmap-item">
                                            <div className="roadmap-item-label">🎯 Objective</div>
                                            <div className="roadmap-item-value">{q.objective}</div>
                                        </div>
                                    )}
                                    {q.nutrition && (
                                        <div className="roadmap-item">
                                            <div className="roadmap-item-label">🥗 Nutrition</div>
                                            <div className="roadmap-item-value">{q.nutrition}</div>
                                        </div>
                                    )}
                                    {q.physicalActivity && (
                                        <div className="roadmap-item">
                                            <div className="roadmap-item-label">🏃 Physical Activity</div>
                                            <div className="roadmap-item-value">{q.physicalActivity}</div>
                                        </div>
                                    )}
                                    {q.stress && (
                                        <div className="roadmap-item">
                                            <div className="roadmap-item-label">🧘 Stress</div>
                                            <div className="roadmap-item-value">{q.stress}</div>
                                        </div>
                                    )}
                                    {q.sleep && (
                                        <div className="roadmap-item">
                                            <div className="roadmap-item-label">😴 Sleep</div>
                                            <div className="roadmap-item-value">{q.sleep}</div>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div style={{ padding: 'var(--space-lg)', color: 'var(--text-muted)', textAlign: 'center' }}>
                        Roadmap data is being parsed...
                    </div>
                )}
            </div>

            {/* Part B: Biweekly Protocol */}
            <div>
                <h3 style={{
                    fontSize: 'var(--font-size-xl)',
                    fontWeight: 700,
                    marginBottom: 'var(--space-lg)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)',
                }}>
                    📋 Biweekly Protocol
                </h3>

                {protocol.length > 0 ? (
                    <div className="protocol-grid">
                        {/* Header row */}
                        <div className="protocol-cell header"></div>
                        <div className="protocol-cell header">Week 1-2</div>
                        <div className="protocol-cell header">Week 3-4</div>
                        <div className="protocol-cell header">Week 5-8</div>
                        <div className="protocol-cell header">Week 9-12</div>

                        {/* Protocol rows */}
                        {protocol.map((row, idx) => (
                            <>
                                <div key={`label-${idx}`} className="protocol-cell row-label">
                                    {getProtocolIcon(row.component)} {row.component}
                                </div>
                                <div key={`w12-${idx}`} className="protocol-cell">{row.week12 || '—'}</div>
                                <div key={`w34-${idx}`} className="protocol-cell">{row.week34 || '—'}</div>
                                <div key={`w58-${idx}`} className="protocol-cell">{row.week58 || '—'}</div>
                                <div key={`w912-${idx}`} className="protocol-cell">{row.week912 || '—'}</div>
                            </>
                        ))}
                    </div>
                ) : (
                    <div style={{ padding: 'var(--space-lg)', color: 'var(--text-muted)', textAlign: 'center' }}>
                        Protocol data is being parsed...
                    </div>
                )}
            </div>

            {/* Raw output fallback */}
            {roadmap.length === 0 && protocol.length === 0 && (
                <div style={{
                    background: 'var(--bg-tertiary)',
                    padding: 'var(--space-lg)',
                    borderRadius: 'var(--radius-lg)',
                    whiteSpace: 'pre-wrap',
                    fontSize: 'var(--font-size-sm)',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.7,
                    maxHeight: '80vh',
                    overflow: 'auto',
                }}>
                    {state.sheet5}
                </div>
            )}
        </div>
    );
}

function getProtocolIcon(component) {
    const icons = {
        'Nutrition': '🥗',
        'Physical Activity': '🏃',
        'Stress': '🧘',
        'Sleep': '😴',
        'Supplements': '💊',
    };
    return icons[component] || '📌';
}

function parseSheet5(raw) {
    if (typeof raw !== 'string') return { roadmap: [], protocol: [] };

    const roadmap = [];
    const protocol = [];

    // Parse quarterly roadmap
    const quarterPatterns = [
        /Q1\s*[|:]\s*(.+?)(?=Q2|══|$)/si,
        /Q2\s*[|:]\s*(.+?)(?=Q3|══|$)/si,
        /Q3\s*[|:]\s*(.+?)(?=Q4|══|$)/si,
        /Q4\s*[|:]\s*(.+?)(?=══|PART B|Biweekly|$)/si,
    ];

    const quarterLabels = ['Q1', 'Q2', 'Q3', 'Q4'];
    const focusAreas = [
        'Restoration & Stabilisation',
        'Repair & Rebuild',
        'Enhance & Protect',
        'Optimise & Sustain',
    ];

    for (let i = 0; i < quarterPatterns.length; i++) {
        const match = raw.match(quarterPatterns[i]);
        if (match) {
            const content = match[1];
            roadmap.push({
                quarter: quarterLabels[i],
                focusArea: focusAreas[i],
                objective: extractField(content, ['Objective', 'Focus']),
                nutrition: extractField(content, ['Nutrition']),
                physicalActivity: extractField(content, ['Physical Activity', 'Exercise']),
                stress: extractField(content, ['Stress', 'Breathwork']),
                sleep: extractField(content, ['Sleep']),
            });
        }
    }

    // Parse biweekly protocol
    const protocolComponents = ['Nutrition', 'Physical Activity', 'Stress', 'Sleep', 'Supplements'];

    for (const comp of protocolComponents) {
        const regex = new RegExp(`(?:Row \\d+:|${comp})[:\\s]*\\n([\\s\\S]*?)(?=\\n(?:Row \\d+|${protocolComponents.filter(c => c !== comp).join('|')})|$)`, 'i');
        const match = raw.match(regex);

        if (match) {
            const content = match[1];
            protocol.push({
                component: comp,
                week12: extractWeek(content, ['Wk 1-2', 'Week 1-2', 'W1-2']),
                week34: extractWeek(content, ['Wk 3-4', 'Week 3-4', 'W3-4']),
                week58: extractWeek(content, ['Wk 5-8', 'Week 5-8', 'W5-8']),
                week912: extractWeek(content, ['Wk 9-12', 'Week 9-12', 'W9-12']),
            });
        } else {
            protocol.push({ component: comp, week12: '', week34: '', week58: '', week912: '' });
        }
    }

    return { roadmap, protocol };
}

function extractField(text, labels) {
    for (const label of labels) {
        const regex = new RegExp(`[-•*]?\\s*\\*?\\*?${label}\\*?\\*?\\s*[:\\-–]\\s*(.+?)(?=\\n[-•*]|\\n\\*\\*|$)`, 'si');
        const match = text.match(regex);
        if (match) return match[1].trim();
    }
    return '';
}

function extractWeek(text, labels) {
    for (const label of labels) {
        const regex = new RegExp(`${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*[:\\-–]\\s*(.+?)(?=\\n(?:Wk|Week|W)\\s*\\d|$)`, 'si');
        const match = text.match(regex);
        if (match) return match[1].trim();
    }
    return '';
}
