/**
 * Biomarker Data Parser
 * Parses XLSX/CSV files to extract Sheet 2 biomarker data
 */

/**
 * Parse biomarker data from raw sheet rows
 * Expected columns: Biomarker Name | Value | Units | FOXO Optimal Range | Lab Reference Range | Status
 */
export function parseBiomarkerData(rows) {
    if (!rows || rows.length === 0) return { markers: [], stats: {}, error: 'No data found' };

    // Find header row
    const headerRow = rows.findIndex(row => {
        const cells = row.map(c => String(c || '').toLowerCase());
        return cells.some(c => c.includes('biomarker')) && cells.some(c => c.includes('value'));
    });

    if (headerRow === -1) {
        // Try treating first row as header
        return parseWithHeaders(rows, 0);
    }

    return parseWithHeaders(rows, headerRow);
}

function parseWithHeaders(rows, headerIndex) {
    const headers = rows[headerIndex].map(h => String(h || '').trim().toLowerCase());

    // Map column indices
    const colMap = {
        biomarker: findCol(headers, ['biomarker', 'marker', 'test', 'name']),
        value: findCol(headers, ['value', 'result']),
        units: findCol(headers, ['unit', 'units']),
        foxoRange: findCol(headers, ['foxo', 'optimal range', 'foxo optimal']),
        labRange: findCol(headers, ['lab', 'reference', 'lab reference']),
        status: findCol(headers, ['status', 'flag']),
    };

    if (colMap.biomarker === -1 || colMap.value === -1) {
        return { markers: [], stats: {}, error: 'Could not identify Biomarker and Value columns' };
    }

    const markers = [];
    const stats = { total: 0, optimal: 0, highNormal: 0, lowNormal: 0, elevated: 0, low: 0, other: 0 };

    for (let i = headerIndex + 1; i < rows.length; i++) {
        const row = rows[i];
        if (!row || !row[colMap.biomarker]) continue;

        const biomarker = String(row[colMap.biomarker] || '').trim();
        if (!biomarker) continue;

        const value = row[colMap.value] !== undefined ? String(row[colMap.value]).trim() : '';
        const units = colMap.units !== -1 ? String(row[colMap.units] || '').trim() : '';
        const foxoRange = colMap.foxoRange !== -1 ? String(row[colMap.foxoRange] || '').trim() : '';
        const labRange = colMap.labRange !== -1 ? String(row[colMap.labRange] || '').trim() : '';
        const status = colMap.status !== -1 ? String(row[colMap.status] || '').trim() : '';

        if (!value && !status) continue;

        markers.push({ biomarker, value, units, foxoRange, labRange, status });
        stats.total++;

        const statusLower = status.toLowerCase().replace(/[\s-]/g, '');
        if (statusLower === 'optimal') stats.optimal++;
        else if (statusLower === 'highnormal') stats.highNormal++;
        else if (statusLower === 'lownormal') stats.lowNormal++;
        else if (statusLower === 'elevated' || statusLower === 'high') stats.elevated++;
        else if (statusLower === 'low') stats.low++;
        else stats.other++;
    }

    return { markers, stats, error: null };
}

function findCol(headers, keywords) {
    for (const kw of keywords) {
        const idx = headers.findIndex(h => h.includes(kw));
        if (idx !== -1) return idx;
    }
    return -1;
}

/**
 * Format markers into text table for prompt injection
 */
export function formatBiomarkersForPrompt(markers) {
    if (!markers || markers.length === 0) return 'No biomarker data available.';

    let text = '| Biomarker | Value | Units | FOXO Optimal Range | Lab Reference Range | Status |\n';
    text += '|-----------|-------|-------|--------------------|--------------------|--------|\n';

    for (const m of markers) {
        text += `| ${m.biomarker} | ${m.value} | ${m.units} | ${m.foxoRange} | ${m.labRange} | ${m.status} |\n`;
    }

    return text;
}

/**
 * Format clinical history object into text for prompt injection
 */
export function formatClinicalHistory(history) {
    if (!history) return 'No clinical history provided.';

    let text = '';

    if (history.demographics) {
        text += '## Demographics\n';
        const d = history.demographics;
        if (d.age) text += `- Age: ${d.age}\n`;
        if (d.sex) text += `- Sex: ${d.sex}\n`;
        if (d.height) text += `- Height: ${d.height}\n`;
        if (d.weight) text += `- Weight: ${d.weight}\n`;
        if (d.bmi) text += `- BMI: ${d.bmi}\n`;
        if (d.location) text += `- Location: ${d.location}\n`;
        text += '\n';
    }

    if (history.symptoms) {
        text += '## Current Symptoms\n';
        text += history.symptoms + '\n\n';
    }

    if (history.medications) {
        text += '## Current Medications\n';
        if (Array.isArray(history.medications)) {
            history.medications.forEach(med => {
                text += `- ${med.name}${med.dose ? ' ' + med.dose : ''}${med.duration ? ' (' + med.duration + ')' : ''}\n`;
            });
        } else {
            text += history.medications + '\n';
        }
        text += '\n';
    }

    if (history.lifestyle) {
        text += '## Lifestyle\n';
        const l = history.lifestyle;
        if (l.diet) text += `- Diet: ${l.diet}\n`;
        if (l.hydration) text += `- Hydration: ${l.hydration}\n`;
        if (l.exercise) text += `- Exercise: ${l.exercise}\n`;
        if (l.sleep) text += `- Sleep: ${l.sleep}\n`;
        if (l.stress) text += `- Stress: ${l.stress}\n`;
        if (l.substances) text += `- Substances: ${l.substances}\n`;
        text += '\n';
    }

    if (history.familyHistory) {
        text += '## Family History\n';
        text += history.familyHistory + '\n\n';
    }

    if (history.nutritionProfile) {
        text += '## Nutrition Profile\n';
        text += history.nutritionProfile + '\n\n';
    }

    return text || 'No clinical history provided.';
}

/**
 * Parse CSV text into array of arrays
 */
export function parseCSV(text) {
    const lines = text.split(/\r?\n/);
    return lines.map(line => {
        const cells = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            if (line[i] === '"') {
                inQuotes = !inQuotes;
            } else if (line[i] === ',' && !inQuotes) {
                cells.push(current.trim());
                current = '';
            } else {
                current += line[i];
            }
        }
        cells.push(current.trim());
        return cells;
    }).filter(row => row.some(cell => cell !== ''));
}
