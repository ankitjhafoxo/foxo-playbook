'use client';

import { useState } from 'react';
import { usePipeline } from '../context/PipelineContext';

export default function ClinicalForm() {
    const { state, dispatch } = usePipeline();
    const [text, setText] = useState('');
    const [saved, setSaved] = useState(false);

    const handleSave = () => {
        if (!text.trim()) return;
        dispatch({ type: 'SET_CLINICAL_HISTORY', payload: text.trim() });
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    };

    const placeholder = `Paste or type the member's complete clinical history here. Include everything in one block:

DEMOGRAPHICS:
Age, sex, height, weight, BMI, location

CURRENT SYMPTOMS:
Fatigue, brain fog, joint pain, poor sleep quality, snoring, daytime sleepiness...

MEDICATIONS:
- Atorvastatin 10mg (3 years) — cholesterol
- Metformin 500mg (1 year) — blood sugar
- Pantoprazole 40mg — acid reflux

LIFESTYLE:
- Diet: Vegetarian, South Indian, moderate carbs
- Hydration: ~2L/day
- Exercise: Walking 3x/week, 30 min
- Sleep: 6-7 hours, uses CPAP for OSA
- Stress: High (work-related)
- Substances: Social drinker, non-smoker

FAMILY HISTORY:
- Father: Type 2 Diabetes, Hypertension
- Mother: Hypothyroidism
- Paternal grandfather: Heart disease

NUTRITION PROFILE:
- Mostly home-cooked meals
- Low protein intake
- Currently taking: Vitamin D 1000IU, Multivitamin
- No specific dietary restrictions`;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
            <div style={{
                fontSize: 'var(--font-size-sm)',
                fontWeight: 700,
                color: 'var(--text-accent)',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-sm)',
            }}>
                📋 Clinical Summary
            </div>

            <p style={{
                fontSize: 'var(--font-size-xs)',
                color: 'var(--text-muted)',
                lineHeight: 1.5,
            }}>
                Enter all clinical details in one place — demographics, symptoms, medications, lifestyle,
                family history, and nutrition. The AI will analyze and segregate the information automatically.
            </p>

            <textarea
                className="form-textarea"
                value={text}
                onChange={e => { setText(e.target.value); setSaved(false); }}
                placeholder={placeholder}
                style={{
                    minHeight: 400,
                    lineHeight: 1.6,
                    fontSize: 'var(--font-size-sm)',
                    fontFamily: 'var(--font-family)',
                    resize: 'vertical',
                }}
            />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--text-muted)',
                }}>
                    {text.length > 0 ? `${text.length} characters` : ''}
                </span>

                <button
                    className="btn btn-primary"
                    onClick={handleSave}
                    disabled={!text.trim()}
                    style={{ minWidth: 180 }}
                >
                    {saved ? '✓ Saved!' : state.clinicalHistory ? '✓ Update & Save' : '✓ Save Clinical Summary'}
                </button>
            </div>

            {state.clinicalHistory && (
                <div style={{
                    padding: 'var(--space-sm) var(--space-md)',
                    background: 'var(--status-optimal-bg)',
                    border: '1px solid var(--status-optimal)',
                    borderRadius: 'var(--radius-sm)',
                    fontSize: 'var(--font-size-xs)',
                    color: 'var(--status-optimal)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 'var(--space-sm)',
                }}>
                    ✓ Clinical summary saved — {state.clinicalHistory.length} characters.
                    AI will auto-segregate demographics, symptoms, medications, and more during analysis.
                </div>
            )}
        </div>
    );
}
