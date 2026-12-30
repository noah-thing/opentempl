import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { createServer } from '../mcp/server';

// The OpenTempl MCP server at https://opentempl.org/api/mcp (Streamable HTTP).
// Stateless: each request gets a fresh server, so any instance can answer it.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type, accept, authorization, mcp-session-id, mcp-protocol-version, last-event-id',
  'Access-Control-Expose-Headers': 'mcp-session-id, mcp-protocol-version',
};

const MAX_BODY = 1024 * 1024;
const MAX_BATCH = 5;

async function handle(request: Request): Promise<Response> {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  // A browser that wanders here gets pointed at the page that explains how to connect.
  if (request.method === 'GET' && !(request.headers.get('accept') ?? '').includes('text/event-stream'))
    return new Response(null, { status: 302, headers: { Location: '/mcp', ...CORS } });
  // A stateless server has nothing to push, and the SDK ends the stream as soon as it
  // opens. Clients read that as a dropped connection and reconnect forever, so say no
  // up front; the spec lets a server refuse the GET stream with a 405.
  if (request.method === 'GET')
    return new Response(null, { status: 405, headers: { Allow: 'POST, OPTIONS', ...CORS } });
  const text = await request.text();
  let body: unknown;
  try {
    body = text.length > MAX_BODY ? null : JSON.parse(text);
  } catch {
    body = null;
  }
  // One request may carry a few messages at once, as older clients do, but never a flood of designs.
  if (!body || (Array.isArray(body) && body.length > MAX_BATCH))
    return Response.json({ jsonrpc: '2.0', id: null, error: { code: -32600, message: text.length > MAX_BODY ? 'Request too large' : Array.isArray(body) ? `At most ${MAX_BATCH} messages in one request` : 'Invalid request' } }, { status: 400, headers: CORS });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  const server = createServer();
  await server.connect(transport);
  try {
    const res = await transport.handleRequest(new Request(request.url, { method: request.method, headers: request.headers }), { parsedBody: body });
    const headers = new Headers(res.headers);
    for (const [k, v] of Object.entries(CORS)) headers.set(k, v);
    return new Response(res.body, { status: res.status, headers });
  } finally {
    void server.close();
  }
}

export default { fetch: handle };
