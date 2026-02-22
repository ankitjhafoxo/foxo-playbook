/**
 * FOXO Playbook XLSX Exporter
 * Builds a multi-sheet XLSX file from the pipeline outputs
 */
import * as XLSX from 'xlsx';

export function exportPlaybook(sheet3Data, sheet4Data, sheet5Data, memberName = 'Member') {
    const wb = XLSX.utils.book_new();

    // Sheet 3: Analysis with Metabolomics
    if (sheet3Data) {
        const ws3 = buildSheet3(sheet3Data);
        XLSX.utils.book_append_sheet(wb, ws3, 'Analysis with Metabolomics');
    }

    // Sheet 4: System Mapping
    if (sheet4Data) {
        const ws4 = buildSheet4(sheet4Data);
        XLSX.utils.book_append_sheet(wb, ws4, 'System Mapping');
    }

    // Sheet 5: Roadmap
    if (sheet5Data) {
        const ws5 = buildSheet5(sheet5Data);
        XLSX.utils.book_append_sheet(wb, ws5, 'Roadmap');
    }

    // Generate and download
    const fileName = `FOXO_Playbook_${memberName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
}

function buildSheet3(data) {
    const rows = [];

    if (typeof data === 'string') {
        // Parse text-based output from AI
        const sections = data.split(/===\s*\[?([^\]]*?)\]?\s*===/);
        for (let i = 1; i < sections.length; i += 2) {
            const sectionName = sections[i].trim();
            const content = sections[i + 1] || '';

            rows.push([sectionName, '', '', '', '']); // Section header
            rows.push(['Biomarker', 'Value with Units', 'Optimal Range', 'Status', 'Implication']);

            // Parse table rows from markdown
            const tableRows = content.split('\n').filter(line => line.trim().startsWith('|') && !line.includes('---'));
            for (const tr of tableRows) {
                const cells = tr.split('|').slice(1, -1).map(c => c.trim());
                if (cells.length >= 5 && cells[0] !== 'Biomarker') {
                    rows.push(cells);
                }
            }
            rows.push([]); // Empty row between sections
        }
    } else if (Array.isArray(data)) {
        data.forEach(section => {
            rows.push([section.name, '', '', '', '']);
            rows.push(['Biomarker', 'Value with Units', 'Optimal Range', 'Status', 'Implication']);
            section.markers?.forEach(m => {
                rows.push([m.biomarker, m.valueWithUnits, m.optimalRange, m.status, m.implication]);
            });
            rows.push([]);
        });
    }

    return XLSX.utils.aoa_to_sheet(rows.length > 0 ? rows : [['No data']]);
}

function buildSheet4(data) {
    const headers = ['Sl No', 'FOXO System', 'Sub-System', 'Key Insights', 'Root Cause Analysis', 'Clinical Implications', 'Clarity Card'];
    const rows = [headers];

    if (typeof data === 'string') {
        // Parse text output
        const systems = data.split(/---\s*\n/).filter(s => s.trim());
        let idx = 1;
        for (const sys of systems) {
            const titleMatch = sys.match(/(\d+)\.\s*(.+?)\s*\|\s*(.+?)\s*\|\s*State:\s*(\w+)/);
            if (!titleMatch) continue;

            const insights = extractSection(sys, 'Key Insights');
            const rootCause = extractSection(sys, 'Root Cause Analysis');
            const implications = extractSection(sys, 'Clinical Implications');
            const clarityCard = extractSection(sys, 'Clarity Card');

            rows.push([idx++, titleMatch[2].trim(), titleMatch[3].trim(), insights, rootCause, implications, clarityCard]);
        }
    } else if (Array.isArray(data)) {
        data.forEach((sys, i) => {
            rows.push([i + 1, sys.name, sys.subSystem, sys.keyInsights, sys.rootCause, sys.implications, sys.clarityCard]);
        });
    }

    return XLSX.utils.aoa_to_sheet(rows);
}

function buildSheet5(data) {
    const rows = [];

    if (typeof data === 'string') {
        // Just put the raw text into the sheet as best we can
        rows.push(['Quarter', 'Focus Area', 'Objective', 'Nutrition', 'Physical Activity', 'Stress', 'Sleep']);

        // Parse quarterly roadmap
        const quarterMatches = data.matchAll(/(?:Row \d+:|Q(\d))\s*\|?\s*(.+)/gi);
        for (const m of quarterMatches) {
            const parts = m[2].split('|').map(p => p.trim());
            rows.push(parts);
        }

        rows.push([]);
        rows.push([]);
        rows.push(['', '', 'Week 1-2', 'Week 3-4', 'Week 5-8', 'Week 9-12']);

        // Add protocol rows will be parsed from text
        const protocols = ['Nutrition', 'Physical Activity', 'Stress', 'Sleep', 'Supplements'];
        for (const p of protocols) {
            rows.push([p]);
        }
    } else if (data.roadmap && data.protocol) {
        rows.push(['Quarter', 'Focus Area', 'Objective', 'Nutrition', 'Physical Activity', 'Stress', 'Sleep']);
        data.roadmap.forEach(q => {
            rows.push([q.quarter, q.focusArea, q.objective, q.nutrition, q.physicalActivity, q.stress, q.sleep]);
        });

        rows.push([]);
        rows.push([]);
        rows.push(['', '', 'Week 1-2', 'Week 3-4', 'Week 5-8', 'Week 9-12']);
        data.protocol.forEach(p => {
            rows.push(['', p.component, p.week12, p.week34, p.week58, p.week912]);
        });
    }

    return XLSX.utils.aoa_to_sheet(rows.length > 0 ? rows : [['No data']]);
}

function extractSection(text, sectionName) {
    const regex = new RegExp(`${sectionName}:\\s*\\n([\\s\\S]*?)(?=\\n[A-Z][a-z]+ ?[A-Z]|$)`, 'i');
    const match = text.match(regex);
    return match ? match[1].trim() : '';
}
