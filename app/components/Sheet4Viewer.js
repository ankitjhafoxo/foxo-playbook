'use client';

import { useState, useMemo } from 'react';
import { usePipeline } from '../context/PipelineContext';
import { FOXO_SYSTEMS } from '../lib/knowledge';

export default function Sheet4Viewer() {
    const { state } = usePipeline();
    const [expandedSystem, setExpandedSystem] = useState(null);

    const systems = useMemo(() => {
        if (!state.sheet4) return [];
        return parseSheet4(state.sheet4);
    }, [state.sheet4]);

    if (!state.sheet4) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🗺️</div>
                <div className="empty-state-title">Sheet 4: System Mapping</div>
                <div className="empty-state-desc">
                    Run the pipeline to generate the 9-system clinical mapping with root cause analysis and clarity cards.
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div className="systems-grid">
                {systems.map((sys, idx) => {
                    const foxoSys = FOXO_SYSTEMS[idx] || {};
                    const isExpanded = expandedSystem === idx;

                    return (
                        <div
                            key={idx}
                            className="system-card"
                            style={{ cursor: 'pointer' }}
                            onClick={() => setExpandedSystem(isExpanded ? null : idx)}
                        >
                            <div className="system-card-header">
                                <div className="system-card-title">
                                    <span className="system-card-emoji">{foxoSys.emoji || '🔬'}</span>
                                    <div>
                                        <div className="system-card-name">{sys.name || foxoSys.name}</div>
                                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>
                                            {sys.subSystem || foxoSys.subSystem}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                                    <span className={`state-badge state-${(sys.state || 'stable').toLowerCase()}`}>
                                        {sys.state || 'N/A'}
                                    </span>
                                    {sys.protocol && (
                                        <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>
                                            {sys.protocol}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="system-card-body">
                                {/* Key Insights */}
                                <div className="system-card-section">
                                    <div className="system-card-section-title">Key Insights</div>
                                    <div className="system-card-section-body" style={{
                                        maxHeight: isExpanded ? 'none' : '120px',
                                        overflow: isExpanded ? 'visible' : 'hidden',
                                        position: 'relative',
                                    }}>
                                        {sys.keyInsights}
                                        {!isExpanded && sys.keyInsights.length > 200 && (
                                            <div style={{
                                                position: 'absolute',
                                                bottom: 0,
                                                left: 0,
                                                right: 0,
                                                height: 40,
                                                background: 'linear-gradient(transparent, var(--bg-secondary))',
                                            }} />
                                        )}
                                    </div>
                                </div>

                                {isExpanded && (
                                    <>
                                        {/* Root Cause Analysis */}
                                        <div className="system-card-section">
                                            <div className="system-card-section-title">Root Cause Analysis</div>
                                            <div className="system-card-section-body">{sys.rootCause}</div>
                                        </div>

                                        {/* Clinical Implications */}
                                        <div className="system-card-section">
                                            <div className="system-card-section-title">Clinical Implications</div>
                                            <div className="system-card-section-body">{sys.implications}</div>
                                        </div>

                                        {/* Clarity Card */}
                                        <div className="system-card-section clarity-card">
                                            <div className="system-card-section-title" style={{ color: 'var(--text-accent)' }}>
                                                💬 Clarity Card
                                            </div>
                                            <div className="system-card-section-body">{sys.clarityCard}</div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function parseSheet4(raw) {
    if (typeof raw !== 'string') return [];

    const systems = [];
    // Split by system blocks (look for numbered patterns)
    const blocks = raw.split(/(?=\n---\s*\n|\n\d+\.\s)/);

    for (const block of blocks) {
        // Match: N. System Name | emoji Sub-System | State: STATE | Protocol: MODE
        const titleMatch = block.match(/(\d+)\.\s*(.+?)\s*\|\s*(.+?)\s*\|\s*State:\s*(\w+)(?:\s*\|\s*Protocol:\s*(\S+))?/);
        if (!titleMatch) continue;

        const name = titleMatch[2].trim();
        const subSystem = titleMatch[3].trim();
        const systemState = titleMatch[4].trim();
        const protocol = titleMatch[5]?.trim() || '';

        const keyInsights = extractSectionContent(block, 'Key Insights');
        const rootCause = extractSectionContent(block, 'Root Cause Analysis');
        const implications = extractSectionContent(block, 'Clinical Implications');
        const clarityCard = extractSectionContent(block, 'Clarity Card');

        systems.push({
            name,
            subSystem,
            state: systemState,
            protocol,
            keyInsights,
            rootCause,
            implications,
            clarityCard,
        });
    }

    // Fallback: if parsing found nothing, show raw content
    if (systems.length === 0) {
        systems.push({
            name: 'System Analysis Output',
            subSystem: '',
            state: '',
            protocol: '',
            keyInsights: raw,
            rootCause: '',
            implications: '',
            clarityCard: '',
        });
    }

    return systems;
}

function extractSectionContent(text, sectionName) {
    const patterns = [
        new RegExp(`${sectionName}:\\s*\\n([\\s\\S]*?)(?=\\n(?:Key Insights|Root Cause|Clinical Implications|Clarity Card|---):|$)`, 'i'),
        new RegExp(`\\*\\*${sectionName}\\*\\*[:\\s]*\\n([\\s\\S]*?)(?=\\n\\*\\*|\\n---|$)`, 'i'),
    ];

    for (const regex of patterns) {
        const match = text.match(regex);
        if (match) return match[1].trim();
    }
    return '';
}
