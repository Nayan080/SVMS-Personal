import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

export function createMockCrm(accept = ({ reference }) => ({ accepted: true, reference })) {
  return createServer(async (request, response) => {
    if (request.method !== 'POST' || request.url !== '/leads') {
      response.writeHead(404).end();
      return;
    }
    try {
      let body = '';
      for await (const chunk of request) {
        body += chunk;
        if (body.length > 16384) {
          response.writeHead(413).end();
          return;
        }
      }
      const result = await accept(JSON.parse(body), request.headers);
      response.writeHead(result?.status ?? 200, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify(result));
    } catch {
      response.writeHead(400).end();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const accepted = new Map();
  createMockCrm(({ reference }, headers) => {
    const key = headers['idempotency-key'];
    if (!key) return { status: 400 };
    if (!accepted.has(key)) accepted.set(key, reference);
    return { accepted: true, reference: accepted.get(key) };
  }).listen(3099, '127.0.0.1', () => console.log('Synthetic CRM mock listening on http://127.0.0.1:3099/leads'));
}
