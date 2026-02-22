'use client';

import { useRef, useState, useCallback } from 'react';
import { usePipeline } from '../context/PipelineContext';
import * as XLSX from 'xlsx';
import { parseBiomarkerData, parseCSV } from '../lib/parser';

export default function BiomarkerUpload() {
    const { state, dispatch } = usePipeline();
    const [dragOver, setDragOver] = useState(false);
    const [fileName, setFileName] = useState('');
    const [error, setError] = useState('');
    const fileRef = useRef(null);

    const handleFile = useCallback(async (file) => {
        setError('');
        setFileName(file.name);

        try {
            const ext = file.name.split('.').pop().toLowerCase();

            if (ext === 'csv') {
                const text = await file.text();
                const rows = parseCSV(text);
                const result = parseBiomarkerData(rows);
                if (result.error) {
                    setError(result.error);
                    return;
                }
                dispatch({ type: 'SET_BIOMARKERS', payload: result });
            } else if (['xlsx', 'xls'].includes(ext)) {
                const buffer = await file.arrayBuffer();
                const wb = XLSX.read(buffer, { type: 'array' });

                // Try to find Sheet 2 or a sheet with biomarker data
                let sheetName = wb.SheetNames[1] || wb.SheetNames[0]; // Prefer Sheet 2

                // Also check for named sheets
                for (const name of wb.SheetNames) {
                    if (name.toLowerCase().includes('biomarker') || name.toLowerCase().includes('verified')) {
                        sheetName = name;
                        break;
                    }
                }

                const ws = wb.Sheets[sheetName];
                const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
                const result = parseBiomarkerData(rows);

                if (result.error) {
                    setError(result.error);
                    return;
                }
                dispatch({ type: 'SET_BIOMARKERS', payload: result });
            } else {
                setError('Unsupported file format. Please upload .xlsx, .xls, or .csv');
            }
        } catch (e) {
            setError(`Failed to parse file: ${e.message}`);
        }
    }, [dispatch]);

    const onDrop = useCallback((e) => {
        e.preventDefault();
        setDragOver(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFile(file);
    }, [handleFile]);

    const onDragOver = (e) => { e.preventDefault(); setDragOver(true); };
    const onDragLeave = () => setDragOver(false);

    const stats = state.biomarkerStats;

    return (
        <div>
            <div
                className={`upload-zone ${dragOver ? 'dragover' : ''} ${state.biomarkers ? 'has-file' : ''}`}
                onClick={() => fileRef.current?.click()}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
            >
                <div className="upload-icon">{state.biomarkers ? '✅' : '📊'}</div>
                <div className="upload-title">
                    {state.biomarkers ? fileName : 'Drop Sheet 2 file here'}
                </div>
                <div className="upload-subtitle">
                    {state.biomarkers
                        ? `${stats.total} biomarkers loaded`
                        : 'XLSX, XLS, or CSV · Biomarker data with FOXO ranges'}
                </div>
                <input
                    ref={fileRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    style={{ display: 'none' }}
                    onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
                />
            </div>

            {error && (
                <div style={{
                    marginTop: 'var(--space-sm)',
                    padding: 'var(--space-sm) var(--space-md)',
                    background: 'var(--status-elevated-bg)',
                    color: 'var(--status-elevated)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-sm)',
                }}>
                    ⚠️ {error}
                </div>
            )}

            {stats && (
                <div className="data-preview">
                    <div style={{ fontWeight: 600, fontSize: 'var(--font-size-sm)', marginBottom: 'var(--space-sm)' }}>
                        Status Breakdown
                    </div>
                    <div className="data-stats">
                        <div className="stat-chip status-optimal">
                            <span>●</span> Optimal: {stats.optimal}
                        </div>
                        <div className="stat-chip status-high-normal">
                            <span>●</span> High Normal: {stats.highNormal}
                        </div>
                        <div className="stat-chip status-low-normal">
                            <span>●</span> Low Normal: {stats.lowNormal}
                        </div>
                        <div className="stat-chip status-elevated">
                            <span>●</span> Elevated: {stats.elevated}
                        </div>
                        <div className="stat-chip status-low">
                            <span>●</span> Low: {stats.low}
                        </div>
                        {stats.other > 0 && (
                            <div className="stat-chip" style={{ color: 'var(--text-muted)' }}>
                                <span>●</span> Other: {stats.other}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
