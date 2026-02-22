'use client';

import { createContext, useContext, useReducer, useCallback } from 'react';

const PipelineContext = createContext(null);

const initialState = {
    // Session
    sessionId: null,

    // Input data
    biomarkers: null,
    biomarkerStats: null,
    clinicalHistory: null,

    // Pipeline status
    pipelineStatus: 'idle', // idle | running | agent1 | summarizer1 | agent2 | summarizer2 | agent3 | complete | error
    currentStep: null,
    statusMessage: '',
    progress: {},

    // Outputs
    sheet3: null,
    sheet4: null,
    sheet5: null,

    // UI state
    activeSheet: null, // null | 3 | 4 | 5
    error: null,
};

function pipelineReducer(state, action) {
    switch (action.type) {
        case 'SET_SESSION':
            return { ...state, sessionId: action.payload };

        case 'SET_BIOMARKERS':
            return {
                ...state,
                biomarkers: action.payload.markers,
                biomarkerStats: action.payload.stats,
            };

        case 'SET_CLINICAL_HISTORY':
            return { ...state, clinicalHistory: action.payload };

        case 'PIPELINE_START':
            return {
                ...state,
                pipelineStatus: 'running',
                currentStep: 'agent1',
                statusMessage: 'Starting pipeline...',
                error: null,
                sheet3: null,
                sheet4: null,
                sheet5: null,
            };

        case 'PIPELINE_STATUS':
            return {
                ...state,
                pipelineStatus: 'running',
                currentStep: action.payload.step,
                statusMessage: action.payload.message,
            };

        case 'PIPELINE_PROGRESS':
            return {
                ...state,
                progress: {
                    ...state.progress,
                    [action.payload.step]: action.payload.chars,
                },
            };

        case 'STEP_COMPLETE':
            return {
                ...state,
                progress: {
                    ...state.progress,
                    [action.payload.step]: 'done',
                },
            };

        case 'PIPELINE_COMPLETE':
            return {
                ...state,
                pipelineStatus: 'complete',
                currentStep: null,
                statusMessage: 'Playbook generation complete!',
                activeSheet: 3,
            };

        case 'PIPELINE_ERROR':
            return {
                ...state,
                pipelineStatus: 'error',
                error: action.payload,
                statusMessage: `Error: ${action.payload}`,
            };

        case 'SET_SHEETS':
            return {
                ...state,
                sheet3: action.payload.sheet3 ?? state.sheet3,
                sheet4: action.payload.sheet4 ?? state.sheet4,
                sheet5: action.payload.sheet5 ?? state.sheet5,
            };

        case 'SET_ACTIVE_SHEET':
            return { ...state, activeSheet: action.payload };

        case 'RESET':
            return { ...initialState, sessionId: state.sessionId };

        default:
            return state;
    }
}

export function PipelineProvider({ children }) {
    const [state, dispatch] = useReducer(pipelineReducer, initialState);

    // Generate session ID on first use
    if (!state.sessionId) {
        const id = crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).substr(2);
        dispatch({ type: 'SET_SESSION', payload: id });
    }

    const storeToMemory = useCallback(async (key, data) => {
        try {
            await fetch('/api/memory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId: state.sessionId, action: 'store', key, data }),
            });
        } catch (e) {
            console.error('Failed to store to memory:', e);
        }
    }, [state.sessionId]);

    const startPipeline = useCallback(async () => {
        if (!state.biomarkers || !state.clinicalHistory) {
            dispatch({ type: 'PIPELINE_ERROR', payload: 'Upload biomarker data and fill clinical history first.' });
            return;
        }

        dispatch({ type: 'PIPELINE_START' });

        // Store data to server memory
        await storeToMemory('biomarkers', state.biomarkers);
        await storeToMemory('clinicalHistory', state.clinicalHistory);

        try {
            const response = await fetch('/api/orchestrator', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId: state.sessionId, action: 'start' }),
            });

            if (!response.ok) {
                const err = await response.json();
                dispatch({ type: 'PIPELINE_ERROR', payload: err.error || 'Pipeline request failed' });
                return;
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || '';

                for (const line of lines) {
                    if (!line.startsWith('data: ')) continue;
                    try {
                        const data = JSON.parse(line.slice(6));
                        handleSSEvent(data, dispatch);
                    } catch { }
                }
            }

            // Fetch final sheets from memory
            const sheetsRes = await fetch('/api/memory', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId: state.sessionId, action: 'readAll' }),
            });
            const sheets = await sheetsRes.json();
            dispatch({ type: 'SET_SHEETS', payload: sheets });

        } catch (err) {
            dispatch({ type: 'PIPELINE_ERROR', payload: err.message });
        }
    }, [state.biomarkers, state.clinicalHistory, state.sessionId, storeToMemory]);

    return (
        <PipelineContext.Provider value={{ state, dispatch, startPipeline }}>
            {children}
        </PipelineContext.Provider>
    );
}

function handleSSEvent(data, dispatch) {
    switch (data.event) {
        case 'status':
            dispatch({ type: 'PIPELINE_STATUS', payload: data });
            break;
        case 'progress':
            dispatch({ type: 'PIPELINE_PROGRESS', payload: data });
            break;
        case 'complete':
            dispatch({ type: 'STEP_COMPLETE', payload: data });
            break;
        case 'done':
            dispatch({ type: 'PIPELINE_COMPLETE' });
            break;
        case 'error':
            dispatch({ type: 'PIPELINE_ERROR', payload: data.message });
            break;
    }
}

export function usePipeline() {
    const ctx = useContext(PipelineContext);
    if (!ctx) throw new Error('usePipeline must be used within PipelineProvider');
    return ctx;
}
