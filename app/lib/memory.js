/**
 * FOXO Playbook Memory System
 * Short-Term Memory: Current agent context, handoff blocks between agents
 * Long-Term Memory: Full biomarker data, clinical history, completed outputs
 */

// In-memory store keyed by session ID
const sessions = new Map();

function getSession(sessionId) {
    if (!sessions.has(sessionId)) {
        sessions.set(sessionId, {
            shortTerm: {},
            longTerm: {
                biomarkers: null,
                clinicalHistory: null,
                sheet3: null,
                sheet4: null,
                sheet5: null,
                clusterAnalysis: null,
                systemSummary: null,
            },
            metadata: {
                createdAt: new Date().toISOString(),
                lastUpdated: new Date().toISOString(),
                currentAgent: null,
                pipelineStatus: 'idle', // idle | processing | agent1 | summarizer1 | agent2 | summarizer2 | agent3 | complete | error
            }
        });
    }
    return sessions.get(sessionId);
}

// ========== SHORT-TERM MEMORY ==========
export function stmRead(sessionId, key) {
    const session = getSession(sessionId);
    return session.shortTerm[key] || null;
}

export function stmWrite(sessionId, key, data) {
    const session = getSession(sessionId);
    session.shortTerm[key] = data;
    session.metadata.lastUpdated = new Date().toISOString();
}

export function stmClear(sessionId) {
    const session = getSession(sessionId);
    session.shortTerm = {};
}

// ========== LONG-TERM MEMORY ==========
export function ltmRead(sessionId, key) {
    const session = getSession(sessionId);
    return session.longTerm[key] || null;
}

export function ltmWrite(sessionId, key, data) {
    const session = getSession(sessionId);
    session.longTerm[key] = data;
    session.metadata.lastUpdated = new Date().toISOString();
}

export function ltmReadAll(sessionId) {
    const session = getSession(sessionId);
    return { ...session.longTerm };
}

// ========== METADATA ==========
export function getStatus(sessionId) {
    const session = getSession(sessionId);
    return session.metadata;
}

export function setStatus(sessionId, status) {
    const session = getSession(sessionId);
    session.metadata.pipelineStatus = status;
    session.metadata.lastUpdated = new Date().toISOString();
}

export function setCurrentAgent(sessionId, agent) {
    const session = getSession(sessionId);
    session.metadata.currentAgent = agent;
    session.metadata.lastUpdated = new Date().toISOString();
}

// ========== CONTEXT BUILDER ==========
// Builds the full context for an agent from memory
export function buildAgentContext(sessionId, agentNumber) {
    const session = getSession(sessionId);
    const context = {
        clinicalHistory: session.longTerm.clinicalHistory,
    };

    switch (agentNumber) {
        case 1:
            context.biomarkers = session.longTerm.biomarkers;
            break;
        case 2:
            context.clusterHandoff = session.shortTerm.clusterHandoff || session.longTerm.clusterAnalysis;
            context.sheet3Summary = session.shortTerm.agent1Summary;
            break;
        case 3:
            context.systemHandoff = session.shortTerm.systemHandoff || session.longTerm.systemSummary;
            context.sheet4Summary = session.shortTerm.agent2Summary;
            break;
    }

    return context;
}

// ========== SESSION MANAGEMENT ==========
export function deleteSession(sessionId) {
    sessions.delete(sessionId);
}

export function sessionExists(sessionId) {
    return sessions.has(sessionId);
}

export function getAllSessionIds() {
    return Array.from(sessions.keys());
}
