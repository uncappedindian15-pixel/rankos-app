import { authService } from './firebase';
import { ApiClientError, apiRequestWithAuth } from './apiClientCore';
export { ApiClientError } from './apiClientCore';


function apiRequest(path, body, options = {}) {
  return apiRequestWithAuth(path, body, {
    ...options,
    getIdToken: (forceRefresh = false) => authService.getIdToken(forceRefresh)
  });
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
