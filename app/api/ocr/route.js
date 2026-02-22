import Anthropic from '@anthropic-ai/sdk';
import { ltmWrite } from '../../lib/memory';

export const maxDuration = 120;

export async function POST(req) {
    try {
        const formData = await req.formData();
        const sessionId = formData.get('sessionId');
        const reportType = formData.get('reportType'); // 'blood' or 'metabolomics'
        const file = formData.get('file');

        if (!sessionId || !file) {
            return Response.json({ error: 'sessionId and file are required' }, { status: 400 });
        }

        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey || apiKey === 'your-claude-api-key-here') {
            return Response.json({ error: 'ANTHROPIC_API_KEY not configured' }, { status: 500 });
        }

        // Convert file to base64
        const buffer = await file.arrayBuffer();
        const base64 = Buffer.from(buffer).toString('base64');

        // Determine media type
        const fileName = file.name.toLowerCase();
        let mediaType = 'image/png';
        if (fileName.endsWith('.jpg') || fileName.endsWith('.jpeg')) mediaType = 'image/jpeg';
        else if (fileName.endsWith('.png')) mediaType = 'image/png';
        else if (fileName.endsWith('.webp')) mediaType = 'image/webp';
        else if (fileName.endsWith('.gif')) mediaType = 'image/gif';
        else if (fileName.endsWith('.pdf')) mediaType = 'application/pdf';

        const client = new Anthropic({ apiKey });

        const isPdf = mediaType === 'application/pdf';

        // Build the content array for Claude Vision
        const contentParts = [];

        if (isPdf) {
            contentParts.push({
                type: 'document',
                source: {
                    type: 'base64',
                    media_type: 'application/pdf',
                    data: base64,
                },
            });
        } else {
            contentParts.push({
                type: 'image',
                source: {
                    type: 'base64',
                    media_type: mediaType,
                    data: base64,
                },
            });
        }

        contentParts.push({
            type: 'text',
            text: `You are a medical lab report OCR expert. Extract ALL biomarkers from this ${reportType === 'blood' ? 'blood test' : 'metabolomics/organic acids test'} report.

For EACH biomarker found, provide:
1. Biomarker Name (standard medical name)
2. Value (exact number as printed)  
3. Units (exactly as shown)
4. Lab Reference Range (the normal range printed on the report)
5. FOXO Optimal Range — assign based on functional medicine optimal ranges (tighter than lab ranges):
   - Use these FOXO optimal ranges where applicable:
   - Hemoglobin: 14.0-15.5 g/dL (male), 12.5-14.0 g/dL (female)
   - Vitamin D: 50-80 ng/mL
   - Vitamin B12: 500-1000 pg/mL
   - Ferritin: 70-150 ng/mL (male), 50-100 ng/mL (female)
   - TSH: 1.0-2.0 mIU/L
   - FT3: 3.0-3.5 pg/mL
   - FT4: 1.1-1.5 ng/dL
   - Fasting Glucose: 72-85 mg/dL
   - HbA1c: 4.8-5.2%
   - Insulin: 3.0-6.0 µIU/mL
   - Total Cholesterol: 180-220 mg/dL
   - LDL: 70-100 mg/dL
   - HDL: >60 mg/dL (male), >70 mg/dL (female)
   - Triglycerides: 50-80 mg/dL
   - hs-CRP: <0.5 mg/L
   - Homocysteine: 5-7 µmol/L
   - For other markers: use the lower-middle portion of the lab range as FOXO optimal
6. Status — classify as one of exactly these 5 values:
   - "Optimal" — value falls within FOXO optimal range
   - "High Normal" — value is within lab reference range but ABOVE FOXO optimal
   - "Low Normal" — value is within lab reference range but BELOW FOXO optimal
   - "Elevated" — value is ABOVE the lab reference range upper limit
   - "Low" — value is BELOW the lab reference range lower limit

OUTPUT FORMAT — Return ONLY a JSON array, no other text:
[
  {
    "biomarker": "Hemoglobin",
    "value": "14.8",
    "units": "g/dL",
    "foxoRange": "14.0-15.5",
    "labRange": "13.0-17.0",
    "status": "Optimal"
  },
  ...
]

RULES:
- Extract EVERY biomarker visible in the report, even if partially obscured
- Use EXACT values as printed — do not round or estimate
- If a value is clearly out of range, double-check your classification
- For metabolomics markers (organic acids), classify using the reference ranges shown on the report
- Return ONLY the JSON array, no markdown, no explanation`,
        });

        const response = await client.messages.create({
            model: 'claude-3-5-sonnet-latest',
            max_tokens: 8192,
            messages: [{ role: 'user', content: contentParts }],
        });

        const text = response.content[0]?.text || '';

        // Extract JSON from response with robust handling for truncation
        let markers = [];
        try {
            // Find the start of the JSON array
            const startIdx = text.indexOf('[');
            if (startIdx !== -1) {
                let jsonStr = text.substring(startIdx);

                // Find the LAST closing bracket
                const lastBracketIdx = jsonStr.lastIndexOf(']');
                if (lastBracketIdx !== -1) {
                    jsonStr = jsonStr.substring(0, lastBracketIdx + 1);
                } else {
                    // If no closing bracket, it's truncated. Try to fix it.
                    console.warn('OCR response truncated (no closing bracket). Attempting recovery...');
                    jsonStr = recoverTruncatedJson(jsonStr);
                }

                markers = JSON.parse(jsonStr);
            }
        } catch (parseErr) {
            console.error('JSON parse error:', parseErr);
            // Fallback: search for markers line by line if JSON parse fails
            markers = fallbackParse(text);

            if (markers.length === 0) {
                return Response.json({
                    error: 'Failed to parse biomarker data from report. The response may have been too long or malformed.',
                    rawText: text.substring(0, 500) + '...',
                }, { status: 422 });
            }
        }

        // Compute stats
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

        // Store to memory
        const { ltmRead, ltmWrite } = await import('../../lib/memory');
        const existingMarkers = ltmRead(sessionId, 'biomarkers') || [];
        const allMarkers = [...existingMarkers, ...markers];
        ltmWrite(sessionId, 'biomarkers', allMarkers);
        ltmWrite(sessionId, reportType === 'blood' ? 'bloodReport' : 'metabolomicsReport', markers);

        return Response.json({
            success: true,
            reportType,
            markersFound: markers.length,
            markers,
            stats,
        });
    } catch (error) {
        console.error('OCR API error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}

/**
 * Attempts to fix a truncated JSON array by closing the last open object and array.
 */
function recoverTruncatedJson(str) {
    let cleaned = str.trim();

    // Try to find the last complete object
    const lastObjectEnd = cleaned.lastIndexOf('}');
    if (lastObjectEnd !== -1) {
        return cleaned.substring(0, lastObjectEnd + 1) + ']';
    }

    // If we can't even find one complete object, we might be mid-object.
    // This is a last resort to just close whatever we have.
    return cleaned + '}]';
}

/**
 * Fallback parser to extract marker data from text if JSON parsing fails.
 */
function fallbackParse(text) {
    const markers = [];
    try {
        const markerLines = text.split('\n');
        let currentMarker = null;

        for (const line of markerLines) {
            if (line.includes('"biomarker":')) {
                if (currentMarker) markers.push(currentMarker);
                currentMarker = { biomarker: extractValue(line), value: '', units: '', foxoRange: '', labRange: '', status: '' };
            } else if (currentMarker && line.includes('"value":')) {
                currentMarker.value = extractValue(line);
            } else if (currentMarker && line.includes('"units":')) {
                currentMarker.units = extractValue(line);
            } else if (currentMarker && line.includes('"status":')) {
                currentMarker.status = extractValue(line);
            }
        }
        if (currentMarker) markers.push(currentMarker);
    } catch (e) {
        console.error('Fallback parse error:', e);
    }
    return markers;
}

function extractValue(line) {
    const match = line.match(/"[^"]+":\s*"([^"]*)"/);
    return match ? match[1] : '';
}
