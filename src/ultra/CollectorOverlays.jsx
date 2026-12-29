import { useEffect, useState } from 'react';
import { m, AnimatePresence, useDragControls } from 'framer-motion';
import { X, CheckCircle2, Sparkles, Target, ShieldAlert, Check } from 'lucide-react';
import { ULTRA_SPRINGS } from './motion.jsx';
import { playTick, playChime } from './sound.js';

// ================================================================
// 1. APPLE DYNAMIC ISLAND ANIMATED TOAST CAPSULE
// ================================================================
export function DynamicIslandToast({ toast, isDark }) {
  const toneColor =
    toast?.type === 'success'
      ? '#10B981'
      : toast?.type === 'error'
      ? '#F43F5E'
      : isDark
      ? '#E6BE73'
      : '#2557F5';

  return (
    <AnimatePresence>
      {toast && (
        <m.div
          key={`${toast.message}-${toast.type}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -26, scale: 0.86 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.9 }}
          transition={ULTRA_SPRINGS.bounce}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] max-w-[92vw]"
        >
          <div
            className="relative overflow-hidden px-4 py-2.5 rounded-full border backdrop-blur-2xl flex items-center gap-2.5 shadow-2xl"
            style={{
              backgroundColor: isDark ? 'rgba(9, 12, 19, 0.94)' : 'rgba(11, 18, 33, 0.94)',
              borderColor: isDark ? 'rgba(230,190,115,0.34)' : 'rgba(255,255,255,0.16)',
              color: '#FAF8F4',
              boxShadow: '0 20px 44px -14px rgba(0, 0, 0, 0.65)'
            }}
          >
            {/* Pulsing Live Status Beacon */}
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span
                className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
                style={{ backgroundColor: toneColor }}
              />
              <span
                className="relative inline-flex rounded-full h-2.5 w-2.5"
                style={{ backgroundColor: toneColor }}
              />
            </span>
            <span className="text-xs font-bold tracking-wide truncate max-w-[72vw] sm:max-w-sm">
              {toast.message}
            </span>
            {/* Smooth Auto-Drain Micro-Hairline */}
            <m.span
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 2.8, ease: 'linear' }}
              style={{ transformOrigin: 'left center', backgroundColor: toneColor }}
              className="absolute bottom-0 left-0 right-0 h-[2px] opacity-80"
            />
          </div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

// ================================================================
// 2. 3D COLLECTOR CHARACTER AVATAR SHOWCASE MODAL
// ================================================================
export function UltraAvatarShowcaseModal({
  open,
  avatars = [],
  currentAvatarId = 'sky_fox',
  isDark = false,
  onSelect,
  onClose,
  CharacterAvatarComponent
}) {
  const [previewId, setPreviewId] = useState(currentAvatarId);
  const dragControls = useDragControls();

  useEffect(() => {
    if (open) setPreviewId(currentAvatarId || 'sky_fox');
  }, [open, currentAvatarId]);

  const activeMeta = avatars.find((a) => a.id === previewId) || avatars[0];

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/70 backdrop-blur-md"
          onClick={onClose}
        >
          <m.div
            initial={{ opacity: 0, y: 80, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 90, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 420) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse') dragControls.start(event);
            }}
            className="w-full max-w-lg max-h-[90dvh] sm:max-h-[88dvh] rounded-t-[28px] sm:rounded-[28px] overflow-hidden flex flex-col border"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
              paddingBottom: 'env(safe-area-inset-bottom)'
            }}
          >
            {/* Mobile Native Bottom-Sheet Grab Handle */}
            <div
              className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#05070D] shrink-0 cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(event) => {
                if (event.pointerType !== 'mouse') dragControls.start(event);
              }}
            >
              <span className="w-10 h-1 rounded-full bg-white/25" />
            </div>

            {/* Sculpted Dark 3D Holographic Collector Foil Stage */}
            <div
              className="rk-foil-slab rounded-none relative p-4 sm:p-6 pr-14 sm:pr-6 flex items-center gap-3 sm:gap-5 border-x-0 border-t-0 border-b shrink-0 overflow-hidden"
              style={{
                background: 'linear-gradient(135deg, #0A1328 0%, #101D3D 52%, #070B16 100%)',
                borderColor: 'rgba(230,190,115,0.34)',
                boxShadow: 'none'
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(280px 220px at 20% 50%, rgba(230,190,115,0.28), rgba(59,123,255,0.18) 58%, transparent 82%)'
                }}
              />
              <div className="relative z-10 shrink-0">
                <m.div
                  key={activeMeta?.id}
                  initial={{ scale: 0.88, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={ULTRA_SPRINGS.bounce}
                  className="p-1 rounded-[24px] border"
                  style={{
                    borderColor: 'rgba(230,190,115,0.55)',
                    background: 'radial-gradient(circle at 50% 35%, rgba(230,190,115,0.24), rgba(11,18,33,0.92) 72%)',
                    boxShadow: '0 14px 32px -10px rgba(0,0,0,0.8), 0 0 22px -6px rgba(230,190,115,0.45)',
                  }}
                >
                  <CharacterAvatarComponent avatarId={activeMeta?.id} size={96} shape="rounded" className="rk-avatar-sheet-preview" />
                </m.div>
              </div>

              <div className="relative z-10 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full rk-micro font-mono-num uppercase bg-[#E6BE73]/20 text-[#FAEAAC] border border-[#E6BE73]/45">
                    <Sparkles size={10} /> 3D Officer Character
                  </span>
                  <span className="font-mono-num text-[var(--rk-type-xs)] font-bold tracking-[0.16em] text-[#B8C2D8]">
                    {activeMeta?.code || 'RV-01'}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-extrabold text-white mt-1.5 truncate">
                  {activeMeta?.name}
                </h3>
                <p className="text-xs font-semibold text-[#C8D1E6] mt-0.5">
                  {activeMeta?.title}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Avatar Showcase"
                className="absolute right-3 top-3 sm:static z-10 w-11 h-11 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center shrink-0 self-start"
              >
                <X size={16} />
              </button>
            </div>

            {/* 10 Large Collector Portrait Cards */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {avatars.map((av) => {
                const selected = previewId === av.id;
                const equipped = currentAvatarId === av.id;
                return (
                  <m.button
                    key={av.id}
                    type="button"
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      playTick();
                      setPreviewId(av.id);
                    }}
                    className="relative p-3 rounded-[22px] flex flex-col items-center text-center gap-2 border transition-all"
                    style={
                      selected
                        ? {
                            background: isDark
                              ? 'linear-gradient(155deg, rgba(230,190,115,0.18) 0%, rgba(16,24,46,0.96) 100%)'
                              : 'linear-gradient(155deg, rgba(37,87,245,0.10) 0%, rgba(255,255,255,0.98) 100%)',
                            borderColor: isDark ? '#E6BE73' : '#2557F5',
                            boxShadow: isDark ? '0 0 22px -6px rgba(230,190,115,0.52)' : '0 10px 24px -10px rgba(37,87,245,0.40)'
                          }
                        : {
                            backgroundColor: 'var(--rk-surface-2)',
                            borderColor: 'var(--rk-border-strong)'
                          }
                    }
                  >
                    {equipped && (
                      <span
                        className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center z-10 shadow-sm"
                        style={{ backgroundColor: isDark ? '#E6BE73' : '#2557F5', color: isDark ? '#06070B' : '#FFF' }}
                      >
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                    <CharacterAvatarComponent avatarId={av.id} size={78} shape="rounded" />
                    <div className="min-w-0 w-full">
                      <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">{av.name}</p>
                      <p className="text-[var(--rk-type-xs)] font-semibold text-[var(--rk-muted)] truncate mt-0.5">{av.title}</p>
                    </div>
                  </m.button>
                );
              })}
            </div>

            {/* Footer Equip Action */}
            <div className="px-4 py-3 sm:px-5 sm:py-3.5 border-t border-[var(--rk-border)] flex items-center justify-between gap-2 sm:gap-3 shrink-0 bg-[var(--rk-surface-2)]/60">
              <span className="min-w-0 flex-1 sm:flex-initial text-xs font-semibold text-[var(--rk-muted)] truncate">
                {previewId === currentAvatarId ? 'Currently equipped' : `Ready to equip ${activeMeta?.name}`}
              </span>
              <m.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  playChime();
                  onSelect(previewId);
                }}
                className="rk-btn-primary min-h-[44px] px-3 sm:px-5 text-xs whitespace-nowrap flex items-center justify-center gap-1.5 shrink-0 max-w-full"
              >
                <CheckCircle2 size={14} />
                <span>{previewId === currentAvatarId ? 'Done' : 'Equip Character'}</span>
              </m.button>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

// ================================================================
// 3. CRYSTAL TARGET EXAM PICKER MODAL
// ================================================================
export function UltraTargetExamModal({ open, exams = [], targetExamId, isDark, onSelect, onClose }) {
  const dragControls = useDragControls();

  return (
    <AnimatePresence>
      {open && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog" aria-modal="true" aria-label="Choose target exam"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md"
          onClick={onClose}
        >
          <m.div
            initial={{ opacity: 0, y: 72, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 85 || info.velocity.y > 400) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse') dragControls.start(event);
            }}
            className="w-full max-w-md max-h-[90dvh] sm:max-h-[86dvh] rounded-t-[28px] sm:rounded-[26px] border flex flex-col overflow-hidden"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.30)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
              paddingBottom: 'env(safe-area-inset-bottom)'
            }}
          >
            {/* Mobile Native Sheet Grab Handle */}
            <div
              className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing touch-none"
              onPointerDown={(event) => {
                if (event.pointerType !== 'mouse') dragControls.start(event);
              }}
            >
              <span className="w-10 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            </div>

            <div className="px-5 py-3.5 sm:py-4 border-b border-[var(--rk-border)] flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[10px] rk-pill-accent flex items-center justify-center">
                  <Target size={15} />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Select Target Exam</h3>
                  <p className="text-[var(--rk-type-xs)] text-[var(--rk-muted)]">Personalizes your Dashboard, Admit Pass &amp; Queue</p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center">
                <X size={14} />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3.5 space-y-2">
              {exams.filter((e) => e.status === 'LIVE' || e.status === 'BETA').map((exam) => {
                const selected = exam.id === targetExamId;
                return (
                  <m.button
                    key={exam.id}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      playChime();
                      onSelect(exam);
                    }}
                    className="w-full min-h-[44px] p-3.5 rounded-[18px] flex items-center justify-between gap-3 text-left border transition-all"
                    style={
                      selected
                        ? {
                            backgroundColor: isDark ? 'rgba(230,190,115,0.14)' : '#0B1221',
                            borderColor: isDark ? '#E6BE73' : '#0B1221',
                            color: isDark ? '#FAF8F4' : '#FFFFFF'
                          }
                        : {
                            backgroundColor: 'var(--rk-surface-2)',
                            borderColor: 'var(--rk-border)',
                            color: 'var(--rk-ink)'
                          }
                    }
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold truncate">{exam.name}</p>
                      <p className="text-xs opacity-70 truncate mt-0.5">{exam.fullName}</p>
                    </div>
                    {selected ? (
                      <CheckCircle2 size={18} className={isDark ? 'text-[#E6BE73] shrink-0' : 'text-[#60A5FA] shrink-0'} />
                    ) : (
                      <span className="pill-mint text-[var(--rk-type-xs)] font-mono-num font-bold px-2 py-0.5 rounded-full shrink-0">{exam.status}</span>
                    )}
                  </m.button>
                );
              })}
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}

// ================================================================
// 4. CRYSTAL CONFIRMATION DIALOG
// ================================================================
export function UltraConfirmModal({ dialog, isDark, onCancel }) {
  return (
    <AnimatePresence>
      {dialog && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md"
          onClick={onCancel}
        >
          <m.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={ULTRA_SPRINGS.fluid}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm max-h-[90dvh] overflow-y-auto overscroll-contain rounded-[24px] border p-6 space-y-4"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: dialog.danger
                ? 'rgba(244,63,94,0.38)'
                : isDark
                ? 'rgba(230,190,115,0.30)'
                : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)'
            }}
          >
            <div className="flex items-start gap-3">
              {dialog.danger && (
                <span className="w-9 h-9 rounded-[12px] pill-coral flex items-center justify-center shrink-0">
                  <ShieldAlert size={18} />
                </span>
              )}
              <div>
                <h3 className="font-display text-lg font-extrabold text-[var(--rk-ink)]">{dialog.title}</h3>
                <p className="text-xs sm:text-sm text-[var(--rk-muted)] mt-1 leading-relaxed">{dialog.message}</p>
              </div>
            </div>
            <div className="flex justify-end gap-2.5 pt-1">
              <button type="button" onClick={onCancel} className="rk-btn-secondary min-h-[44px] px-4 rounded-full text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => { playTick(); dialog.onConfirm(); }}
                className={`min-h-[44px] px-5 rounded-full text-xs font-bold ${
                  dialog.danger ? 'bg-[var(--rk-danger)] text-white hover:brightness-110' : 'rk-btn-primary'
                }`}
              >
                {dialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
}
