export class ApiError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function applyCors(res) {
  const origin = process.env.ALLOWED_ORIGIN
    || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '*');
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, X-Razorpay-Signature');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Vary', 'Origin');
}

export function sendJson(res, status, payload) {
  applyCors(res);
  res.status(status).json(payload);
}

export function sendError(res, error) {
  const apiError = error instanceof ApiError
    ? error
    : new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong. Please retry.');
  if (!(error instanceof ApiError)) {
    console.error('[RANKOS API]', error);
  }
  sendJson(res, apiError.status || 500, {
    ok: false,
    error: apiError.code || 'INTERNAL_ERROR',
    message: apiError.message || 'Something went wrong. Please retry.',
    ...(apiError.details ? { details: apiError.details } : {})
  });
}

export function methodGuard(req, res, methods = ['POST']) {
  if (req.method === 'OPTIONS') {
    applyCors(res);
    res.status(204).end();
    return false;
  }
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    sendError(res, new ApiError(405, 'METHOD_NOT_ALLOWED', `Use ${methods.join(' or ')} for this endpoint.`));
    return false;
  }
  return true;
}

export async function readJson(req, { maxBytes = 6 * 1024 * 1024 } = {}) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = await readRawBody(req, { maxBytes });
  if (!raw.trim()) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }
}

export async function readRawBody(req, { maxBytes = 6 * 1024 * 1024 } = {}) {
  if (typeof req.rawBody === 'string') return req.rawBody;
  if (Buffer.isBuffer(req.rawBody)) return req.rawBody.toString('utf8');
  if (typeof req.body === 'string') return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  if (!req || typeof req.on !== 'function') return '';

  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    if (size > maxBytes) throw new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request payload is too large.');
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export function requireObject(value, label = 'Request') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'INVALID_REQUEST', `${label} must be a JSON object.`);
  }
  return value;
}

export function cleanId(value, label = 'id') {
  const id = String(value || '').trim();
  if (!id || id.length > 180 || !/^[a-zA-Z0-9._:-]+$/.test(id)) {
    throw new ApiError(400, 'INVALID_ID', `${label} is missing or invalid.`);
  }
  return id;
}

export function asFiniteNumber(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function bool(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}
