import { m } from 'framer-motion';
import { ArrowLeft, BookOpen, Check, Clock3, FileText, Layers, Mail, MapPin, ShieldCheck } from 'lucide-react';
import { LEGAL_CONFIG } from '../../core/legal.js';
import { RankVoltLogo } from '../../ultra/motion.jsx';
import { playTick } from '../../shared/sound.js';

/**
 * Public, login-free info pages: /pricing, /about, /contact.
 * Payment gateways (Razorpay), app stores and students open these without an
 * account — prices here are the real Pass prices with zero fake discounts.
 */

/** The six public pages linked from every public footer. */
export const PUBLIC_PAGE_LINKS = [
  { label: 'Pricing', href: '/pricing' },
  { label: 'About', href: '/about' },
  { label: 'Contact', href: '/contact' },
  { label: 'Terms', href: '/terms' },
  { label: 'Privacy Policy', href: '/privacy' },
  { label: 'Refund Policy', href: '/refund' },
];

export function PublicFooterLinks({ className = '' }) {
  return (
    <nav
      aria-label="RankVolt public pages"
      className={`flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm font-semibold text-[var(--rk-muted)] ${className}`}
    >
      {PUBLIC_PAGE_LINKS.map((link) => (
        <a key={link.href} href={link.href} className="inline-flex items-center min-h-[44px] px-2 underline underline-offset-4 hover:text-[var(--rk-ink)]">
          {link.label}
        </a>
      ))}
    </nav>
  );
}

function PublicShell({ isDark = false, onBackHome, pill, title, subtitle, children }) {
  return (
    <div className="rankvolt-root min-h-[100dvh] w-full" data-theme={isDark ? 'dark' : 'light'}>
      <header className="sticky top-0 z-30 backdrop-blur-2xl border-b border-[var(--rk-border)]">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-[64px] flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => { playTick(); onBackHome?.(); }}
            className="rk-btn-secondary min-h-[44px] px-3.5 rounded-full text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
          >
            <ArrowLeft size={14} /> <span>RankVolt Home</span>
          </button>
          <span className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-[9px] flex items-center justify-center border overflow-hidden shrink-0"
              style={{ background: 'linear-gradient(145deg, #16233F 0%, #07090F 100%)', borderColor: 'rgba(230,190,115,0.42)' }}>
              <RankVoltLogo size={30} alt="RankVolt" />
            </span>
            <span className="font-display text-sm font-extrabold tracking-[0.14em] text-[var(--rk-ink)] truncate">RANKVOLT</span>
          </span>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6 pb-16">
        <m.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="space-y-3">
          <span className="rk-pill-gold inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-extrabold uppercase tracking-[0.16em]">
            <ShieldCheck size={12} /> {pill}
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--rk-ink)] leading-[1.08]">
            {title}
          </h1>
          <p className="text-base text-[var(--rk-muted)] leading-relaxed">{subtitle}</p>
        </m.div>

        {children}

        <footer className="pt-2">
          <PublicFooterLinks />
          <p className="text-center text-[12px] text-[var(--rk-muted)] mt-3">
            © {new Date().getFullYear()} RankVolt · rankvolt.in
          </p>
        </footer>
      </main>
    </div>
  );
}

const FREE_FEATURES = [
  'First 5 chapters of every subject (Set 1)',
  '1 full-length mock test',
  '1 official previous-year paper (PYQ)',
  'Starter notes & flashcards',
];

const PASS_FEATURES = [
  'All chapter-wise mocks — every set, all 5 exams',
  'Full PYQ vaults for every exam',
  'Bilingual (English–हिंदी) short notes',
  'Flashcards for every chapter',
  'Mistake Vault & custom test builder',
];

function FeatureList({ items }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => (
        <li key={item} className="text-sm leading-relaxed text-[var(--rk-ink-2)] flex gap-2">
          <span className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--rk-accent-soft)' }}>
            <Check size={12} className="text-[var(--rk-accent)]" />
          </span>
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

function PriceCard({ name, price, period, features, ctaLabel, featured = false }) {
  return (
    <article
      className="rk-surface p-6 flex flex-col gap-5"
      style={featured ? { borderColor: 'rgba(230,190,115,0.55)' } : undefined}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">{name}</h3>
          {featured && (
            <span className="rk-pill-gold px-2.5 py-1 rounded-full text-[12px] font-extrabold uppercase tracking-[0.12em]">
              365 Days
            </span>
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-display text-4xl font-extrabold text-[var(--rk-ink)]">₹{price}</span>
          <span className="text-xs font-bold text-[var(--rk-muted)]">{period}</span>
        </div>
      </div>
      <FeatureList items={features} />
      <a
        href="/"
        className="rk-btn-primary min-h-[48px] px-5 rounded-full text-sm font-extrabold inline-flex items-center justify-center mt-auto"
      >
        {ctaLabel}
      </a>
    </article>
  );
}

export function PricingPage({ isDark = false, onBackHome }) {
  return (
    <PublicShell
      isDark={isDark}
      onBackHome={onBackHome}
      pill="Pricing · RankVolt"
      title="Simple, honest pricing"
      subtitle="Start free. Upgrade once with a RankVolt Pass — a one-time payment in INR with no AutoPay and no auto-renewal. The price you see here is the price you pay."
    >
      <div className="grid gap-4 md:grid-cols-3">
        <PriceCard
          name="Free Starter"
          price="0"
          period="forever free · no card required"
          features={FREE_FEATURES}
          ctaLabel="Start Free"
        />
        <PriceCard
          name="3-Month Pass"
          price="99"
          period="90 days of full access"
          features={PASS_FEATURES}
          ctaLabel="Get 3-Month Pass"
        />
        <PriceCard
          name="1-Year Pass"
          price="249"
          period="365 days of full access"
          features={PASS_FEATURES}
          ctaLabel="Get 1-Year Pass"
          featured
        />
      </div>

      <div className="rk-surface p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="min-w-0 space-y-1">
          <p className="text-base font-extrabold text-[var(--rk-ink)] flex items-center gap-2">
            <ShieldCheck size={17} className="text-[var(--rk-accent)] shrink-0" /> 7-day money-back guarantee
          </p>
          <p className="text-sm text-[var(--rk-muted)] leading-relaxed">
            Every Pass is covered by our 7-day money-back guarantee. Approved refunds are processed to your
            original payment method within 5–7 business days.
          </p>
        </div>
        <a href="/refund" className="rk-btn-secondary min-h-[48px] px-5 rounded-full text-sm font-extrabold inline-flex items-center justify-center shrink-0">
          Refund Policy
        </a>
      </div>
    </PublicShell>
  );
}

export function AboutPage({ isDark = false, onBackHome }) {
  const exams = ['AAI JE ATC', 'AFCAT', 'ICG AC', 'UPSC CDS', 'NDA'];
  const pillars = [
    { icon: BookOpen, title: 'Chapter-wise practice', text: '20-question blocks for every chapter and subject.' },
    { icon: FileText, title: 'PYQ Vault', text: 'Previous-year papers, honestly labelled by shift.' },
    { icon: Clock3, title: 'Full-length mocks', text: 'Real CBT-style timed mocks with official marking.' },
    { icon: Layers, title: 'Notes & flashcards', text: 'Bilingual short notes and spaced-repetition cards.' },
  ];
  return (
    <PublicShell
      isDark={isDark}
      onBackHome={onBackHome}
      pill="About · RankVolt"
      title="Exam prep that speaks your language"
      subtitle="Built for defence and aviation aspirants across India."
    >
      <article className="rk-surface p-5 sm:p-8 space-y-5">
        <p className="text-base sm:text-lg leading-relaxed text-[var(--rk-ink-2)]">
          RankVolt is a bilingual (English–Hindi) exam preparation platform for AAI JE ATC, AFCAT, ICG AC, UPSC CDS
          and NDA aspirants. It brings chapter-wise practice, previous-year question papers, full-length mocks,
          bilingual short notes and flashcards into one focused app — with a free starter set, honest one-time Pass
          pricing, and a Mistake Vault that turns every wrong answer into revision.
        </p>
        <div className="flex flex-wrap gap-2" aria-label="Exams covered">
          {exams.map((exam) => (
            <span key={exam} className="rk-pill-gold px-3 py-1.5 rounded-full text-xs font-extrabold">
              {exam}
            </span>
          ))}
        </div>
      </article>

      <div className="grid gap-3 sm:grid-cols-2">
        {pillars.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div key={pillar.title} className="rk-surface p-5 space-y-2">
              <span className="w-10 h-10 rounded-[12px] flex items-center justify-center" style={{ backgroundColor: 'var(--rk-accent-soft)' }}>
                <Icon size={18} className="text-[var(--rk-accent)]" aria-hidden="true" />
              </span>
              <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">{pillar.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--rk-muted)]">{pillar.text}</p>
            </div>
          );
        })}
      </div>

      <p className="text-xs leading-relaxed text-[var(--rk-muted)] text-center px-2">
        RankVolt is an independent practice platform and is not affiliated with AAI, the Indian Air Force, the Indian
        Coast Guard, UPSC or the Indian Armed Forces. Exam names are used only to describe what our content prepares
        you for.
      </p>
    </PublicShell>
  );
}

export function ContactPage({ isDark = false, onBackHome }) {
  const rows = [
    { icon: ShieldCheck, label: 'Brand Name', value: 'RankVolt' },
    { icon: MapPin, label: 'Operating Address', value: 'Sikar, Rajasthan – 332715, India' },
    {
      icon: Mail,
      label: 'Support Email',
      valueNode: (
        <a href={`mailto:${LEGAL_CONFIG.supportEmail}`} className="inline-flex items-center min-h-[44px] px-2 underline underline-offset-4 hover:text-[var(--rk-accent)]">
          {LEGAL_CONFIG.supportEmail}
        </a>
      ),
    },
    { icon: Clock3, label: 'Support Response Time', value: '24–48 business hours' },
  ];
  return (
    <PublicShell
      isDark={isDark}
      onBackHome={onBackHome}
      pill="Contact · RankVolt"
      title="Talk to the RankVolt team"
      subtitle="Questions about your account, Pass or payments? Email us — we usually respond within 24–48 business hours."
    >
      <article className="rk-surface overflow-hidden" aria-label="RankVolt contact details">
        {rows.map((row, idx) => {
          const Icon = row.icon;
          return (
            <div
              key={row.label}
              className={`flex items-start gap-4 p-5 ${idx > 0 ? 'border-t border-[var(--rk-border)]' : ''}`}
            >
              <span className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0" style={{ backgroundColor: 'var(--rk-accent-soft)' }}>
                <Icon size={18} className="text-[var(--rk-accent)]" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-[12px] font-extrabold uppercase tracking-[0.16em] text-[var(--rk-muted)]">{row.label}</p>
                <p className="text-base font-bold text-[var(--rk-ink)] mt-1 break-words">{row.valueNode || row.value}</p>
              </div>
            </div>
          );
        })}
      </article>

      <div className="rk-surface p-5 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="min-w-0">
          <p className="text-base font-extrabold text-[var(--rk-ink)]">Refund or payment help?</p>
          <p className="text-sm text-[var(--rk-muted)] mt-0.5 leading-relaxed">
            Email us from your registered account email with your payment UTR / order ID. See our Refund Policy for
            the 7-day money-back rules and timelines.
          </p>
        </div>
        <a href="/refund" className="rk-btn-secondary min-h-[48px] px-5 rounded-full text-sm font-extrabold inline-flex items-center justify-center shrink-0">
          Refund Policy
        </a>
      </div>
    </PublicShell>
  );
}

/** Router entry: renders the requested public info page (login-free). */
export function PublicInfoPage({ page = 'pricing', isDark = false, onBackHome }) {
  if (page === 'about') return <AboutPage isDark={isDark} onBackHome={onBackHome} />;
  if (page === 'contact') return <ContactPage isDark={isDark} onBackHome={onBackHome} />;
  return <PricingPage isDark={isDark} onBackHome={onBackHome} />;
}
