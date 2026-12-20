import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Bell,
  CheckCircle2,
  Cloud,
  CloudOff,
  Copy,
  Database,
  Download,
  Edit3,
  Eye,
  FileJson,
  FileText,
  Flame,
  Loader2,
  Megaphone,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
  XCircle
} from 'lucide-react';
import { dbService, APP_CONFIG } from '../../services/firebase';
import { ApiClientError, publishTestToR2 } from '../../services/apiClient';
import { RichMathText, getBilingualText } from '../../shared/content.jsx';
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
  CharacterAvatarComponent
}) {
  const {
    INITIAL_GK_CAPSULES = [],
    INITIAL_EXAMS = [],
    INITIAL_TESTS = [],
    INITIAL_NOTES = [],
    EXAM_CHAPTER_REGISTRY = {},
    SAMPLE_CHAPTER_5SET_BUNDLE = {},
    SAMPLE_TEST_JSON = {},
    SAMPLE_NOTE_JSON = {},
    OWNER_FIRESTORE_RULES_SNIPPET = '',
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
  const [questionReports, setQuestionReports] = useState([]);
  const [questionReportsStatus, setQuestionReportsStatus] = useState('idle');
  const [questionReportsError, setQuestionReportsError] = useState('');

  // Broadcast & Daily GK Manager state
  const [annMessage, setAnnMessage] = useState(globalAnnouncement?.message || '');
  const [annTone, setAnnTone] = useState(globalAnnouncement?.tone || 'blue');
  const [annActive, setAnnActive] = useState(Boolean(globalAnnouncement?.active));
  const [newGkTag, setNewGkTag] = useState('Current Affairs');
  const [newGkTitle, setNewGkTitle] = useState('');
  const [newGkSummary, setNewGkSummary] = useState('');

  const [testJsonText, setTestJsonText] = useState('');
  const [loadedTestFile, setLoadedTestFile] = useState(null); // { name, sizeKb, raw } for large bulk files (zero textarea lag)
  const [previewTestIdx, setPreviewTestIdx] = useState(0);
  const [uploadProgress, setUploadProgress] = useState(null); // { current, total, title }
  const [noteJsonText, setNoteJsonText] = useState('');
  const [helperSubj, setHelperSubj] = useState('Physics');
  const [helperChSlug, setHelperChSlug] = useState('electromagnetic-waves');
  const [previewLang, setPreviewLang] = useState('en');
  const [manageQuery, setManageQuery] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [cloudBusy, setCloudBusy] = useState(null); // string key when writing to Firestore

  const validExamIds = useMemo(() => appState.exams.map((e) => e.id), [appState.exams]);
  const effectiveTestRaw = loadedTestFile ? loadedTestFile.raw : testJsonText;
  const testValidation = useMemo(() => validateTestJson(effectiveTestRaw, validExamIds), [effectiveTestRaw, validExamIds, validateTestJson]);
  const noteValidation = useMemo(() => validateNoteJson(noteJsonText, validExamIds), [noteJsonText, validExamIds, validateNoteJson]);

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

  const loadQuestionReports = useCallback(async () => {
    setQuestionReportsStatus('loading');
    setQuestionReportsError('');
    const res = await dbService.fetchQuestionReports(100);
    if (res.status === 'ok') {
      setQuestionReports(res.reports);
      setQuestionReportsStatus('ok');
    } else {
      setQuestionReportsStatus(res.status || 'error');
      setQuestionReportsError(res.error || 'Could not load question reports');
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
    if (adminTab === 'reports' && cloudStatus === 'live' && questionReportsStatus === 'idle') {
      loadQuestionReports();
    }
  }, [adminTab, cloudStatus, usersStatus, loadAllUsers, questionReportsStatus, loadQuestionReports]);

  useEffect(() => {
    if (globalAnnouncement) {
      setAnnMessage(globalAnnouncement.message || '');
      setAnnTone(globalAnnouncement.tone || 'blue');
      setAnnActive(Boolean(globalAnnouncement.active));
    }
  }, [globalAnnouncement]);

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
        equippedBadgeId: u.equippedBadgeId || null,
        targetExamId: u.targetExam || null,
        targetExamName: examObj ? examObj.name : (u.targetExam || 'Not Selected'),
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

    const q = userSearch.trim().toLowerCase();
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

    const unsyncedEmailCount = normalized.filter((u) => !u.hasSyncedEmail).length;
    return {
      totalUsers: normalized.length,
      unsyncedEmailCount,
      activeToday,
      activeWeek,
      totalAttemptsAll,
      totalSolvedAll,
      examDistribution,
      filtered
    };
  }, [usersList, appState.exams, userSearch, userFilter, userSort]);

  const handleSaveAnnouncement = async () => {
    if (cloudStatus !== 'live') {
      showToast('Firestore offline — cannot broadcast live', 'error');
      return;
    }
    setCloudBusy('save-ann');
    try {
      const nextAnn = annMessage.trim()
        ? { id: `ann_${Date.now()}`, message: annMessage.trim(), tone: annTone, active: annActive, updatedAt: new Date().toISOString() }
        : { id: `ann_${Date.now()}`, message: '', tone: annTone, active: false, updatedAt: new Date().toISOString() };
      await dbService.saveGlobalSettings({ announcement: nextAnn });
      setGlobalAnnouncement(nextAnn);
      showToast(nextAnn.active && nextAnn.message ? 'Live announcement published to all users!' : 'Announcement cleared', 'success');
    } catch (err) {
      showToast(`Broadcast failed: ${err?.message || 'Check Firestore rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleAddDailyGk = async () => {
    if (!newGkTitle.trim() || !newGkSummary.trim()) {
      showToast('Enter both GK Title and Summary', 'error');
      return;
    }
    const nextItem = {
      id: `gk_${Date.now()}`,
      tag: newGkTag.trim() || 'GK',
      title: newGkTitle.trim(),
      summary: newGkSummary.trim()
    };
    const nextList = [nextItem, ...(appState.gkCapsules || INITIAL_GK_CAPSULES)].slice(0, 15);
    setCloudBusy('save-gk');
    try {
      if (cloudStatus === 'live') {
        await dbService.saveGlobalSettings({ gkCapsules: nextList });
      }
      setAppState((prev) => ({ ...prev, gkCapsules: nextList }));
      setNewGkTitle('');
      setNewGkSummary('');
      showToast('Daily GK capsule published live!', 'success');
    } catch (err) {
      showToast(`GK save failed: ${err?.message || 'Check Firestore rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleDeleteDailyGk = async (gkId) => {
    const nextList = (appState.gkCapsules || []).filter((g) => g.id !== gkId);
    setCloudBusy('save-gk');
    try {
      if (cloudStatus === 'live') {
        await dbService.saveGlobalSettings({ gkCapsules: nextList });
      }
      setAppState((prev) => ({ ...prev, gkCapsules: nextList }));
      showToast('GK capsule removed', 'info');
    } catch (err) {
      showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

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
    const items = Array.isArray(testValidation.data) ? testValidation.data : [testValidation.data];
    setCloudBusy('publish-test');
    const publishedItems = [];
    const mergeLocalTests = (list) => {
      setAppState((prev) => {
        let next = [...prev.tests];
        list.forEach((rawTest) => {
          const newTest = { ...rawTest, questionCount: (rawTest.questions || []).length };
          const exists = next.some((t) => t.id === newTest.id);
          next = exists ? next.map((t) => (t.id === newTest.id ? newTest : t)) : [newTest, ...next];
        });
        return { ...prev, tests: next };
      });
    };
    try {
      // Preferred zero-trust path: the Admin SDK splits public/private artifacts and updates R2.
      setUploadProgress({ current: 0, total: items.length, title: 'Preparing R2 CDN publish…' });
      try {
        await publishTestToR2(items.length === 1 ? items[0] : items);
        publishedItems.push(...items);
        mergeLocalTests(publishedItems);
        const totalQs = publishedItems.reduce((acc, x) => acc + (x.questions?.length || 0), 0);
        showToast(`Published ${publishedItems.length} test${publishedItems.length > 1 ? 's' : ''} (${totalQs.toLocaleString()} Qs) to R2 CDN!`, 'success');
        setTestJsonText('');
        setLoadedTestFile(null);
        return;
      } catch (apiError) {
        if (apiError instanceof ApiClientError && ['AUTH_REQUIRED', 'TOKEN_EXPIRED', 'INVALID_TOKEN', 'ADMIN_REQUIRED'].includes(apiError.code)) {
          throw apiError;
        }
        if (cloudStatus !== 'live') {
          throw new Error('R2 CDN is not configured and the Firestore compatibility path is offline.');
        }
        showToast('R2 CDN is not configured yet — using the Firestore compatibility path.', 'info');
      }

      // Graceful Phase 3 fallback for an already-connected Firestore project.
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        setUploadProgress({ current: i + 1, total: items.length, title: item.title });
        await dbService.saveTest(item);
        publishedItems.push(item);
      }
      mergeLocalTests(publishedItems);
      const totalQs = publishedItems.reduce((acc, x) => acc + (x.questions?.length || 0), 0);
      showToast(`Published ${publishedItems.length} test${publishedItems.length > 1 ? 's' : ''} (${totalQs.toLocaleString()} Qs) to Firestore compatibility storage.`, 'success');
      setTestJsonText('');
      setLoadedTestFile(null);
    } catch (err) {
      if (publishedItems.length > 0) mergeLocalTests(publishedItems);
      showToast(`Publish paused after ${publishedItems.length}/${items.length}: ${err?.message || 'Check server configuration'}`, 'error');
    } finally {
      setUploadProgress(null);
      setCloudBusy(null);
    }
  };

  const publishNote = async () => {
    if (!noteValidation.valid || !noteValidation.data) return;
    if (cloudStatus !== 'live') {
      showToast('Cloud Firestore offline — cannot publish live! Check connection/rules.', 'error');
      return;
    }
    const items = Array.isArray(noteValidation.data) ? noteValidation.data : [noteValidation.data];
    setCloudBusy('publish-note');
    const published = [];
    try {
      for (let i = 0; i < items.length; i++) {
        await dbService.saveNote(items[i]);
        published.push(items[i]);
      }
      setAppState((prev) => {
        let next = [...prev.notes];
        published.forEach((n) => {
          const exists = next.some((x) => x.id === n.id);
          next = exists ? next.map((x) => (x.id === n.id ? n : x)) : [n, ...next];
        });
        return { ...prev, notes: next };
      });
      showToast(
        published.length > 1
          ? `Published ${published.length} Chapter Notes live to Firestore!`
          : `Published "${published[0].chapter}" live to Firestore!`,
        'success'
      );
      setNoteJsonText('');
    } catch (err) {
      showToast(`Firestore publish failed: ${err?.message || 'Check rules'}`, 'error');
    } finally {
      setCloudBusy(null);
    }
  };

  const handleUploadStarterSeedToCloud = async () => {
    setCloudBusy('seed-cloud');
    try {
      await dbService.uploadStarterSeedPacks(INITIAL_EXAMS, INITIAL_TESTS, INITIAL_NOTES);
      await onRefreshCloud();
      showToast('All 6 live exam starter packs uploaded to Cloud Firestore!', 'success');
    } catch (err) {
      showToast(`Seed upload failed: ${err?.message || 'Check Firestore rules'}`, 'error');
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
        showToast(cloudStatus === 'live' ? 'Backup restored to Firestore!' : 'Backup restored locally!', 'success');
      } catch (err) {
        showToast(`Could not restore backup: ${err?.message || 'Invalid JSON'}`, 'error');
      } finally {
        setCloudBusy(null);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-extrabold tracking-tight">Admin Studio</h1>
          <span className="pill-ice text-[11px] font-bold px-2.5 py-0.5 rounded-full">Owner</span>
          <span className={`${cloudStatus === 'live' ? 'pill-mint' : 'pill-butter'} text-[11px] font-extrabold px-2.5 py-0.5 rounded-full inline-flex items-center gap-1`}>
            {cloudStatus === 'live' ? <Cloud size={12} /> : <CloudOff size={12} />}
            <span>{cloudStatus === 'live' ? 'Firestore Live' : 'Sandbox Fallback'}</span>
          </span>
        </div>
        <p className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
          Publish single or multi-test JSON bundles &amp; notes, edit questions inline, and manage all {appState.exams.length} exams (Govt, NEET &amp; JEE).
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {[
          { id: 'users', label: `Users & Pulse${usersStatus === 'ok' ? ` (${userStats.totalUsers})` : ''}` },
          { id: 'upload-tests', label: 'Upload Tests' },
          { id: 'upload-notes', label: 'Upload Notes' },
          { id: 'broadcast', label: 'Broadcast & GK' },
          { id: 'reports', label: `Question Reports${questionReports.length ? ` (${questionReports.length})` : ''}` },
          { id: 'manage', label: 'Manage & Edit' },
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
              <span className="pill-mint text-[11px] font-extrabold px-3 py-1 rounded-full inline-flex items-center gap-1.5">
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
                      `rankos-users-${getLocalDateKey()}.csv`,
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

          {/* Permission Denied Helper (One-Time Firestore Rule Setup!) */}
          {usersStatus === 'permission_denied' && (
            <div className="rk-surface p-5 space-y-3 border border-[var(--rk-gold-border)]">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl pill-butter flex items-center justify-center shrink-0">
                  <Shield size={18} />
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold">One-Time Firebase Rule Update Needed</h3>
                  <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                    Abhi Firestore rules sirf individual user ko apna doc read karne dete hain. Apne Firebase Console → <strong>Firestore Database → Rules</strong> mein yeh owner rule paste karke <strong>Publish</strong> kar do — uske baad saare logged-in users ki full list yahan live aa jayegi:
                  </p>
                </div>
              </div>
              <pre className={`rounded-2xl p-3.5 text-[11px] font-mono overflow-x-auto ${isDark ? 'bg-slate-950/80 text-sky-300' : 'bg-slate-900 text-sky-200'}`}>
                {OWNER_FIRESTORE_RULES_SNIPPET}
              </pre>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyTextSafe(OWNER_FIRESTORE_RULES_SNIPPET).then(() => showToast('Firestore Owner Rules copied! Paste in Firebase Console.', 'success'))}
                  className="rk-btn-primary px-4 py-2 text-xs flex items-center gap-1.5"
                >
                  <Copy size={13} />
                  <span>Copy Firestore Rules</span>
                </button>
                <button type="button" onClick={loadAllUsers} className="rk-btn-secondary px-4 py-2 rounded-full text-xs font-bold">
                  I&apos;ve Updated Rules — Retry
                </button>
              </div>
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
                            <p className="text-[10px] opacity-70 truncate">{u.targetExam}</p>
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
            <div className="rk-surface p-10 text-center flex flex-col items-center gap-2">
              <Loader2 size={22} className="animate-spin text-blue-500" />
              <p className="text-xs font-bold opacity-75">Loading registered users from Firestore...</p>
            </div>
          )}

          {usersStatus === 'ok' && (
            <>
              {/* 4 Founder KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="navy-card p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wider">Total Users</p>
                  <p className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">{userStats.totalUsers}</p>
                  <p className="text-[10px] text-slate-300">Signed in accounts</p>
                </div>
                <div className="rk-surface p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Active Today</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.activeToday}</p>
                  <p className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Last 24 hours</p>
                </div>
                <div className="rk-surface p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-violet-600 dark:text-violet-400 uppercase tracking-wider">Active 7d</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.activeWeek}</p>
                  <p className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Weekly active</p>
                </div>
                <div className="rk-surface p-4 space-y-1">
                  <p className="text-[10px] font-extrabold text-blue-600 dark:text-sky-400 uppercase tracking-wider">Total Tests</p>
                  <p className="text-2xl sm:text-3xl font-extrabold tabular-nums">{userStats.totalAttemptsAll}</p>
                  <p className={`text-[10px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{userStats.totalSolvedAll.toLocaleString()} Qs solved</p>
                </div>
              </div>

              {/* Legacy Users Info Banner (Only shown if pre-update accounts haven't reopened yet) */}
              {userStats.unsyncedEmailCount > 0 && (
                <div className="rk-surface p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2.5 border border-[var(--rk-gold-border)]">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-[var(--rk-gold-ink)]">
                      {userStats.unsyncedEmailCount} account{userStats.unsyncedEmailCount === 1 ? '' : 's'} logged in before today&apos;s update
                    </p>
                    <p className={`text-[11px] mt-0.5 leading-snug ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      Their Google Name &amp; Email will auto-sync the moment they reopen RANKOS. You can see all emails right now in Firebase Authentication.
                    </p>
                  </div>
                  <a
                    href={`https://console.firebase.google.com/project/${APP_CONFIG.FIREBASE_CONFIG.projectId}/authentication/users`}
                    target="_blank"
                    rel="noreferrer"
                    className="rk-btn-secondary px-3.5 py-2 rounded-full text-[11px] font-extrabold text-blue-600 dark:text-sky-400 shrink-0"
                  >
                    Open Firebase Auth ↗
                  </a>
                </div>
              )}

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
                      className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold whitespace-nowrap shrink-0 ${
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
                          <CharacterAvatar avatarId={u.avatarId} size={44} fallbackInitial={u.displayName.charAt(0).toUpperCase()} />
                          {u.isActiveToday && (
                            <span
                              title="Active today"
                              className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900 absolute -bottom-0.5 -right-0.5"
                            />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[11px] font-extrabold opacity-50">#{idx + 1}</span>
                            <p className="text-sm font-extrabold truncate">{u.displayName}</p>
                            <span className="pill-violet text-[10px] font-bold px-2 py-0.5 rounded-full">{u.targetExamName}</span>
                          </div>
                          <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{u.email}</p>
                          <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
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
                          <span className="pill-mint text-[11px] font-extrabold px-2.5 py-0.5 rounded-full tabular-nums">
                            {u.xp.toLocaleString()} XP
                          </span>
                          <span className="pill-butter text-[11px] font-extrabold px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                            <Flame size={10} /> {u.streak}d
                          </span>
                        </div>
                        <p className={`text-[11px] font-bold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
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

      {/* ============================================================
          ADMIN TAB: BROADCAST ANNOUNCEMENT & LIVE DAILY GK MANAGER
          ============================================================ */}
      {adminTab === 'broadcast' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Live Home Broadcast + OneSignal Push Launcher */}
          <div className="lg:col-span-5 space-y-4">
          {/* OneSignal Mobile Push Quick-Launcher */}
          <div className="navy-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-2xl bg-sky-400/20 border border-sky-300/35 flex items-center justify-center text-sky-300 shrink-0">
                  <Bell size={17} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-extrabold text-white truncate">Mobile Push (OneSignal)</h3>
                  <p className="text-[10px] text-sky-300 font-semibold truncate">Connected • Auto Exam Tagging ON</p>
                </div>
              </div>
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0">
                LIVE
              </span>
            </div>
            <p className="text-[11px] text-slate-300 leading-relaxed">
              Send push alerts to phones even when RANKOS is closed. Filter by exam tag: <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">target_exam = aai-je-atc</code> (or <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">ssc-cgl</code>, <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">neet-ug</code>, <code className="bg-white/10 px-1.5 py-0.5 rounded text-sky-200">jee-main</code>).
            </p>
            <a
              href={`https://dashboard.onesignal.com/apps/${APP_CONFIG.ONESIGNAL_APP_ID}/notifications/new`}
              target="_blank"
              rel="noreferrer"
              className="rk-btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-1.5"
            >
              <Bell size={13} />
              <span>Send Push Notification ↗</span>
            </a>
          </div>

          {/* Live Global Announcement Banner */}
          <div className="rk-surface p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-2xl pill-ice flex items-center justify-center shrink-0">
                <Megaphone size={17} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold">Live Home Broadcast</h3>
                <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Shows at the top of every student&apos;s Home screen</p>
              </div>
            </div>

            <textarea
              value={annMessage}
              onChange={(e) => setAnnMessage(e.target.value)}
              rows={3}
              placeholder="e.g., New AAI JE (ATC) Physics Chapter-wise Mocks are LIVE! Check Mocks tab."
              className="rk-input w-full rounded-2xl p-3.5 text-xs font-semibold resize-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  { id: 'blue', label: 'Blue', cls: 'pill-ice' },
                  { id: 'mint', label: 'Green', cls: 'pill-mint' },
                  { id: 'amber', label: 'Alert', cls: 'pill-butter' }
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAnnTone(t.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-extrabold ${annTone === t.id ? `${t.cls} ring-2 ring-blue-500` : 'rk-btn-secondary opacity-70'}`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setAnnActive((v) => !v)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-extrabold ${annActive ? 'pill-mint' : 'rk-btn-secondary'}`}
              >
                {annActive ? 'Banner: ON' : 'Banner: OFF'}
              </button>
            </div>

            <button
              type="button"
              disabled={cloudBusy === 'save-ann'}
              onClick={handleSaveAnnouncement}
              className="rk-btn-primary w-full py-2.5 text-xs flex items-center justify-center gap-1.5 disabled:opacity-50"
            >
              {cloudBusy === 'save-ann' && <Loader2 size={14} className="animate-spin" />}
              <span>Save Broadcast Live</span>
            </button>
          </div>
          </div>

          {/* Live Daily GK & Current Affairs Publisher */}
          <div className="lg:col-span-7 rk-surface p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-2xl pill-butter flex items-center justify-center shrink-0">
                  <Newspaper size={17} />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold">Daily GK &amp; Current Affairs</h3>
                  <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Push fresh daily capsules without editing code</p>
                </div>
              </div>
              <span className="pill-ice text-[11px] font-extrabold px-2.5 py-0.5 rounded-full">
                {(appState.gkCapsules || []).length} Live
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={newGkTag}
                onChange={(e) => setNewGkTag(e.target.value)}
                placeholder="Tag (Polity / Science)"
                className="rk-input rounded-xl px-3 py-2 text-xs font-bold"
              />
              <input
                type="text"
                value={newGkTitle}
                onChange={(e) => setNewGkTitle(e.target.value)}
                placeholder="Capsule Headline..."
                className="rk-input sm:col-span-2 rounded-xl px-3 py-2 text-xs font-bold"
              />
            </div>
            <textarea
              value={newGkSummary}
              onChange={(e) => setNewGkSummary(e.target.value)}
              rows={2}
              placeholder="Crisp 1-2 line exam-oriented summary or trick..."
              className="rk-input w-full rounded-2xl p-3 text-xs resize-none"
            />
            <button
              type="button"
              disabled={cloudBusy === 'save-gk'}
              onClick={handleAddDailyGk}
              className="rk-btn-primary px-5 py-2.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <Plus size={14} />
              <span>Add &amp; Publish GK Capsule</span>
            </button>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1 pt-2 border-t border-slate-200/60 dark:border-slate-700/60">
              {(appState.gkCapsules || []).map((g) => (
                <div key={g.id} className={`p-3 rounded-2xl flex items-start justify-between gap-2 ${isDark ? 'bg-slate-900/50' : 'bg-white/75'}`}>
                  <div className="min-w-0">
                    <span className="pill-butter text-[9px] font-extrabold px-2 py-0.5 rounded-full">{g.tag}</span>
                    <p className="text-xs font-extrabold mt-1">{g.title}</p>
                    <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{g.summary}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDailyGk(g.id)}
                    className="w-7 h-7 rounded-full rk-btn-secondary flex items-center justify-center text-rose-500 shrink-0"
                    title="Remove capsule"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {adminTab === 'upload-tests' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rk-surface p-5 space-y-4">
            {/* 1-JSON 5-Set Chapter Bundle Helper (AAI JE ATC 83-Chapter Registry) */}
            {(() => {
              const atcReg = EXAM_CHAPTER_REGISTRY['aai-je-atc'];
              const subjObj = atcReg.subjects.find((s) => s.name === helperSubj) || atcReg.subjects[0];
              const chObj = subjObj.chapters.find((c) => c.slug === helperChSlug) || subjObj.chapters[0];
              return (
                <div className="p-3.5 rounded-2xl pill-ice space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider">1-JSON 5-Set Chapter Generator (100 Qs)</span>
                    <button
                      type="button"
                      onClick={() => copyTextSafe(chObj.slug).then(() => showToast(`Copied slug: ${chObj.slug}`, 'success'))}
                      className="text-[10px] font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full"
                    >
                      slug: {chObj.slug}
                    </button>
                  </div>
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
                      onClick={() => copyTextSafe(buildChapter5SetPrompt('aai-je-atc', subjObj.name, chObj)).then(() => showToast(`5-Set AI Prompt copied for ${chObj.name}!`, 'success'))}
                      className="rk-btn-primary px-3.5 py-1.5 text-[11px] flex items-center gap-1.5"
                    >
                      <Sparkles size={13} />
                      <span>Copy 5-Set AI Prompt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadedTestFile(null);
                        setTestJsonText(JSON.stringify(SAMPLE_CHAPTER_5SET_BUNDLE, null, 2));
                      }}
                      className="rk-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5"
                    >
                      <FileJson size={13} className="text-blue-600" />
                      <span>Load 5-Set Sample</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLoadedTestFile(null);
                        setTestJsonText(JSON.stringify(SAMPLE_TEST_JSON, null, 2));
                      }}
                      className="rk-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold"
                    >
                      Single Sample
                    </button>
                  </div>
                </div>
              );
            })()}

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
                <span className={`text-[11px] font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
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
                    <p className={`text-[11px] font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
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
                placeholder='Paste RANKOS Test / PYQ JSON object or array of tests [ { ... }, { ... } ]'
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
                    ? `Publish All ${bulkSummary.list.length} Tests to R2 CDN`
                    : 'Publish to R2 CDN'}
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
                        <span key={subj} className="bg-white/70 dark:bg-slate-900/50 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                          {subj} ({cnt})
                        </span>
                      ))}
                    </div>
                    <select
                      value={previewTestIdx}
                      onChange={(e) => setPreviewTestIdx(Number(e.target.value))}
                      className="rk-input w-full rounded-xl px-3 py-1.5 text-[11px] font-bold"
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
                  const previewQs = previewTest.questions.slice(0, 5);
                  const hiddenCount = previewTest.questions.length - previewQs.length;
                  return (
                    <>
                      <div className="p-3 rounded-2xl pill-ice">
                        <p className="text-xs font-extrabold">{previewTest.title}</p>
                        <p className="text-[11px] font-semibold opacity-80">
                          {previewTest.exam_id} • {previewTest.category}{previewTest.pyq_type === 'subject_wise' ? ' (Subject-wise)' : ''} • {previewTest.duration_minutes} mins
                        </p>
                      </div>
                      {previewQs.map((q, idx) => (
                        <div key={q.id} className={`p-3.5 rounded-2xl border space-y-2 ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-white/75 border-white'}`}>
                          <p className="text-xs font-bold">Q{idx + 1}. <RichMathText text={q.question[previewLang]} /></p>
                          <div className="grid grid-cols-2 gap-1.5">
                            {q.options[previewLang].map((o, oi) => (
                              <div key={oi} className={`text-[11px] px-2.5 py-1.5 rounded-xl font-semibold ${oi === q.correct_index ? 'pill-mint' : isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                                {String.fromCharCode(65 + oi)}. <RichMathText text={o} />
                              </div>
                            ))}
                          </div>
                          <div className="pill-mint rounded-xl p-2 text-[11px] font-semibold"><strong>{previewLang === 'hi' ? 'ट्रिक:' : 'Trick:'}</strong> <RichMathText text={getBilingualText(q.solution.short_trick, previewLang)} /></div>
                          <div className="pill-coral rounded-xl p-2 text-[11px] font-semibold"><strong>{previewLang === 'hi' ? 'जाल (Trap):' : 'Trap:'}</strong> <RichMathText text={getBilingualText(q.solution.exam_trap, previewLang)} /></div>
                        </div>
                      ))}
                      {hiddenCount > 0 && (
                        <div className="text-center py-2 text-[11px] font-bold opacity-70">
                          + {hiddenCount} more validated questions in this test
                        </div>
                      )}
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
        const atcReg = EXAM_CHAPTER_REGISTRY['aai-je-atc'];
        const subjObj = atcReg.subjects.find((s) => s.name === helperSubj) || atcReg.subjects[0];
        const chObj = subjObj.chapters.find((c) => c.slug === helperChSlug) || subjObj.chapters[0];
        const noteList = noteValidation.valid && noteValidation.data
          ? (Array.isArray(noteValidation.data) ? noteValidation.data : [noteValidation.data])
          : [];
        return (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 rk-surface p-5 space-y-4">
              <div className="p-3.5 rounded-2xl pill-ice space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider">AAI ATC Chapter Notes Helper (Single or Bulk Array)</span>
                  <span className="text-[10px] font-extrabold bg-white/70 dark:bg-slate-900/60 px-2 py-0.5 rounded-full">{chObj.slug}</span>
                </div>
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
                    onClick={() => copyTextSafe(buildChapterNotePrompt('aai-je-atc', subjObj.name, chObj)).then(() => showToast(`Chapter Note AI Prompt copied for ${chObj.name}!`, 'success'))}
                    className="rk-btn-primary px-3.5 py-1.5 text-[11px] flex items-center gap-1.5"
                  >
                    <Sparkles size={13} /><span>Copy Chapter Note Prompt</span>
                  </button>
                  <button type="button" onClick={() => setNoteJsonText(JSON.stringify(SAMPLE_NOTE_JSON, null, 2))} className="rk-btn-secondary px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5">
                    <FileJson size={13} className="text-blue-600" /><span>Load Sample</span>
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
                    <p className="text-[11px] font-semibold opacity-80">{noteList[0].exam_id} • {noteList[0].subject} • {noteList[0].estimated_read_mins} min read</p>
                  </div>
                  {noteList[0].sections.map((s, idx) => (
                    <div key={idx} className="space-y-2 p-3 rounded-2xl bg-white/60 dark:bg-slate-900/50 border border-white/60 dark:border-slate-700">
                      <p className="text-xs font-extrabold">{s.heading}</p>
                      <p className="text-[11px]"><RichMathText text={s.core_concept} /></p>
                      <div className="pill-mint rounded-xl p-2 text-[11px] font-semibold"><RichMathText text={s.short_trick} /></div>
                      <div className="pill-coral rounded-xl p-2 text-[11px] font-semibold"><RichMathText text={s.exam_trap} /></div>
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

      {adminTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">Question Reports</h2>
              <p className="text-xs text-[var(--rk-muted)]">Review learner flags from the Firestore question_reports queue.</p>
            </div>
            <button type="button" onClick={loadQuestionReports} disabled={questionReportsStatus === 'loading'} className="rk-btn-secondary px-3 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 disabled:opacity-50">
              <RefreshCw size={13} className={questionReportsStatus === 'loading' ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>
          {questionReportsError && <div className="rk-surface p-4 text-xs text-rose-600">{questionReportsError}</div>}
          {questionReports.length === 0 ? (
            <div className="rk-surface p-8 text-center text-sm font-semibold text-[var(--rk-muted)]">{questionReportsStatus === 'loading' ? 'Loading reports…' : 'No question reports yet.'}</div>
          ) : (
            <div className="space-y-3">
              {questionReports.map((report) => (
                <article key={report.id} className="rk-surface p-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="pill-butter text-[10px] font-extrabold px-2 py-1 rounded-full">{report.issueType || 'content'}</span>
                      <span className="text-xs font-mono-num font-bold">{report.testId} · {report.questionId}</span>
                    </div>
                    <span className="text-[10px] text-[var(--rk-muted)]">{toTimestampMs(report.createdAt) ? new Date(toTimestampMs(report.createdAt)).toLocaleString('en-IN') : 'Recently reported'}</span>
                  </div>
                  <p className="text-sm leading-relaxed">{report.message || 'No learner note provided.'}</p>
                  <p className="text-[10px] text-[var(--rk-muted)]">Reporter: {report.uid || 'Anonymous session'}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {adminTab === 'manage' && (
        <div className="space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="text" value={manageQuery} onChange={(e) => setManageQuery(e.target.value)} placeholder="Search live tests, PYQs, or short notes..." className="rk-input w-full rounded-full pl-11 pr-4 py-2.5 text-sm" />
          </div>
          <div className="space-y-3">
            {appState.tests.filter((t) => !manageQuery.trim() || t.title.toLowerCase().includes(manageQuery.toLowerCase()) || t.exam_id.includes(manageQuery.toLowerCase())).map((t) => (
              <div key={t.id} className="rk-surface p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="pill-ice text-[10px] font-bold px-2 py-0.5 rounded-full">{t.exam_id}</span>
                    <span className="pill-butter text-[10px] font-bold px-2 py-0.5 rounded-full">{t.category}</span>
                    <span className="text-xs font-semibold opacity-70">{getTestQuestionCount(t)} Qs</span>
                  </div>
                  <h4 className="text-sm font-extrabold">{t.title}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      let ready = t;
                      if (!Array.isArray(t.questions) || t.questions.length === 0) {
                        showToast('Loading questions for editor...', 'info');
                        const qs = await dbService.fetchTestQuestions(t.id);
                        if (!qs || qs.length === 0) {
                          showToast('Could not load questions from Firestore', 'error');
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
                        const qs = await dbService.fetchTestQuestions(t.id);
                        if (qs && qs.length > 0) ready = { ...t, questions: qs, questionCount: qs.length };
                      }
                      downloadJsonFile(`${ready.id}.json`, ready);
                    }}
                    className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center"
                    title="Export JSON"
                  >
                    <Download size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDialog({
                      title: 'Delete Test?',
                      message: `Delete "${t.title}" permanently?`,
                      confirmLabel: 'Delete',
                      danger: true,
                      onConfirm: async () => {
                        setCloudBusy(`del-${t.id}`);
                        try {
                          if (cloudStatus === 'live') await dbService.deleteTest(t.id);
                          setAppState((prev) => ({ ...prev, tests: prev.tests.filter((x) => x.id !== t.id) }));
                          setConfirmDialog(null);
                          showToast('Test deleted from Cloud', 'info');
                        } catch (err) {
                          showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
                        } finally {
                          setCloudBusy(null);
                        }
                      }
                    })}
                    className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center text-rose-500"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
            {appState.notes.filter((n) => !manageQuery.trim() || n.chapter.toLowerCase().includes(manageQuery.toLowerCase()) || n.exam_id.includes(manageQuery.toLowerCase())).map((n) => (
              <div key={n.id} className="rk-surface p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="pill-ice text-[10px] font-bold px-2 py-0.5 rounded-full">{n.exam_id}</span>
                    <span className="pill-mint text-[10px] font-bold px-2 py-0.5 rounded-full">Short Note</span>
                    <span className="text-xs font-semibold opacity-70">{n.sections.length} sections</span>
                  </div>
                  <h4 className="text-sm font-extrabold">{n.chapter}</h4>
                </div>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setEditingItem({ type: 'note', data: JSON.parse(JSON.stringify(n)), qIndex: 0 })} className="rk-btn-secondary px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1"><Edit3 size={13} /><span>Quick Edit</span></button>
                  <button type="button" onClick={() => downloadJsonFile(`${n.id}.json`, n)} className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center" title="Export JSON"><Download size={13} /></button>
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
                          showToast('Short Note deleted from Cloud', 'info');
                        } catch (err) {
                          showToast(`Delete failed: ${err?.message || 'Error'}`, 'error');
                        } finally {
                          setCloudBusy(null);
                        }
                      }
                    })}
                    className="rk-btn-secondary w-8 h-8 rounded-full flex items-center justify-center text-rose-500"
                    title="Delete"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {adminTab === 'exams' && (
        <div className="space-y-5">
          <div className="rk-surface p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-extrabold">Cloud Starter Seed Sync</h3>
                <span className="pill-mint text-[10px] font-extrabold px-2 py-0.5 rounded-full">6 Live Exams</span>
              </div>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Push SSC CGL, SBI PO, RRB NTPC, AAI JE ATC, NEET UG &amp; JEE Main starter PYQs, Short Notes, and 28-exam statuses into Firestore in one tap.
              </p>
            </div>
            <button
              type="button"
              disabled={cloudBusy === 'seed-cloud' || cloudStatus !== 'live'}
              onClick={handleUploadStarterSeedToCloud}
              className="rk-btn-primary px-4 py-2.5 text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              {cloudBusy === 'seed-cloud' ? <Loader2 size={14} className="animate-spin" /> : <Database size={14} />}
              <span>{cloudBusy === 'seed-cloud' ? 'Uploading Seed Packs...' : 'Upload Starter Seed Data to Cloud'}</span>
            </button>
          </div>

          <div className="rk-surface p-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold">Full Platform Backup</h3>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Export or restore all {appState.exams.length} exams, tests, PYQs, short notes, and student votes.</p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  downloadJsonFile(`rankos-backup-${new Date().toISOString().slice(0, 10)}.json`, {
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

          <div className="navy-card p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-sky-300 uppercase tracking-wider">Most Requested Exams (Coming Soon)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[...appState.exams].filter((e) => e.status === 'COMING_SOON').sort((a, b) => b.votes - a.votes).slice(0, 6).map((ex, i) => (
                <div key={ex.id} className="bg-white/5 border border-white/10 rounded-2xl p-3 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-white">#{i + 1} {ex.name}</p>
                    <p className="text-[11px] text-slate-400">{ex.category}</p>
                  </div>
                  <span className="text-sm font-extrabold text-sky-300 tabular-nums">{ex.votes}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rk-surface p-5 space-y-3">
            <h3 className="text-base font-extrabold">{appState.exams.length}-Exam Rollout Control</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {appState.exams.map((ex) => (
                <div key={ex.id} className={`p-3.5 rounded-2xl flex items-center justify-between gap-2 border ${isDark ? 'bg-slate-900/40 border-slate-700/60' : 'bg-white/70 border-white'}`}>
                  <div>
                    <p className="text-sm font-extrabold">{ex.name}</p>
                    <p className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{ex.category} • {ex.votes} votes</p>
                  </div>
                  <div className="flex items-center gap-1">
                    {['LIVE', 'BETA', 'COMING_SOON'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          setCloudBusy(`exam-${ex.id}`);
                          try {
                            if (cloudStatus === 'live') await dbService.saveExamStatus(ex.id, st);
                            setAppState((prev) => ({ ...prev, exams: prev.exams.map((x) => (x.id === ex.id ? { ...x, status: st } : x)) }));
                            showToast(`${ex.name} set to ${st}`, 'success');
                          } catch (err) {
                            showToast(`Status sync failed: ${err?.message || 'Error'}`, 'error');
                          } finally {
                            setCloudBusy(null);
                          }
                        }}
                        className={`px-2 py-1 rounded-full text-[10px] font-extrabold transition-[transform,opacity,background-color,border-color,color,box-shadow] ${
                          ex.status === st ? (st === 'LIVE' ? 'pill-mint' : st === 'BETA' ? 'pill-butter' : 'bg-slate-700 text-white') : 'opacity-45 hover:opacity-80'
                        }`}
                      >
                        {st === 'COMING_SOON' ? 'SOON' : st}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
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
                if (cloudStatus === 'live') await dbService.saveTest(editingItem.data);
                setAppState((prev) => ({ ...prev, tests: prev.tests.map((t) => (t.id === editingItem.data.id ? editingItem.data : t)) }));
              } else {
                if (cloudStatus === 'live') await dbService.saveNote(editingItem.data);
                setAppState((prev) => ({ ...prev, notes: prev.notes.map((n) => (n.id === editingItem.data.id ? editingItem.data : n)) }));
              }
              setEditingItem(null);
              showToast(cloudStatus === 'live' ? 'Changes saved to Firestore!' : 'Changes saved locally!', 'success');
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
            <button type="button" onClick={() => setEditingItem(null)} className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3">
            {data.questions.map((item, idx) => (
              <button key={item.id} type="button" onClick={() => setEditingItem({ ...editingItem, qIndex: idx })} className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${idx === qIndex ? 'rk-btn-primary' : 'rk-btn-secondary'}`}>Q{idx + 1}</button>
            ))}
          </div>
          <div className="overflow-y-auto space-y-3 pr-1 flex-1">
            <div>
              <label htmlFor="quick-question-en" className="text-[11px] font-bold uppercase opacity-75">Question (English)</label>
              <textarea id="quick-question-en" value={q.question.en} onChange={(e) => updateQ((x) => { x.question.en = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
            </div>
            <div>
              <label htmlFor="quick-question-hi" className="text-[11px] font-bold uppercase opacity-75">Question (Hindi)</label>
              <textarea id="quick-question-hi" value={q.question.hi} onChange={(e) => updateQ((x) => { x.question.hi = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.en.map((opt, oi) => (
                <div key={oi}>
                  <label htmlFor={`quick-option-${oi}`} className="text-[11px] font-bold opacity-75">Option {String.fromCharCode(65 + oi)} (EN)</label>
                  <input id={`quick-option-${oi}`} type="text" value={opt} onChange={(e) => updateQ((x) => { x.options.en[oi] = e.target.value; })} className="rk-input w-full rounded-xl px-3 py-2 text-xs mt-1" />
                </div>
              ))}
            </div>
            <div>
              <label htmlFor="quick-correct-option" className="text-[11px] font-bold uppercase opacity-75">Correct Option</label>
              <select id="quick-correct-option" value={q.correct_index} onChange={(e) => updateQ((x) => { x.correct_index = Number(e.target.value); })} className="rk-input rounded-full px-3.5 py-2 text-xs font-bold ml-3">
                {[0, 1, 2, 3].map((i) => <option key={i} value={i}>Option {String.fromCharCode(65 + i)}</option>)}
              </select>
            </div>
            {(['short_trick', 'detailed', 'exam_trap']).map((solKey) => {
              const labelMap = { short_trick: '10-Second Short Trick', detailed: 'Detailed Solution', exam_trap: 'Common Exam Trap' };
              const val = q.solution[solKey];
              if (val && typeof val === 'object') {
                return (
                  <div key={solKey} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label htmlFor={`quick-solution-${solKey}-en`} className="text-[11px] font-bold uppercase opacity-75">{labelMap[solKey]} (EN)</label>
                      <textarea id={`quick-solution-${solKey}-en`} value={val.en || ''} onChange={(e) => updateQ((x) => { x.solution[solKey].en = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
                    </div>
                    <div>
                      <label htmlFor={`quick-solution-${solKey}-hi`} className="text-[11px] font-bold uppercase opacity-75">{labelMap[solKey]} (HI)</label>
                      <textarea id={`quick-solution-${solKey}-hi`} value={val.hi || ''} onChange={(e) => updateQ((x) => { x.solution[solKey].hi = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
                    </div>
                  </div>
                );
              }
              return (
                <div key={solKey}>
                  <label htmlFor={`quick-solution-${solKey}`} className="text-[11px] font-bold uppercase opacity-75">{labelMap[solKey]}</label>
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
          <button type="button" onClick={() => setEditingItem(null)} className="w-8 h-8 rounded-full rk-btn-secondary flex items-center justify-center"><X size={15} /></button>
        </div>
        <div className="flex items-center gap-1.5 pb-2 mb-3 overflow-x-auto">
          {data.sections.map((_, idx) => (
            <button key={idx} type="button" onClick={() => setEditingItem({ ...editingItem, qIndex: idx })} className={`px-3 py-1 rounded-full text-xs font-bold shrink-0 ${idx === qIndex ? 'rk-btn-primary' : 'rk-btn-secondary'}`}>Section {idx + 1}</button>
          ))}
        </div>
        <div className="overflow-y-auto space-y-3 pr-1 flex-1">
          <div>
            <label htmlFor="quick-section-heading" className="text-[11px] font-bold uppercase opacity-75">Heading</label>
            <input id="quick-section-heading" type="text" value={sec.heading} onChange={(e) => updateSec((x) => { x.heading = e.target.value; })} className="rk-input w-full rounded-xl px-3 py-2 text-xs mt-1" />
          </div>
          <div>
            <label htmlFor="quick-section-concept" className="text-[11px] font-bold uppercase opacity-75">Core Concept</label>
            <textarea id="quick-section-concept" value={sec.core_concept} onChange={(e) => updateSec((x) => { x.core_concept = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
          </div>
          <div>
            <label htmlFor="quick-section-short-trick" className="text-[11px] font-bold uppercase opacity-75">10-Second Short Trick</label>
            <textarea id="quick-section-short-trick" value={sec.short_trick} onChange={(e) => updateSec((x) => { x.short_trick = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
          </div>
          <div>
            <label htmlFor="quick-section-exam-trap" className="text-[11px] font-bold uppercase opacity-75">Common Exam Trap</label>
            <textarea id="quick-section-exam-trap" value={sec.exam_trap} onChange={(e) => updateSec((x) => { x.exam_trap = e.target.value; })} rows={2} className="rk-input w-full rounded-2xl p-3 text-xs mt-1" />
          </div>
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
