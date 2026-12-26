import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { LazyMotion, domAnimation } from 'framer-motion';
import {
  bytesToLowerHex,
  computeGisButtonWidth,
  generateGoogleNoncePair,
  __resetGsiLoaderForTests,
} from '../src/features/auth/googleGis.js';
import { LoginScreen } from '../src/features/auth/LoginScreen.jsx';

async function sha256LowerHex(input) {
  const buf = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return bytesToLowerHex(new Uint8Array(buf));
}

describe('Google Identity Services (GIS) nonce & LoginScreen integration', () => {
  beforeEach(() => {
    __resetGsiLoaderForTests();
    delete window.google;
  });

  afterEach(() => {
    cleanup();
    delete window.google;
    document.querySelectorAll('script[src="https://accounts.google.com/gsi/client"]').forEach((el) => el.remove());
  });

  it('generateGoogleNoncePair generates cryptographic rawNonce and matching SHA-256 lowercase hex hashedNonce', async () => {
    const pair1 = await generateGoogleNoncePair();
    const pair2 = await generateGoogleNoncePair();

    expect(pair1.rawNonce).toMatch(/^[0-9a-f]{64}$/);
    expect(pair1.hashedNonce).toMatch(/^[0-9a-f]{64}$/);
    expect(pair1.hashedNonce).toBe(await sha256LowerHex(pair1.rawNonce));
    expect(pair1.rawNonce).not.toBe(pair2.rawNonce);
    expect(pair1.hashedNonce).not.toBe(pair2.hashedNonce);
  });

  it('computeGisButtonWidth clamps cleanly across mobile 360px–390px and desktop widths', () => {
    expect(computeGisButtonWidth(0)).toBe(280);
    expect(computeGisButtonWidth(180)).toBe(220);
    expect(computeGisButtonWidth(280)).toBe(280);
    expect(computeGisButtonWidth(310)).toBe(310);
    expect(computeGisButtonWidth(520)).toBe(360);
  });

  it('initializes GIS with SHA-256 hashedNonce, renders official button, exchanges rawNonce, regenerates nonce on failure, and preserves redirect fallback', async () => {
    const initializeCalls = [];
    const renderButton = vi.fn((el) => {
      el.innerHTML = '<div data-testid="rendered-google-btn">Official Google Button</div>';
    });
    const prompt = vi.fn(() => {
      throw new Error('FedCM blocked by browser');
    });
    const cancel = vi.fn();

    window.google = {
      accounts: {
        id: {
          initialize: vi.fn((cfg) => initializeCalls.push(cfg)),
          renderButton,
          prompt,
          cancel,
        },
      },
    };

    const onGoogleSignIn = vi.fn();
    const onGoogleIdToken = vi
      .fn()
      .mockResolvedValueOnce(false) // First attempt fails -> must regenerate fresh nonce!
      .mockResolvedValueOnce(true); // Second attempt succeeds

    render(
      <LazyMotion features={domAnimation}>
        <LoginScreen
          isDark={false}
          onToggleTheme={() => {}}
          onGoogleSignIn={onGoogleSignIn}
          onGoogleIdToken={onGoogleIdToken}
          googleClientId="test-google-client-id.apps.googleusercontent.com"
          signingIn={false}
          authError=""
          onOpenLegal={() => {}}
        />
      </LazyMotion>
    );

    // GIS initialized with hashedNonce and use_fedcm_for_prompt: true, and prompt() throwing never crashes.
    await waitFor(() => expect(initializeCalls.length).toBe(1));
    expect(initializeCalls[0].client_id).toBe('test-google-client-id.apps.googleusercontent.com');
    expect(initializeCalls[0].nonce).toMatch(/^[0-9a-f]{64}$/);
    expect(initializeCalls[0].use_fedcm_for_prompt).toBe(true);
    expect(renderButton).toHaveBeenCalledTimes(1);
    expect(renderButton.mock.calls[0][1]).toMatchObject({ shape: 'rectangular', theme: 'outline' });
    expect(screen.getByTestId('rendered-google-btn')).toBeTruthy();

    // Secondary fallback link is rendered and invokes existing OAuth redirect handler.
    const fallbackLink = screen.getByRole('button', {
      name: /Trouble signing in\? Continue via browser redirect/i,
    });
    fireEvent.click(fallbackLink);
    expect(onGoogleSignIn).toHaveBeenCalledTimes(1);

    // Simulate failed first GIS credential callback -> rawNonce hashes to initializeCalls[0].nonce,
    // and LoginScreen immediately regenerates a fresh nonce pair and re-initializes GIS!
    await initializeCalls[0].callback({ credential: 'fake-id-token-1' });
    expect(onGoogleIdToken).toHaveBeenCalledTimes(1);
    const [token1, rawNonce1] = onGoogleIdToken.mock.calls[0];
    expect(token1).toBe('fake-id-token-1');
    expect(await sha256LowerHex(rawNonce1)).toBe(initializeCalls[0].nonce);

    await waitFor(() => expect(initializeCalls.length).toBe(2));
    expect(initializeCalls[1].nonce).toMatch(/^[0-9a-f]{64}$/);
    expect(initializeCalls[1].nonce).not.toBe(initializeCalls[0].nonce);

    // Simulate successful second attempt using the regenerated nonce pair.
    await initializeCalls[1].callback({ credential: 'fake-id-token-2' });
    expect(onGoogleIdToken).toHaveBeenCalledTimes(2);
    const [token2, rawNonce2] = onGoogleIdToken.mock.calls[1];
    expect(token2).toBe('fake-id-token-2');
    expect(rawNonce2).not.toBe(rawNonce1);
    expect(await sha256LowerHex(rawNonce2)).toBe(initializeCalls[1].nonce);
  });

  it('falls back cleanly to primary browser redirect button if GIS script fails to load', async () => {
    const onGoogleSignIn = vi.fn();
    const onGoogleIdToken = vi.fn();

    render(
      <LazyMotion features={domAnimation}>
        <LoginScreen
          isDark={true}
          onToggleTheme={() => {}}
          onGoogleSignIn={onGoogleSignIn}
          onGoogleIdToken={onGoogleIdToken}
          googleClientId="test-google-client-id.apps.googleusercontent.com"
          signingIn={false}
          authError=""
          onOpenLegal={() => {}}
        />
      </LazyMotion>
    );

    const injectedScript = await waitFor(() => {
      const el = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      expect(el).toBeTruthy();
      return el;
    });

    // Simulate Telegram/Instagram WebView blocking accounts.google.com script.
    fireEvent.error(injectedScript);

    const fallbackPrimaryBtn = await screen.findByRole('button', { name: 'Continue with Google' });
    fireEvent.click(fallbackPrimaryBtn);
    expect(onGoogleSignIn).toHaveBeenCalledTimes(1);
    expect(onGoogleIdToken).not.toHaveBeenCalled();
  });
});
