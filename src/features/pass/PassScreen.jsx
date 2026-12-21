import { useState } from 'react';
import { ArrowLeft, Check, Copy, ShieldCheck, Sparkles } from 'lucide-react';
import { EXAMS } from '../../core/exams.js';

const FREE_ITEMS = ['First 5 chapters · Set 1 (20 Qs)', '1 full-length mock per exam', 'First 5 chapter-wise notes', 'Starter flashcard decks', '1 starter PYQ paper'];
const PRO_ITEMS = ['All chapters · every 20-Q set', 'Unlimited full CBT mocks', 'Full PYQ vault · all years and shifts', 'Complete formula and PYQ-trap notes', 'Every flashcard deck', 'Deep topper comparison and weak-chapter radar'];

export function PassScreen({ settings, onBack, onCheckout, hasPass = false }) {
  const price3m = settings?.price3m || 99;
  const price1y = settings?.price1y || 249;
  const [manualPlan, setManualPlan] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const offerAction = (plan) => {
    if (settings?.mode === 'manual_upi' && settings.upiId) setManualPlan(plan);
    else onCheckout?.(plan);
  };
  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopiedUpi(true);
      window.setTimeout(() => setCopiedUpi(false), 1600);
    } catch {
      setCopiedUpi(false);
    }
  };
  return (
    <main className="space-y-4 pb-8" aria-label="RankVolt Pass">
      <button type="button" onClick={onBack} className="rk-btn-secondary min-h-[44px] rounded-full px-4 text-xs font-extrabold inline-flex items-center gap-2"><ArrowLeft size={15} /> Back to training</button>
      <section className="rv-pass-hero rk-raised overflow-hidden p-5 sm:p-7 space-y-4">
        <span className="rk-chip-soft" data-active="true"><Sparkles size={13} /> FOUNDING ASPIRANT OFFER</span>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold" style={{ color: 'var(--rk-ink)' }}>Your preparation. <span style={{ color: 'var(--rk-accent)' }}>No ceiling.</span></h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--rk-muted)' }}>One RankVolt Pass unlocks the complete study system across all five Defence and Aviation exams.</p>
        <div className="grid sm:grid-cols-2 gap-3">
          <button type="button" onClick={() => offerAction('pass_3m')} className="rv-pass-offer rk-inset p-4 rounded-2xl text-left">
            <span className="block text-xs font-extrabold" style={{ color: 'var(--rk-muted)' }}><s>₹499</s> &nbsp; FOUNDING PRICE</span>
            <span className="block font-mono-num text-3xl font-black" style={{ color: 'var(--rk-ink)' }}>₹{price3m}</span>
            <span className="block text-sm font-extrabold">3 Months · unlock everything</span>
          </button>
          <button type="button" onClick={() => offerAction('pass_1y')} className="rv-pass-offer rk-raised p-4 rounded-2xl text-left" style={{ outline: '2px solid var(--rk-gold)' }}>
            <span className="block text-xs font-extrabold" style={{ color: 'var(--rk-muted)' }}><s>₹999</s> &nbsp; BEST VALUE</span>
            <span className="block font-mono-num text-3xl font-black" style={{ color: 'var(--rk-ink)' }}>₹{price1y}</span>
            <span className="block text-sm font-extrabold">1 Year · about ₹21/month</span>
          </button>
        </div>
        {manualPlan ? (
          <div className="rk-inset rounded-2xl p-4 space-y-2.5" aria-label="Manual UPI payment instructions">
            <h2 className="text-sm font-extrabold">Pay ₹{manualPlan === 'pass_1y' ? price1y : price3m} once via UPI</h2>
            <div className="flex flex-wrap items-center gap-2"><code className="flex-1 min-w-0 rounded-xl px-3 py-2 text-sm font-extrabold" style={{ background: 'var(--rk-surface-1)' }}>{settings.upiId}</code><button type="button" onClick={() => { void copyUpi(); }} className="rk-btn-secondary min-h-[40px] rounded-full px-3 text-xs font-extrabold inline-flex items-center gap-1"><Copy size={13} />{copiedUpi ? 'Copied' : 'Copy UPI'}</button></div>
            <a className="rk-btn-primary min-h-[44px] rounded-full px-4 text-xs font-extrabold inline-flex items-center justify-center" href={`upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=RankVolt&am=${manualPlan === 'pass_1y' ? price1y : price3m}&cu=INR&tn=RankVolt%20Pass`}>Continue in UPI app</a>
            <p className="text-[11px]" style={{ color: 'var(--rk-muted)' }}>After payment, share your UTR with the RankVolt team for manual activation. No AutoPay.</p>
          </div>
        ) : null}
        <p className="text-xs font-extrabold" style={{ color: 'var(--rk-muted)' }}>~₹21/month — All 5 Defence &amp; Aviation Exams Included</p>
        <div className="pill-mint rounded-2xl p-4 text-center text-sm sm:text-base font-black flex items-center justify-center gap-2"><ShieldCheck size={19} /> One-Time Payment · Zero AutoPay · Zero Hidden Deductions</div>
        {hasPass ? <p className="text-center text-sm font-extrabold" role="status">Your RankVolt Pass is active.</p> : null}
      </section>

      <section className="rk-raised p-4 sm:p-5 space-y-3" aria-label="Free and Pro comparison">
        <h2 className="font-display text-xl font-extrabold">Start free. Upgrade when you’re ready.</h2>
        <div className="grid md:grid-cols-2 gap-3">
          <article className="rk-inset rounded-2xl p-4 space-y-2"><h3 className="text-sm font-extrabold">Free Starter Access</h3>{FREE_ITEMS.map((item) => <p key={item} className="text-xs flex gap-2"><Check size={14} className="shrink-0" />{item}</p>)}</article>
          <article className="rk-inset rounded-2xl p-4 space-y-2"><h3 className="text-sm font-extrabold" style={{ color: 'var(--rk-accent)' }}>RankVolt Pro</h3>{PRO_ITEMS.map((item) => <p key={item} className="text-xs flex gap-2"><Check size={14} className="shrink-0" />{item}</p>)}</article>
        </div>
      </section>

      <section className="rk-raised p-4 space-y-3" aria-label="Included exams">
        <h2 className="text-xs font-extrabold uppercase tracking-[.14em]">One pass · five real pathways</h2>
        <div className="flex flex-wrap gap-2">{EXAMS.map((exam) => <span key={exam.id} className="rk-chip-soft" data-active="true">{exam.name}</span>)}</div>
      </section>
      <button type="button" onClick={() => offerAction('pass_3m')} className="rk-btn-primary min-h-[54px] w-full rounded-full text-sm font-extrabold">{hasPass ? 'View your active Pass' : 'Unlock RankVolt Pass'}</button>
    </main>
  );
}
