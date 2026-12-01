// Receives the contact form of astridpolart.com and emails it through
// Cloudflare Email Sending. The visitor's address goes in Reply-To.

const ALLOWED_ORIGINS = ['https://astridpolart.com', 'http://localhost:1234'];
const LIMITS = { name: 200, company: 200, phone: 50, email: 320, message: 10000 };

function json(body, status, origin) {
  const headers = { 'content-type': 'application/json; charset=utf-8', vary: 'Origin' };
  if (ALLOWED_ORIGINS.includes(origin)) {
    headers['access-control-allow-origin'] = origin;
    headers['access-control-allow-methods'] = 'POST, OPTIONS';
    headers['access-control-allow-headers'] = 'content-type';
  }
  return new Response(body === null ? null : JSON.stringify(body), { status, headers });
}

const clean = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
// Header values must stay on one line.
const oneLine = (value) => value.replace(/[\r\n]+/g, ' ');

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') ?? '';
    if (request.method === 'OPTIONS') return json(null, 204, origin);
    if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405, origin);
    if (origin && !ALLOWED_ORIGINS.includes(origin)) return json({ ok: false, error: 'origin' }, 403, origin);

    let data;
    try {
      data = await request.json();
    } catch {
      return json({ ok: false, error: 'json' }, 400, origin);
    }

    // Hidden field that only bots fill in: pretend it worked.
    if (clean(data?.website, 200)) return json({ ok: true }, 200, origin);

    const name = oneLine(clean(data?.name, LIMITS.name));
    const company = oneLine(clean(data?.company, LIMITS.company));
    const phone = oneLine(clean(data?.phone, LIMITS.phone));
    const email = clean(data?.email, LIMITS.email);
    const message = clean(data?.message, LIMITS.message);

    if (!name || !phone || !message || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
      return json({ ok: false, error: 'invalid' }, 400, origin);
    }

    const text = [
      `Nom : ${name}`,
      `Société : ${company || '-'}`,
      `Téléphone : ${phone}`,
      `E-mail : ${email}`,
      '',
      message
    ].join('\n');

    try {
      await env.EMAIL.send({
        to: env.MAIL_TO,
        from: { email: env.MAIL_FROM, name: 'Site Asteroid Studio' },
        replyTo: email,
        subject: `Contact site : ${name}${company ? ` (${company})` : ''}`,
        text
      });
    } catch (err) {
      console.error('send failed', err?.code, err?.message);
      return json({ ok: false, error: 'send' }, 502, origin);
    }

    return json({ ok: true }, 200, origin);
  }
};
