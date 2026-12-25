import React from 'react';
import { logger } from '../lib/logger.js';

export class SectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    logger.error('SectionErrorBoundary render failed', `${error?.message || error}${info?.componentStack ? `\n${info.componentStack}` : ''}`);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="rk-surface mx-auto my-6 max-w-xl p-6 text-center space-y-3" role="alert">
        <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>
          This view couldn’t load
        </h2>
        <p className="text-sm" style={{ color: 'var(--rk-muted)' }}>
          Your account and progress are safe. Try reopening this view or reload the app.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="rk-btn-primary min-h-[44px] rounded-full px-5 text-xs font-extrabold"
          >
            Try Again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rk-btn-secondary min-h-[44px] rounded-full px-5 text-xs font-extrabold"
          >
            Reload App
          </button>
        </div>
      </section>
    );
  }
}
