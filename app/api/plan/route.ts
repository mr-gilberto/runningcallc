import { createPlan } from '../../../lib/training/planner.js';

const MAX_BODY_BYTES = 16384;

export async function POST(request: Request): Promise<Response> {
  if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return Response.json({ error: 'Envía los datos en formato JSON.' }, { status: 415 });
  const reader = request.body?.getReader();
  if (!reader) return Response.json({ error: 'Faltan los datos del objetivo.' }, { status: 400 });
  const decoder = new TextDecoder();
  let body = '';
  let length = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) {
        await reader.cancel();
        return Response.json({ error: 'Los datos exceden el tamaño permitido.' }, { status: 413 });
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    let input: unknown;
    try { input = JSON.parse(body); } catch { return Response.json({ error: 'El JSON no es válido.' }, { status: 400 }); }
    const plan = createPlan(input as Parameters<typeof createPlan>[0]);
    return Response.json(plan, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : 'No se pudo generar el plan.' }, { status: 400 });
  } finally {
    reader.releaseLock();
  }
}
