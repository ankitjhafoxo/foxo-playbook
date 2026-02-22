'use client';

import { useRef, useState, useCallback } from 'react';
import { usePipeline } from '../context/PipelineContext';

export default function ReportUpload() {
    const { state, dispatch } = usePipeline();
    const [bloodReport, setBloodReport] = useState(null);
    const [metaReport, setMetaReport] = useState(null);
    const [bloodStatus, setBloodStatus] = useState('idle'); // idle | uploading | done | error
    const [metaStatus, setMetaStatus] = useState('idle');
    const [bloodResult, setBloodResult] = useState(null);
    const [metaResult, setMetaResult] = useState(null);
    const [error, setError] = useState('');
    const bloodRef = useRef(null);
    const metaRef = useRef(null);

    const processReport = useCallback(async (file, reportType) => {
        const setStatus = reportType === 'blood' ? setBloodStatus : setMetaStatus;
        const setResult = reportType === 'blood' ? setBloodResult : setMetaResult;

        setStatus('uploading');
        setError('');

        try {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('sessionId', state.sessionId);
            formData.append('reportType', reportType);

            const res = await fetch('/api/ocr', {
                method: 'POST',
                body: formData,
            });

            const data = await res.json();

            if (!res.ok) {
                setStatus('error');
                setError(data.error || 'Failed to process report');
                return;
            }

            setStatus('done');
            setResult(data);

            // Combine markers from both reports
            const otherResult = reportType === 'blood' ? metaResult : bloodResult;
            const allMarkers = [
                ...(data.markers || []),
                ...(otherResult?.markers || []),
            ];

            const combinedStats = computeStats(allMarkers);
            dispatch({
                type: 'SET_BIOMARKERS',
                payload: { markers: allMarkers, stats: combinedStats },
            });
        } catch (err) {
            setStatus('error');
            setError(err.message);
        }
    }, [state.sessionId, dispatch, bloodResult, metaResult]);

    const handleBloodFile = (file) => {
        setBloodReport(file);
        processReport(file, 'blood');
    };

    const handleMetaFile = (file) => {
        setMetaReport(file);
        processReport(file, 'metabolomics');
    };

    const onDrop = (e, type) => {
        e.preventDefault();
        const file = e.dataTransfer.files?.[0];
        if (file) type === 'blood' ? handleBloodFile(file) : handleMetaFile(file);
    };

    const totalMarkers = (bloodResult?.markersFound || 0) + (metaResult?.markersFound || 0);
    const allStats = state.biomarkerStats;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-lg)' }}>
            {/* Blood Report Upload */}
            <div>
                <div style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 700,
                    color: 'var(--text-accent)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: 'var(--space-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)',
                }}>
                    🩸 Blood Report
                </div>
                <div
                    className={`upload-zone ${bloodStatus === 'done' ? 'has-file' : ''}`}
                    onClick={() => bloodRef.current?.click()}
                    onDrop={e => onDrop(e, 'blood')}
                    onDragOver={e => e.preventDefault()}
                    style={{ padding: 'var(--space-lg) var(--space-md)' }}
                >
                    {bloodStatus === 'uploading' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-sm)' }}>
                            <div className="spinner-lg" />
                            <div className="upload-title" style={{ fontSize: 'var(--font-size-sm)' }}>
                                Analyzing report with AI Vision...
                            </div>
                            <div className="upload-subtitle">Extracting biomarkers & classifying status</div>
                        </div>
                    ) : bloodStatus === 'done' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-xs)' }}>
                            <span style={{ fontSize: '32px' }}>✅</span>
                            <div className="upload-title" style={{ fontSize: 'var(--font-size-sm)' }}>
                                {bloodReport?.name}
                            </div>
                            <div className="upload-subtitle">
                                {bloodResult?.markersFound} biomarkers extracted
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="upload-icon" style={{ fontSize: '36px' }}>🩸</div>
                            <div className="upload-title" style={{ fontSize: 'var(--font-size-sm)' }}>
                                Drop blood report here
                            </div>
                            <div className="upload-subtitle">PDF, JPG, PNG — lab blood test report</div>
                        </>
                    )}
                    <input
                        ref={bloodRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        style={{ display: 'none' }}
                        onChange={e => e.target.files?.[0] && handleBloodFile(e.target.files[0])}
                    />
                </div>
            </div>

            {/* Metabolomics Report Upload */}
            <div>
                <div style={{
                    fontSize: 'var(--font-size-sm)',
                    fontWeight: 700,
                    color: 'var(--text-accent)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.5px',
                    marginBottom: 'var(--space-sm)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)',
                }}>
                    🧬 Metabolomics Report
                </div>
                <div
                    className={`upload-zone ${metaStatus === 'done' ? 'has-file' : ''}`}
                    onClick={() => metaRef.current?.click()}
                    onDrop={e => onDrop(e, 'metabolomics')}
                    onDragOver={e => e.preventDefault()}
                    style={{ padding: 'var(--space-lg) var(--space-md)' }}
                >
                    {metaStatus === 'uploading' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-sm)' }}>
                            <div className="spinner-lg" />
                            <div className="upload-title" style={{ fontSize: 'var(--font-size-sm)' }}>
                                Analyzing report with AI Vision...
                            </div>
                            <div className="upload-subtitle">Extracting metabolomics markers & classifying</div>
                        </div>
                    ) : metaStatus === 'done' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-xs)' }}>
                            <span style={{ fontSize: '32px' }}>✅</span>
                            <div className="upload-title" style={{ fontSize: 'var(--font-size-sm)' }}>
                                {metaReport?.name}
                            </div>
                            <div className="upload-subtitle">
                                {metaResult?.markersFound} metabolomics markers extracted
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="upload-icon" style={{ fontSize: '36px' }}>🧬</div>
                            <div className="upload-title" style={{ fontSize: 'var(--font-size-sm)' }}>
                                Drop metabolomics report here
                            </div>
                            <div className="upload-subtitle">PDF, JPG, PNG — organic acids / metabolomics report</div>
                        </>
                    )}
                    <input
                        ref={metaRef}
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                        style={{ display: 'none' }}
                        onChange={e => e.target.files?.[0] && handleMetaFile(e.target.files[0])}
                    />
                </div>
            </div>

            {/* Error */}
            {error && (
                <div style={{
                    padding: 'var(--space-sm) var(--space-md)',
                    background: 'var(--status-elevated-bg)',
                    color: 'var(--status-elevated)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-sm)',
                }}>
                    ⚠️ {error}
                </div>
            )}

            {/* Combined Stats */}
            {allStats && allStats.total > 0 && (
                <div className="data-preview">
                    <div style={{
                        fontWeight: 600,
                        fontSize: 'var(--font-size-sm)',
                        marginBottom: 'var(--space-sm)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                    }}>
                        <span>📊 Combined Results</span>
                        <span style={{
                            background: 'var(--gradient-primary)',
                            WebkitBackgroundClip: 'text',
                            WebkitTextFillColor: 'transparent',
                            fontWeight: 800,
                        }}>
                            {allStats.total} biomarkers
                        </span>
                    </div>
                    <div className="data-stats">
                        <div className="stat-chip status-optimal">
                            <span>●</span> Optimal: {allStats.optimal}
                        </div>
                        <div className="stat-chip status-high-normal">
                            <span>●</span> High Normal: {allStats.highNormal}
                        </div>
                        <div className="stat-chip status-low-normal">
                            <span>●</span> Low Normal: {allStats.lowNormal}
                        </div>
                        <div className="stat-chip status-elevated">
                            <span>●</span> Elevated: {allStats.elevated}
                        </div>
                        <div className="stat-chip status-low">
                            <span>●</span> Low: {allStats.low}
                        </div>
                    </div>

                    {/* Extracted markers preview */}
                    <div style={{
                        marginTop: 'var(--space-md)',
                        maxHeight: 200,
                        overflow: 'auto',
                        fontSize: 'var(--font-size-xs)',
                        background: 'var(--bg-primary)',
                        borderRadius: 'var(--radius-sm)',
                        padding: 'var(--space-sm)',
                    }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                                    <th style={{ textAlign: 'left', padding: '4px 8px', color: 'var(--text-muted)' }}>Marker</th>
                                    <th style={{ textAlign: 'left', padding: '4px 8px', color: 'var(--text-muted)' }}>Value</th>
                                    <th style={{ textAlign: 'left', padding: '4px 8px', color: 'var(--text-muted)' }}>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(state.biomarkers || []).slice(0, 20).map((m, i) => (
                                    <tr key={i} style={{ borderBottom: '1px solid rgba(71,85,105,0.1)' }}>
                                        <td style={{ padding: '3px 8px', fontWeight: 500 }}>{m.biomarker}</td>
                                        <td style={{ padding: '3px 8px', color: 'var(--text-secondary)' }}>{m.value} {m.units}</td>
                                        <td style={{ padding: '3px 8px' }}>
                                            <span className={`status-badge status-${(m.status || '').toLowerCase().replace(/[\s-]/g, '-')}`} style={{ fontSize: '10px' }}>
                                                {m.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                                {(state.biomarkers || []).length > 20 && (
                                    <tr>
                                        <td colSpan={3} style={{ padding: '4px 8px', color: 'var(--text-muted)', textAlign: 'center' }}>
                                            + {state.biomarkers.length - 20} more markers
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}

function computeStats(markers) {
    const stats = { total: 0, optimal: 0, highNormal: 0, lowNormal: 0, elevated: 0, low: 0, other: 0 };
    for (const m of markers) {
        stats.total++;
        const s = (m.status || '').toLowerCase().replace(/[\s-]/g, '');
        if (s === 'optimal') stats.optimal++;
        else if (s === 'highnormal') stats.highNormal++;
        else if (s === 'lownormal') stats.lowNormal++;
        else if (s === 'elevated' || s === 'high') stats.elevated++;
        else if (s === 'low') stats.low++;
        else stats.other++;
    }
    return stats;
}
