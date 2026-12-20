export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', payload = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export async function apiRequestWithAuth(path, body, { method = 'POST', auth = true, getIdToken, fetchImpl = fetch } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getIdToken?.();
    if (!token) throw new ApiClientError('Sign-in is required for this secure action.', { code: 'AUTH_REQUIRED', status: 401 });
    headers.Authorization = `Bearer ${token}`;
  }
  const init = { method, headers, body: body === undefined ? undefined : JSON.stringify(body) };
  let response;
  let payload;
  try {
    response = await fetchImpl(path, init);
    payload = await response.json().catch(() => null);
    // Firebase normally refreshes tokens automatically, but an expired-token race can
    // still happen between token acquisition and the request reaching the API.
    if (auth && response.status === 401 && payload?.error === 'TOKEN_EXPIRED') {
      const refreshedToken = await getIdToken?.(true);
      if (refreshedToken) {
        headers.Authorization = `Bearer ${refreshedToken}`;
        response = await fetchImpl(path, init);
        payload = await response.json().catch(() => null);
      }
    }
  } catch (error) {
    if (error instanceof ApiClientError) throw error;
    throw new ApiClientError('The secure service is unavailable right now.', { code: 'NETWORK_ERROR', payload: error });
  }
  if (!response.ok || !payload || typeof payload !== 'object' || payload.ok !== true) {
    throw new ApiClientError(payload?.message || 'The secure service is unavailable or rejected this request.', {
      status: response.status,
      code: payload?.error || (response.ok ? 'INVALID_API_RESPONSE' : 'API_ERROR'),
      payload
    });
  }
  return payload;
}

