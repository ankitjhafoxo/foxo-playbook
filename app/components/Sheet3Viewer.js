'use client';

import { useState, useMemo } from 'react';
import { usePipeline } from '../context/PipelineContext';

export default function Sheet3Viewer() {
    const { state } = usePipeline();
    const [expandedSections, setExpandedSections] = useState(new Set());
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');

    const rawData = state.sheet3;

    const sections = useMemo(() => {
        if (!rawData) return [];
        return parseSheet3(rawData);
    }, [rawData]);

    const filteredSections = useMemo(() => {
        return sections.map(section => {
            let markers = section.markers;
            if (searchQuery) {
                const q = searchQuery.toLowerCase();
                markers = markers.filter(m =>
                    m.biomarker.toLowerCase().includes(q) || m.implication.toLowerCase().includes(q)
                );
            }
            if (statusFilter !== 'all') {
                markers = markers.filter(m => m.status.toLowerCase().replace(/[\s-]/g, '') === statusFilter);
            }
            return { ...section, markers, totalCount: section.markers.length };
        }).filter(s => s.markers.length > 0 || (!searchQuery && statusFilter === 'all'));
    }, [sections, searchQuery, statusFilter]);

    const toggleSection = (idx) => {
        setExpandedSections(prev => {
            const next = new Set(prev);
            if (next.has(idx)) next.delete(idx);
            else next.add(idx);
            return next;
        });
    };

    if (!rawData) {
        return (
            <div className="empty-state">
                <div className="empty-state-icon">🔬</div>
                <div className="empty-state-title">Sheet 3: Biomarker Analysis</div>
                <div className="empty-state-desc">
                    Run the pipeline to generate the 25-section biomarker analysis with MODE-powered implications.
                </div>
            </div>
        );
    }

    return (
        <div className="animate-fade-in">
            <div style={{ display: 'flex', gap: 'var(--space-md)', marginBottom: 'var(--space-lg)', flexWrap: 'wrap' }}>
                <div className="search-wrapper" style={{ flex: 1, minWidth: 200 }}>
                    <span className="search-icon">🔍</span>
                    <input
                        className="search-input"
                        placeholder="Search markers..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                    />
                </div>
                <select
                    className="form-select"
                    style={{ width: 'auto', minWidth: 140 }}
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value)}
                >
                    <option value="all">All Statuses</option>
                    <option value="optimal">Optimal</option>
                    <option value="highnormal">High Normal</option>
                    <option value="lownormal">Low Normal</option>
                    <option value="elevated">Elevated</option>
                    <option value="low">Low</option>
                </select>
            </div>

            {filteredSections.map((section, idx) => (
                <div key={idx} className="analysis-section">
                    <div
                        className="analysis-section-header"
                        onClick={() => toggleSection(idx)}
                    >
                        <h3>
                            <span className="expand-icon" style={{ transform: expandedSections.has(idx) ? 'rotate(180deg)' : 'none' }}>▼</span>
                            {section.name}
                        </h3>
                        <span className="analysis-section-count">
                            {section.markers.length} marker{section.markers.length !== 1 ? 's' : ''}
                        </span>
                    </div>

                    {expandedSections.has(idx) && (
                        <div className="animate-fade-in">
                            <table className="analysis-table">
                                <thead>
                                    <tr>
                                        <th style={{ width: '18%' }}>Biomarker</th>
                                        <th style={{ width: '12%' }}>Value</th>
                                        <th style={{ width: '12%' }}>Optimal Range</th>
                                        <th style={{ width: '10%' }}>Status</th>
                                        <th style={{ width: '48%' }}>Implication</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {section.markers.map((m, mi) => (
                                        <tr key={mi}>
                                            <td style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{m.biomarker}</td>
                                            <td>{m.value}</td>
                                            <td style={{ fontSize: 'var(--font-size-xs)', color: 'var(--text-muted)' }}>{m.optimalRange}</td>
                                            <td>
                                                <span className={`status-badge status-${m.status.toLowerCase().replace(/[\s-]/g, '-')}`}>
                                                    {m.status}
                                                </span>
                                            </td>
                                            <td className="implication-cell">{m.implication}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

function parseSheet3(raw) {
    if (typeof raw !== 'string') return [];

    const sections = [];
    const parts = raw.split(/===\s*\[?([^\]]*?)\]?\s*===/);

    for (let i = 1; i < parts.length; i += 2) {
        const name = parts[i].trim();
        const content = parts[i + 1] || '';
        const markers = [];

        const lines = content.split('\n');
        for (const line of lines) {
            if (!line.trim().startsWith('|') || line.includes('---') || line.toLowerCase().includes('biomarker')) continue;
            const cells = line.split('|').slice(1).map(c => c.trim());
            if (cells.length >= 5 && cells[0]) {
                markers.push({
                    biomarker: cells[0],
                    value: cells[1],
                    optimalRange: cells[2],
                    status: cells[3],
                    implication: cells[4] || '',
                });
            }
        }

        // If no table found, try to parse freeform text
        if (markers.length === 0 && content.trim()) {
            const freeformMarkers = parseFreeformSection(content);
            markers.push(...freeformMarkers);
        }

        sections.push({ name, markers });
    }

    // If no === sections found, try to show raw text as a single section
    if (sections.length === 0 && raw.trim()) {
        sections.push({ name: 'Analysis Output', markers: [{ biomarker: '', value: '', optimalRange: '', status: '', implication: raw }] });
    }

    return sections;
}

function parseFreeformSection(content) {
    // Try to extract marker info from freeform text
    const markers = [];
    const lines = content.split('\n').filter(l => l.trim());

    for (const line of lines) {
        // Look for patterns like "Marker Name: value units (status)"
        const match = line.match(/^\s*[-•*]?\s*\*?\*?(.+?)\*?\*?\s*[:\-–]\s*(.+)/);
        if (match) {
            markers.push({
                biomarker: match[1].trim(),
                value: '',
                optimalRange: '',
                status: '',
                implication: match[2].trim(),
            });
        }
    }

    return markers;
}
