import Anthropic from '@anthropic-ai/sdk';
import { stmWrite, ltmWrite, ltmRead, setStatus, setCurrentAgent, buildAgentContext, stmRead } from '../../lib/memory';
import { getAgent1Prompt, getAgent2Prompt, getAgent3Prompt, getSummarizerPrompt } from '../../lib/prompts';
import { formatBiomarkersForPrompt, formatClinicalHistory } from '../../lib/parser';

export const maxDuration = 300; // 5 min max for long agent calls

export async function POST(req) {
    try {
        const { sessionId, action } = await req.json();

        if (!sessionId) {
            return Response.json({ error: 'sessionId is required' }, { status: 400 });
        }

        const apiKey = process.env.ANTHROPIC_API_KEY;
        if (!apiKey || apiKey === 'your-claude-api-key-here') {
            return Response.json({ error: 'ANTHROPIC_API_KEY not configured. Please add your Claude API key to .env.local' }, { status: 500 });
        }

        if (action === 'start') {
            return runPipeline(sessionId, apiKey);
        } else if (action === 'status') {
            const biomarkers = ltmRead(sessionId, 'biomarkers');
            const sheet3 = ltmRead(sessionId, 'sheet3');
            const sheet4 = ltmRead(sessionId, 'sheet4');
            const sheet5 = ltmRead(sessionId, 'sheet5');
            return Response.json({
                biomarkerCount: biomarkers?.length || 0,
                sheet3: sheet3 ? 'complete' : null,
                sheet4: sheet4 ? 'complete' : null,
                sheet5: sheet5 ? 'complete' : null,
            });
        }

        return Response.json({ error: 'Invalid action' }, { status: 400 });
    } catch (error) {
        console.error('Orchestrator error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}

async function runPipeline(sessionId, apiKey) {
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
        async start(controller) {
            const send = (event, data) => {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ event, ...data })}\n\n`));
            };

            try {
                const client = new Anthropic({ apiKey });
                const biomarkers = ltmRead(sessionId, 'biomarkers');
                const clinicalHistory = ltmRead(sessionId, 'clinicalHistory');

                if (!biomarkers || !clinicalHistory) {
                    send('error', { message: 'Missing biomarker data or clinical history' });
                    controller.close();
                    return;
                }

                const biomarkerText = formatBiomarkersForPrompt(biomarkers);
                const clinicalText = typeof clinicalHistory === 'string' ? clinicalHistory : formatClinicalHistory(clinicalHistory);

                // ========== AGENT 1 ==========
                send('status', { step: 'agent1', message: 'Agent 1: Analyzing biomarkers and building Sheet 3...' });
                setStatus(sessionId, 'agent1');
                setCurrentAgent(sessionId, 1);

                const agent1Prompt = getAgent1Prompt(biomarkerText, clinicalText);
                const agent1Response = await callClaude(client, agent1Prompt, send, 'agent1');

                ltmWrite(sessionId, 'sheet3', agent1Response);
                send('complete', { step: 'agent1', message: 'Sheet 3 complete' });

                // ========== SUMMARIZER 1 ==========
                send('status', { step: 'summarizer1', message: 'Summarizing Agent 1 output for handoff...' });
                setStatus(sessionId, 'summarizer1');

                const sum1Prompt = getSummarizerPrompt(1, agent1Response);
                const summary1 = await callClaude(client, sum1Prompt, send, 'summarizer1');

                stmWrite(sessionId, 'clusterHandoff', summary1);
                stmWrite(sessionId, 'agent1Summary', summary1);
                ltmWrite(sessionId, 'clusterAnalysis', summary1);
                send('complete', { step: 'summarizer1', message: 'Handoff ready for Agent 2' });

                // ========== AGENT 2 ==========
                send('status', { step: 'agent2', message: 'Agent 2: Building 9-System Mapping (Sheet 4)...' });
                setStatus(sessionId, 'agent2');
                setCurrentAgent(sessionId, 2);

                const agent2Prompt = getAgent2Prompt(summary1, clinicalText);
                const agent2Response = await callClaude(client, agent2Prompt, send, 'agent2');

                ltmWrite(sessionId, 'sheet4', agent2Response);
                send('complete', { step: 'agent2', message: 'Sheet 4 complete' });

                // ========== SUMMARIZER 2 ==========
                send('status', { step: 'summarizer2', message: 'Summarizing Agent 2 output for handoff...' });
                setStatus(sessionId, 'summarizer2');

                const sum2Prompt = getSummarizerPrompt(2, agent2Response);
                const summary2 = await callClaude(client, sum2Prompt, send, 'summarizer2');

                stmWrite(sessionId, 'systemHandoff', summary2);
                stmWrite(sessionId, 'agent2Summary', summary2);
                ltmWrite(sessionId, 'systemSummary', summary2);
                send('complete', { step: 'summarizer2', message: 'Handoff ready for Agent 3' });

                // ========== AGENT 3 ==========
                send('status', { step: 'agent3', message: 'Agent 3: Building Roadmap & Protocol (Sheet 5)...' });
                setStatus(sessionId, 'agent3');
                setCurrentAgent(sessionId, 3);

                const agent3Prompt = getAgent3Prompt(summary2, clinicalText);
                const agent3Response = await callClaude(client, agent3Prompt, send, 'agent3');

                ltmWrite(sessionId, 'sheet5', agent3Response);
                send('complete', { step: 'agent3', message: 'Sheet 5 complete' });

                // ========== DONE ==========
                setStatus(sessionId, 'complete');
                setCurrentAgent(sessionId, null);
                send('done', {
                    message: 'Playbook generation complete',
                    sheets: {
                        sheet3: agent1Response.substring(0, 200) + '...',
                        sheet4: agent2Response.substring(0, 200) + '...',
                        sheet5: agent3Response.substring(0, 200) + '...',
                    }
                });

            } catch (err) {
                setStatus(sessionId, 'error');
                send('error', { message: err.message || 'Pipeline failed' });
            } finally {
                controller.close();
            }
        }
    });

    return new Response(stream, {
        headers: {
            'Content-Type': 'text/event-stream',
            'Cache-Control': 'no-cache',
            Connection: 'keep-alive',
        },
    });
}

async function callClaude(client, prompt, send, step) {
    let fullResponse = '';

    const stream = client.messages.stream({
        model: 'claude-3-5-sonnet-latest',
        max_tokens: 8192,
        messages: [{ role: 'user', content: prompt }],
    });

    for await (const event of stream) {
        if (event.type === 'content_block_delta' && event.delta?.text) {
            fullResponse += event.delta.text;
            // Send progress every ~500 chars
            if (fullResponse.length % 500 < 10) {
                send('progress', { step, chars: fullResponse.length });
            }
        }
    }

    return fullResponse;
}
