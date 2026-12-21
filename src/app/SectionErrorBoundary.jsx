import React from 'react';

export class SectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <section className="rk-raised mx-auto my-6 max-w-xl p-6 text-center space-y-3" role="alert">
        <h2 className="font-display text-lg font-extrabold" style={{ color: 'var(--rk-ink)' }}>This tab couldn’t load</h2>
        <p className="text-sm" style={{ color: 'var(--rk-muted)' }}>Your account and progress are safe. Reload this tab to try again.</p>
        <button type="button" onClick={() => window.location.reload()} className="rk-btn-primary min-h-[46px] rounded-full px-5 text-sm font-extrabold">Reload Tab</button>
      </section>
    );
  }
}
