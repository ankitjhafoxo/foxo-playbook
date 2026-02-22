'use client';

import { usePipeline } from '../context/PipelineContext';

export default function ExportButton() {
    const { state } = usePipeline();

    const handleExport = async () => {
        // Dynamic import to avoid SSR issues with xlsx
        const { exportPlaybook } = await import('../lib/exporter');

        const memberName = state.clinicalHistory?.demographics?.age
            ? `Member_${state.clinicalHistory.demographics.age}y`
            : 'Member';

        exportPlaybook(state.sheet3, state.sheet4, state.sheet5, memberName);
    };

    const hasAnySheet = state.sheet3 || state.sheet4 || state.sheet5;

    if (!hasAnySheet) return null;

    return (
        <button className="btn btn-secondary" onClick={handleExport}>
            📥 Export XLSX
        </button>
    );
}
