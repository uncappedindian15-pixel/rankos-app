import { useState } from 'react';
import { m } from 'framer-motion';
import {
  ArrowLeft, Check, Copy, ShieldCheck, Sparkles, Crown,
  Flame, Layers, BookOpen, FileCheck, Brain, Trophy, Lock, ArrowRight
} from 'lucide-react';
import { EXAMS } from '../../core/exams.js';
import { ULTRA_SPRINGS, BENTO_CONTAINER, BENTO_ITEM, UltraRankEmblem } from '../../ultra/motion.jsx';
import { TiltSpotlightCard } from '../../ultra/WarPrimitives.jsx';
import { playTick, playChime, playSuccess } from '../../shared/sound.js';

const FREE_ITEMS = [
  'First 5 chapters · Set 1 (20-Q block) free',
  '1 full-length CBT mock per exam',
  '1 official PYQ shift paper per exam',
  'First 5 chapters · formula & PYQ-trap notes',
  'Starter flashcard decks (formulas, vocab & GK)',
];

const PRO_ITEMS = [
  'All 83+ chapters · every 20-Q mastery block (Sets 1–5)',
  'Unlimited full-length exam-hall CBT mocks across all 5 exams',
  'Complete PYQ Vault · every year, shift & bilingual solution',
  'All 83+ chapter Short Notes with 10-sec tricks & PYQ traps',
  'Every Spaced-Repetition Flashcard deck unlocked forever',
  'Deep Topper Telemetry, Weak-Chapter Radar & Rankers Podium',
];

const VALUE_PILLARS = [
  {
    icon: Layers,
    badge: '5 SETS × 20 Qs',
    title: 'Complete Chapter Mastery Blocks',
    desc: 'Unlock all 5 escalating sets per chapter — from Concept Foundation (Set 1) to Real Exam Boss Level (Set 5).',
  },
  {
    icon: FileCheck,
    badge: 'REAL EXAM CBT',
    title: 'Full Mocks & Complete PYQ Vault',
    desc: 'Official marking schemes (+4/-1, +3/-1, +1/0), shift-by-shift previous year papers & timed exam-hall mocks.',
  },
  {
    icon: BookOpen,
    badge: 'EN + हिन्दी',
    title: 'Zero-Fluff Formula & Trap Notes',
    desc: 'KaTeX formula sheets, 10-second shortcuts & PYQ examiner traps cached offline for rapid last-week revision.',
  },
  {
    icon: Brain,
    badge: 'AUTO-SYNCED',
    title: 'Mistake Vault & 3D Flashcards',
    desc: 'Every wrong question auto-queues into your Mistake Vault alongside spaced-repetition flashcard decks.',
  },
  {
    icon: Trophy,
    badge: 'LIVE TELEMETRY',
    title: 'Accuracy Radar & Rankers Podium',
    desc: 'Subject-wise readiness bars, 7-day consistency streaks, speed analytics & All-India weekly rankers.',
  },
  {
    icon: ShieldCheck,
    badge: '5 EXAMS · 1 KEY',
    title: 'All 5 Officer Pathways + Quick-Launch',
    desc: 'Covers AAI JE ATC, AFCAT, ICG AC, UPSC CDS & UPSC NDA — and unlocks the Center Quick-Launch Command Orb.',
  },
];

export function PassScreen({ settings, onBack, onCheckout, hasPass = false, isOwnerBypass = false, daysLeft = 0 }) {
  const price3m = settings?.price3m || 99;
  const price1y = settings?.price1y || 249;
  const perMonth3m = Math.max(1, Math.round(price3m / 3));
  const perMonth1y = Math.max(1, Math.round(price1y / 12));
  const perDay1y = (price1y / 365).toFixed(2);
  const savePct = Math.max(10, Math.round((1 - price1y / (price3m * 4)) * 100));

  const [selectedPlan, setSelectedPlan] = useState('pass_3m');
  const [manualPlan, setManualPlan] = useState(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  const offerAction = (plan) => {
    setSelectedPlan(plan);
    playChime();
    if (settings?.mode === 'manual_upi' && settings.upiId) setManualPlan(plan);
    else onCheckout?.(plan);
  };

  const copyUpi = async () => {
    try {
      await navigator.clipboard.writeText(settings.upiId);
      setCopiedUpi(true);
      playSuccess();
      window.setTimeout(() => setCopiedUpi(false), 1800);
    } catch {
      setCopiedUpi(false);
    }
  };

  return (
    <m.main
      variants={BENTO_CONTAINER}
      initial="hidden"
      animate="show"
      className="space-y-6 pb-10 max-w-4xl mx-auto"
      aria-label="RankVolt Pass"
    >
      {/* Top Return Bar */}
      <m.div variants={BENTO_ITEM} className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => { playTick(); onBack?.(); }}
          className="rk-btn-secondary min-h-[42px] rounded-full px-4 text-xs font-extrabold inline-flex items-center gap-2"
        >
          <ArrowLeft size={15} /> Back to training
        </button>
        <span className="rk-pill-gold px-3 py-1.5 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.18em] inline-flex items-center gap-1.5">
          <Crown size={12} /> All 5 Officer Exams · 1 Pass
        </span>
      </m.div>

      {/* ============================================================
          CINEMATIC PASS SUBSCRIPTION POSTER (SAPPHIRE & CHAMPAGNE GOLD)
         ============================================================ */}
      <m.section variants={BENTO_ITEM}>
        <TiltSpotlightCard
          maxTilt={4}
          spotlightColor="rgba(230, 190, 115, 0.20)"
          className="rv-pass-hero rk-foil-slab p-5 sm:p-8 relative overflow-hidden"
          style={{
            backgroundColor: '#070B14',
            color: '#FAF8F4',
          }}
        >
          {/* Layered Studio Poster Backdrop */}
          <img
            src="/art/platinum-pass-horizon.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover opacity-40 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(125deg, rgba(6,10,20,0.95) 0%, rgba(11,22,48,0.82) 48%, rgba(6,9,16,0.95) 100%)',
            }}
          />

          <div className="relative z-10 space-y-6">
            {/* Poster Emblem & Headline */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="space-y-3 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-[0.18em] border"
                    style={{
                      backgroundColor: 'rgba(230,190,115,0.16)',
                      borderColor: 'rgba(230,190,115,0.45)',
                      color: '#FAEAAC',
                    }}
                  >
                    <Sparkles size={12} /> FOUNDING OFFICER OFFER
                  </span>
                  <span
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-mono-num font-extrabold uppercase tracking-[0.14em] border"
                    style={{
                      backgroundColor: 'rgba(37,87,245,0.20)',
                      borderColor: 'rgba(96,165,250,0.42)',
                      color: '#BFDBFE',
                    }}
                  >
                    <Flame size={11} /> LESS THAN ₹1 / DAY
                  </span>
                </div>

                <h1 className="font-display text-3xl sm:text-5xl font-extrabold leading-[1.06] tracking-tight text-white">
                  One Officer Pass.{' '}
                  <span
                    style={{
                      background: 'linear-gradient(135deg, #FAEAAC 0%, #E6BE73 52%, #93C5FD 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                    }}
                  >
                    Zero Ceilings.
                  </span>
                </h1>

                <p className="text-sm sm:text-[15px] text-[#C8D1E6] leading-relaxed">
                  Train for <strong className="text-white">AAI JE (ATC), AFCAT, ICG AC (CGCAT), UPSC CDS &amp; UPSC NDA</strong>{' '}
                  with one unified subscription — every 20-Q Chapter Block, Full CBT Mock, PYQ Shift Vault, Formula Short Note &amp; Flashcard Deck unlocked.
                </p>

                {/* Flagship Poster Metric Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                  {[
                    { k: '5 Exams', v: 'One Unified Key' },
                    { k: '5×20 Qs', v: 'Chapter Mastery' },
                    { k: 'EN / हिंदी', v: 'Bilingual CBT' },
                    { k: '0 AutoPay', v: '1-Time Payment' },
                  ].map((item) => (
                    <div
                      key={item.k}
                      className="rounded-[14px] px-3 py-2 border bg-white/[0.06] border-white/12"
                    >
                      <p className="font-mono-num text-sm font-black text-[#FAEAAC]">{item.k}</p>
                      <p className="text-[10px] font-semibold text-[#C3CBE0]">{item.v}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Collector Emblem Badge */}
              <div
                className="hidden sm:flex flex-col items-center justify-center w-24 h-24 rounded-[22px] border shrink-0"
                style={{
                  background: 'linear-gradient(145deg, rgba(22,34,64,0.92), rgba(7,10,18,0.95))',
                  borderColor: 'rgba(230,190,115,0.46)',
                  boxShadow: '0 20px 40px -12px rgba(0,0,0,0.85), inset 0 1px 0 rgba(250,234,172,0.3)',
                }}
              >
                <UltraRankEmblem size={38} isDark />
                <span className="mt-1 font-mono-num text-[9px] font-extrabold tracking-[0.2em] text-[#FAEAAC]">
                  PASS 2026
                </span>
              </div>
            </div>

            {hasPass ? (
              <div
                role="status"
                className="rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: 'rgba(16,185,129,0.14)',
                  borderColor: 'rgba(52,211,153,0.42)',
                  color: '#A7F3D0',
                }}
              >
                <span className="text-sm font-extrabold inline-flex items-center gap-2">
                  <ShieldCheck size={17} /> Your RankVolt Pass is active{daysLeft ? ` · ${daysLeft} days remaining` : ''}.
                </span>
                <span className="text-xs font-mono-num font-bold">ALL 5 EXAMS UNLOCKED</span>
              </div>
            ) : isOwnerBypass ? (
              <div
                role="status"
                className="rounded-2xl px-4 py-3 border flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: 'rgba(230,190,115,0.14)',
                  borderColor: 'rgba(230,190,115,0.42)',
                  color: '#FAEAAC',
                }}
              >
                <span className="text-xs sm:text-sm font-extrabold inline-flex items-center gap-2">
                  <ShieldCheck size={16} /> Admin Owner Bypass Active · Non-pass students see locked Pro sets &amp; Gold PASS button ({settings?.mode || 'manual_upi'}).
                </span>
              </div>
            ) : null}

            {/* 2 Interactive Luxury Pricing Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 3 Months Pass */}
              <m.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => offerAction('pass_3m')}
                className="rv-pass-offer relative rounded-[22px] p-5 text-left border transition-all flex flex-col justify-between gap-4"
                style={{
                  background:
                    selectedPlan === 'pass_3m'
                      ? 'linear-gradient(145deg, rgba(37,87,245,0.22) 0%, rgba(12,18,34,0.92) 100%)'
                      : 'rgba(255,255,255,0.04)',
                  borderColor:
                    selectedPlan === 'pass_3m' ? 'rgba(96,165,250,0.68)' : 'rgba(255,255,255,0.14)',
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.16em] text-[#93C5FD]">
                      <s>₹499</s> · 80% OFF · SPRINT PASS
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/10 text-white">
                      90 Days
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-4xl font-black text-white">₹{price3m}</span>
                    <span className="text-xs font-bold text-[#9BA5BA]">/ 3 Months (~₹{perMonth3m}/mo)</span>
                  </div>
                  <p className="text-xs font-semibold text-[#C3CBE0]">
                    All 5 exams, all 20-Q blocks, Full Mocks, PYQs, Short Notes &amp; Flashcards.
                  </p>
                </div>
                <span className="inline-flex items-center justify-between w-full pt-3 border-t border-white/10 text-xs font-extrabold text-[#93C5FD]">
                  <span>Activate 3-Month Pass</span>
                  <ArrowRight size={14} />
                </span>
              </m.button>

              {/* 1 Year Best Value Pass */}
              <m.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.985 }}
                transition={ULTRA_SPRINGS.tap}
                onClick={() => offerAction('pass_1y')}
                className="rv-pass-offer relative rounded-[22px] p-5 text-left border-2 transition-all flex flex-col justify-between gap-4 overflow-hidden"
                style={{
                  background:
                    'linear-gradient(145deg, rgba(230,190,115,0.18) 0%, rgba(16,22,40,0.95) 60%, rgba(37,87,245,0.18) 100%)',
                  borderColor: '#E6BE73',
                  boxShadow: '0 20px 44px -14px rgba(230,190,115,0.32)',
                }}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono-num font-extrabold uppercase tracking-[0.16em] text-[#FAEAAC]">
                      <s>₹999</s> · BEST VALUE · SAVE {savePct}%
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold inline-flex items-center gap-1"
                      style={{
                        background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                        color: '#07090F',
                      }}
                    >
                      <Crown size={10} /> 365 Days
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono-num text-4xl font-black text-[#FAEAAC]">₹{price1y}</span>
                    <span className="text-xs font-bold text-[#D7DFEE]">/ 1 Full Year (~₹{perMonth1y}/mo)</span>
                  </div>
                  <p className="text-xs font-semibold text-[#D7DFEE]">
                    Just <strong className="text-[#FAEAAC]">₹{perDay1y}/day</strong> for the entire exam cycle — every upcoming paper &amp; update included.
                  </p>
                </div>
                <span className="inline-flex items-center justify-between w-full pt-3 border-t border-[#E6BE73]/30 text-xs font-extrabold text-[#FAEAAC]">
                  <span>Activate 1-Year Officer Pass</span>
                  <ArrowRight size={14} />
                </span>
              </m.button>
            </div>

            {/* Manual UPI Flow (shown when manual_upi + upiId configured) */}
            {manualPlan ? (
              <div
                className="rounded-2xl p-4 sm:p-5 space-y-3 border"
                aria-label="Manual UPI payment instructions"
                style={{
                  backgroundColor: 'rgba(255,255,255,0.06)',
                  borderColor: 'rgba(230,190,115,0.4)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-extrabold text-white">
                    Pay ₹{manualPlan === 'pass_1y' ? price1y : price3m} once via UPI ({manualPlan === 'pass_1y' ? '1 Year Pass' : '3 Months Pass'})
                  </h2>
                  <span className="text-[10px] font-mono-num font-bold text-[#FAEAAC]">ZERO AUTOPAY</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <code className="flex-1 min-w-0 rounded-xl px-3.5 py-2.5 text-sm font-mono-num font-extrabold bg-black/50 text-[#FAEAAC] border border-white/15">
                    {settings.upiId}
                  </code>
                  <button
                    type="button"
                    onClick={() => { void copyUpi(); }}
                    className="min-h-[42px] rounded-full px-4 text-xs font-extrabold inline-flex items-center gap-1.5 bg-white/10 text-white border border-white/20 hover:bg-white/15"
                  >
                    <Copy size={13} /> {copiedUpi ? 'Copied' : 'Copy UPI'}
                  </button>
                </div>
                <a
                  className="min-h-[46px] rounded-full px-5 text-xs font-extrabold inline-flex items-center justify-center gap-2 w-full sm:w-auto"
                  style={{
                    background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
                    color: '#07090F',
                  }}
                  href={`upi://pay?pa=${encodeURIComponent(settings.upiId)}&pn=RankVolt&am=${manualPlan === 'pass_1y' ? price1y : price3m}&cu=INR&tn=RankVolt%20Pass`}
                >
                  Continue in UPI app <ArrowRight size={14} />
                </a>
                <p className="text-[11px] text-[#B8C2D8]">
                  After payment, share your UTR with the RankVolt team for fast activation. No AutoPay, no recurring deductions.
                </p>
              </div>
            ) : null}

            {/* Zero AutoPay Trust Seal */}
            <div
              className="rounded-2xl px-4 py-3 text-center text-xs sm:text-sm font-extrabold flex flex-wrap items-center justify-center gap-2 border"
              style={{
                backgroundColor: 'rgba(16,185,129,0.12)',
                borderColor: 'rgba(52,211,153,0.34)',
                color: '#A7F3D0',
              }}
            >
              <ShieldCheck size={17} />
              <span>One-Time Payment · Zero AutoPay · Zero Hidden Deductions · All 5 Exams Included</span>
            </div>
          </div>
        </TiltSpotlightCard>
      </m.section>

      {/* ============================================================
          6 SUBSCRIPTION BENEFITS POSTER GRID (Why Toppers Upgrade)
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="space-y-3" aria-label="Subscription benefits">
        <div className="flex flex-wrap items-end justify-between gap-2 px-0.5">
          <div>
            <p className="rk-kicker">Everything Inside RankVolt Pass</p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[var(--rk-ink)]">
              Built to take you from Chapter 1 to Final Merit List
            </h2>
          </div>
          <span className="rk-pill-accent px-3 py-1 rounded-full text-[11px] font-mono-num font-extrabold">
            6 Core Officer Unlocks
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {VALUE_PILLARS.map((vp) => {
            const Icon = vp.icon;
            return (
              <div
                key={vp.title}
                className="rk-surface p-4 sm:p-5 space-y-2.5 flex flex-col justify-between transition-transform hover:-translate-y-0.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="w-10 h-10 rounded-[14px] rk-pill-accent inline-flex items-center justify-center">
                      <Icon size={17} />
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-mono-num font-extrabold tracking-[0.12em] uppercase rk-pill-gold">
                      {vp.badge}
                    </span>
                  </div>
                  <h3 className="font-display text-[15px] font-extrabold text-[var(--rk-ink)] leading-snug">
                    {vp.title}
                  </h3>
                  <p className="text-xs text-[var(--rk-muted)] leading-relaxed">{vp.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </m.section>

      {/* ============================================================
          FREE STARTER vs RANKVOLT PRO COMPARISON
         ============================================================ */}
      <m.section
        variants={BENTO_ITEM}
        className="rk-surface p-5 sm:p-6 space-y-4"
        aria-label="Free and Pro comparison"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="rk-kicker">Transparent Access</p>
            <h2 className="font-display text-xl font-extrabold text-[var(--rk-ink)]">
              Start free. Upgrade when you’re ready to dominate.
            </h2>
          </div>
          <span className="rk-pill-gold px-3 py-1 rounded-full text-[11px] font-mono-num font-extrabold">
            ~₹{perMonth1y}/month on Annual
          </span>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <article className="rk-surface-sunken rounded-[20px] p-4 sm:p-5 space-y-2.5 border border-[var(--rk-border)]">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)]">Free Starter Access</h3>
              <span className="text-[10px] font-mono-num font-bold uppercase px-2.5 py-0.5 rounded-full bg-[var(--rk-surface-1)] text-[var(--rk-muted)] border border-[var(--rk-border)]">
                ₹0 Forever
              </span>
            </div>
            <div className="space-y-2 pt-1">
              {FREE_ITEMS.map((item) => (
                <p key={item} className="text-xs text-[var(--rk-muted)] flex items-start gap-2">
                  <Check size={14} className="shrink-0 mt-0.5 text-[var(--rk-success)]" />
                  <span>{item}</span>
                </p>
              ))}
              <p className="text-xs text-[var(--rk-muted)] flex items-start gap-2 opacity-75">
                <Lock size={13} className="shrink-0 mt-0.5" />
                <span>Chapters 6+, Blocks 2–5, Mock #2+ &amp; full PYQ Vault locked</span>
              </p>
            </div>
          </article>

          <article
            className="rounded-[20px] p-4 sm:p-5 space-y-2.5 border-2 relative overflow-hidden"
            style={{
              background: 'linear-gradient(145deg, rgba(37,87,245,0.08) 0%, rgba(230,190,115,0.10) 100%)',
              borderColor: 'var(--rk-gold)',
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-extrabold text-[var(--rk-ink)] inline-flex items-center gap-1.5">
                <Crown size={15} className="text-[var(--rk-gold)]" /> RankVolt Officer Pass
              </h3>
              <span className="rk-pill-gold text-[10px] font-mono-num font-extrabold px-2.5 py-0.5 rounded-full">
                ALL 5 EXAMS
              </span>
            </div>
            <div className="space-y-2 pt-1">
              {PRO_ITEMS.map((item) => (
                <p key={item} className="text-xs font-semibold text-[var(--rk-ink)] flex items-start gap-2">
                  <Check size={14} className="shrink-0 mt-0.5 text-[var(--rk-accent)]" />
                  <span>{item}</span>
                </p>
              ))}
            </div>
          </article>
        </div>
      </m.section>

      {/* ============================================================
          INCLUDED 5 OFFICER EXAMS STRIP
         ============================================================ */}
      <m.section variants={BENTO_ITEM} className="rk-surface p-5 space-y-3" aria-label="Included exams">
        <div className="flex items-center justify-between gap-2">
          <h2 className="rk-kicker">One pass · five defence &amp; aviation pathways</h2>
          <Trophy size={15} className="text-[var(--rk-gold)]" />
        </div>
        <div className="flex flex-wrap gap-2">
          {EXAMS.map((exam) => (
            <span
              key={exam.id}
              className="rk-pill-accent px-3.5 py-1.5 rounded-full text-xs font-extrabold border"
            >
              {exam.name}
            </span>
          ))}
        </div>
      </m.section>

      {/* Bottom Primary Conversion CTA */}
      <m.div variants={BENTO_ITEM} className="flex flex-col sm:flex-row gap-3">
        <m.button
          type="button"
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          transition={ULTRA_SPRINGS.tap}
          onClick={() => offerAction('pass_3m')}
          className="rk-btn-primary min-h-[54px] flex-1 rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-xl"
        >
          <Crown size={16} />
          <span>{hasPass ? 'View your active Pass' : 'Unlock RankVolt Pass'}</span>
        </m.button>
        {!hasPass && (
          <m.button
            type="button"
            whileHover={{ scale: 1.01 }}
            whileTap={{ scale: 0.98 }}
            transition={ULTRA_SPRINGS.tap}
            onClick={() => offerAction('pass_1y')}
            className="min-h-[54px] sm:w-64 rounded-full text-sm font-extrabold inline-flex items-center justify-center gap-2 border-2 transition-all"
            style={{
              background: 'linear-gradient(135deg, #E6BE73 0%, #FAEAAC 100%)',
              borderColor: '#E6BE73',
              color: '#07090F',
            }}
          >
            <Sparkles size={15} />
            <span>Choose 1-Year Best Value</span>
          </m.button>
        )}
      </m.div>
    </m.main>
  );
}
