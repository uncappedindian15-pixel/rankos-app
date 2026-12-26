import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Edit3,
  Eye,
  FileJson,
  FileText,
  Flame,
  Loader2,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  X,
  XCircle
} from 'lucide-react';
import { dbService, APP_NAME } from '../../services/backend';
import { logger } from '../../lib/logger.js';
import { DeckStudio } from './DeckStudio.jsx';
import { PassManager } from './PassManager.jsx';
import { PartnersAdminPanel } from './PartnersAdminPanel.jsx';
import { WeeklyPayoutsPanel } from './WeeklyPayoutsPanel.jsx';
import { ReportsQueue } from './ReportsQueue.jsx';
import { templateToString } from './adminTemplates.js';
import { EXAMS } from '../../core/exams.js';
import { applyNoteAccessOverrides } from '../../core/noteBulk.js';
import { getAdminExamOptions } from './adminExamOptions.js';
import { QuestionFigure, RichMathText, getBilingualText } from '../../shared/content.jsx';
import { playTick } from '../../shared/sound.js';
import { computeUserLevelStats, getLocalDateKey, getTestQuestionCount } from '../../shared/testUtils';

function toTimestampMs(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object' && typeof value.seconds === 'number') return value.seconds * 1000;
  if (typeof value === 'object' && typeof value.toMillis === 'function') return value.toMillis();
  return 0;
}

function formatRelativeTime(value) {
  const ms = toTimestampMs(value);
  if (!ms) return 'Unknown';
  const diff = Math.max(0, Date.now() - ms);
  const mins = Math.floor(diff / 60000);
  if (mins < 2) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ms).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

function getRankTier(xp = 0) {
  const stats = computeUserLevelStats(xp, [], 0);
  return {
    level: stats.level,
    name: stats.levelName,
    progress: stats.levelProgressPct
  };
}

function copyTextSafe(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text).then(() => true).catch(() => false);
  }
  return Promise.resolve(false);
}

function downloadJsonFile(filename, data) {
  try {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore browser download restrictions.
  }
}

function downloadCsvFile(filename, headers, rows) {
  try {
    const escape = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(escape).join(','), ...rows.map((row) => row.map(escape).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  } catch {
    // Ignore browser download restrictions.
  }
}

export function OwnerAdminStudio({
  appState,
  setAppState,
  cloudStatus,
  globalAnnouncement,
  setGlobalAnnouncement,
  onRefreshCloud,
  isDark,
  showToast,
  setConfirmDialog,
  registerBackHandler,
  onBackDepthChange,
  adminData = {},
  CharacterAvatarComponent,
  onPreviewAsFreeStudent
}) {
  const {
    EXAM_CHAPTER_REGISTRY = {},
    validateTestJson,
    validateNoteJson,
    buildChapter5SetPrompt,
    buildChapterNotePrompt
  } = adminData;
  const CharacterAvatar = CharacterAvatarComponent || (() => null);
  const [adminTab, setAdminTab] = useState('users');
  const [usersList, setUsersList] = useState([]);
  const [usersStatus, setUsersStatus] = useState('idle'); // 'idle' | 'loading' | 'ok' | 'permission_denied' | 'error'
  const [usersError, setUsersError] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all'); // 'all' | 'today' | 'week' | 'mobile' | 'desktop'
  const [userSort, setUserSort] = useState('recent'); // 'recent' | 'xp' | 'tests' | 'joined'
  const [fallbackLeaderboardUsers, setFallbackLeaderboardUsers] = useState([]);

  const [testJsonText, setTestJsonText] = useState('');
  const [loadedTestFile, setLoadedTestFile] = useState(null); // { name, sizeKb, raw } for large bulk files (zero textarea lag)
  const [previewTestIdx, setPreviewTestIdx] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(null); // { current, total, title }
  const [noteJsonText, setNoteJsonText] = useState('');
  const [noteFreeOverrides, setNoteFreeOverrides] = useState({});
  const [helperExamId, setHelperExamId] = useState('aai-je-atc');
  const [helperSubj, setHelperSubj] = useState('Physics');
  const [helperChSlug, setHelperChSlug] = useState('electromagnetic-waves');
  const [previewLang, setPreviewLang] = useState('en');
  const [manageQuery, setManageQuery] = useState('');
  const [manageExam, setManageExam] = useState('');
  const [manageCategory, setManageCategory] = useState('');
  const [manageSubject, setManageSubject] = useState('');
  const [manageChapter, setManageChapter] = useState('');
  const [manageStatus, setManageStatus] = useState('all'); // 'all' | 'published' | 'unpublished'
  const [manageSelected, setManageSelected] = useState([]); // [{ type: 'test'|'note', id }]
  const [editingItem, setEditingItem] = useState(null);
  const [cloudBusy, setCloudBusy] = useState(null); // string key while writing to Supabase

  const validExamIds = useMemo(() => appState.exams.map((e) => e.id), [appState.exams]);
  const effectiveTestRaw = loadedTestFile ? loadedTestFile.raw : testJsonText;
  const testValidation = useMemo(() => validateTestJson(effectiveTestRaw, validExamIds), [effectiveTestRaw, validExamIds, validateTestJson]);
  const noteValidation = useMemo(() => validateNoteJson(noteJsonText, validExamIds), [noteJsonText, validExamIds, validateNoteJson]);
  const notePreviewRows = useMemo(() => {
    if (!noteValidation.data) return [];
    const rows = Array.isArray(noteValidation.data) ? noteValidation.data : [noteValidation.data];
    const registry = getAdminExamOptions(helperExamId, EXAM_CHAPTER_REGISTRY);
    const subject = registry.subjects.find((entry) => entry.name === helperSubj) || registry.subjects[0];
    const chapterTagged = rows.map((note) => {
      const chapterIndex = subject.chapters.findIndex((chapter) =>
        chapter.slug === (note.chapter_slug || note.chapter) || chapter.name === note.chapter || chapter.slug === helperChSlug
      );
      const chapterNumber = Number(note.chapter_number || note.chapterNumber) || (chapterIndex >= 0 ? chapterIndex + 1 : 1);
      return { ...note, chapter_number: chapterNumber, content_type: 'note' };
    });
    return applyNoteAccessOverrides(chapterTagged, noteFreeOverrides).map((note, index) => ({
      ...note,
      _overrideKey: `${note.id || index}:${index}`,
    }));
  }, [noteValidation, helperExamId, helperSubj, helperChSlug, noteFreeOverrides, EXAM_CHAPTER_REGISTRY]);

  const loadAllUsers = useCallback(async () => {
    setUsersStatus('loading');
    setUsersError('');
    const res = await dbService.fetchAllUsers();
    if (res.status === 'ok') {
      setUsersList(res.users);
      setUsersStatus('ok');
    } else if (res.status === 'permission_denied') {
      setUsersStatus('permission_denied');
      setUsersError(res.error);
      const lb = await dbService.fetchLeaderboard();
      if (Array.isArray(lb)) setFallbackLeaderboardUsers(lb);
    } else {
      setUsersStatus('error');
      setUsersError(res.error || 'Could not load users');
    }
  }, []);

  useEffect(() => {
    if (!onBackDepthChange) return undefined;
    onBackDepthChange(editingItem ? 1 : 0);
    return () => onBackDepthChange(0);
  }, [onBackDepthChange, editingItem]);

  useEffect(() => {
    if (!registerBackHandler) return undefined;
    return registerBackHandler(() => {
      if (editingItem) {
        setEditingItem(null);
        return true;
      }
      return false;
    });
  }, [registerBackHandler, editingItem]);

  useEffect(() => {
    if (adminTab === 'users' && cloudStatus === 'live' && usersStatus === 'idle') {
      loadAllUsers();
    }
  }, [adminTab, cloudStatus, usersStatus, loadAllUsers]);

  const userStats = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    const weekMs = 7 * dayMs;
    const normalized = usersList.map((u) => {
      const lastSeenMs = Math.max(toTimestampMs(u.lastLoginAt), toTimestampMs(u.updatedAt));
      const joinedMs = toTimestampMs(u.joinedAt) || lastSeenMs;
      const attemptsCount = typeof u.testsCompletedCount === 'number'
        ? u.testsCompletedCount
        : (Array.isArray(u.completedAttempts) ? u.completedAttempts.length : 0);
      const solvedCount = typeof u.totalSolvedCount === 'number'
        ? u.totalSolvedCount
        : (Array.isArray(u.completedAttempts)
            ? u.completedAttempts.reduce((acc, a) => acc + (a.correct || 0) + (a.wrong || 0), 0)
            : 0);
      const examObj = appState.exams.find((e) => e.id === u.targetExam);
      const hasSyncedEmail = Boolean(u.email && String(u.email).includes('@'));
      return {
        id: u.uid || u.id,
        hasSyncedEmail,
        email: hasSyncedEmail ? u.email : 'Old app version • Auto-syncs on next open',
        displayName: u.displayName || u.firstName || (hasSyncedEmail ? u.email.split('@')[0] : 'Student'),
        firstName: u.firstName || 'Student',
        avatarId: u.avatarId || 'sky_fox',
        targetExamId: u.targetExam || null,
        targetExamName: examObj ? examObj.name : 'Unselected / Legacy',
        xp: Number(u.xp) || 0,
        streak: Number(u.streak) || 0,
        attemptsCount,
        solvedCount,
        loginCount: Number(u.loginCount) || 1,
        deviceType: u.deviceType || 'Legacy',
        lastSeenMs,
        joinedMs,
        isActiveToday: lastSeenMs > 0 && (now - lastSeenMs) <= dayMs,
        isActiveWeek: lastSeenMs > 0 && (now - lastSeenMs) <= weekMs
      };
    });

    const activeToday = normalized.filter((u) => u.isActiveToday).length;
    const activeWeek = normalized.filter((u) => u.isActiveWeek).length;
    const totalAttemptsAll = normalized.reduce((acc, u) => acc + u.attemptsCount, 0);
    const totalSolvedAll = normalized.reduce((acc, u) => acc + u.solvedCount, 0);
    const examDistMap = {};
    normalized.forEach((u) => {
      examDistMap[u.targetExamName] = (examDistMap[u.targetExamName] || 0) + 1;
    });
    const examDistribution = Object.entries(examDistMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const q = String(userSearch ?? '').trim().toLowerCase();
    const filtered = normalized
      .filter((u) => {
        if (userFilter === 'today' && !u.isActiveToday) return false;
        if (userFilter === 'week' && !u.isActiveWeek) return false;
        if (userFilter === 'mobile' && u.deviceType !== 'Mobile') return false;
        if (userFilter === 'desktop' && u.deviceType !== 'Desktop') return false;
        if (q) {
          const hay = `${u.displayName} ${u.email} ${u.targetExamName} ${u.id}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (userSort === 'xp') return b.xp - a.xp;
        if (userSort === 'tests') return b.attemptsCount - a.attemptsCount;
        if (userSort === 'joined') return b.joinedMs - a.joinedMs;
        return b.lastSeenMs - a.lastSeenMs;
      });

    return {
      totalUsers: normalized.length,
      activeToday,
      activeWeek,
      totalAttemptsAll,
      totalSolvedAll,
      examDistribution,
      filtered
    };
  }, [usersList, appState.exams, userSearch, userFilter, userSort]);

  const bulkSummary = useMemo(() => {
    if (!testValidation.valid || !testValidation.data) return null;
    const list = Array.isArray(testValidation.data) ? testValidation.data : [testValidation.data];
    const totalQuestions = list.reduce((acc, item) => acc + (item.questions?.length || 0), 0);
    const subjectMap = {};
    list.forEach((item) => {
      const s = item.subject || 'General';
      subjectMap[s] = (subjectMap[s] || 0) + 1;
    });
    return { list, isArray: Array.isArray(testValidation.data), totalQuestions, subjectEntries: Object.entries(subjectMap) };
  }, [testValidation]);

  useEffect(() => {
    setPreviewTestIdx(0);
  }, [effectiveTestRaw]);

  const handleTestFileUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const raw = String(e.target?.result || '');
      if (raw.length > 120000) {
        setLoadedTestFile({ name: file.name, sizeKb: Math.max(1, Math.round(raw.length / 1024)), raw });
        setTestJsonText('');
      } else {
        setLoadedTestFile(null);
        setTestJsonText(raw);
      }
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (file, setter) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => setter(String(e.target?.result || ''));
    reader.readAsText(file);
  };

  const publishTest = async () => {
    if (!testValidation.valid || !testValidation.data) return;
    const items = (Array.isArray(testValidation.data) ? testValidation.data : [testValidation.data]).map((item) => ({ ...item }));
    const hasFreeStarter = new Set((appState.tests || []).filter((test) => test.is_free === true).map((test) => `${test.exam_id}:${test.category === 'PYQ' ? 'pyq' : test.content_type === 'mock_full' ? 'mock' : ''}`));
    const assignedInBatch = new Set();
    items.forEach((item) => {
      if (item.is_free_override) return;
      const starterType = item.category === 'PYQ' && item.pyq_type !== 'subject_wise'
        ? 'pyq'
        : item.content_type === 'mock_full' || item.mock_type === 'full' ? 'mock' : null;
      if (!starterType) return;
      const key = `${item.exam_id}:${starterType}`;
      if (!hasFreeStarter.has(key) && !assignedInBatch.has(key)) {
        item.is_free = true;
        assignedInBatch.add(key);
      } else {
        item.is_free = false;
      }
    });
    if (cloudStatus !== 'live') {
      showToast('Supabase offline — cannot publish live. Check your connection.', 'error');
      return;
    }
    setCloudBusy('publish-test');
    const publishedItems = [];
    const mergeLocalTests = (list) => {
      setAppState((prev) => {
        let next = [...prev.tests];
        list.forEach((canonical) => {
          const newTest = { ...canonical, questionCount: canonical.questionCount ?? (canonical.questions || []).length };
          // Server rows carry a uuid id + slug; drop any local row that shares
          // the slug or the old client id so no duplicates appear in listings.
          next = next.filter((t) => t.id !== newTest.id && (!newTest.slug || t.slug !== newTest.slug));
          next = [newTest, ...next];
        });
        return { ...prev, tests: next };
      });
    };
    try {
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        setUploadProgress({ current: i + 1, total: items.length, title: item.title || item.id });
        const canonical = await dbService.saveTest(item);
        publishedItems.push({ ...item, ...canonical, questions: item.questions });
      }
      mergeLocalTests(publishedItems);
      const totalQs = publishedItems.reduce((acc, x) => acc + (x.questions?.length || 0), 0);
      showToast(`Deployed ${publishedItems.length} test${publishedItems.length > 1 ? 's' : ''} (${totalQs.toLocaleString()} Qs) to Supabase — student caches refresh via version bump.`, 'success');
      setTestJsonText('');
      setLoadedTestFile(null);
      void onRefreshCloud(true);
    } catch (err) {
      if (publishedItems.length > 0) mergeLocalTests(publishedItems);
      showToast(`Publish paused after ${publishedItems.length}/${items.length}: ${err?.message || 'Check Supabase RLS (owner sign-in required)'}`, 'error');
    } finally {
      setUploadProgress(null);
      setCloudBusy(null);
    }
  };

  const publishNote = async () => {
    if (!noteValidation.valid || !noteValidation.data) return;
    if (cloudStatus !== 'live') {
      showToast('Supabase offline — cannot publish live. Check your connection.', 'error');
      return;
    }
    const items = notePreviewRows.map(({ _overrideKey, ...note }) => note);
    setCloudBusy('publish-note');
    const published = [];
    try {
      setUploadProgress({ current: items.length, total: items.length, title: 'Batch upsert Notes' });
      const canonicalNotes = await dbService.saveNotesBatch(items);
      const bySlug = new Map(canonicalNotes.map((note) => [note.slug, note]));
      published.push(...items.map((note) => ({ ...note, ...(bySlug.get(note.slug) || {}) })));
      setAppState((prev) => {
        let next = [...prev.notes];
        published.forEach((n) => {
          next = next.filter((x) => x.id !== n.id && (!n.slug || x.slug !== n.slug));
          next = [n, ...next];
        });
        return { ...prev, notes: next };
      });
      showToast(
        published.length > 1
          ? `Deployed ${published.length} Chapter Notes to Supabase — caches refresh via version bump.`
          : `Published "${published[0].chapter}" live to Supabase!`,
        'success'
      );
      setNoteJsonText('');
      setNoteFreeOverrides({});
      void onRefreshCloud(true);
    } catch (err) {
      showToast(`Note publish failed: ${err?.message || 'Check Supabase RLS (owner sign-in required)'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleImportBackup = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      setCloudBusy('import-backup');
      try {
        const parsed = JSON.parse(String(e.target?.result || ''));
        if (!Array.isArray(parsed.exams) || !Array.isArray(parsed.tests) || !Array.isArray(parsed.notes)) {
          showToast('Invalid backup file format', 'error');
          return;
        }
        if (cloudStatus === 'live') {
          await dbService.uploadStarterSeedPacks(parsed.exams, parsed.tests, parsed.notes);
        }
        setAppState((prev) => ({
          ...prev,
          exams: parsed.exams,
          tests: parsed.tests,
          notes: parsed.notes,
          userVotes: parsed.userVotes || prev.userVotes
        }));
        showToast(cloudStatus === 'live' ? 'Backup restored to Supabase!' : 'Backup restored locally!', 'success');
      } catch (err) {
        showToast(`Could not restore backup: ${err?.message || 'Invalid JSON'}`, 'error');
      } finally {
        setCloudBusy(null);
      }
    };
    reader.readAsText(file);
  };

  // The student catalog only holds published rows; load drafts so they can be republished.
  const [drafts, setDrafts] = useState({ tests: [], notes: [] });
  useEffect(() => {
    if (adminTab !== 'manage' || cloudStatus !== 'live' || cloudBusy) return undefined;
    let alive = true;
    Promise.resolve(dbService.fetchDrafts?.())
      .then((res) => { if (alive && res) setDrafts(res); })
      .catch((err) => logger.error('drafts fetch failed', err?.message));
    return () => { alive = false; };
  }, [adminTab, cloudStatus, cloudBusy]);

  const manageFilterMatch = (item) => {
    const q = String(manageQuery ?? '').trim().toLowerCase();
    if (q) {
      const hay = `${item.title || ''} ${item.exam_id || ''} ${item.subject || ''} ${item.chapter || ''} ${item.slug || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (manageExam && item.exam_id !== manageExam) return false;
    if (manageCategory && item.category !== manageCategory) return false;
    if (manageSubject && !String(item.subject || '').toLowerCase().includes(manageSubject.trim().toLowerCase())) return false;
    if (manageChapter && !String(item.chapter || '').toLowerCase().includes(manageChapter.trim().toLowerCase())) return false;
    if (manageStatus === 'published' && item.is_published === false) return false;
    if (manageStatus === 'unpublished' && item.is_published !== false) return false;
    return true;
  };

  const toggleManageSelection = (type, id) => {
    setManageSelected((prev) => {
      const exists = prev.some((s) => s.type === type && s.id === id);
      return exists ? prev.filter((s) => !(s.type === type && s.id === id)) : [...prev, { type, id }];
    });
  };

  const togglePublish = async (type, item) => {
    setCloudBusy(`pub-${item.id}`);
    try {
      const nextPublished = item.is_published === false;
      if (type === 'test') {
        const canonical = await dbService.saveTest({ ...item, is_published: nextPublished });
        setAppState((prev) => ({ ...prev, tests: prev.tests.map((t) => (t.id === item.id ? { ...t, ...canonical } : t)) }));
      } else {
        const canonical = await dbService.saveNote({ ...item, is_published: nextPublished });
        setAppState((prev) => ({ ...prev, notes: prev.notes.map((n) => (n.id === item.id ? { ...n, ...canonical } : n)) }));
      }
      showToast(nextPublished ? 'Published — live for students now.' : 'Unpublished — hidden from student listings.', 'success');
      void onRefreshCloud(true);
    } catch (err) {
      showToast(`Publish toggle failed: ${err?.message || 'Error'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleBulkDelete = () => {
    if (manageSelected.length === 0) return;
    setConfirmDialog({
      title: `Delete ${manageSelected.length} item${manageSelected.length > 1 ? 's' : ''}?`,
      message: 'This permanently removes the selected tests/notes (and their question payloads) from Supabase. Student attempt history for deleted tests is also removed by cascade. This cannot be undone.',
      confirmLabel: 'Delete Permanently',
      danger: true,
      onConfirm: async () => {
        setCloudBusy('bulk-delete');
        let done = 0;
        try {
          for (const sel of manageSelected) {
            if (sel.type === 'test') {
              await dbService.deleteTest(sel.id);
              setAppState((prev) => ({ ...prev, tests: prev.tests.filter((t) => t.id !== sel.id) }));
            } else {
              await dbService.deleteNote(sel.id);
              setAppState((prev) => ({ ...prev, notes: prev.notes.filter((n) => n.id !== sel.id) }));
            }
            done += 1;
          }
          showToast(`Deleted ${done}/${manageSelected.length} items from Supabase.`, 'success');
          setManageSelected([]);
          setConfirmDialog(null);
          void onRefreshCloud(true);
        } catch (err) {
          showToast(`Bulk delete stopped after ${done}: ${err?.message || 'Error'}`, 'error');
          setConfirmDialog(null);
        } finally {
          setCloudBusy(null);
        }
      }
    });
  };

  return (
    <div className="rv-admin-studio space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">Admin Studio</h1>
          <span className="pill-ice text-xs font-bold px-2.5 py-0.5 rounded-full">Owner</span>
          <span className={`${cloudStatus === 'live' ? 'pill-mint' : 'pill-butter'} text-xs font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1`}>
            {cloudStatus === 'live' ? <Cloud size={12} /> : <CloudOff size={12} />}
            <span>{cloudStatus === 'live' ? 'Supabase Live' : 'Offline Cache'}</span>
          </span>
        </div>
        <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Publish single or multi-test JSON bundles &amp; notes, edit questions inline, and manage all {appState.exams.length} exams (Defence &amp; Aviation).
        </p>
      </div>

      <div className="rv-admin-tabs flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'users', label: `Students & Analytics${usersStatus === 'ok' ? ` (${userStats.totalUsers})` : ''}` },
          { id: 'upload-tests', label: 'Upload Tests' },
          { id: 'upload-notes', label: 'Upload Notes' },
          { id: 'upload-decks', label: 'Upload Decks' },
          { id: 'pass', label: 'Pass Manager' },
          { id: 'partners', label: 'Partners' },
          { id: 'payouts', label: 'Weekly Payouts' },
          { id: 'reports', label: 'Reports Queue' },
          { id: 'manage', label: 'Content Manager' },
          { id: 'exams', label: 'Exams & Backup' }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setAdminTab(t.id)}
            className={`py-2 px-4 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 transition-[transform,opacity,background-color,border-color,color,box-shadow] ${
              adminTab === t.id ? 'rk-btn-primary' : 'rk-btn-secondary'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ============================================================
          ADMIN TAB: LIVE USERS DIRECTORY & FOUNDER PULSE
          ============================================================ */}
      {adminTab === 'users' && (
        <div className="space-y-4">
          {/* Top Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="pill-mint text-xs font-extrabold px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                <Activity size={12} />
                <span>Live User Monitor</span>
              </span>
              {usersStatus === 'ok' && (
                <span className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Showing {userStats.filtered.length} of {userStats.totalUsers} accounts
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {usersStatus === 'ok' && userStats.filtered.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    downloadCsvFile(
                      `rankvolt-users-${getLocalDateKey()}.csv`,
                      ['Name', 'Email', 'Target Exam', 'XP', 'Streak', 'Tests Completed', 'Questions Solved', 'Logins', 'Device', 'Last Active', 'Joined'],
                      userStats.filtered.map((u) => [
                        u.displayName,
                        u.email,
                        u.targetExamName,
                        u.xp,
                        u.streak,
                        u.attemptsCount,
                        u.solvedCount,
                        u.loginCount,
                        u.deviceType,
                        u.lastSeenMs ? new Date(u.lastSeenMs).toLocaleString('en-IN') : '',
                        u.joinedMs ? new Date(u.joinedMs).toLocaleDateString('en-IN') : ''
                      ])
                    );
                    showToast('Users CSV exported!', 'success');
                  }}
                  className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5"
                >
                  <Download size={13} />
                  <span>Export CSV</span>
                </button>
              )}
              <button
                type="button"
                disabled={usersStatus === 'loading'}
                onClick={loadAllUsers}
                className="rk-btn-primary px-4 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
              >
                <RefreshCw size={13} className={usersStatus === 'loading' ? 'animate-spin' : ''} />
                <span>{usersStatus === 'loading' ? 'Refreshing...' : 'Refresh Users'}</span>
              </button>
            </div>
          </div>

          {/* Permission Denied Helper (RLS owner notice) */}
          {usersStatus === 'permission_denied' && (
            <div className="rk-surface p-5 space-y-3 border border-[var(--rk-gold-border)]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl pill-butter flex items-center justify-center shrink-0">
                  <Shield size={18} />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold">Students listing blocked by Row Level Security</h3>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    The full students directory is owner-only (<code>is_admin()</code> RLS policy). Sign in with the owner account
                    (<strong>pushpendrasinghnitharwal@gmail.com</strong>) and retry — no rule paste needed anymore.
                  </p>
                </div>
              </div>
              <button type="button" onClick={loadAllUsers} className="rk-btn-primary px-4 py-2 text-xs flex items-center gap-1.5">
                <RefreshCw size={13} /> Retry as owner
              </button>
              {fallbackLeaderboardUsers.length > 0 && (
                <div className="pt-3 border-t border-slate-200/60 dark:border-slate-700/60 space-y-2">
                  <p className="text-xs font-extrabold opacity-80">Public Leaderboard Active Learners ({fallbackLeaderboardUsers.length}):</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {fallbackLeaderboardUsers.map((u) => (
                      <div key={u.id} className="p-2.5 rounded-xl rk-btn-secondary flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <CharacterAvatar avatarId={u.avatarId} size={32} fallbackInitial={(u.name || 'A').charAt(0)} />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold truncate">{u.name}</p>
                            <p className="text-xs opacity-70 truncate">{u.targetExamId && EXAMS.some((exam) => exam.id === u.targetExamId) ? u.targetExamName : 'Unselected / Legacy'}</p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold text-blue-600 dark:text-sky-400 shrink-0">{(u.xp || 0).toLocaleString()} XP</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {usersStatus === 'error' && (
            <div className="rk-surface p-6 text-center space-y-2">
              <p className="text-sm font-extrabold text-rose-500">Could not load users</p>
              <p className="text-xs opacity-75">{usersError}</p>
            </div>
          )}

          {usersStatus === 'loading' && (
            <div className="rk-surface p-4 space-y-3" role="status" aria-label="Loading registered students">
              <div className="rk-skeleton h-20 w-full" />
              <div className="rk-skeleton h-20 w-full" />
              <div className="rk-skeleton h-20 w-full" />
            </div>
          )}

          {usersStatus === 'ok' && (
            <>
              {/* 4 Founder KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="navy-card p-4 space-y-1">
                  <p className="text-xs font-extrabold text-sky-300 uppercase tracking-wider">Total Users</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">{userStats.totalUsers}</p>
                  <p className="text-xs text-slate-300">Signed in accounts</p>
                </div>
                <div className="rk-surface p-4 space-y-1">
                  <p className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Active Today</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.activeToday}</p>
                  <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Last 24 hours</p>
                </div>
                <div className="rk-surface p-4 space-y-1">
                  <p className="text-xs font-extrabold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Active 7d</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.activeWeek}</p>
                  <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Weekly active</p>
                </div>
                <div className="rk-surface p-4 space-y-1">
                  <p className="text-xs font-extrabold text-blue-600 dark:text-sky-400 uppercase tracking-wider">Total Tests</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.totalAttemptsAll}</p>
                  <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{userStats.totalSolvedAll.toLocaleString()} Qs solved</p>
                </div>
              </div>

              {/* Target Exam Distribution Bar */}
              {userStats.examDistribution.length > 0 && (
                <div className="rk-surface p-4 space-y-2.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider opacity-70">Student Target Exams</p>
                  <div className="flex flex-wrap gap-2">
                    {userStats.examDistribution.map(([examName, cnt]) => (
                      <span key={examName} className="pill-ice text-xs font-extrabold px-3 py-1 rounded-full">
                        {examName}: {cnt}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Search, Filter & Sort Controls */}
              <div className="space-y-2.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <div className="relative flex-1">
                    <Search size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search user by name, email or target exam..."
                      className="rk-input w-full rounded-full pl-10 pr-4 py-2.5 text-xs sm:text-sm"
                    />
                  </div>
                  <select
                    value={userSort}
                    onChange={(e) => setUserSort(e.target.value)}
                    className="rk-input rounded-full px-4 py-2.5 text-xs font-bold"
                  >
                    <option value="recent">Sort: Last Active</option>
                    <option value="xp">Sort: Highest XP</option>
                    <option value="tests">Sort: Most Tests</option>
                    <option value="joined">Sort: Newest Joined</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    { id: 'all', label: `All (${userStats.totalUsers})` },
                    { id: 'today', label: `Active Today (${userStats.activeToday})` },
                    { id: 'week', label: `Active 7d (${userStats.activeWeek})` },
                    { id: 'mobile', label: 'Mobile' },
                    { id: 'desktop', label: 'Desktop' }
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setUserFilter(f.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-extrabold whitespace-nowrap shrink-0 ${
                        userFilter === f.id ? 'rk-btn-primary' : 'rk-btn-secondary'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Full Logged-In Users Directory */}
              <div className="space-y-2.5">
                {userStats.filtered.map((u, idx) => {
                  const tier = getRankTier(u.xp);
                  return (
                    <div key={u.id} className="rk-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <CharacterAvatar avatarId={u.avatarId} size={44} fallbackInitial={String(u.displayName ?? '').charAt(0).toUpperCase()} />
                          {u.isActiveToday && (
                            <span
                              title="Active today"
                              className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 absolute -bottom-0.5 -right-0.5"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold opacity-50">#{idx + 1}</span>
                            <p className="text-sm font-extrabold truncate">{u.displayName}</p>
                            <span className="pill-violet text-xs font-bold px-2 py-0.5 rounded-full">{u.targetExamName}</span>
                          </div>
                          <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{u.email}</p>
                          <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-semibold mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            <span>Last active: <strong>{formatRelativeTime(u.lastSeenMs)}</strong></span>
                            <span>•</span>
                            <span>{u.deviceType}</span>
                            <span>•</span>
                            <span>{u.loginCount} login{u.loginCount === 1 ? '' : 's'}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 sm:flex-col sm:items-end justify-between border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-200/60 dark:border-slate-700/60 shrink-0">
                        <div className="flex items-center gap-1.5">
                          <span className="pill-mint text-xs font-extrabold px-2.5 py-0.5 rounded-full tabular-nums">
                            {u.xp.toLocaleString()} XP
                          </span>
                          <span className="pill-butter text-xs font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                            <Flame size={10} /> {u.streak}d
                          </span>
                        </div>
                        <p className={`text-xs font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                          Lvl {tier.level} • {u.attemptsCount} Tests • {u.solvedCount} Qs
                        </p>
                      </div>
                    </div>
                  );
                })}
                {userStats.filtered.length === 0 && (
                  <div className="rk-surface p-8 text-center text-xs font-semibold opacity-75">
                    No users match this search or filter.
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {adminTab === 'upload-tests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rk-surface p-5 space-y-4">
            {/* 1-JSON 5-Set Chapter Bundle Helper (all exams chapter registry) */}
            {(() => {
              const atcReg = getAdminExamOptions(helperExamId, EXAM_CHAPTER_REGISTRY);
              const subjObj = atcReg.subjects.find((s) => s.name === helperSubj) || atcReg.subjects[0];
              const chObj = subjObj.chapters.find((c) => c.slug === helperChSlug) || subjObj.chapters[0];
              return (
                <div className="p-3.5 rounded-2xl pill-ice space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider">1-JSON 5-Set Chapter Generator (100 Qs)</span>
                    <button
                      type="button"
                      onClick={() => copyTextSafe(chObj.slug).then(() => showToast(`Copied slug: ${chObj.slug}`, 'success'))}
                      className="text-xs font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full"
                    >
                      slug: {chObj.slug}
                    </button>
                  </div>
                  <select aria-label="Target Exam" value={helperExamId} onChange={(e) => { const next = getAdminExamOptions(e.target.value, EXAM_CHAPTER_REGISTRY); setHelperExamId(e.target.value); setHelperSubj(next.subjects[0].name); setHelperChSlug(next.subjects[0].chapters[0].slug); }} className="rk-input w-full rounded-xl px-3 py-2 text-xs font-bold">{EXAMS.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}</select>
                  <div className="text-xs font-bold text-[var(--rk-muted)]">{atcReg.exam.tagline} · +{atcReg.marking.positive} / −{atcReg.marking.negative}{atcReg.tracks.length ? ` · Tracks: ${atcReg.tracks.join('/')}` : ''}</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <select
                      value={subjObj.name}
                      onChange={(e) => {
                        const nextS = atcReg.subjects.find((s) => s.name === e.target.value) || atcReg.subjects[0];
                        setHelperSubj(nextS.name);
                        setHelperChSlug(nextS.chapters[0].slug);
                      }}
                      className="rk-input rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      {atcReg.subjects.map((s) => (
                        <option key={s.name} value={s.name}>{s.name} ({s.chapters.length} Chs)</option>
                      ))}
                    </select>
                    <select
                      value={chObj.slug}
                      onChange={(e) => setHelperChSlug(e.target.value)}
                      className="rk-input rounded-xl px-3 py-2 text-xs font-bold"
                    >
                      {subjObj.chapters.map((c, idx) => (
                        <option key={c.slug} value={c.slug}>
                          {String(idx + 1).padStart(2, '0')}. [{c.priority}] {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyTextSafe(buildChapter5SetPrompt(helperExamId, subjObj.name, chObj)).then(() => showToast(`5-Set AI Prompt copied for ${chObj.name}!`, 'success'))}
                      className="rk-btn-primary px-3.5 py-1.5 text-xs flex items-center gap-1.5"
                    >
                      <Sparkles size={13} />
                      <span>Copy 5-Set AI Prompt</span>
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--rk-muted)]">Sample templates:</span>
              {[['block', '20-Q Block'], ['pyq', 'PYQ'], ['mock', 'Full Mock']].map(([type, label]) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => { playTick(); const sample = JSON.parse(templateToString(type)); const meta = getAdminExamOptions(helperExamId, EXAM_CHAPTER_REGISTRY); sample.exam_id = helperExamId; sample.subject = meta.subjects[0].name; sample.topic = `${helperExamId}-${meta.subjects[0].name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-1`; sample.paper = meta.papers[0]?.id; sample.positive_marks = meta.marking.positive; sample.negative_marks = meta.marking.negative; copyTextSafe(JSON.stringify(sample, null, 2)).then(() => showToast(`${label} exam-specific sample JSON copied.`, 'success')); }}
                  className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-extrabold"
                >
                  Copy {label} Template
                </button>
              ))}
            </div>

            <label
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => { e.preventDefault(); handleTestFileUpload(e.dataTransfer.files?.[0]); }}
              className="block rk-input rounded-2xl p-4 text-center cursor-pointer border-2 border-dashed border-blue-400/50 hover:border-blue-500 transition-colors"
            >
              <input
                type="file"
                aria-label="Upload JSON test or test bundle"
                accept=".json,application/json"
                className="hidden"
                onChange={(e) => {
                  handleTestFileUpload(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
              <div className="flex flex-col items-center justify-center gap-1 text-xs font-bold text-blue-600 dark:text-sky-400">
                <div className="flex items-center gap-2">
                  <Upload size={15} />
                  <span>Drop single test or multi-test bundle (.json) here or click to browse</span>
                </div>
                <span className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Supports both single test objects and 1-click multi-set arrays (e.g., 22-set Subject-wise PYQ bundles)
                </span>
              </div>
            </label>

            {loadedTestFile ? (
              <div className="rk-input rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl pill-ice flex items-center justify-center shrink-0">
                    <FileJson size={18} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold truncate">{loadedTestFile.name}</p>
                    <p className={`text-xs font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      {loadedTestFile.sizeKb.toLocaleString()} KB loaded in fast memory mode (lag-free)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={cloudBusy === 'publish-test'}
                  onClick={() => setLoadedTestFile(null)}
                  className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold text-rose-500 shrink-0 disabled:opacity-40"
                >
                  Clear
                </button>
              </div>
            ) : (
              <textarea
                value={testJsonText}
                onChange={(e) => setTestJsonText(e.target.value)}
                rows={12}
                spellCheck={false}
                placeholder='Paste RankVolt Test / PYQ JSON object or array of tests [ { ... }, { ... } ]'
                className="rk-input w-full rounded-2xl p-4 font-mono text-xs leading-relaxed resize-y"
              />
            )}

            {effectiveTestRaw.trim() && (
              <div className={`rounded-2xl p-3.5 text-xs font-bold flex items-center gap-2 ${testValidation.valid ? 'pill-mint' : 'pill-coral'}`}>
                {testValidation.valid ? <CheckCircle2 size={16} className="shrink-0" /> : <XCircle size={16} className="shrink-0" />}
                <span>
                  {testValidation.valid && bulkSummary
                    ? (testValidation.bundleMeta?.isChapterBundle
                        ? `Valid 5-Set Chapter Bundle — "${testValidation.bundleMeta.chapter}" (${testValidation.bundleMeta.subject}) • ${bulkSummary.list.length} Sets • ${bulkSummary.totalQuestions.toLocaleString()} Qs Ready`
                        : bulkSummary.isArray
                          ? `Valid Bulk Bundle — ${bulkSummary.list.length} Tests • ${bulkSummary.totalQuestions.toLocaleString()} Total Questions Ready`
                          : `Valid — ${bulkSummary.totalQuestions} Question${bulkSummary.totalQuestions > 1 ? 's' : ''} Ready`)
                    : testValidation.error}
                </span>
              </div>
            )}

            {uploadProgress && (
              <div className="rk-surface p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs font-extrabold">
                  <span className="truncate pr-2">Uploading {uploadProgress.current} / {uploadProgress.total}: {uploadProgress.title}</span>
                  <span className="tabular-nums text-blue-600 dark:text-sky-400 shrink-0">
                    {Math.round((uploadProgress.current / uploadProgress.total) * 100)}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full rk-input overflow-hidden p-0.5">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-blue-500 to-emerald-400 transition-[transform,opacity,background-color,border-color,color,box-shadow] duration-300"
                    style={{ width: `${Math.round((uploadProgress.current / uploadProgress.total) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!testValidation.valid || cloudBusy === 'publish-test'}
              onClick={publishTest}
              className="rk-btn-primary w-full py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {cloudBusy === 'publish-test' && <Loader2 size={15} className="animate-spin" />}
              <span>
                {cloudBusy === 'publish-test' && uploadProgress
                  ? `Uploading ${uploadProgress.current} / ${uploadProgress.total}...`
                  : bulkSummary?.isArray
                    ? `Deploy All ${bulkSummary.list.length} Tests to Supabase`
                    : 'Deploy to Supabase'}
              </span>
            </button>
          </div>

          <div className="lg:col-span-5 rk-surface p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">Live Student Preview</h3>
              <button type="button" onClick={() => setPreviewLang((l) => (l === 'en' ? 'hi' : 'en'))} className="rk-btn-secondary px-3 py-1 rounded-full text-xs font-extrabold">{previewLang === 'en' ? 'EN' : 'HI'}</button>
            </div>
            {testValidation.valid && bulkSummary ? (
              <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
                {bulkSummary.isArray && (
                  <div className="p-3.5 rounded-2xl pill-violet space-y-2">
                    <p className="text-xs font-extrabold">
                      {bulkSummary.list.length} Tests Detected • {bulkSummary.totalQuestions.toLocaleString()} Total Questions
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {bulkSummary.subjectEntries.map(([subj, cnt]) => (
                        <span key={subj} className="bg-white/70 dark:bg-slate-900/50 text-xs font-extrabold px-2 py-0.5 rounded-full">
                          {subj} ({cnt})
                        </span>
                      ))}
                    </div>
                    <select
                      value={previewTestIdx}
                      onChange={(e) => setPreviewTestIdx(Number(e.target.value))}
                      className="rk-input w-full rounded-xl px-3 py-1.5 text-xs font-bold"
                    >
                      {bulkSummary.list.map((item, idx) => (
                        <option key={item.id} value={idx}>
                          Preview #{idx + 1}: {item.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                {(() => {
                  const previewTest = bulkSummary.list[previewTestIdx] || bulkSummary.list[0];
                  const previewQs = previewTest.questions;
                                    return (
                    <>
                      <div className="p-3 rounded-2xl pill-ice">
                        <p className="text-xs font-extrabold">{previewTest.title}</p>
                        <p className="text-xs font-semibold opacity-80">
                          {previewTest.exam_id} • {previewTest.category}{previewTest.pyq_type === 'subject_wise' ? ' (Subject-wise)' : ''} • {previewTest.duration_minutes} mins
                        </p>
                      </div>
                      {previewQs.map((q, idx) => (
                        <div key={q.id} className={`p-3.5 rounded-2xl border space-y-2 ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-white/75 border-white'}`}>
                          <p className="text-xs font-bold whitespace-pre-line">Q{idx + 1}. <RichMathText text={q.question[previewLang]} /></p>
                          <QuestionFigure src={q.image_url} />
                          <div className="grid grid-cols-2 gap-1.5">
                            {q.options[previewLang].map((o, oi) => (
                              <div key={oi} className={`text-xs px-2.5 py-1.5 rounded-xl font-semibold ${oi === q.correct_index ? 'pill-mint' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                {String.fromCharCode(65 + oi)}. <RichMathText text={o} />
                              </div>
                            ))}
                          </div>
                          <div className="pill-mint rounded-xl p-2 text-xs font-semibold"><strong>{previewLang === 'hi' ? 'ट्रिक:' : 'Trick:'}</strong> <RichMathText text={getBilingualText(q.solution.short_trick, previewLang)} /></div>
                          <div className="rk-sol-blue rounded-xl p-2 text-xs font-semibold whitespace-pre-line"><strong>{previewLang === 'hi' ? 'विस्तृत हल:' : 'Explanation:'}</strong> <RichMathText text={getBilingualText(q.solution.detailed, previewLang)} /></div>
                          <div className="pill-coral rounded-xl p-2 text-xs font-semibold"><strong>{previewLang === 'hi' ? 'जाल (Trap):' : 'Trap:'}</strong> <RichMathText text={getBilingualText(q.solution.exam_trap, previewLang)} /></div>
                        </div>
                      ))}
                    </>
                  );
                })()}
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-center opacity-60 text-xs font-semibold px-4">
                <Eye size={26} className="mb-2" />
                <p>Drop a single test or a 22-set Subject-wise PYQ bundle to preview how students will see it.</p>
              </div>
            )}
          </div>
        </div>
      )}
      {adminTab === 'upload-notes' && (() => {
        const atcReg = getAdminExamOptions(helperExamId, EXAM_CHAPTER_REGISTRY);
        const subjObj = atcReg.subjects.find((s) => s.name === helperSubj) || atcReg.subjects[0];
        const chObj = subjObj.chapters.find((c) => c.slug === helperChSlug) || subjObj.chapters[0];
        const noteList = notePreviewRows;
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rk-surface p-5 space-y-4">
              <div className="p-3.5 rounded-2xl pill-ice space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider">Bulk Chapter Notes JSON Studio</span>
                  <button
                    type="button"
                    onClick={() => { playTick(); const sample = { examId: helperExamId, subject: subjObj.name, chapters: subjObj.chapters.map((chapter, index) => ({ chapterNumber: index + 1, chapterTitle: chapter.name, summary: 'Add the concise concept summary here.', formulas: [], tricks: 'Add a quick recall trick.', pyqTraps: 'Add an exam-specific PYQ trap.' })) }; copyTextSafe(JSON.stringify(sample, null, 2)).then(() => showToast('Multi-chapter Notes JSON template copied.', 'success')); }}
                    className="text-xs font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full"
                  >
                    Copy Note Template
                  </button>
                  <span className="text-xs font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full">{chObj.slug}</span>
                </div>
                <select aria-label="Target Exam" value={helperExamId} onChange={(e) => { const next = getAdminExamOptions(e.target.value, EXAM_CHAPTER_REGISTRY); setHelperExamId(e.target.value); setHelperSubj(next.subjects[0].name); setHelperChSlug(next.subjects[0].chapters[0].slug); }} className="rk-input w-full rounded-xl px-3 py-2 text-xs font-bold">{EXAMS.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}</select>
                <div className="text-xs font-bold text-[var(--rk-muted)]">{atcReg.exam.tagline} · +{atcReg.marking.positive} / −{atcReg.marking.negative}{atcReg.tracks.length ? ` · Tracks: ${atcReg.tracks.join('/')}` : ''}</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    value={subjObj.name}
                    onChange={(e) => {
                      const nextS = atcReg.subjects.find((s) => s.name === e.target.value) || atcReg.subjects[0];
                      setHelperSubj(nextS.name);
                      setHelperChSlug(nextS.chapters[0].slug);
                    }}
                    className="rk-input rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    {atcReg.subjects.map((s) => (
                      <option key={s.name} value={s.name}>{s.name} ({s.chapters.length} Chs)</option>
                    ))}
                  </select>
                  <select
                    value={chObj.slug}
                    onChange={(e) => setHelperChSlug(e.target.value)}
                    className="rk-input rounded-xl px-3 py-2 text-xs font-bold"
                  >
                    {subjObj.chapters.map((c, idx) => (
                      <option key={c.slug} value={c.slug}>
                        {String(idx + 1).padStart(2, '0')}. [{c.priority}] {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyTextSafe(buildChapterNotePrompt(helperExamId, subjObj.name, chObj)).then(() => showToast(`Chapter Note AI Prompt copied for ${chObj.name}!`, 'success'))}
                    className="rk-btn-primary px-3.5 py-1.5 text-xs flex items-center gap-1.5"
                  >
                    <Sparkles size={13} /><span>Copy Chapter Note Prompt</span>
                  </button>
                </div>
              </div>

              <label
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); handleFileUpload(e.dataTransfer.files?.[0], setNoteJsonText); }}
                className="block rk-input rounded-2xl p-4 text-center cursor-pointer border-2 border-dashed border-blue-400/50"
              >
                <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => { handleFileUpload(e.target.files?.[0], setNoteJsonText); e.target.value = ''; }} />
                <div className="flex items-center justify-center gap-2 text-xs font-bold text-blue-600 dark:text-sky-400"><Upload size={15} /><span>Drop single or multi-chapter short notes (.json) here</span></div>
              </label>
              <textarea
                value={noteJsonText}
                onChange={(e) => setNoteJsonText(e.target.value)}
                rows={12}
                spellCheck={false}
                placeholder='Paste single Note JSON { ... } or bulk array [ { ... }, { ... } ]'
                className="rk-input w-full rounded-2xl p-4 font-mono text-xs leading-relaxed resize-y"
              />
              {noteJsonText.trim() && (
                <div className={`rounded-2xl p-3.5 text-xs font-bold flex items-center gap-2 ${noteValidation.valid ? 'pill-mint' : 'pill-coral'}`}>
                  {noteValidation.valid ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                  <span>
                    {noteValidation.valid
                      ? (noteList.length > 1
                          ? `Valid Bulk Notes — ${noteList.length} Chapters Ready`
                          : `Valid — ${noteList[0].sections.length} Section${noteList[0].sections.length > 1 ? 's' : ''} Ready`)
                      : noteValidation.error}
                  </span>
                </div>
              )}
              {noteList.length > 0 || noteValidation.errors?.length ? (
                <div className="rk-inset rounded-2xl p-3 space-y-2.5">
                  <div className="flex flex-wrap justify-between gap-2 text-xs font-extrabold">
                    <span>{noteList.length + (noteValidation.errors?.length || 0)} chapters detected</span>
                    <span className="text-emerald-700">{noteList.filter((note) => note.is_free).length} FREE</span>
                    <span className="text-amber-700">{noteList.filter((note) => !note.is_free).length} PRO</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead><tr><th className="p-2">Chapter</th><th className="p-2">Default Access</th><th className="p-2">Override FREE</th></tr></thead>
                      <tbody>
                        {noteList.map((note) => (
                          <tr key={note._overrideKey} className="border-t border-[var(--rk-border)]">
                            <td className="p-2">{note.chapter_number}. {note.chapter}</td>
                            <td className="p-2 font-extrabold">{note.is_free ? 'FREE' : 'PRO 🔒'}</td>
                            <td className="p-2">
                              <label className="flex min-w-[44px] min-h-[44px] items-center justify-center">
                                <input type="checkbox" checked={note.is_free} aria-label={`Mark ${note.chapter} free`} onChange={(event) => setNoteFreeOverrides((previous) => ({ ...previous, [note._overrideKey]: event.target.checked }))} className="w-5 h-5 rounded accent-[var(--rk-accent)]" />
                              </label>
                            </td>
                          </tr>
                        ))}
                        {(noteValidation.errors || []).map((error) => (
                          <tr key={`error-${error.index}`} className="border-t border-rose-300 text-rose-700"><td className="p-2">{error.chapter}</td><td className="p-2" colSpan={2}>Invalid: {error.error}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}
              <button type="button" disabled={!noteValidation.valid || cloudBusy === 'publish-note'} onClick={publishNote} className="rk-btn-primary w-full py-3 text-sm flex items-center justify-center gap-2 disabled:opacity-45">
                {cloudBusy === 'publish-note' && <Loader2 size={15} className="animate-spin" />}
                <span>
                  {cloudBusy === 'publish-note'
                    ? 'Publishing to Cloud...'
                    : noteList.length > 1
                      ? `Publish All ${noteList.length} Notes Live`
                      : 'Publish Live'}
                </span>
              </button>
            </div>

            <div className="lg:col-span-5 rk-surface p-5 space-y-3">
              <h3 className="text-sm font-extrabold">Live Notes Preview</h3>
              {noteList.length > 0 ? (
                <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                  {noteList.length > 1 && (
                    <div className="pill-violet rounded-2xl p-3 text-xs font-extrabold">
                      {noteList.length} Chapter Notes detected (showing first preview below)
                    </div>
                  )}
                  <div className="pill-ice rounded-2xl p-3">
                    <p className="text-xs font-extrabold">{noteList[0].chapter}</p>
                    <p className="text-xs font-semibold opacity-80">{noteList[0].exam_id} • {noteList[0].subject} • {noteList[0].estimated_read_mins} min read</p>
                  </div>
                  {noteList[0].sections.map((s, idx) => (
                    <div key={idx} className="space-y-2 p-3 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-white/60 dark:border-slate-700">
                      {(typeof s.heading === 'object' ? ['en', 'hi'] : ['en']).map((lang) => (
                        <div key={lang} className="space-y-2">
                          <p className="text-xs font-extrabold">{getBilingualText(s.heading, lang)}</p>
                          <p className="text-xs whitespace-pre-line"><RichMathText text={getBilingualText(s.core_concept, lang)} /></p>
                          <div className="pill-mint rounded-xl p-2 text-xs font-semibold"><RichMathText text={getBilingualText(s.short_trick, lang)} /></div>
                          <div className="pill-coral rounded-xl p-2 text-xs font-semibold"><RichMathText text={getBilingualText(s.exam_trap, lang)} /></div>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-64 flex flex-col items-center justify-center text-center opacity-60 text-xs font-semibold px-4">
                  <FileText size={26} className="mb-2" />
                  <p>Paste single or bulk Short Notes JSON to preview cards before publishing.</p>
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {adminTab === 'manage' && (() => {
        const withDrafts = (list, extra) => [...list, ...extra.filter((d) => !list.some((i) => i.id === d.id))];
        const manageTests = withDrafts(appState.tests, drafts.tests);
        const manageNotes = withDrafts(appState.notes, drafts.notes);
        const filteredTests = manageTests.filter(manageFilterMatch);
        const filteredNotes = manageNotes.filter(manageFilterMatch);
        const examOptions = Array.from(new Set([...manageTests, ...manageNotes].map((i) => i.exam_id).filter(Boolean))).sort();
        const categoryOptions = Array.from(new Set(manageTests.map((t) => t.category).filter(Boolean))).sort();
        const isSelected = (type, id) => manageSelected.some((s) => s.type === type && s.id === id);
        const filterInput = (value, onChange, placeholder) => (
          <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="rk-input rounded-xl px-3 py-2 text-xs min-h-[44px]" />
        );
        const selectInput = (value, onChange, options, placeholder) => (
          <select value={value} onChange={(e) => onChange(e.target.value)} className="rk-input rounded-xl px-3 py-2 text-xs min-h-[44px]">
            <option value="">{placeholder}</option>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        );
        return (
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={manageQuery} onChange={(e) => setManageQuery(e.target.value)} placeholder="Search by title, slug, subject or chapter..." className="rk-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm" />
          </div>

          {/* Spec 6.2 — filter by exam / category / subject / chapter / status */}
          <div className="flex flex-wrap items-center gap-2">
            {selectInput(manageExam, setManageExam, examOptions, 'All exams')}
            {selectInput(manageCategory, setManageCategory, categoryOptions, 'All categories')}
            {filterInput(manageSubject, setManageSubject, 'Subject contains…')}
            {filterInput(manageChapter, setManageChapter, 'Chapter contains…')}
            <select value={manageStatus} onChange={(e) => setManageStatus(e.target.value)} className="rk-input rounded-xl px-3 py-2 text-xs min-h-[44px]">
              <option value="all">All status</option>
              <option value="published">Published</option>
              <option value="unpublished">Unpublished</option>
            </select>
            <span className="text-xs font-bold text-[var(--rk-muted)] ml-auto">{filteredTests.length} tests · {filteredNotes.length} notes</span>
          </div>

          {/* Bulk actions bar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const all = [
                  ...filteredTests.map((t) => ({ type: 'test', id: t.id })),
                  ...filteredNotes.map((n) => ({ type: 'note', id: n.id }))
                ];
                const allSelected = all.length > 0 && all.every((s) => isSelected(s.type, s.id));
                setManageSelected(allSelected ? [] : all);
              }}
              className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold"
            >
              {(filteredTests.length + filteredNotes.length) > 0 && manageSelected.length >= filteredTests.length + filteredNotes.length && manageSelected.length > 0 ? 'Clear selection' : 'Select all visible'}
            </button>
            <button
              type="button"
              disabled={manageSelected.length === 0 || cloudBusy === 'bulk-delete'}
              onClick={handleBulkDelete}
              className="px-3.5 py-2 rounded-full text-xs font-extrabold flex items-center gap-1.5 rk-btn-secondary text-rose-500 disabled:opacity-45"
            >
              <Trash2 size={13} /> Delete selected ({manageSelected.length})
            </button>
            <button
              type="button"
              onClick={() => {
                downloadJsonFile(`rankvolt-content-backup-${getLocalDateKey()}.json`, {
                  app: APP_NAME,
                  exportedAt: new Date().toISOString(),
                  tests: filteredTests,
                  notes: filteredNotes
                });
                showToast('Filtered content backup downloaded!', 'success');
              }}
              className="rk-btn-secondary px-3.5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5"
            >
              <Download size={13} /> Export JSON backup
            </button>
          </div>

          <div className="space-y-3">
            {filteredTests.length === 0 && filteredNotes.length === 0 && (
              <div className="rk-surface p-8 text-center text-sm font-semibold text-[var(--rk-muted)]">No tests or notes match these filters.</div>
            )}
            {filteredTests.map((t) => (
              <div key={t.id} className={`rk-surface p-4 flex flex-wrap items-center justify-between gap-3 ${isSelected('test', t.id) ? 'border border-[var(--rk-gold-border)]' : ''}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <label className="flex min-w-[44px] min-h-[44px] items-center justify-center shrink-0">
                    <input
                      type="checkbox"
                      checked={isSelected('test', t.id)}
                      onChange={() => toggleManageSelection('test', t.id)}
                      aria-label={`Select ${t.title}`}
                      className="w-5 h-5 rounded accent-[var(--rk-accent)]"
                    />
                  </label>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="pill-ice text-xs font-bold px-2 py-0.5 rounded-full">{t.exam_id}</span>
                      <span className="pill-butter text-xs font-bold px-2 py-0.5 rounded-full">{t.category}</span>
                      {t.subject && <span className="pill-mint text-xs font-bold px-2 py-0.5 rounded-full">{t.subject}</span>}
                      <span className="text-xs font-semibold opacity-70">{getTestQuestionCount(t)} Qs</span>
                      <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${t.is_published === false ? 'pill-coral' : 'pill-mint'}`}>
                        {t.is_published === false ? 'Draft' : 'Published'}
                      </span>
                      <span className="text-xs font-mono opacity-60">v{t.version || 1}</span>
                    </div>
                    <h4 className="text-sm font-extrabold truncate">{t.title}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={cloudBusy === `pub-${t.id}`}
                    onClick={() => togglePublish('test', t)}
                    className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                    title={t.is_published === false ? 'Publish' : 'Unpublish'}
                  >
                    {t.is_published === false ? <><Eye size={13} /> Publish</> : <><Eye size={13} /> Unpublish</>}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      let ready = t;
                      if (!Array.isArray(t.questions) || t.questions.length === 0) {
                        showToast('Loading questions for editor...', 'info');
                        const qs = await dbService.fetchTestQuestions(t.id, t.version ?? 'latest');
                        if (!qs || qs.length === 0) {
                          showToast('Could not load questions from Supabase', 'error');
                          return;
                        }
                        ready = { ...t, questions: qs, questionCount: qs.length };
                        setAppState((prev) => ({ ...prev, tests: prev.tests.map((x) => (x.id === t.id ? ready : x)) }));
                      }
                      setEditingItem({ type: 'test', data: JSON.parse(JSON.stringify(ready)), qIndex: 0 });
                    }}
                    className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 size={13} /><span>Quick Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      let ready = t;
                      if (!Array.isArray(t.questions) || t.questions.length === 0) {
                        showToast('Fetching full questions for export...', 'info');
                        const qs = await dbService.fetchTestQuestions(t.id, t.version ?? 'latest');
                        if (qs && qs.length > 0) ready = { ...t, questions: qs, questionCount: qs.length };
                      }
                      downloadJsonFile(`${ready.slug || ready.id}.json`, ready);
                    }}
                    className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center"
                    title="Export JSON"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({
                      title: 'Delete Test?',
                      message: `Delete "${t.title}" permanently (question payload + student attempt history cascade)?`,
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: async () => {
                        setCloudBusy(`del-${t.id}`);
                        try {
                          if (cloudStatus === 'live') await dbService.deleteTest(t.id);
                          setAppState((prev) => ({ ...prev, tests: prev.tests.filter((x) => x.id !== t.id) }));
                          setConfirmDialog(null);
                          showToast('Test deleted from Supabase', 'info');
                        } catch (err) {
                          showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
                        } finally {
                          setCloudBusy(null);
                        }
                      }
                    })}
                    className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center text-rose-500"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {filteredNotes.map((n) => (
              <div key={n.id} className={`rk-surface p-4 flex flex-wrap items-center justify-between gap-3 ${isSelected('note', n.id) ? 'border border-[var(--rk-gold-border)]' : ''}`}>
                <div className="flex items-center gap-3 min-w-0">
                  <label className="flex min-w-[44px] min-h-[44px] items-center justify-center shrink-0">
                    <input
                      type="checkbox"
                      checked={isSelected('note', n.id)}
                      onChange={() => toggleManageSelection('note', n.id)}
                      aria-label={`Select note ${n.chapter}`}
                      className="w-5 h-5 rounded accent-[var(--rk-accent)]"
                    />
                  </label>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className="pill-ice text-xs font-bold px-2 py-0.5 rounded-full">{n.exam_id}</span>
                      <span className="pill-mint text-xs font-bold px-2 py-0.5 rounded-full">Short Note</span>
                      {n.subject && <span className="text-xs font-bold opacity-70">{n.subject}</span>}
                      <span className="text-xs font-semibold opacity-70">{Array.isArray(n.sections) ? n.sections.length : 0} sections</span>
                      <span className={`text-xs font-extrabold px-2 py-0.5 rounded-full ${n.is_published === false ? 'pill-coral' : 'pill-mint'}`}>
                        {n.is_published === false ? 'Draft' : 'Published'}
                      </span>
                      <span className="text-xs font-mono opacity-60">v{n.version || 1}</span>
                    </div>
                    <h4 className="text-sm font-extrabold truncate">{n.chapter}</h4>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={cloudBusy === `pub-${n.id}`}
                    onClick={() => togglePublish('note', n)}
                    className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                  >
                    {n.is_published === false ? <><Eye size={13} /> Publish</> : <><Eye size={13} /> Unpublish</>}
                  </button>
                  <button type="button" onClick={() => setEditingItem({ type: 'note', data: JSON.parse(JSON.stringify(n)), qIndex: 0 })} className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Edit3 size={13} /><span>Quick Edit</span></button>
                  <button type="button" onClick={() => downloadJsonFile(`${n.slug || n.id}.json`, n)} className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center" title="Export JSON"><Download size={13} /></button>
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({
                      title: 'Delete Short Note?',
                      message: `Delete "${n.chapter}" permanently?`,
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: async () => {
                        setCloudBusy(`del-${n.id}`);
                        try {
                          if (cloudStatus === 'live') await dbService.deleteNote(n.id);
                          setAppState((prev) => ({ ...prev, notes: prev.notes.filter((x) => x.id !== n.id) }));
                          setConfirmDialog(null);
                          showToast('Short Note deleted from Supabase', 'info');
                        } catch (err) {
                          showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
                        } finally {
                          setCloudBusy(null);
                        }
                      }
                    })}
                    className="rk-btn-secondary w-11 h-11 rounded-full flex items-center justify-center text-rose-500"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        );
      })()}

      {adminTab === 'upload-decks' && (
        <DeckStudio showToast={showToast} validExamIds={validExamIds} />
      )}

      {adminTab === 'pass' && (
        <PassManager showToast={showToast} onPreviewAsFreeStudent={onPreviewAsFreeStudent} />
      )}

      {adminTab === 'partners' && (
        <PartnersAdminPanel showToast={showToast} />
      )}

      {adminTab === 'payouts' && (
        <WeeklyPayoutsPanel showToast={showToast} />
      )}

      {adminTab === 'reports' && (
        <ReportsQueue showToast={showToast} tests={appState.tests} />
      )}

      {adminTab === 'exams' && (
        <div className="space-y-5">
          <div className="rk-surface p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">Full Platform Backup</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Export or restore all {appState.exams.length} exams, tests, PYQs, short notes, and student votes.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  downloadJsonFile(`rankvolt-backup-${new Date().toISOString().slice(0, 10)}.json`, {
                    app: APP_NAME,
                    exportedAt: new Date().toISOString(),
                    exams: appState.exams,
                    tests: appState.tests,
                    notes: appState.notes,
                    userVotes: appState.userVotes
                  });
                  showToast('Full backup downloaded!', 'success');
                }}
                className="rk-btn-primary px-4 py-2 text-xs flex items-center gap-1.5"
              >
                <Download size={14} /><span>Export Full Backup (.json)</span>
              </button>
              <label className="rk-btn-secondary px-4 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 cursor-pointer">
                <Upload size={14} /><span>Import Backup (.json)</span>
                <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => handleImportBackup(e.target.files?.[0])} />
              </label>
            </div>
          </div>

        </div>
      )}

      {editingItem && (
        <QuickEditModal
          editingItem={editingItem}
          setEditingItem={setEditingItem}
          saving={cloudBusy === 'quick-edit'}
          onSave={async () => {
            setCloudBusy('quick-edit');
            try {
              if (editingItem.type === 'test') {
                if (cloudStatus === 'live') {
                  const canonical = await dbService.saveTest(editingItem.data);
                  const merged = { ...editingItem.data, ...canonical };
                  setAppState((prev) => ({
                    ...prev,
                    tests: [...prev.tests.filter((t) => t.id !== merged.id && (!merged.slug || t.slug !== merged.slug)), merged]
                  }));
                } else {
                  setAppState((prev) => ({ ...prev, tests: prev.tests.map((t) => (t.id === editingItem.data.id ? editingItem.data : t)) }));
                }
              } else {
                if (cloudStatus === 'live') {
                  const canonical = await dbService.saveNote(editingItem.data);
                  const merged = { ...editingItem.data, ...canonical };
                  setAppState((prev) => ({
                    ...prev,
                    notes: [...prev.notes.filter((n) => n.id !== merged.id && (!merged.slug || n.slug !== merged.slug)), merged]
                  }));
                } else {
                  setAppState((prev) => ({ ...prev, notes: prev.notes.map((n) => (n.id === editingItem.data.id ? editingItem.data : n)) }));
                }
              }
              setEditingItem(null);
              showToast(cloudStatus === 'live' ? 'Changes saved to Supabase — version bumped, caches refresh!' : 'Changes saved locally!', 'success');
              void onRefreshCloud(true);
            } catch (err) {
              showToast(`Save failed: ${err?.message || 'Error'}`, 'error');
            } finally {
              setCloudBusy(null);
            }
          }}
        />
      )}
    </div>
  );
}

// ================================================================
// QUICK EDIT MODAL (INLINE QUESTION OR NOTE EDITOR)
// ================================================================
export function QuickEditModal({ editingItem, setEditingItem, onSave, saving = false }) {
  const { type, data, qIndex } = editingItem;

  if (type === 'test') {
    const q = data.questions[qIndex];
    const updateQ = (fn) => {
      const clone = JSON.parse(JSON.stringify(data));
      fn(clone.questions[qIndex]);
      setEditingItem({ ...editingItem, data: clone });
    };

    return (
      <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4">
        <div className="rk-surface w-full max-w-2xl max-h-[88vh] flex flex-col p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-base font-extrabold">Quick Edit — {data.title}</h3>
              <p className="text-xs opacity-70">Edit any question inline without re-uploading JSON</p>
            </div>
            <button type="button" onClick={() => setEditingItem(null)} className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
            {data.questions.map((item, idx) => (
              <button key={item.id} type="button" onClick={() => setEditingItem({ ...editingItem, qIndex: idx })} className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${idx === qIndex ? 'rk-btn-primary' : 'rk-btn-secondary'}`}>Q{idx + 1}</button>
            ))}
          </div>
          <div className="overflow-y-auto space-y-3 pr-1 flex-1">
            <div>
              <label htmlFor="quick-question-en" className="text-xs font-bold uppercase opacity-75">Question (English)</label>
              <textarea id="quick-question-en" value={q.question.en} onChange={(e) => updateQ((x) => { x.question.en = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
            </div>
            <div>
              <label htmlFor="quick-question-hi" className="text-xs font-bold uppercase opacity-75">Question (Hindi)</label>
              <textarea id="quick-question-hi" value={q.question.hi} onChange={(e) => updateQ((x) => { x.question.hi = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.en.map((opt, oi) => (
                <div key={oi}>
                  <label htmlFor={`quick-option-${oi}`} className="text-xs font-bold opacity-75">Option {String.fromCharCode(65 + oi)} (EN)</label>
                  <input id={`quick-option-${oi}`} type="text" value={opt} onChange={(e) => updateQ((x) => { x.options.en[oi] = e.target.value; })} className="rk-input w-full rounded-xl px-3 py-2 text-xs mt-1" />
                </div>
              ))}
            </div>
            <div>
              <label htmlFor="quick-correct-option" className="text-xs font-bold uppercase opacity-75">Correct Option</label>
              <select id="quick-correct-option" value={q.correct_index} onChange={(e) => updateQ((x) => { x.correct_index = Number(e.target.value); })} className="rk-input rounded-full px-3.5 py-2 text-xs font-bold ml-3">
                {[0, 1, 2, 3].map((i) => <option key={i} value={i}>Option {String.fromCharCode(65 + i)}</option>)}
              </select>
            </div>
            {(['short_trick', 'detailed', 'exam_trap']).map((solKey) => {
              const labelMap = { short_trick: 'Quick Trick', detailed: 'Detailed Solution', exam_trap: 'Common Exam Trap' };
              const val = q.solution[solKey];
              if (val && typeof val === 'object') {
                return (
                  <div key={solKey} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label htmlFor={`quick-solution-${solKey}-en`} className="text-xs font-bold uppercase opacity-75">{labelMap[solKey]} (EN)</label>
                      <textarea id={`quick-solution-${solKey}-en`} value={val.en || ''} onChange={(e) => updateQ((x) => { x.solution[solKey].en = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
                    </div>
                    <div>
                      <label htmlFor={`quick-solution-${solKey}-hi`} className="text-xs font-bold uppercase opacity-75">{labelMap[solKey]} (HI)</label>
                      <textarea id={`quick-solution-${solKey}-hi`} value={val.hi || ''} onChange={(e) => updateQ((x) => { x.solution[solKey].hi = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
                    </div>
                  </div>
                );
              }
              return (
                <div key={solKey}>
                  <label htmlFor={`quick-solution-${solKey}`} className="text-xs font-bold uppercase opacity-75">{labelMap[solKey]}</label>
                  <textarea id={`quick-solution-${solKey}`} value={val || ''} onChange={(e) => updateQ((x) => { x.solution[solKey] = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
                </div>
              );
            })}
          </div>
          <div className="flex justify-end gap-2 pt-4 mt-2 border-t border-slate-200/60 dark:border-slate-700/60">
            <button type="button" onClick={() => setEditingItem(null)} className="rk-btn-secondary px-4 py-2 rounded-full text-xs font-bold">Cancel</button>
            <button type="button" disabled={saving} onClick={onSave} className="rk-btn-primary px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50">{saving && <Loader2 size={13} className="animate-spin" />}<span>{saving ? "Saving..." : "Save Changes"}</span></button>
          </div>
        </div>
      </div>
    );
  }

  const sec = data.sections[qIndex] || data.sections[0];
  const updateSec = (fn) => {
    const clone = JSON.parse(JSON.stringify(data));
    fn(clone.sections[qIndex]);
    setEditingItem({ ...editingItem, data: clone });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4">
      <div className="rk-surface w-full max-w-2xl max-h-[88vh] flex flex-col p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-base font-extrabold">Quick Edit — {data.chapter}</h3>
          <button type="button" onClick={() => setEditingItem(null)} className="w-11 h-11 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
        </div>
        <div className="flex items-center gap-1.5 pb-2 mb-3 overflow-x-auto">
          {data.sections.map((_, idx) => (
            <button key={idx} type="button" onClick={() => setEditingItem({ ...editingItem, qIndex: idx })} className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${idx === qIndex ? 'rk-btn-primary' : 'rk-btn-secondary'}`}>Section {idx + 1}</button>
          ))}
        </div>
        <div className="overflow-y-auto space-y-3 pr-1 flex-1">
          {[
            ['heading', 'heading', 'Heading', 1],
            ['core_concept', 'concept', 'Core Concept', 2],
            ['short_trick', 'short-trick', 'Quick Trick', 2],
            ['exam_trap', 'exam-trap', 'Common Exam Trap', 2],
          ].flatMap(([key, id, label, rows]) => (typeof sec[key] === 'object' && sec[key] ? ['en', 'hi'] : [null]).map((lang) => (
            <div key={`${key}-${lang}`}>
              <label htmlFor={`quick-section-${id}${lang === 'hi' ? '-hi' : ''}`} className="text-xs font-bold uppercase opacity-75">{label}{lang ? ` (${lang === 'hi' ? 'हिंदी' : 'English'})` : ''}</label>
              <textarea
                id={`quick-section-${id}${lang === 'hi' ? '-hi' : ''}`}
                value={(lang ? sec[key][lang] : sec[key]) || ''}
                onChange={(e) => updateSec((x) => { if (lang) x[key][lang] = e.target.value; else x[key] = e.target.value; })}
                rows={rows}
                className="rk-input w-full rounded-2xl p-3 text-xs mt-1"
              />
            </div>
          )))}
        </div>
        <div className="flex justify-end gap-2 pt-4 mt-2 border-t border-slate-200/60 dark:border-slate-700/60">
          <button type="button" onClick={() => setEditingItem(null)} className="rk-btn-secondary px-4 py-2 rounded-full text-xs font-bold">Cancel</button>
          <button type="button" disabled={saving} onClick={onSave} className="rk-btn-primary px-5 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50">{saving && <Loader2 size={13} className="animate-spin" />}<span>{saving ? "Saving..." : "Save Changes"}</span></button>
        </div>
      </div>
    </div>
  );
}

export default OwnerAdminStudio;
