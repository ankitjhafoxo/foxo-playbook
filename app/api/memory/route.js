import { ltmRead, ltmWrite } from '../../lib/memory';

export async function POST(req) {
    try {
        const { sessionId, action, key, data } = await req.json();

        if (!sessionId) {
            return Response.json({ error: 'sessionId required' }, { status: 400 });
        }

        switch (action) {
            case 'store':
                if (!key || data === undefined) {
                    return Response.json({ error: 'key and data are required for store action' }, { status: 400 });
                }
                ltmWrite(sessionId, key, data);
                return Response.json({ success: true });

            case 'read':
                if (!key) {
                    return Response.json({ error: 'key is required for read action' }, { status: 400 });
                }
                const value = ltmRead(sessionId, key);
                return Response.json({ data: value });

            case 'readAll':
                const sheet3 = ltmRead(sessionId, 'sheet3');
                const sheet4 = ltmRead(sessionId, 'sheet4');
                const sheet5 = ltmRead(sessionId, 'sheet5');
                return Response.json({
                    sheet3,
                    sheet4,
                    sheet5,
                });

            default:
                return Response.json({ error: 'Invalid action. Use: store, read, readAll' }, { status: 400 });
        }
    } catch (error) {
        console.error('Memory API error:', error);
        return Response.json({ error: error.message }, { status: 500 });
    }
}
