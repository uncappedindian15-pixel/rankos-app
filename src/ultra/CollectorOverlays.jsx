import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle2, Sparkles, Target, ShieldAlert, Check, Lock, ThumbsUp } from 'lucide-react';
import { ULTRA_SPRINGS, EclipseHalo } from './motion';
import { playTick, playChime } from './sound';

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
        <motion.div
          key={`${toast.message}-${toast.type}`}
          role="status"
          aria-live="polite"
          initial={{ opacity: 0, y: -26, scale: 0.86 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -18, scale: 0.9 }}
          transition={ULTRA_SPRINGS.bounce}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[70] w-[min(92vw,28rem)] max-w-[calc(100vw-1rem)]"
        >
          <div
            className="relative min-w-0 max-w-full overflow-hidden px-4 py-2.5 rounded-full border backdrop-blur-2xl flex items-center gap-2.5 shadow-2xl"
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
            <span className="min-w-0 flex-1 text-xs font-bold tracking-wide line-clamp-2 break-words whitespace-normal">
              {toast.message}
            </span>
            {/* Smooth Auto-Drain Micro-Hairline */}
            <motion.span
              aria-hidden="true"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 2.8, ease: 'linear' }}
              style={{ transformOrigin: 'left center', backgroundColor: toneColor }}
              className="absolute bottom-0 left-0 right-0 h-[2px] opacity-80"
            />
          </div>
        </motion.div>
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
  isDark = true,
  onSelect,
  onClose,
  CharacterAvatarComponent
}) {
  const [previewId, setPreviewId] = useState(currentAvatarId);

  useEffect(() => {
    if (open) setPreviewId(currentAvatarId || 'sky_fox');
  }, [open, currentAvatarId]);

  const activeMeta = avatars.find((a) => a.id === previewId) || avatars[0];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-5 bg-black/70 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 80, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 90, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 90 || info.velocity.y > 420) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] sm:max-h-[88vh] rounded-t-[28px] sm:rounded-[28px] overflow-hidden flex flex-col border"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.32)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
              paddingBottom: 'env(safe-area-inset-bottom)'
            }}
          >
            {/* Mobile Native Bottom-Sheet Grab Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-[#05070D] shrink-0 cursor-grab active:cursor-grabbing">
              <span className="w-10 h-1 rounded-full bg-white/25" />
            </div>

            {/* Sculpted Dark 3D Holographic Collector Foil Stage */}
            <div
              className="rk-foil-slab rounded-none relative p-5 sm:p-6 flex items-center gap-4 border-x-0 border-t-0 border-b shrink-0 overflow-hidden"
              style={{
                backgroundColor: '#05070D',
                borderColor: 'rgba(230,190,115,0.26)',
                boxShadow: 'none'
              }}
            >
              <div
                aria-hidden="true"
                className="absolute inset-0 pointer-events-none"
                style={{
                  background: 'radial-gradient(320px 200px at 18% 50%, rgba(230,190,115,0.22), rgba(37,87,245,0.12) 58%, transparent 80%)'
                }}
              />
              <div className="relative z-10 shrink-0">
                <EclipseHalo size={92} isDark={true}>
                  <motion.div
                    key={activeMeta?.id}
                    initial={{ scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={ULTRA_SPRINGS.bounce}
                  >
                    <CharacterAvatarComponent avatarId={activeMeta?.id} size={78} />
                  </motion.div>
                </EclipseHalo>
              </div>

              <div className="relative z-10 min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono-num font-extrabold uppercase tracking-[0.16em] bg-[#E6BE73]/15 text-[#FAEAAC] border border-[#E6BE73]/35">
                    <Sparkles size={10} /> Foil Slab
                  </span>
                  <span className="font-mono-num text-[9px] font-bold tracking-[0.16em] text-[#8E96A8]">
                    #RK-2026-{String(Math.max(1, avatars.findIndex((a) => a.id === activeMeta?.id) + 1)).padStart(2, '0')}
                  </span>
                </div>
                <h3 className="font-display text-xl font-extrabold text-white mt-1.5 truncate">
                  {activeMeta?.name}
                </h3>
                <p className="text-xs font-semibold text-[#9BA3B5] truncate">
                  {activeMeta?.title} · Holographic Collector Identity
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close Avatar Showcase"
                className="relative z-10 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 self-start"
              >
                <X size={16} />
              </button>
            </div>

            {/* 10 Collector Avatars Grid */}
            <div className="overflow-y-auto p-4 sm:p-5 grid grid-cols-2 gap-2.5">
              {avatars.map((av) => {
                const selected = previewId === av.id;
                const equipped = currentAvatarId === av.id;
                return (
                  <motion.button
                    key={av.id}
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() => {
                      playTick();
                      setPreviewId(av.id);
                    }}
                    className="p-2.5 rounded-[18px] flex items-center gap-3 text-left border transition-[transform,opacity,background-color,border-color,color,box-shadow]"
                    style={
                      selected
                        ? {
                            backgroundColor: isDark ? 'rgba(230,190,115,0.12)' : 'rgba(37,87,245,0.08)',
                            borderColor: isDark ? '#E6BE73' : '#2557F5',
                            boxShadow: isDark ? '0 0 16px -6px rgba(230,190,115,0.45)' : '0 8px 20px -10px rgba(37,87,245,0.35)'
                          }
                        : {
                            backgroundColor: 'var(--rk-surface-2)',
                            borderColor: 'var(--rk-border)'
                          }
                    }
                  >
                    <CharacterAvatarComponent avatarId={av.id} size={48} />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-[var(--rk-ink)] truncate">{av.name}</p>
                      <p className="text-[10px] font-semibold text-[var(--rk-muted)] truncate">{av.title}</p>
                    </div>
                    {equipped && (
                      <span className="w-5 h-5 rounded-full flex items-center justify-center shrink-0" style={{ backgroundColor: isDark ? '#E6BE73' : '#2557F5', color: isDark ? '#06070B' : '#FFF' }}>
                        <Check size={11} strokeWidth={3} />
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>

            {/* Footer Equip Action */}
            <div className="px-5 py-3.5 border-t border-[var(--rk-border)] flex items-center justify-between gap-3 shrink-0 bg-[var(--rk-surface-2)]/60">
              <span className="text-xs font-semibold text-[var(--rk-muted)] truncate">
                {previewId === currentAvatarId ? 'Currently equipped' : `Ready to equip ${activeMeta?.name}`}
              </span>
              <motion.button
                type="button"
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  playChime();
                  onSelect(previewId);
                }}
                className="rk-btn-primary h-10 px-5 text-xs flex items-center gap-1.5 shrink-0"
              >
                <CheckCircle2 size={14} />
                <span>{previewId === currentAvatarId ? 'Done' : 'Equip Character'}</span>
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ================================================================
// 3. CRYSTAL TARGET EXAM PICKER MODAL
// ================================================================
export function UltraTargetExamModal({ open, exams = [], targetExamId, userVotes = [], isDark, onSelect, onVote, onClose }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/65 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: 72, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 80, scale: 0.98 }}
            transition={ULTRA_SPRINGS.fluid}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.04, bottom: 0.45 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 85 || info.velocity.y > 400) onClose();
            }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[86vh] sm:max-h-[82vh] rounded-t-[28px] sm:rounded-[26px] border flex flex-col overflow-hidden"
            style={{
              backgroundColor: isDark ? '#0B0E15' : '#FFFFFF',
              borderColor: isDark ? 'rgba(230,190,115,0.30)' : 'rgba(11,18,33,0.14)',
              boxShadow: 'var(--rk-elev-2)',
              paddingBottom: 'env(safe-area-inset-bottom)'
            }}
          >
            {/* Mobile Native Sheet Grab Handle */}
            <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0 cursor-grab active:cursor-grabbing">
              <span className="w-10 h-1 rounded-full bg-[var(--rk-border-strong)]" />
            </div>

            <div className="px-5 py-3.5 sm:py-4 border-b border-[var(--rk-border)] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-[10px] rk-pill-terracotta flex items-center justify-center">
                  <Target size={15} />
                </span>
                <div>
                  <h3 className="font-display text-base font-extrabold text-[var(--rk-ink)]">Switch Active Exam</h3>
                  <p className="text-[11px] text-[var(--rk-muted)]">Live exams open now · vote to unlock the rest</p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center">
                <X size={14} />
              </button>
            </div>

            <div className="overflow-y-auto p-3.5 space-y-2">
              {exams.map((exam) => {
                const selected = exam.id === targetExamId;
                const isLive = exam.status === 'LIVE' || exam.status === 'BETA';
                const voted = Array.isArray(userVotes) && userVotes.includes(exam.id);
                return (
                  <motion.div
                    key={exam.id}
                    whileTap={isLive ? { scale: 0.98 } : undefined}
                    onClick={() => {
                      if (!isLive) return;
                      playChime();
                      onSelect(exam);
                    }}
                    role={isLive ? 'button' : undefined}
                    tabIndex={isLive ? 0 : undefined}
                    onKeyDown={(event) => {
                      if (isLive && (event.key === 'Enter' || event.key === ' ')) {
                        event.preventDefault();
                        onSelect(exam);
                      }
                    }}
                    className={`w-full p-3.5 rounded-[18px] flex items-center justify-between gap-3 text-left border transition-[transform,opacity,background-color,border-color,color,box-shadow] ${isLive ? 'cursor-pointer' : 'opacity-90'}`}
                    style={selected
                      ? { backgroundColor: isDark ? 'rgba(230,190,115,0.14)' : '#0B1221', borderColor: isDark ? '#E6BE73' : '#0B1221', color: isDark ? '#FAF8F4' : '#FFFFFF' }
                      : { backgroundColor: 'var(--rk-surface-2)', borderColor: 'var(--rk-border)', color: 'var(--rk-ink)' }}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-extrabold break-words">{exam.name}</p>
                      <p className="text-xs opacity-70 break-words mt-0.5">{exam.fullName || exam.category}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {selected && <CheckCircle2 size={18} className={isDark ? 'text-[#E6BE73]' : 'text-[#60A5FA]'} />}
                      <span className={`text-[10px] font-mono-num font-bold px-2 py-0.5 rounded-full ${isLive ? 'pill-mint' : 'rk-pill-neutral'}`}>
                        {isLive ? exam.status : <><Lock size={10} className="inline mr-1" />Coming Soon</>}
                      </span>
                      {!isLive && (
                        <button
                          type="button"
                          onClick={(event) => { event.stopPropagation(); onVote?.(exam.id); }}
                          className={`min-h-[34px] px-2.5 rounded-[10px] text-[10px] font-bold inline-flex items-center gap-1 ${voted ? 'rk-pill-gold' : 'rk-btn-secondary'}`}
                        >
                          <ThumbsUp size={11} />{voted ? 'Backed' : 'Vote'}
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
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
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md"
          onClick={onCancel}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={ULTRA_SPRINGS.fluid}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-[24px] border p-6 space-y-4"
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
              <button type="button" onClick={onCancel} className="rk-btn-secondary min-h-[42px] px-4 rounded-full text-xs font-bold">
                Cancel
              </button>
              <button
                type="button"
                onClick={() => { playTick(); dialog.onConfirm(); }}
                className={`min-h-[42px] px-5 rounded-full text-xs font-bold ${
                  dialog.danger ? 'bg-[var(--rk-danger)] text-white hover:brightness-110' : 'rk-btn-primary'
                }`}
              >
                {dialog.confirmLabel || 'Confirm'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
