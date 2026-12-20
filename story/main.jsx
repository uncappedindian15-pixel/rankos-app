import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import '../index.css';
import '@fontsource/plus-jakarta-sans/latin-400.css';
import '@fontsource/plus-jakarta-sans/latin-500.css';
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource/noto-sans-devanagari/latin-400.css';
import '@fontsource/noto-sans-devanagari/latin-500.css';
import '@fontsource/noto-sans-devanagari/latin-600.css';
import '@fontsource/noto-sans-devanagari/latin-700.css';
import '@fontsource/noto-sans-devanagari/latin-800.css';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-500.css';
import '@fontsource/noto-sans-devanagari/devanagari-600.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import '@fontsource/noto-sans-devanagari/devanagari-800.css';
import '../src/design-system/tokens.css';
import '../src/design-system/soft-theme.css';
import { Card, Button, Chip, Skeleton, ProgressRing, EmptyState, StatTile, SegmentedControl } from '../src/design-system/index.jsx';
import { ProgressBar, DayStrip, Avatar, Toggle, Checkbox, TextField, Sheet, Toast } from '../src/design-system/soft-components.jsx';
import { Flame } from 'lucide-react';
import { AVATARS, AvatarArt, EmptyArt } from '../src/design-system/soft-avatars.jsx';

const params = new URLSearchParams(window.location.search);
const THEME = params.get('theme') === 'dark' ? 'dark' : 'light';

function Section({ title, children }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[12px] font-extrabold uppercase tracking-widest text-[var(--rk-muted)]">{title}</h2>
      {children}
    </section>
  );
}

function Story() {
  const [seg, setSeg] = useState('a');
  const [on, setOn] = useState(true);
  const [check, setCheck] = useState(false);
  const [name, setName] = useState('');
  const [err, setErr] = useState('Required');
  const [sheet, setSheet] = useState(false);
  const days = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => ({ key: String(i), label: l, done: i < 4, today: i === 6 }));
  return (
    <div data-theme={THEME} data-accent="soft" className="rankos-root min-h-screen w-full bg-[var(--rk-bg-0)] text-[var(--rk-ink)]">
      <main className="mx-auto max-w-[520px] px-4 py-6 flex flex-col gap-8">
        <header>
          <h1 className="text-[28px] font-extrabold">Component story</h1>
          <p className="text-[var(--rk-muted)] text-[14px]">Theme: {THEME} (use ?theme=dark)</p>
        </header>

        <Section title="Buttons">
          <div className="flex flex-wrap gap-2">
            <Button>Primary</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
            <Button disabled>Disabled</Button>
          </div>
        </Section>

        <Section title="Chips">
          <div className="flex flex-wrap gap-2">
            <Chip>Neutral</Chip>
            <Chip tone="success">Success</Chip>
            <Chip tone="warning">Warning</Chip>
            <Chip tone="danger" icon={Flame}>Danger</Chip>
            <Chip tone="info">Info</Chip>
          </div>
        </Section>

        <Section title="Segmented tabs (44px)">
          <SegmentedControl label="Demo" value={seg} onChange={setSeg} options={[{ value: 'a', label: 'Notes' }, { value: 'b', label: 'Tricks' }, { value: 'c', label: 'Mistakes' }]} />
        </Section>

        <Section title="Stat tiles and card">
          <div className="grid grid-cols-2 gap-3">
            <StatTile label="Accuracy" value="0%" hint="No attempts yet" />
            <StatTile label="Streak" value="0" hint="days" icon={Flame} tone="warning" />
          </div>
          <Card>Raised card body text with Hindi: परीक्षा की तैयारी</Card>
        </Section>

        <Section title="Progress">
          <div className="flex items-center gap-4">
            <ProgressRing value={68} size={72} label="68 percent mastery">
              <span className="text-[15px] font-extrabold">68%</span>
            </ProgressRing>
            <div className="flex-1 flex flex-col gap-3">
              <ProgressBar value={72} label="Core topics" />
              <ProgressBar value={45} label="Weak areas" tone="danger" />
            </div>
          </div>
          <DayStrip days={days} />
        </Section>

        <Section title="Avatars (12, original)">
          <div className="grid grid-cols-4 gap-3">
            {AVATARS.map((a) => (
              <div key={a.id} className="flex flex-col items-center gap-1.5">
                <span className="block w-[64px] h-[64px] rounded-full overflow-hidden shadow-[var(--rk-elev-1)]">
                  <AvatarArt skin={a.skin} hair={a.hair} hairColor={a.hairColor} acc={a.acc} outfit={a.outfit} bg={a.bg} />
                </span>
                <span className="text-[11px] font-bold text-[var(--rk-muted)] text-center leading-tight">{a.label}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Empty-state illustrations">
          <div className="grid grid-cols-4 gap-3">
            {['no-test', 'no-notes', 'no-mistakes', 'offline'].map((k) => (
              <div key={k} className="w-full aspect-square rounded-[22px] overflow-hidden"><EmptyArt kind={k} /></div>
            ))}
          </div>
        </Section>

        <Section title="Avatar">
          <div className="flex items-center gap-3">
            <Avatar name="Aspirant Amelia" size={56} ring />
            <Avatar name="Rahul Verma" size={44} />
          </div>
        </Section>

        <Section title="Toggle and checkbox">
          <div className="flex items-center gap-4">
            <Toggle checked={on} onChange={setOn} label="Daily reminder" />
            <Checkbox checked={check} onChange={setCheck} label="Accept terms" />
          </div>
        </Section>

        <Section title="Text field">
          <TextField label="Your name" value={name} onChange={setName} placeholder="Enter name" autoComplete="given-name" />
          <TextField label="Exam date" value="" onChange={() => {}} error={err} />
        </Section>

        <Section title="Toast and sheet">
          <Toast tone="success" onDismiss={() => {}}>Saved to your profile</Toast>
          <Button onClick={() => setSheet(true)}>Open sheet</Button>
          <Sheet open={sheet} onClose={() => setSheet(false)} title="Sheet title">
            <p className="text-[14px] text-[var(--rk-muted)] mb-4">Sheet body. Escape or backdrop closes.</p>
            <Button className="w-full" onClick={() => setSheet(false)}>Done</Button>
          </Sheet>
        </Section>

        <Section title="Skeleton and empty state">
          <Skeleton className="h-16 w-full" />
          <EmptyState title="No notes yet" body="Save a note in any chapter to see it here." action={<Button variant="secondary">Browse chapters</Button>} />
        </Section>
      </main>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<Story />);
