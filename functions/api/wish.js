const allowed = ['https://chithi27.pages.dev', 'https://rsf-robiul.github.io'];
const limits = { to: 36, from: 36, first: 1000, second: 1000, message: 1000 };

export async function onRequest({ request, env }) {
  const origin = request.headers.get('Origin');
  if (origin && !allowed.includes(origin)) return new Response(null, { status: 403 });
  const headers = {
    'Access-Control-Allow-Origin': origin || allowed[0],
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Cache-Control': 'no-store',
    'Vary': 'Origin'
  };
  const error = status => new Response(null, { status, headers });
  if (request.method === 'OPTIONS') return error(204);
  if (request.method === 'GET') {
    const id = new URL(request.url).searchParams.get('id');
    if (!/^[a-f0-9]{16}$/.test(id)) return error(400);
    const wish = await env.LETTERS.get(id, 'json');
    return wish ? Response.json(wish, { headers }) : error(404);
  }
  if (request.method !== 'POST') return error(405);
  if (!origin || request.headers.get('Content-Type') !== 'application/json') return error(400);
  if (Number(request.headers.get('Content-Length') || Infinity) > 20000) return error(413);
  const data = await request.json().catch(() => null);
  if (!data || typeof data.to !== 'string' || !data.to.trim()) return error(400);
  const wish = {};
  for (const [key, limit] of Object.entries(limits)) {
    const value = data[key] ?? '';
    if (typeof value !== 'string' || value.length > limit) return error(400);
    wish[key] = value.trim();
  }
  const id = crypto.randomUUID().replaceAll('-', '').slice(0, 16);
  await env.LETTERS.put(id, JSON.stringify(wish));
  return Response.json({ id }, { headers, status: 201 });
}
