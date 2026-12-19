/* ============================================================================
   store.js — Estado único, utilidades locales, persistencia y respaldos
   Única capa que toca localStorage. Lista para migrarse a SQLite o nube.
   ============================================================================ */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'finanzas_personal_v1';
  const SCHEMA_VERSION = 1;

  /* -------------------- Utilidades de fecha local (sin desfase UTC) -------------------- */
  const MONTH_NAMES = [
    'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
    'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
  ];
  const MONTH_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  const DateUtils = {
    todayISO() {
      const d = new Date();
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    },

    currentMonth() {
      return this.todayISO().slice(0, 7);
    },

    nowLocalISO() {
      const d = new Date();
      const tzMin = -d.getTimezoneOffset();
      const sign = tzMin >= 0 ? '+' : '-';
      const abs = Math.abs(tzMin);
      return (
        d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
        'T' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()) +
        sign + pad2(Math.floor(abs / 60)) + ':' + pad2(abs % 60)
      );
    },

    isValidISO(str) {
      return typeof str === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(str);
    },

    isValidMonth(str) {
      return typeof str === 'string' && /^\d{4}-\d{2}$/.test(str);
    },

    /* Construye fecha al mediodía local (12:00:00) para evitar desfases DST (-03:00) */
    parseLocalDate(str) {
      if (!this.isValidISO(str)) return new Date(new Date().setHours(12, 0, 0, 0));
      const parts = str.split('-').map(Number);
      return new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
    },

    formatISODate(date) {
      return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
    },

    daysInMonth(monthStr) {
      const parts = monthStr.split('-').map(Number);
      return new Date(parts[0], parts[1], 0, 12, 0, 0).getDate();
    },

    clampDate(year, month1Based, day) {
      const maxDay = new Date(year, month1Based, 0, 12, 0, 0).getDate();
      const clamped = Math.max(1, Math.min(maxDay, Math.floor(Number(day) || 1)));
      return year + '-' + pad2(month1Based) + '-' + pad2(clamped);
    },

    shiftMonth(monthStr, delta) {
      const parts = monthStr.split('-').map(Number);
      const d = new Date(parts[0], parts[1] - 1 + delta, 1, 12, 0, 0);
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1);
    },

    addDays(iso, delta) {
      const d = this.parseLocalDate(iso);
      d.setDate(d.getDate() + delta);
      return this.formatISODate(d);
    },

    diffDays(isoA, isoB) {
      const a = this.parseLocalDate(isoA);
      const b = this.parseLocalDate(isoB);
      return Math.round((a.getTime() - b.getTime()) / 86400000);
    },

    formatMonthLabel(monthStr) {
      if (!this.isValidMonth(monthStr)) return monthStr || '';
      const parts = monthStr.split('-').map(Number);
      const name = MONTH_NAMES[parts[1] - 1] || '';
      return name.charAt(0).toUpperCase() + name.slice(1) + ' ' + parts[0];
    },

    formatDayHeader(iso, todayIso) {
      const ref = todayIso || this.todayISO();
      if (iso === ref) return 'Hoy';
      if (iso === this.addDays(ref, -1)) return 'Ayer';
      if (iso === this.addDays(ref, 1)) return 'Mañana';
      const d = this.parseLocalDate(iso);
      const dayName = DAY_NAMES[d.getDay()];
      return dayName + ' ' + d.getDate() + ' ' + MONTH_SHORT[d.getMonth()] +
        (iso.slice(0, 4) !== ref.slice(0, 4) ? ' ' + d.getFullYear() : '');
    },

    formatShortDate(iso) {
      if (!this.isValidISO(iso)) return '';
      const d = this.parseLocalDate(iso);
      return d.getDate() + ' ' + MONTH_SHORT[d.getMonth()];
    },

    formatTimestamp(ts) {
      if (!ts) return 'Nunca';
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return 'Fecha inválida';
      return d.getDate() + ' ' + MONTH_SHORT[d.getMonth()] + ' ' + d.getFullYear() +
        ', ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    },

    daysSinceTimestamp(ts) {
      if (!ts) return Infinity;
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return Infinity;
      return Math.floor((Date.now() - d.getTime()) / 86400000);
    }
  };

  /* -------------------- Utilidades generales y saneamiento -------------------- */
  const clpFormatter = new Intl.NumberFormat('es-CL', {
    maximumFractionDigits: 0
  });

  const Utils = {
    uid(prefix) {
      const p = prefix ? prefix + '_' : '';
      if (global.crypto && typeof global.crypto.randomUUID === 'function') {
        return p + global.crypto.randomUUID().slice(0, 12);
      }
      return p + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
    },

    sanitizeInt(val, fallback = 0, allowNegative = false) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        const rounded = Math.round(val);
        return allowNegative ? rounded : Math.max(0, rounded);
      }
      if (typeof val !== 'string') return fallback;
      const cleaned = val.trim();
      if (!cleaned) return fallback;
      const isNeg = allowNegative && cleaned.startsWith('-');
      const digits = cleaned.replace(/[^\d]/g, '');
      if (!digits) return fallback;
      const num = parseInt(digits, 10);
      if (!Number.isFinite(num)) return fallback;
      return isNeg ? -num : num;
    },

    formatCLP(amount, hide = false) {
      if (hide) return '$ ••••';
      const n = Math.round(Number(amount) || 0);
      if (n < 0) return '-$' + clpFormatter.format(Math.abs(n));
      return '$' + clpFormatter.format(n);
    },

    formatSignedCLP(amount, hide = false) {
      if (hide) return '$ ••••';
      const n = Math.round(Number(amount) || 0);
      if (n > 0) return '+$' + clpFormatter.format(n);
      if (n < 0) return '-$' + clpFormatter.format(Math.abs(n));
      return '$0';
    },

    escapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    csvCell(value) {
      let s = String(value == null ? '' : value);
      if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
      return '"' + s.replace(/"/g, '""') + '"';
    },

    clamp(n, min, max) {
      return Math.max(min, Math.min(max, n));
    }
  };

  /* -------------------- Catálogos visuales compartidos -------------------- */
  const COLOR_CATALOG = [
    '#0ea5e9', '#6366f1', '#10b981', '#22c55e', '#f59e0b',
    '#f97316', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6',
    '#64748b', '#06b6d4'
  ];

  const ICON_CATALOG = [
    'cart', 'utensils', 'car', 'home', 'heart', 'tv',
    'smile', 'bag', 'briefcase', 'zap', 'gift', 'piggy',
    'wallet', 'bank', 'trending', 'shield', 'phone', 'tag'
  ];

  function createDefaultAccounts(ts) {
    return [
      { id: 'acc_cash', name: 'Efectivo', type: 'cash', initialBalance: 0, currency: 'CLP', color: '#10b981', icon: 'wallet', archived: false, updatedAt: ts, deletedAt: null },
      { id: 'acc_debit', name: 'Débito', type: 'debit', initialBalance: 0, currency: 'CLP', color: '#0ea5e9', icon: 'bank', archived: false, updatedAt: ts, deletedAt: null }
    ];
  }

  function createDefaultCategories(ts) {
    const exp = [
      ['cat_market', 'Super / Feria', 'cart', '#22c55e'],
      ['cat_food', 'Comida', 'utensils', '#f97316'],
      ['cat_transport', 'Transporte', 'car', '#0ea5e9'],
      ['cat_home', 'Cuentas / Hogar', 'home', '#6366f1'],
      ['cat_health', 'Salud', 'heart', '#ef4444'],
      ['cat_subs', 'Suscripciones', 'tv', '#8b5cf6'],
      ['cat_leisure', 'Ocio', 'smile', '#ec4899'],
      ['cat_shopping', 'Compras', 'bag', '#f59e0b'],
      ['cat_other_exp', 'Otros gastos', 'tag', '#64748b']
    ];
    const inc = [
      ['cat_salary', 'Sueldo / Ingreso', 'briefcase', '#10b981'],
      ['cat_extra', 'Trabajo extra', 'zap', '#14b8a6'],
      ['cat_refund', 'Reembolso', 'gift', '#06b6d4'],
      ['cat_other_inc', 'Otros ingresos', 'trending', '#6366f1']
    ];
    const list = [];
    exp.forEach(([id, name, icon, color]) => {
      list.push({ id, name, type: 'expense', icon, color, archived: false, updatedAt: ts, deletedAt: null });
    });
    inc.forEach(([id, name, icon, color]) => {
      list.push({ id, name, type: 'income', icon, color, archived: false, updatedAt: ts, deletedAt: null });
    });
    return list;
  }

  function createEmptyState() {
    const ts = DateUtils.nowLocalISO();
    return {
      meta: {
        schemaVersion: SCHEMA_VERSION,
        baseCurrency: 'CLP',
        lastBackupAt: null,
        hideBalances: false,
        theme: 'dark',
        recurringNoticeDays: 3,
        lastAccountId: 'acc_debit'
      },
      accounts: createDefaultAccounts(ts),
      categories: createDefaultCategories(ts),
      transactions: [],
      budgets: [],
      recurring: [],
      goals: [],
      goalMoves: []
    };
  }

  /* -------------------- Saneamiento y migración de esquema -------------------- */
  function normalizeAccount(a, ts) {
    if (!a || typeof a !== 'object') return null;
    const type = ['cash', 'debit', 'savings'].includes(a.type) ? a.type : 'debit';
    return {
      id: typeof a.id === 'string' && a.id ? a.id : Utils.uid('acc'),
      name: String(a.name || 'Cuenta').trim().slice(0, 40) || 'Cuenta',
      type,
      initialBalance: Utils.sanitizeInt(a.initialBalance, 0, true),
      currency: 'CLP',
      color: typeof a.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(a.color) ? a.color : '#0ea5e9',
      icon: ICON_CATALOG.includes(a.icon) ? a.icon : (type === 'cash' ? 'wallet' : type === 'savings' ? 'piggy' : 'bank'),
      archived: Boolean(a.archived),
      updatedAt: a.updatedAt || ts,
      deletedAt: a.deletedAt || null
    };
  }

  function normalizeCategory(c, ts) {
    if (!c || typeof c !== 'object') return null;
    const type = c.type === 'income' ? 'income' : 'expense';
    return {
      id: typeof c.id === 'string' && c.id ? c.id : Utils.uid('cat'),
      name: String(c.name || 'Categoría').trim().slice(0, 40) || 'Categoría',
      type,
      icon: ICON_CATALOG.includes(c.icon) ? c.icon : 'tag',
      color: typeof c.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.color) ? c.color : '#64748b',
      archived: Boolean(c.archived),
      updatedAt: c.updatedAt || ts,
      deletedAt: c.deletedAt || null
    };
  }

  function normalizeTx(t, ts) {
    if (!t || typeof t !== 'object') return null;
    const type = ['expense', 'income', 'transfer'].includes(t.type) ? t.type : 'expense';
    return {
      id: typeof t.id === 'string' && t.id ? t.id : Utils.uid('tx'),
      type,
      amount: Utils.sanitizeInt(t.amount, 0, false),
      date: DateUtils.isValidISO(t.date) ? t.date : DateUtils.todayISO(),
      accountId: typeof t.accountId === 'string' ? t.accountId : '',
      toAccountId: type === 'transfer' && typeof t.toAccountId === 'string' ? t.toAccountId : null,
      categoryId: type === 'transfer' ? null : (typeof t.categoryId === 'string' ? t.categoryId : null),
      note: String(t.note || '').trim().slice(0, 140),
      recurringId: typeof t.recurringId === 'string' ? t.recurringId : null,
      recurringPeriod: typeof t.recurringPeriod === 'string' ? t.recurringPeriod : null,
      isAdjustment: Boolean(t.isAdjustment),
      updatedAt: t.updatedAt || ts,
      deletedAt: t.deletedAt || null
    };
  }

  function normalizeBudget(b, ts) {
    if (!b || typeof b !== 'object') return null;
    return {
      id: typeof b.id === 'string' && b.id ? b.id : Utils.uid('bud'),
      categoryId: typeof b.categoryId === 'string' ? b.categoryId : '',
      month: DateUtils.isValidMonth(b.month) ? b.month : null,
      limit: Utils.sanitizeInt(b.limit, 0, false),
      alertPct: Utils.clamp(Utils.sanitizeInt(b.alertPct, 80, false), 10, 100),
      updatedAt: b.updatedAt || ts,
      deletedAt: b.deletedAt || null
    };
  }

  function normalizeRecurring(r, ts) {
    if (!r || typeof r !== 'object') return null;
    const freq = ['monthly', 'biweekly', 'weekly', 'yearly'].includes(r.frequency) ? r.frequency : 'monthly';
    return {
      id: typeof r.id === 'string' && r.id ? r.id : Utils.uid('rec'),
      name: String(r.name || 'Gasto fijo').trim().slice(0, 60) || 'Gasto fijo',
      type: r.type === 'income' ? 'income' : 'expense',
      amount: Utils.sanitizeInt(r.amount, 0, false),
      frequency: freq,
      dueDay: Utils.clamp(Utils.sanitizeInt(r.dueDay, 1, false), 1, 31),
      startDate: DateUtils.isValidISO(r.startDate) ? r.startDate : DateUtils.todayISO(),
      accountId: typeof r.accountId === 'string' ? r.accountId : '',
      categoryId: typeof r.categoryId === 'string' ? r.categoryId : null,
      skippedPeriods: Array.isArray(r.skippedPeriods) ? Array.from(new Set(r.skippedPeriods.filter(Boolean).map(String))) : [],
      active: r.active !== false,
      updatedAt: r.updatedAt || ts,
      deletedAt: r.deletedAt || null
    };
  }

  function normalizeGoal(g, ts) {
    if (!g || typeof g !== 'object') return null;
    const mode = g.mode === 'linked' && g.linkedAccountId ? 'linked' : 'virtual';
    return {
      id: typeof g.id === 'string' && g.id ? g.id : Utils.uid('goal'),
      name: String(g.name || 'Meta').trim().slice(0, 50) || 'Meta',
      targetAmount: Utils.sanitizeInt(g.targetAmount, 0, false),
      targetDate: DateUtils.isValidISO(g.targetDate) ? g.targetDate : null,
      mode,
      linkedAccountId: mode === 'linked' ? String(g.linkedAccountId) : null,
      icon: ICON_CATALOG.includes(g.icon) ? g.icon : 'piggy',
      color: typeof g.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(g.color) ? g.color : '#6366f1',
      archived: Boolean(g.archived),
      updatedAt: g.updatedAt || ts,
      deletedAt: g.deletedAt || null
    };
  }

  function normalizeGoalMove(m, ts) {
    if (!m || typeof m !== 'object') return null;
    return {
      id: typeof m.id === 'string' && m.id ? m.id : Utils.uid('gm'),
      goalId: typeof m.goalId === 'string' ? m.goalId : '',
      type: m.type === 'withdraw' ? 'withdraw' : 'deposit',
      amount: Utils.sanitizeInt(m.amount, 0, false),
      date: DateUtils.isValidISO(m.date) ? m.date : DateUtils.todayISO(),
      note: String(m.note || '').trim().slice(0, 100),
      updatedAt: m.updatedAt || ts,
      deletedAt: m.deletedAt || null
    };
  }

  function migrateState(raw) {
    const ts = DateUtils.nowLocalISO();
    if (!raw || typeof raw !== 'object') return createEmptyState();

    const meta = raw.meta && typeof raw.meta === 'object' ? raw.meta : {};
    const accounts = Array.isArray(raw.accounts)
      ? raw.accounts.map((a) => normalizeAccount(a, ts)).filter(Boolean)
      : createDefaultAccounts(ts);
    const categories = Array.isArray(raw.categories)
      ? raw.categories.map((c) => normalizeCategory(c, ts)).filter(Boolean)
      : createDefaultCategories(ts);

    const state = {
      meta: {
        schemaVersion: SCHEMA_VERSION,
        baseCurrency: 'CLP',
        lastBackupAt: typeof meta.lastBackupAt === 'string' ? meta.lastBackupAt : null,
        hideBalances: Boolean(meta.hideBalances),
        theme: meta.theme === 'light' ? 'light' : 'dark',
        recurringNoticeDays: Utils.clamp(Utils.sanitizeInt(meta.recurringNoticeDays, 3, false), 0, 15),
        lastAccountId: typeof meta.lastAccountId === 'string' ? meta.lastAccountId : (accounts[0] ? accounts[0].id : '')
      },
      accounts: accounts.length ? accounts : createDefaultAccounts(ts),
      categories: categories.length ? categories : createDefaultCategories(ts),
      transactions: Array.isArray(raw.transactions) ? raw.transactions.map((t) => normalizeTx(t, ts)).filter(Boolean) : [],
      budgets: Array.isArray(raw.budgets) ? raw.budgets.map((b) => normalizeBudget(b, ts)).filter(Boolean) : [],
      recurring: Array.isArray(raw.recurring) ? raw.recurring.map((r) => normalizeRecurring(r, ts)).filter(Boolean) : [],
      goals: Array.isArray(raw.goals) ? raw.goals.map((g) => normalizeGoal(g, ts)).filter(Boolean) : [],
      goalMoves: Array.isArray(raw.goalMoves) ? raw.goalMoves.map((m) => normalizeGoalMove(m, ts)).filter(Boolean) : []
    };
    return state;
  }

  /* -------------------- Merge multiplataforma por id + updatedAt -------------------- */
  function mergeCollections(localArr, incomingArr) {
    const map = new Map();
    localArr.forEach((item) => map.set(item.id, item));
    incomingArr.forEach((item) => {
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, item);
      } else {
        const tLocal = new Date(existing.updatedAt || 0).getTime() || 0;
        const tInc = new Date(item.updatedAt || 0).getTime() || 0;
        if (tInc >= tLocal) map.set(item.id, item);
      }
    });
    return Array.from(map.values());
  }

  /* -------------------- Almacenamiento centralizado -------------------- */
  let state = createEmptyState();
  let storageWarning = null;

  function load() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        state = migrateState(JSON.parse(raw));
      } else {
        state = createEmptyState();
        save();
      }
      storageWarning = null;
    } catch (err) {
      state = createEmptyState();
      storageWarning = 'No se pudo leer el almacenamiento local. Los cambios podrían no guardarse.';
    }
    return state;
  }

  function save() {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      storageWarning = null;
      return true;
    } catch (err) {
      storageWarning = 'Almacenamiento local lleno o bloqueado. Exporta un respaldo JSON.';
      return false;
    }
  }

  function getState() {
    return state;
  }

  function getStorageWarning() {
    return storageWarning;
  }

  function touchMeta(patch) {
    Object.assign(state.meta, patch);
    save();
  }

  /* Helpers de CRUD con updatedAt + soft-delete */
  function upsertItem(collection, data, normalizeFn, prefix) {
    const ts = DateUtils.nowLocalISO();
    const list = state[collection];
    const id = data.id || Utils.uid(prefix);
    const idx = list.findIndex((x) => x.id === id);
    const merged = normalizeFn(Object.assign({}, idx >= 0 ? list[idx] : {}, data, { id, updatedAt: ts }), ts);
    if (!merged) return null;
    if (idx >= 0) {
      list[idx] = merged;
    } else {
      list.push(merged);
    }
    save();
    return merged;
  }

  function softDeleteItem(collection, id) {
    const list = state[collection];
    const item = list.find((x) => x.id === id);
    if (!item) return null;
    const prevDeleted = item.deletedAt;
    item.deletedAt = DateUtils.nowLocalISO();
    item.updatedAt = item.deletedAt;
    save();
    return { item, prevDeleted };
  }

  function restoreItem(collection, id) {
    const list = state[collection];
    const item = list.find((x) => x.id === id);
    if (!item) return null;
    item.deletedAt = null;
    item.updatedAt = DateUtils.nowLocalISO();
    save();
    return item;
  }

  function setRecurringSkipped(id, periodKey, skipped) {
    const rec = state.recurring.find((r) => r.id === id && !r.deletedAt);
    if (!rec) return false;
    const set = new Set(rec.skippedPeriods || []);
    if (skipped) set.add(periodKey);
    else set.delete(periodKey);
    rec.skippedPeriods = Array.from(set);
    rec.updatedAt = DateUtils.nowLocalISO();
    save();
    return true;
  }

  function updateRecurringAmount(id, newAmount) {
    const rec = state.recurring.find((r) => r.id === id && !r.deletedAt);
    if (!rec) return false;
    rec.amount = Utils.sanitizeInt(newAmount, rec.amount, false);
    rec.updatedAt = DateUtils.nowLocalISO();
    save();
    return true;
  }

  /* -------------------- Respaldo JSON / CSV -------------------- */
  function exportJSON() {
    state.meta.lastBackupAt = DateUtils.nowLocalISO();
    save();
    return JSON.stringify(state, null, 2);
  }

  function previewImportJSON(text) {
    try {
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.accounts) || !Array.isArray(parsed.transactions)) {
        return { ok: false, error: 'El archivo no tiene el formato válido de Finanzas.' };
      }
      const migrated = migrateState(parsed);
      return {
        ok: true,
        state: migrated,
        counts: {
          accounts: migrated.accounts.filter((x) => !x.deletedAt).length,
          categories: migrated.categories.filter((x) => !x.deletedAt).length,
          transactions: migrated.transactions.filter((x) => !x.deletedAt).length,
          budgets: migrated.budgets.filter((x) => !x.deletedAt).length,
          recurring: migrated.recurring.filter((x) => !x.deletedAt).length,
          goals: migrated.goals.filter((x) => !x.deletedAt).length
        }
      };
    } catch (err) {
      return { ok: false, error: 'No se pudo leer el archivo JSON (formato dañado).' };
    }
  }

  function applyImport(migratedState, mode) {
    if (mode === 'merge') {
      state.accounts = mergeCollections(state.accounts, migratedState.accounts);
      state.categories = mergeCollections(state.categories, migratedState.categories);
      state.transactions = mergeCollections(state.transactions, migratedState.transactions);
      state.budgets = mergeCollections(state.budgets, migratedState.budgets);
      state.recurring = mergeCollections(state.recurring, migratedState.recurring);
      state.goals = mergeCollections(state.goals, migratedState.goals);
      state.goalMoves = mergeCollections(state.goalMoves, migratedState.goalMoves);
    } else {
      const keepTheme = state.meta.theme;
      const keepHide = state.meta.hideBalances;
      state = migratedState;
      state.meta.theme = keepTheme;
      state.meta.hideBalances = keepHide;
    }
    state.meta.lastBackupAt = DateUtils.nowLocalISO();
    save();
    return state;
  }

  function exportCSV() {
    const accMap = new Map(state.accounts.map((a) => [a.id, a.name]));
    const catMap = new Map(state.categories.map((c) => [c.id, c.name]));
    const typeLabels = { expense: 'Gasto', income: 'Ingreso', transfer: 'Traspaso' };

    const headers = ['Fecha', 'Tipo', 'Monto (CLP)', 'Cuenta origen', 'Cuenta destino', 'Categoría', 'Nota', 'Ajuste'];
    const rows = [headers.map(Utils.csvCell).join(';')];

    const txs = state.transactions
      .filter((t) => !t.deletedAt)
      .slice()
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    txs.forEach((t) => {
      rows.push([
        Utils.csvCell(t.date),
        Utils.csvCell(typeLabels[t.type] || t.type),
        String(t.amount),
        Utils.csvCell(accMap.get(t.accountId) || ''),
        Utils.csvCell(t.toAccountId ? (accMap.get(t.toAccountId) || '') : ''),
        Utils.csvCell(t.isAdjustment ? 'Ajuste de saldo' : (t.categoryId ? (catMap.get(t.categoryId) || '') : '')),
        Utils.csvCell(t.note || ''),
        Utils.csvCell(t.isAdjustment ? 'Sí' : 'No')
      ].join(';'));
    });

    return '\uFEFF' + rows.join('\r\n');
  }

  /* -------------------- Datos de ejemplo chilenos (relativos a hoy) -------------------- */
  function loadDemoData() {
    const ts = DateUtils.nowLocalISO();
    const today = DateUtils.todayISO();
    const month = today.slice(0, 7);
    const todayDay = Number(today.slice(8, 10));
    const clampInMonth = (day) => month + '-' + pad2(Utils.clamp(day, 1, DateUtils.daysInMonth(month)));
    const pastDay = (offset) => {
      const d = Math.max(1, todayDay - offset);
      return clampInMonth(d);
    };

    const accounts = [
      { id: 'acc_cash', name: 'Efectivo', type: 'cash', initialBalance: 25000, currency: 'CLP', color: '#10b981', icon: 'wallet', archived: false, updatedAt: ts, deletedAt: null },
      { id: 'acc_debit', name: 'Débito', type: 'debit', initialBalance: 140000, currency: 'CLP', color: '#0ea5e9', icon: 'bank', archived: false, updatedAt: ts, deletedAt: null },
      { id: 'acc_savings', name: 'Cuenta Ahorro', type: 'savings', initialBalance: 200000, currency: 'CLP', color: '#8b5cf6', icon: 'piggy', archived: false, updatedAt: ts, deletedAt: null }
    ];

    const categories = createDefaultCategories(ts);

    const transactions = [
      { id: Utils.uid('tx'), type: 'income', amount: 850000, date: clampInMonth(1), accountId: 'acc_debit', toAccountId: null, categoryId: 'cat_salary', note: 'Sueldo del mes', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'expense', amount: 84500, date: pastDay(6), accountId: 'acc_debit', toAccountId: null, categoryId: 'cat_market', note: 'Supermercado mensual', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'transfer', amount: 40000, date: pastDay(5), accountId: 'acc_debit', toAccountId: 'acc_cash', categoryId: null, note: 'Giro cajero', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'expense', amount: 18500, date: pastDay(4), accountId: 'acc_cash', toAccountId: null, categoryId: 'cat_market', note: 'Feria verduras y fruta', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'expense', amount: 24900, date: pastDay(3), accountId: 'acc_debit', toAccountId: null, categoryId: 'cat_food', note: 'Almuerzo y café', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'expense', amount: 15000, date: pastDay(2), accountId: 'acc_cash', toAccountId: null, categoryId: 'cat_transport', note: 'Bencina / locomoción', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'expense', amount: 29990, date: pastDay(1), accountId: 'acc_debit', toAccountId: null, categoryId: 'cat_leisure', note: 'Salida fin de semana', recurringId: null, recurringPeriod: null, isAdjustment: false, updatedAt: ts, deletedAt: null },
      { id: Utils.uid('tx'), type: 'expense', amount: 14990, date: today, accountId: 'acc_debit', toAccountId: null, categoryId: 'cat_subs', note: 'Streaming', recurringId: 'rec_demo_stream', recurringPeriod: month, isAdjustment: false, updatedAt: ts, deletedAt: null }
    ];

    const budgets = [
      { id: 'bud_demo_1', categoryId: 'cat_market', month: null, limit: 120000, alertPct: 80, updatedAt: ts, deletedAt: null },
      { id: 'bud_demo_2', categoryId: 'cat_food', month: null, limit: 50000, alertPct: 80, updatedAt: ts, deletedAt: null },
      { id: 'bud_demo_3', categoryId: 'cat_leisure', month: null, limit: 35000, alertPct: 80, updatedAt: ts, deletedAt: null }
    ];

    const soonDay = Math.min(DateUtils.daysInMonth(month), todayDay + 1);
    const laterDay = Math.min(DateUtils.daysInMonth(month), Math.max(soonDay, todayDay + 7));
    const overdueDay = Math.max(1, todayDay - 2);

    const recurring = [
      { id: 'rec_demo_net', name: 'Internet hogar', type: 'expense', amount: 22990, frequency: 'monthly', dueDay: overdueDay, startDate: clampInMonth(1), accountId: 'acc_debit', categoryId: 'cat_home', skippedPeriods: [], active: true, updatedAt: ts, deletedAt: null },
      { id: 'rec_demo_cel', name: 'Plan celular', type: 'expense', amount: 12990, frequency: 'monthly', dueDay: soonDay, startDate: clampInMonth(1), accountId: 'acc_debit', categoryId: 'cat_home', skippedPeriods: [], active: true, updatedAt: ts, deletedAt: null },
      { id: 'rec_demo_luz', name: 'Cuenta luz (estimado)', type: 'expense', amount: 28000, frequency: 'monthly', dueDay: laterDay, startDate: clampInMonth(1), accountId: 'acc_debit', categoryId: 'cat_home', skippedPeriods: [], active: true, updatedAt: ts, deletedAt: null },
      { id: 'rec_demo_stream', name: 'Streaming', type: 'expense', amount: 14990, frequency: 'monthly', dueDay: todayDay, startDate: clampInMonth(1), accountId: 'acc_debit', categoryId: 'cat_subs', skippedPeriods: [], active: true, updatedAt: ts, deletedAt: null }
    ];

    const targetFuture = DateUtils.shiftMonth(month, 5) + '-01';
    const goals = [
      { id: 'goal_demo_1', name: 'Fondo emergencia', targetAmount: 500000, targetDate: null, mode: 'virtual', linkedAccountId: null, icon: 'shield', color: '#10b981', archived: false, updatedAt: ts, deletedAt: null },
      { id: 'goal_demo_2', name: 'Viaje / Vacaciones', targetAmount: 350000, targetDate: targetFuture, mode: 'virtual', linkedAccountId: null, icon: 'gift', color: '#6366f1', archived: false, updatedAt: ts, deletedAt: null }
    ];

    const goalMoves = [
      { id: Utils.uid('gm'), goalId: 'goal_demo_1', type: 'deposit', amount: 120000, date: clampInMonth(2), note: 'Reserva inicial', updatedAt: ts, deletedAt: null },
      { id: Utils.uid('gm'), goalId: 'goal_demo_2', type: 'deposit', amount: 50000, date: clampInMonth(3), note: 'Abono del mes', updatedAt: ts, deletedAt: null }
    ];

    state = {
      meta: Object.assign({}, state.meta, { lastAccountId: 'acc_debit' }),
      accounts,
      categories,
      transactions,
      budgets,
      recurring,
      goals,
      goalMoves
    };
    save();
    return state;
  }

  function resetAll() {
    const keepTheme = state.meta.theme;
    state = createEmptyState();
    state.meta.theme = keepTheme;
    save();
    return state;
  }

  global.DateUtils = DateUtils;
  global.Utils = Utils;
  global.Store = {
    SCHEMA_VERSION,
    COLOR_CATALOG,
    ICON_CATALOG,
    load,
    save,
    getState,
    getStorageWarning,
    touchMeta,
    saveAccount: (d) => upsertItem('accounts', d, normalizeAccount, 'acc'),
    deleteAccount: (id) => softDeleteItem('accounts', id),
    saveCategory: (d) => upsertItem('categories', d, normalizeCategory, 'cat'),
    deleteCategory: (id) => softDeleteItem('categories', id),
    saveTransaction: (d) => upsertItem('transactions', d, normalizeTx, 'tx'),
    deleteTransaction: (id) => softDeleteItem('transactions', id),
    saveBudget: (d) => upsertItem('budgets', d, normalizeBudget, 'bud'),
    deleteBudget: (id) => softDeleteItem('budgets', id),
    saveRecurring: (d) => upsertItem('recurring', d, normalizeRecurring, 'rec'),
    deleteRecurring: (id) => softDeleteItem('recurring', id),
    saveGoal: (d) => upsertItem('goals', d, normalizeGoal, 'goal'),
    deleteGoal: (id) => softDeleteItem('goals', id),
    saveGoalMove: (d) => upsertItem('goalMoves', d, normalizeGoalMove, 'gm'),
    deleteGoalMove: (id) => softDeleteItem('goalMoves', id),
    restoreItem,
    setRecurringSkipped,
    updateRecurringAmount,
    exportJSON,
    previewImportJSON,
    applyImport,
    exportCSV,
    loadDemoData,
    resetAll
  };
})(window);
