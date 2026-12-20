import { authService } from './firebase';

export class ApiClientError extends Error {
  constructor(message, { status = 0, code = 'API_ERROR', payload = null } = {}) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

async function apiRequest(path, body, { method = 'POST', auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await authService.getIdToken();
    if (!token) throw new ApiClientError('Sign-in is required for this secure action.', { code: 'AUTH_REQUIRED', status: 401 });
    headers.Authorization = `Bearer ${token}`;
  }
  let response;
  try {
    response = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (error) {
    throw new ApiClientError('The secure service is unavailable right now.', { code: 'NETWORK_ERROR', payload: error });
  }
  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload || typeof payload !== 'object' || payload.ok !== true) {
    throw new ApiClientError(payload?.message || 'The secure service is unavailable or rejected this request.', {
      status: response.status,
      code: payload?.error || (response.ok ? 'INVALID_API_RESPONSE' : 'API_ERROR'),
      payload
    });
  }
  return payload;
}

export function startServerTest(testId, mode = 'timed') {
  return apiRequest('/api/start-test', { testId, mode });
}

export function submitServerTest({ testId, responses, perQuestionSeconds, tabSwitchCount, attemptId }) {
  return apiRequest('/api/submit-test', {
    testId,
    responses,
    perQuestionSeconds,
    tabSwitchCount,
    attemptId
  });
}

export function publishTestToR2(testJson) {
  return apiRequest('/api/admin-publish-test', { testJson });
}

export function createRazorpayOrder(plan, creatorCode = '') {
  return apiRequest('/api/create-order', { plan, creatorCode });
}

export function loadRazorpayCheckout() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Checkout is browser-only.'));
  if (window.Razorpay) return Promise.resolve(window.Razorpay);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[data-rankos-razorpay]');
    if (existing) {
      existing.addEventListener('load', () => resolve(window.Razorpay), { once: true });
      existing.addEventListener('error', () => reject(new Error('Razorpay Checkout failed to load.')), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.rankosRazorpay = 'true';
    script.onload = () => resolve(window.Razorpay);
    script.onerror = () => reject(new Error('Razorpay Checkout failed to load.'));
    document.body.appendChild(script);
  });
}
