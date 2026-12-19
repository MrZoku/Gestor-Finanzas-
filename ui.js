/* ============================================================================
   ui.js — Interfaz, modales, notificaciones y delegación centralizada de eventos
   No realiza cálculos financieros directos: todo pasa por Engine y Store.
   ============================================================================ */
(function (global) {
  'use strict';

  const DU = global.DateUtils;
  const U = global.Utils;
  const Store = global.Store;
  const Engine = global.Engine;

  /* -------------------- Catálogo de íconos SVG (100% offline) -------------------- */
  const ICONS = {
    cart: '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/>',
    utensils: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
    car: '<path d="M14 16H9m10 0h3v-3.15a1 1 0 0 0-.84-.99L16 11l-2.7-3.6a1 1 0 0 0-.8-.4H5.24a2 2 0 0 0-1.8 1.1l-.8 1.63A6 6 0 0 0 2 12.42V16h2"/><circle cx="6.5" cy="16.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
    home: '<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
    tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
    smile: '<circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/>',
    bag: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    piggy: '<path d="M19 5c-1.5 0-2.8 1.4-3 2-3.5-1.5-11-.3-11 5 0 1.8 0 3 2 4.5V20h4v-2h3v2h4v-4c1-.5 1.7-1 2-2h2v-4h-2c0-1-.5-1.5-1-2V5Z"/><path d="M2 9v1c0 1.1.9 2 2 2h1"/><path d="M16 11h.01"/>',
    wallet: '<path d="M19 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-2"/><path d="M16 12h5v4h-5a2 2 0 0 1 0-4Z"/>',
    bank: '<path d="m3 21 18 0"/><path d="M4 18h16"/><path d="M6 18v-7"/><path d="M10 18v-7"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M12 3 2 8h20L12 3Z"/>',
    trending: '<path d="m22 7-8.5 8.5-5-5L2 17"/><path d="M16 7h6v6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
    tag: '<path d="M12 2H2v10l9.29 9.29c.94.94 2.48.94 3.42 0l6.58-6.58c.94-.94.94-2.48 0-3.42L12 2Z"/><path d="M7 7h.01"/>',
    transfer: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
    eye: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/>',
    close: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    edit: '<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
    skip: '<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>',
    alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
  };

  function icon(name, size) {
    const s = size || 18;
    const body = ICONS[name] || ICONS.tag;
    return '<svg viewBox="0 0 24 24" width="' + s + '" height="' + s + '" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  }

  /* -------------------- Estado efímero de navegación y UI -------------------- */
  const uiState = {
    activeTab: 'home',
    planSubTab: 'budgets',
    selectedMonth: DU.currentMonth(),
    catSettingsType: 'expense',
    txFilters: {
      search: '',
      type: 'all',
      accountId: 'all',
      categoryId: 'all'
    },
    modal: null,
    pendingImport: null,
    toastTimer: null,
    lastUndoFn: null
  };

  const ACCOUNT_TYPE_LABELS = {
    cash: 'Efectivo',
    debit: 'Débito',
    savings: 'Ahorro'
  };

  const FREQ_LABELS = {
    monthly: 'Mensual',
    biweekly: 'Quincenal',
    weekly: 'Semanal',
    yearly: 'Anual'
  };

  /* -------------------- Helpers de presentación -------------------- */
  function hideBalances() {
    return Boolean(Store.getState().meta.hideBalances);
  }

  function money(amount) {
    return U.formatCLP(amount, hideBalances());
  }

  function signedMoney(amount) {
    return U.formatSignedCLP(amount, hideBalances());
  }

  function findAccount(id) {
    return Store.getState().accounts.find((a) => a.id === id) || null;
  }

  function findCategory(id) {
    return Store.getState().categories.find((c) => c.id === id) || null;
  }

  function activeAccounts() {
    return Engine.activeOnly(Store.getState().accounts).filter((a) => !a.archived);
  }

  function activeCategories(type) {
    return Engine.activeOnly(Store.getState().categories).filter((c) => !c.archived && (!type || c.type === type));
  }

  function dueStatusBadge(status, diffDays) {
    if (status === 'overdue') {
      const d = Math.abs(diffDays);
      return '<span class="item-badge badge-red">Vencido hace ' + d + ' ' + (d === 1 ? 'día' : 'días') + '</span>';
    }
    if (status === 'today') return '<span class="item-badge badge-amber">Vence hoy</span>';
    if (status === 'soon') {
      return '<span class="item-badge badge-accent">En ' + diffDays + ' ' + (diffDays === 1 ? 'día' : 'días') + '</span>';
    }
    return '<span class="item-badge badge-muted">En ' + diffDays + ' días</span>';
  }

  function showToast(message, undoFn) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    if (uiState.toastTimer) clearTimeout(uiState.toastTimer);
    uiState.lastUndoFn = typeof undoFn === 'function' ? undoFn : null;

    container.innerHTML =
      '<div class="toast">' +
        '<span>' + U.escapeHtml(message) + '</span>' +
        (uiState.lastUndoFn ? '<button class="toast-undo" type="button" data-action="toast-undo">Deshacer</button>' : '') +
      '</div>';

    uiState.toastTimer = setTimeout(() => {
      container.innerHTML = '';
      uiState.lastUndoFn = null;
    }, uiState.lastUndoFn ? 6500 : 3200);
  }

  function triggerDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function applyTheme() {
    const theme = Store.getState().meta.theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', theme);
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) themeColorMeta.setAttribute('content', theme === 'light' ? '#f4f6fa' : '#0b1120');
    const themeIconEl = document.getElementById('theme-icon');
    if (themeIconEl) themeIconEl.innerHTML = icon(theme === 'light' ? 'moon' : 'sun', 18);
    const privacyIconEl = document.getElementById('privacy-icon');
    if (privacyIconEl) privacyIconEl.innerHTML = icon(hideBalances() ? 'eyeOff' : 'eye', 18);
  }

  /* -------------------- Renderizador principal -------------------- */
  function render() {
    applyTheme();
    const state = Store.getState();

    /* Header & nav active */
    const titles = {
      home: ['Finanzas', '100% local · CLP'],
      transactions: ['Movimientos', 'Historial y filtros'],
      plan: ['Plan', 'Presupuestos, fijos y metas'],
      settings: ['Ajustes', 'Cuentas, categorías y respaldo']
    };
    const [t, sub] = titles[uiState.activeTab] || titles.home;
    document.getElementById('header-title').textContent = t;
    document.getElementById('header-subtitle').textContent = sub;

    const showMonthBar = uiState.activeTab === 'home' ||
      uiState.activeTab === 'transactions' ||
      (uiState.activeTab === 'plan' && uiState.planSubTab !== 'goals');
    document.getElementById('month-bar').classList.toggle('hidden', !showMonthBar);
    document.getElementById('month-label').textContent = DU.formatMonthLabel(uiState.selectedMonth);

    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === uiState.activeTab);
    });

    const view = document.getElementById('app-view');
    const storageWarn = Store.getStorageWarning();
    const warnBanner = storageWarn
      ? '<div class="banner warning"><div class="banner-text"><span class="banner-title">Aviso de almacenamiento</span>' + U.escapeHtml(storageWarn) + '</div></div>'
      : '';

    let html = '';
    if (uiState.activeTab === 'home') html = renderHome(state);
    else if (uiState.activeTab === 'transactions') html = renderTransactions(state);
    else if (uiState.activeTab === 'plan') html = renderPlan(state);
    else if (uiState.activeTab === 'settings') html = renderSettings(state);

    view.innerHTML = warnBanner + html;
  }

  /* -------------------- VISTA 1: INICIO -------------------- */
  function renderHome(state) {
    const today = DU.todayISO();
    const month = uiState.selectedMonth;
    const libre = Engine.getLibreReal(state, month, today);
    const summary = Engine.getMonthSummary(state, month);
    const budgets = Engine.getBudgetsForMonth(state, month, today);
    const accounts = Engine.getAllAccountBalances(state, false);
    const allActiveTxs = Engine.activeOnly(state.transactions);

    const backupDays = DU.daysSinceTimestamp(state.meta.lastBackupAt);
    const needsBackup = allActiveTxs.length > 0 && (backupDays === Infinity || backupDays >= 15);

    const parts = [];

    /* Hero: Saldo Real + Libre Real */
    parts.push(
      '<section class="hero-card">' +
        '<div class="hero-label"><span>Saldo real total (Efectivo + Débito + Ahorro)</span></div>' +
        '<div class="hero-balance tabular">' + money(libre.saldoReal) + '</div>' +
        '<div class="libre-box">' +
          '<div class="libre-top">' +
            '<span class="libre-label">Libre real (' + U.escapeHtml(DU.formatMonthLabel(month)) + ')</span>' +
            '<span class="libre-value tabular' + (libre.libreReal < 0 ? ' negative' : '') + '">' + money(libre.libreReal) + '</span>' +
          '</div>' +
          '<div class="libre-breakdown tabular">' +
            '<span>Saldo <strong>' + money(libre.saldoReal) + '</strong></span>' +
            '<span>− Metas <strong>' + money(libre.reservedInGoals) + '</strong></span>' +
            '<span>− Fijos pend. <strong>' + money(libre.pendingRecurringExpense) + '</strong></span>' +
          '</div>' +
        '</div>' +
      '</section>'
    );

    /* Aviso de respaldo si lleva >15 días o nunca respaldó con datos */
    if (needsBackup) {
      const msg = backupDays === Infinity
        ? 'Aún no exportas un respaldo JSON de tus datos locales.'
        : 'Tu último respaldo fue hace ' + backupDays + ' días.';
      parts.push(
        '<div class="banner warning">' +
          '<div class="banner-text"><span class="banner-title">Protege tus datos</span>' + U.escapeHtml(msg) + '</div>' +
          '<button class="btn btn-sm btn-primary" type="button" data-action="export-json">Respaldar</button>' +
        '</div>'
      );
    }

    /* Onboarding discreto cuando no hay movimientos todavía */
    if (allActiveTxs.length === 0) {
      parts.push(
        '<section class="card">' +
          '<div class="empty-state" style="padding:10px 6px">' +
            '<strong style="color:var(--text);font-size:0.98rem">¡Listo para empezar!</strong>' +
            '<p>Anota tu primer movimiento con el botón <b>+</b> o ajusta el saldo inicial de tus cuentas. También puedes cargar un mes de ejemplo para probar presupuestos, fijos y bolsillos.</p>' +
            '<div style="display:flex;gap:8px;width:100%;margin-top:6px">' +
              '<button class="btn btn-primary btn-sm" style="flex:1" type="button" data-action="open-tx-new">Registrar movimiento</button>' +
              '<button class="btn btn-outline btn-sm" style="flex:1" type="button" data-action="load-demo-confirm">Cargar ejemplo</button>' +
            '</div>' +
          '</div>' +
        '</section>'
      );
    }

    /* Carrusel horizontal de cuentas */
    if (accounts.length) {
      const accHtml = accounts.map(({ account, balance }) =>
        '<button class="account-pill" type="button" data-action="filter-by-account" data-id="' + U.escapeHtml(account.id) + '">' +
          '<div class="account-pill-head">' +
            '<span class="account-dot" style="background:' + U.escapeHtml(account.color) + '"></span>' +
            '<span>' + U.escapeHtml(account.name) + '</span>' +
          '</div>' +
          '<span class="account-pill-amount tabular">' + money(balance) + '</span>' +
          '<span class="account-pill-type">' + U.escapeHtml(ACCOUNT_TYPE_LABELS[account.type] || account.type) + '</span>' +
        '</button>'
      ).join('');
      parts.push('<div class="accounts-strip">' + accHtml + '</div>');
    }

    /* Fijos por confirmar (1 toque) — atrasados, hoy o próximos N días */
    if (libre.recBoard.alerts.length) {
      const recHtml = libre.recBoard.alerts.map((entry) => renderRecurringCard(entry, true)).join('');
      parts.push(
        '<section class="card">' +
          '<div class="section-head">' +
            '<h2 class="section-title">Fijos por confirmar (' + libre.recBoard.alerts.length + ')</h2>' +
            '<button class="link-btn" type="button" data-action="goto-plan" data-subtab="recurring">Ver todos</button>' +
          '</div>' +
          '<div class="list">' + recHtml + '</div>' +
        '</section>'
      );
    }

    /* Alertas de presupuesto (>= alertPct) */
    if (budgets.alerts.length) {
      const alertHtml = budgets.alerts.slice(0, 3).map((b) => {
        const cls = b.status === 'over' ? 'red' : 'amber';
        return (
          '<div class="cat-bar-item">' +
            '<div class="cat-bar-top">' +
              '<span class="cat-bar-label">' +
                '<span class="account-dot" style="background:' + U.escapeHtml(b.category.color) + '"></span>' +
                '<span>' + U.escapeHtml(b.category.name) + '</span>' +
              '</span>' +
              '<span class="tabular text-' + cls + '" style="font-weight:700">' + b.pct + '% (' + money(b.spent) + ' / ' + money(b.limit) + ')</span>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill ' + cls + '" style="width:' + Math.min(100, b.pct) + '%"></div></div>' +
          '</div>'
        );
      }).join('');
      parts.push(
        '<section class="card">' +
          '<div class="section-head">' +
            '<h2 class="section-title">Alertas de presupuesto</h2>' +
            '<button class="link-btn" type="button" data-action="goto-plan" data-subtab="budgets">Ajustar</button>' +
          '</div>' +
          '<div class="list">' + alertHtml + '</div>' +
        '</section>'
      );
    }

    /* Resumen del mes */
    parts.push(
      '<section class="card">' +
        '<div class="section-head">' +
          '<h2 class="section-title">Balance de ' + U.escapeHtml(DU.formatMonthLabel(month)) + '</h2>' +
          '<span class="section-meta">Sin traspasos ni ajustes</span>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="stat-tile"><span class="stat-label">Ingresos</span><span class="stat-value tabular text-green">' + money(summary.income) + '</span></div>' +
          '<div class="stat-tile"><span class="stat-label">Gastos</span><span class="stat-value tabular text-red">' + money(summary.expense) + '</span></div>' +
          '<div class="stat-tile"><span class="stat-label">Neto</span><span class="stat-value tabular ' + (summary.net >= 0 ? 'text-green' : 'text-red') + '">' + signedMoney(summary.net) + '</span></div>' +
        '</div>' +
        (summary.topCategories.length
          ? '<div class="list" style="margin-top:12px">' +
              summary.topCategories.slice(0, 4).map((tc) =>
                '<div class="cat-bar-item">' +
                  '<div class="cat-bar-top">' +
                    '<span class="cat-bar-label">' +
                      '<span class="account-dot" style="background:' + U.escapeHtml(tc.category.color) + '"></span>' +
                      '<span>' + U.escapeHtml(tc.category.name) + '</span>' +
                    '</span>' +
                    '<span class="tabular" style="font-size:0.8rem"><b>' + money(tc.total) + '</b> <span class="text-muted">(' + tc.pct + '%)</span></span>' +
                  '</div>' +
                  '<div class="progress-track"><div class="progress-fill" style="width:' + tc.pct + '%;background:' + U.escapeHtml(tc.category.color) + '"></div></div>' +
                '</div>'
              ).join('') +
            '</div>'
          : '<p class="muted-note" style="margin-top:10px">Sin gastos registrados en este mes.</p>') +
      '</section>'
    );

    /* Últimos movimientos del mes */
    const recent = Engine.getFilteredTransactions(state, { month }).slice(0, 5);
    parts.push(
      '<section class="card">' +
        '<div class="section-head">' +
          '<h2 class="section-title">Últimos movimientos</h2>' +
          '<button class="link-btn" type="button" data-action="nav-tab" data-tab="transactions">Ver todos</button>' +
        '</div>' +
        (recent.length
          ? '<div class="list">' + recent.map((t) => renderTxRow(t, true)).join('') + '</div>'
          : '<p class="muted-note">No hay movimientos en ' + U.escapeHtml(DU.formatMonthLabel(month)) + '.</p>') +
      '</section>'
    );

    return parts.join('');
  }

  function renderTxRow(tx, showDate) {
    const acc = findAccount(tx.accountId);
    const toAcc = tx.toAccountId ? findAccount(tx.toAccountId) : null;
    const cat = tx.categoryId ? findCategory(tx.categoryId) : null;

    let iconName = 'tag';
    let bg = '#64748b';
    let title = '';
    let amountClass = '';
    let amountText = '';
    let badge = '';

    if (tx.type === 'transfer') {
      iconName = 'transfer';
      bg = '#6366f1';
      title = tx.note || 'Traspaso interno';
      amountClass = 'text-accent';
      amountText = money(tx.amount);
    } else if (tx.isAdjustment) {
      iconName = 'sliders';
      bg = '#64748b';
      title = tx.note || 'Ajuste de saldo';
      amountClass = tx.type === 'income' ? 'text-green' : 'text-red';
      amountText = signedMoney(tx.type === 'income' ? tx.amount : -tx.amount);
      badge = '<span class="item-badge badge-muted">Ajuste</span>';
    } else {
      iconName = cat ? cat.icon : 'tag';
      bg = cat ? cat.color : '#64748b';
      title = tx.note || (cat ? cat.name : (tx.type === 'income' ? 'Ingreso' : 'Gasto'));
      amountClass = tx.type === 'income' ? 'text-green' : 'text-red';
      amountText = signedMoney(tx.type === 'income' ? tx.amount : -tx.amount);
      if (tx.recurringId) badge = '<span class="item-badge badge-indigo">Fijo</span>';
    }

    const subParts = [];
    if (tx.type === 'transfer') {
      subParts.push((acc ? acc.name : 'Cuenta') + ' → ' + (toAcc ? toAcc.name : 'Cuenta'));
    } else {
      if (cat && !tx.isAdjustment) subParts.push(cat.name);
      subParts.push(acc ? acc.name : 'Cuenta');
    }
    if (showDate) subParts.push(DU.formatShortDate(tx.date));

    return (
      '<button class="item-row clickable" type="button" data-action="open-tx-edit" data-id="' + U.escapeHtml(tx.id) + '">' +
        '<div class="item-icon" style="background:' + U.escapeHtml(bg) + '">' + icon(iconName, 18) + '</div>' +
        '<div class="item-body">' +
          '<span class="item-title">' + U.escapeHtml(title) + '</span>' +
          '<span class="item-sub">' + U.escapeHtml(subParts.join(' · ')) + '</span>' +
        '</div>' +
        '<div class="item-right">' +
          '<span class="item-amount tabular ' + amountClass + '">' + amountText + '</span>' +
          badge +
        '</div>' +
      '</button>'
    );
  }

  function renderRecurringCard(entry, compact) {
    const r = entry.rule;
    const cat = r.categoryId ? findCategory(r.categoryId) : null;
    const acc = findAccount(r.accountId);
    const isInc = r.type === 'income';
    const cardCls = entry.status === 'overdue' ? 'overdue' : (entry.status === 'today' ? 'today' : '');

    return (
      '<div class="rec-card ' + cardCls + '">' +
        '<div class="rec-top">' +
          '<div class="item-icon" style="background:' + U.escapeHtml(cat ? cat.color : '#6366f1') + '">' + icon(cat ? cat.icon : (isInc ? 'trending' : 'zap'), 18) + '</div>' +
          '<div class="item-body">' +
            '<span class="item-title">' + U.escapeHtml(r.name) + '</span>' +
            '<span class="item-sub">' + U.escapeHtml((acc ? acc.name : 'Cuenta') + ' · ' + DU.formatShortDate(entry.dueDate) + (isInc ? ' · Ingreso' : '')) + '</span>' +
            dueStatusBadge(entry.status, entry.diffDays) +
          '</div>' +
          '<button class="rec-amount-btn tabular" type="button" data-action="rec-adjust-open" data-id="' + U.escapeHtml(r.id) + '" data-period="' + U.escapeHtml(entry.periodKey) + '" title="Toca para ajustar monto antes de confirmar">' +
            money(r.amount) +
          '</button>' +
        '</div>' +
        '<div class="rec-actions">' +
          '<button class="btn btn-success btn-sm" type="button" data-action="rec-confirm-fast" data-id="' + U.escapeHtml(r.id) + '" data-period="' + U.escapeHtml(entry.periodKey) + '">' +
            icon('check', 15) + ' ' + (entry.status === 'upcoming' ? 'Adelantar' : 'Confirmar') +
          '</button>' +
          '<button class="btn btn-outline btn-sm btn-ghost-sm" type="button" data-action="rec-skip" data-id="' + U.escapeHtml(r.id) + '" data-period="' + U.escapeHtml(entry.periodKey) + '" title="Omitir este período">' +
            icon('skip', 14) + ' Omitir' +
          '</button>' +
          (!compact
            ? '<button class="btn btn-outline btn-sm btn-ghost-sm" type="button" data-action="open-rec-edit" data-id="' + U.escapeHtml(r.id) + '" aria-label="Editar regla">' + icon('edit', 14) + '</button>'
            : '') +
        '</div>' +
      '</div>'
    );
  }

  /* -------------------- VISTA 2: MOVIMIENTOS -------------------- */
  function renderTransactions(state) {
    const f = uiState.txFilters;
    const txs = Engine.getFilteredTransactions(state, {
      month: uiState.selectedMonth,
      type: f.type,
      accountId: f.accountId,
      categoryId: f.categoryId,
      search: f.search
    });

    const filteredIncome = txs.filter((t) => t.type === 'income' && !t.isAdjustment).reduce((s, t) => s + t.amount, 0);
    const filteredExpense = txs.filter((t) => t.type === 'expense' && !t.isAdjustment).reduce((s, t) => s + t.amount, 0);

    const accounts = Engine.activeOnly(state.accounts);
    const categories = Engine.activeOnly(state.categories);

    const accOpts = '<option value="all">Todas las cuentas</option>' +
      accounts.map((a) => '<option value="' + U.escapeHtml(a.id) + '"' + (f.accountId === a.id ? ' selected' : '') + '>' + U.escapeHtml(a.name) + '</option>').join('');

    const catOpts = '<option value="all">Todas las categorías</option>' +
      categories.map((c) => '<option value="' + U.escapeHtml(c.id) + '"' + (f.categoryId === c.id ? ' selected' : '') + '>' + U.escapeHtml(c.name) + '</option>').join('');

    const typeOpts = [
      ['all', 'Todos los tipos'],
      ['expense', 'Solo gastos'],
      ['income', 'Solo ingresos'],
      ['transfer', 'Traspasos'],
      ['adjustment', 'Ajustes']
    ].map(([val, lbl]) => '<option value="' + val + '"' + (f.type === val ? ' selected' : '') + '>' + lbl + '</option>').join('');

    /* Agrupar por día */
    const groups = new Map();
    txs.forEach((t) => {
      if (!groups.has(t.date)) groups.set(t.date, []);
      groups.get(t.date).push(t);
    });
    const today = DU.todayISO();

    let listHtml = '';
    if (!txs.length) {
      listHtml =
        '<section class="card"><div class="empty-state">' +
          '<p>No hay movimientos que coincidan con estos filtros.</p>' +
          ((f.search || f.type !== 'all' || f.accountId !== 'all' || f.categoryId !== 'all')
            ? '<button class="btn btn-outline btn-sm" type="button" data-action="clear-filters">Limpiar filtros</button>'
            : '') +
        '</div></section>';
    } else {
      const blocks = [];
      groups.forEach((items, dateStr) => {
        const dayNet = items.reduce((s, t) => {
          if (t.type === 'transfer' || t.isAdjustment) return s;
          return s + (t.type === 'income' ? t.amount : -t.amount);
        }, 0);
        blocks.push(
          '<section class="card card-tight">' +
            '<div class="day-group-title">' +
              '<span>' + U.escapeHtml(DU.formatDayHeader(dateStr, today)) + '</span>' +
              '<span class="tabular ' + (dayNet > 0 ? 'text-green' : dayNet < 0 ? 'text-red' : '') + '">' + signedMoney(dayNet) + '</span>' +
            '</div>' +
            '<div class="list">' + items.map((t) => renderTxRow(t, false)).join('') + '</div>' +
          '</section>'
        );
      });
      listHtml = blocks.join('');
    }

    return (
      '<div class="field" style="margin-bottom:0">' +
        '<input class="input" type="search" id="tx-search-input" data-action="tx-filter-search" placeholder="Buscar por nota, categoría, cuenta o monto..." value="' + U.escapeHtml(f.search) + '" />' +
      '</div>' +
      '<div class="filter-row">' +
        '<select class="select-pill" data-action="tx-filter-type" aria-label="Filtrar por tipo">' + typeOpts + '</select>' +
        '<select class="select-pill" data-action="tx-filter-account" aria-label="Filtrar por cuenta">' + accOpts + '</select>' +
        '<select class="select-pill" data-action="tx-filter-category" aria-label="Filtrar por categoría">' + catOpts + '</select>' +
      '</div>' +
      '<div class="stats-grid">' +
        '<div class="stat-tile"><span class="stat-label">Movimientos</span><span class="stat-value tabular">' + txs.length + '</span></div>' +
        '<div class="stat-tile"><span class="stat-label">Ingresos</span><span class="stat-value tabular text-green">' + money(filteredIncome) + '</span></div>' +
        '<div class="stat-tile"><span class="stat-label">Gastos</span><span class="stat-value tabular text-red">' + money(filteredExpense) + '</span></div>' +
      '</div>' +
      listHtml
    );
  }

  /* -------------------- VISTA 3: PLAN (Presupuestos | Fijos | Metas) -------------------- */
  function renderPlan(state) {
    const seg =
      '<div class="segmented">' +
        '<button class="seg-btn' + (uiState.planSubTab === 'budgets' ? ' active' : '') + '" type="button" data-action="plan-subtab" data-subtab="budgets">Presupuestos</button>' +
        '<button class="seg-btn' + (uiState.planSubTab === 'recurring' ? ' active' : '') + '" type="button" data-action="plan-subtab" data-subtab="recurring">Fijos</button>' +
        '<button class="seg-btn' + (uiState.planSubTab === 'goals' ? ' active' : '') + '" type="button" data-action="plan-subtab" data-subtab="goals">Metas</button>' +
      '</div>';

    if (uiState.planSubTab === 'budgets') return seg + renderBudgetsTab(state);
    if (uiState.planSubTab === 'recurring') return seg + renderRecurringTab(state);
    return seg + renderGoalsTab(state);
  }

  function renderBudgetsTab(state) {
    const month = uiState.selectedMonth;
    const data = Engine.getBudgetsForMonth(state, month, DU.todayISO());
    const overallCls = data.overallPct >= 100 ? 'red' : (data.overallPct >= 80 ? 'amber' : 'green');

    const headerCard =
      '<section class="card">' +
        '<div class="section-head">' +
          '<div>' +
            '<h2 class="section-title">Presupuesto de ' + U.escapeHtml(DU.formatMonthLabel(month)) + '</h2>' +
            '<span class="section-meta">' +
              (data.monthState === 'current'
                ? 'Quedan ' + data.daysLeft + ' ' + (data.daysLeft === 1 ? 'día' : 'días') + ' del mes'
                : data.monthState === 'past' ? 'Mes cerrado' : 'Mes futuro') +
            '</span>' +
          '</div>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-budget-new">' + icon('plus', 15) + ' Tope</button>' +
        '</div>' +
        (data.totalLimit > 0
          ? '<div class="stats-grid" style="margin-bottom:10px">' +
              '<div class="stat-tile"><span class="stat-label">Límite total</span><span class="stat-value tabular">' + money(data.totalLimit) + '</span></div>' +
              '<div class="stat-tile"><span class="stat-label">Gastado</span><span class="stat-value tabular text-red">' + money(data.totalSpent) + '</span></div>' +
              '<div class="stat-tile"><span class="stat-label">' + (data.totalRemaining >= 0 ? 'Disponible' : 'Excedido') + '</span><span class="stat-value tabular ' + (data.totalRemaining >= 0 ? 'text-green' : 'text-red') + '">' + money(Math.abs(data.totalRemaining)) + '</span></div>' +
            '</div>' +
            '<div class="progress-track"><div class="progress-fill ' + overallCls + '" style="width:' + Math.min(100, data.overallPct) + '%"></div></div>' +
            '<div class="plan-item-stats" style="margin-top:6px"><span>Uso general: <b>' + data.overallPct + '%</b></span><span>Solo cuenta gastos reales</span></div>'
          : '<div class="empty-state" style="padding:12px 4px"><p>Define un límite mensual para tus categorías principales (ej. Supermercado, Comida, Ocio).</p></div>') +
      '</section>';

    const itemsHtml = data.items.map((item) => {
      const cls = item.status === 'over' ? 'red' : (item.status === 'warn' ? 'amber' : 'green');
      const paceText = item.monthState === 'past'
        ? 'Mes cerrado'
        : item.remaining < 0
          ? 'Excedido por ' + money(Math.abs(item.remaining))
          : 'Te queda ' + money(item.remaining) + (item.daysLeft > 0 ? ' · ' + money(item.dailyPace) + '/día' : '');

      return (
        '<div class="plan-item">' +
          '<div class="plan-item-head">' +
            '<div class="item-icon" style="background:' + U.escapeHtml(item.category.color) + '">' + icon(item.category.icon, 18) + '</div>' +
            '<div class="item-body">' +
              '<span class="item-title">' + U.escapeHtml(item.category.name) + '</span>' +
              '<span class="item-sub">' + (item.isOverride ? 'Ajuste solo de este mes' : 'Límite base mensual') + ' · Alerta al ' + item.budget.alertPct + '%</span>' +
            '</div>' +
            '<button class="btn btn-outline btn-sm" type="button" data-action="open-budget-edit" data-cat-id="' + U.escapeHtml(item.category.id) + '" data-budget-id="' + U.escapeHtml(item.budget.id) + '" aria-label="Editar presupuesto">' + icon('edit', 14) + '</button>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill ' + cls + '" style="width:' + Math.min(100, item.pct) + '%"></div></div>' +
          '<div class="plan-item-stats">' +
            '<span class="tabular"><b>' + money(item.spent) + '</b> / ' + money(item.limit) + ' (' + item.pct + '%)</span>' +
            '<span class="tabular text-' + (item.status === 'over' ? 'red' : (item.status === 'warn' ? 'amber' : 'green')) + '" style="font-weight:600">' + paceText + '</span>' +
          '</div>' +
        '</div>'
      );
    }).join('');

    return headerCard + (itemsHtml ? '<div class="list">' + itemsHtml + '</div>' : '');
  }

  function renderRecurringTab(state) {
    const month = uiState.selectedMonth;
    const board = Engine.getRecurringBoardForMonth(state, month, DU.todayISO());
    const pausedRules = Engine.activeOnly(state.recurring).filter((r) => !r.active);

    const summaryCard =
      '<section class="card">' +
        '<div class="section-head">' +
          '<div>' +
            '<h2 class="section-title">Fijos de ' + U.escapeHtml(DU.formatMonthLabel(month)) + '</h2>' +
            '<span class="section-meta">Confirmación en 1 toque (sin cobros sorpresa)</span>' +
          '</div>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-rec-new">' + icon('plus', 15) + ' Nuevo</button>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="stat-tile"><span class="stat-label">Por pagar</span><span class="stat-value tabular text-amber">' + money(board.pendingExpenseTotal) + '</span></div>' +
          '<div class="stat-tile"><span class="stat-label">Ing. pend.</span><span class="stat-value tabular text-green">' + money(board.pendingIncomeTotal) + '</span></div>' +
          '<div class="stat-tile"><span class="stat-label">Pagados</span><span class="stat-value tabular">' + board.completed.length + '</span></div>' +
        '</div>' +
      '</section>';

    const blocks = [summaryCard];

    if (board.pending.length) {
      blocks.push(
        '<section class="card">' +
          '<div class="section-head"><h3 class="section-title">Pendientes (' + board.pending.length + ')</h3></div>' +
          '<div class="list">' + board.pending.map((e) => renderRecurringCard(e, false)).join('') + '</div>' +
        '</section>'
      );
    }

    if (board.completed.length) {
      const doneHtml = board.completed.map((entry) => {
        const r = entry.rule;
        const cat = r.categoryId ? findCategory(r.categoryId) : null;
        return (
          '<div class="item-row">' +
            '<div class="item-icon" style="background:' + U.escapeHtml(cat ? cat.color : '#10b981') + '">' + icon('check', 18) + '</div>' +
            '<div class="item-body">' +
              '<span class="item-title">' + U.escapeHtml(r.name) + '</span>' +
              '<span class="item-sub">Confirmado el ' + DU.formatShortDate(entry.confirmedTx.date) + ' · ' + U.escapeHtml(FREQ_LABELS[r.frequency] || r.frequency) + '</span>' +
            '</div>' +
            '<div class="item-right">' +
              '<span class="item-amount tabular ' + (r.type === 'income' ? 'text-green' : '') + '">' + money(entry.confirmedTx.amount) + '</span>' +
              '<button class="link-btn" style="padding:1px 4px;font-size:0.72rem" type="button" data-action="open-rec-edit" data-id="' + U.escapeHtml(r.id) + '">Editar regla</button>' +
            '</div>' +
          '</div>'
        );
      }).join('');
      blocks.push(
        '<section class="card">' +
          '<div class="section-head"><h3 class="section-title">Confirmados (' + board.completed.length + ')</h3></div>' +
          '<div class="list">' + doneHtml + '</div>' +
        '</section>'
      );
    }

    if (board.skipped.length) {
      const skipHtml = board.skipped.map((entry) => {
        const r = entry.rule;
        return (
          '<div class="item-row">' +
            '<div class="item-icon" style="background:#475569">' + icon('skip', 16) + '</div>' +
            '<div class="item-body">' +
              '<span class="item-title">' + U.escapeHtml(r.name) + '</span>' +
              '<span class="item-sub">Omitido este período · ' + money(r.amount) + '</span>' +
            '</div>' +
            '<button class="btn btn-outline btn-sm" type="button" data-action="rec-unskip" data-id="' + U.escapeHtml(r.id) + '" data-period="' + U.escapeHtml(entry.periodKey) + '">Reactivar</button>' +
          '</div>'
        );
      }).join('');
      blocks.push(
        '<section class="card">' +
          '<div class="section-head"><h3 class="section-title">Omitidos (' + board.skipped.length + ')</h3></div>' +
          '<div class="list">' + skipHtml + '</div>' +
        '</section>'
      );
    }

    if (pausedRules.length) {
      const pHtml = pausedRules.map((r) =>
        '<div class="item-row">' +
          '<div class="item-body">' +
            '<span class="item-title">' + U.escapeHtml(r.name) + '</span>' +
            '<span class="item-sub">Pausado · ' + money(r.amount) + ' (' + U.escapeHtml(FREQ_LABELS[r.frequency]) + ')</span>' +
          '</div>' +
          '<button class="btn btn-outline btn-sm" type="button" data-action="open-rec-edit" data-id="' + U.escapeHtml(r.id) + '">Editar</button>' +
        '</div>'
      ).join('');
      blocks.push('<section class="card"><div class="section-head"><h3 class="section-title">Reglas pausadas</h3></div><div class="list">' + pHtml + '</div></section>');
    }

    if (!board.pending.length && !board.completed.length && !board.skipped.length && !pausedRules.length) {
      blocks.push(
        '<section class="card"><div class="empty-state">' +
          '<p>Registra tus gastos fijos (arriendo, luz, internet, plan celular, suscripciones) o tu sueldo mensual para confirmarlos en 1 toque.</p>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-rec-new">Crear primer gasto fijo</button>' +
        '</div></section>'
      );
    }

    return blocks.join('');
  }

  function renderGoalsTab(state) {
    const summary = Engine.getGoalsSummary(state, DU.todayISO());

    const headCard =
      '<section class="card">' +
        '<div class="section-head">' +
          '<div>' +
            '<h2 class="section-title">Metas y bolsillos</h2>' +
            '<span class="section-meta">Modo bolsillo virtual por defecto</span>' +
          '</div>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-goal-new">' + icon('plus', 15) + ' Meta</button>' +
        '</div>' +
        '<div class="stats-grid">' +
          '<div class="stat-tile"><span class="stat-label">Reservado total</span><span class="stat-value tabular text-accent">' + money(summary.totalReserved) + '</span></div>' +
          '<div class="stat-tile"><span class="stat-label">En bolsillos</span><span class="stat-value tabular">' + money(summary.virtualReserved) + '</span></div>' +
          '<div class="stat-tile"><span class="stat-label">Ctas. vinc.</span><span class="stat-value tabular">' + money(summary.linkedReserved) + '</span></div>' +
        '</div>' +
        '<p class="muted-note">Los bolsillos virtuales apartan dinero para tu <b>Libre real</b> sin moverlo de tu cuenta débito ni crear gastos falsos.</p>' +
      '</section>';

    if (!summary.items.length) {
      return headCard +
        '<section class="card"><div class="empty-state">' +
          '<p>Crea un fondo de emergencia, ahorro para vacaciones o cualquier objetivo personal.</p>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-goal-new">Crear primera meta</button>' +
        '</div></section>';
    }

    const cards = summary.items.map(({ goal, balance, projection }) => {
      const isLinked = goal.mode === 'linked';
      const linkedAcc = isLinked ? findAccount(goal.linkedAccountId) : null;
      const modeLabel = isLinked
        ? 'Vinculada a ' + (linkedAcc ? linkedAcc.name : 'cuenta')
        : 'Bolsillo virtual';
      const barCls = projection.isCompleted ? 'green' : 'indigo';
      const projLine = projection.isCompleted
        ? '<span class="text-green" style="font-weight:700">¡Meta alcanzada!</span>'
        : projection.monthlyNeeded
          ? 'Sugerido: <b>' + money(projection.monthlyNeeded) + '/mes</b> (' + projection.monthsLeft + ' m)'
          : 'Falta: <b>' + money(projection.remaining) + '</b>';

      return (
        '<div class="plan-item">' +
          '<div class="plan-item-head">' +
            '<div class="item-icon" style="background:' + U.escapeHtml(goal.color) + '">' + icon(goal.icon, 18) + '</div>' +
            '<div class="item-body">' +
              '<span class="item-title">' + U.escapeHtml(goal.name) + '</span>' +
              '<span class="item-sub">' + U.escapeHtml(modeLabel) + (goal.targetDate ? ' · Meta ' + DU.formatShortDate(goal.targetDate) + ' ' + goal.targetDate.slice(0, 4) : '') + '</span>' +
            '</div>' +
            '<button class="btn btn-outline btn-sm" type="button" data-action="open-goal-edit" data-id="' + U.escapeHtml(goal.id) + '" aria-label="Editar meta">' + icon('edit', 14) + '</button>' +
          '</div>' +
          '<div class="progress-track"><div class="progress-fill ' + barCls + '" style="width:' + projection.pct + '%"></div></div>' +
          '<div class="plan-item-stats">' +
            '<span class="tabular"><b>' + money(balance) + '</b> / ' + money(goal.targetAmount) + ' (' + projection.pct + '%)</span>' +
            '<span class="tabular">' + projLine + '</span>' +
          '</div>' +
          '<div class="plan-actions">' +
            (isLinked
              ? '<button class="btn btn-outline btn-sm" type="button" data-action="goal-transfer-shortcut" data-acc-id="' + U.escapeHtml(goal.linkedAccountId) + '">' + icon('transfer', 14) + ' Hacer traspaso</button>'
              : '<button class="btn btn-primary btn-sm" type="button" data-action="open-goal-move" data-id="' + U.escapeHtml(goal.id) + '" data-type="deposit">' + icon('plus', 14) + ' Abonar</button>' +
                '<button class="btn btn-outline btn-sm" type="button" data-action="open-goal-move" data-id="' + U.escapeHtml(goal.id) + '" data-type="withdraw">Retirar</button>') +
            (!isLinked ? '<button class="btn btn-outline btn-sm" style="flex:0 0 auto" type="button" data-action="open-goal-history" data-id="' + U.escapeHtml(goal.id) + '">Historial</button>' : '') +
          '</div>' +
        '</div>'
      );
    }).join('');

    return headCard + '<div class="list">' + cards + '</div>';
  }

  /* -------------------- VISTA 4: AJUSTES -------------------- */
  function renderSettings(state) {
    const accounts = Engine.getAllAccountBalances(state, true);
    const cats = activeCategories(uiState.catSettingsType);
    const lastBackupLabel = DU.formatTimestamp(state.meta.lastBackupAt);

    const accHtml = accounts.map(({ account, balance }) =>
      '<div class="item-row">' +
        '<div class="item-icon" style="background:' + U.escapeHtml(account.color) + '">' + icon(account.icon, 18) + '</div>' +
        '<div class="item-body">' +
          '<span class="item-title">' + U.escapeHtml(account.name) + (account.archived ? ' <span class="item-badge badge-muted">Archivada</span>' : '') + '</span>' +
          '<span class="item-sub">' + U.escapeHtml(ACCOUNT_TYPE_LABELS[account.type]) + ' · Saldo actual: <b class="tabular">' + money(balance) + '</b></span>' +
        '</div>' +
        '<div style="display:flex;gap:5px">' +
          '<button class="btn btn-outline btn-sm" type="button" data-action="open-adjust-balance" data-id="' + U.escapeHtml(account.id) + '" title="Cuadrar saldo">Ajustar</button>' +
          '<button class="btn btn-outline btn-sm" type="button" data-action="open-account-edit" data-id="' + U.escapeHtml(account.id) + '" aria-label="Editar cuenta">' + icon('edit', 14) + '</button>' +
        '</div>' +
      '</div>'
    ).join('');

    const catHtml = cats.map((c) =>
      '<div class="item-row">' +
        '<div class="item-icon" style="background:' + U.escapeHtml(c.color) + ';width:34px;height:34px">' + icon(c.icon, 16) + '</div>' +
        '<div class="item-body"><span class="item-title">' + U.escapeHtml(c.name) + '</span></div>' +
        '<button class="btn btn-outline btn-sm" type="button" data-action="open-cat-edit" data-id="' + U.escapeHtml(c.id) + '" aria-label="Editar categoría">' + icon('edit', 14) + '</button>' +
      '</div>'
    ).join('');

    return (
      /* Cuentas */
      '<section class="card">' +
        '<div class="section-head">' +
          '<h2 class="section-title">Cuentas (Efectivo y Débito)</h2>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-account-new">' + icon('plus', 15) + ' Cuenta</button>' +
        '</div>' +
        '<div class="list">' + accHtml + '</div>' +
        '<p class="muted-note">Usa <b>Ajustar</b> para cuadrar tu billetera o cuenta bancaria en un paso sin alterar tus presupuestos.</p>' +
      '</section>' +

      /* Categorías */
      '<section class="card">' +
        '<div class="section-head">' +
          '<h2 class="section-title">Categorías</h2>' +
          '<button class="btn btn-primary btn-sm" type="button" data-action="open-cat-new">' + icon('plus', 15) + ' Categoría</button>' +
        '</div>' +
        '<div class="segmented in-modal" style="margin-bottom:10px">' +
          '<button class="seg-btn' + (uiState.catSettingsType === 'expense' ? ' active expense' : '') + '" type="button" data-action="cat-settings-type" data-type="expense">Gastos</button>' +
          '<button class="seg-btn' + (uiState.catSettingsType === 'income' ? ' active income' : '') + '" type="button" data-action="cat-settings-type" data-type="income">Ingresos</button>' +
        '</div>' +
        '<div class="list">' + catHtml + '</div>' +
      '</section>' +

      /* Respaldos y portabilidad */
      '<section class="card">' +
        '<div class="section-head">' +
          '<h2 class="section-title">Respaldo local y datos</h2>' +
        '</div>' +
        '<p class="muted-note" style="margin:0 0 10px">Último respaldo JSON: <b style="color:var(--text)">' + U.escapeHtml(lastBackupLabel) + '</b><br/>Todo se guarda exclusivamente en este dispositivo (esquema v' + Store.SCHEMA_VERSION + ').</p>' +
        '<div style="display:flex;flex-direction:column;gap:8px">' +
          '<button class="btn btn-primary btn-block" type="button" data-action="export-json">' + icon('download', 16) + ' Exportar respaldo completo (.json)</button>' +
          '<div class="form-grid-2">' +
            '<button class="btn btn-outline" type="button" data-action="import-json-trigger">' + icon('upload', 15) + ' Importar JSON</button>' +
            '<button class="btn btn-outline" type="button" data-action="export-csv">' + icon('download', 15) + ' Exportar CSV</button>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* Preferencias */
      '<section class="card">' +
        '<div class="section-head"><h2 class="section-title">Preferencias</h2></div>' +
        '<div class="field">' +
          '<label for="notice-days-select">Aviso anticipado para gastos fijos en Inicio</label>' +
          '<select class="select" id="notice-days-select" data-action="pref-notice-days">' +
            [0, 1, 2, 3, 5, 7, 10, 15].map((d) =>
              '<option value="' + d + '"' + (state.meta.recurringNoticeDays === d ? ' selected' : '') + '>' +
                (d === 0 ? 'Solo el mismo día o vencidos' : d + (d === 1 ? ' día antes' : ' días antes')) +
              '</option>'
            ).join('') +
          '</select>' +
        '</div>' +
        '<div class="settings-divider"></div>' +
        '<div class="form-grid-2">' +
          '<button class="btn btn-outline btn-sm" type="button" data-action="load-demo-confirm">Cargar ejemplo</button>' +
          '<button class="btn btn-danger btn-sm" type="button" data-action="reset-all-confirm">Reiniciar todo</button>' +
        '</div>' +
      '</section>'
    );
  }

  /* ==================== MODALES (Bottom Sheets) ==================== */
  function openModal(html, stateObj) {
    uiState.modal = stateObj || null;
    const backdrop = document.getElementById('modal-backdrop');
    const sheet = document.getElementById('modal-sheet');
    sheet.innerHTML = '<div class="modal-handle"></div>' + html;
    backdrop.classList.remove('hidden');
  }

  function closeModal() {
    uiState.modal = null;
    uiState.pendingImport = null;
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-sheet').innerHTML = '';
  }

  function modalHeader(title) {
    return (
      '<div class="modal-header">' +
        '<h3 class="modal-title">' + U.escapeHtml(title) + '</h3>' +
        '<button class="icon-btn" type="button" data-action="modal-close" aria-label="Cerrar">' + icon('close', 18) + '</button>' +
      '</div>'
    );
  }

  function setModalError(msg) {
    const el = document.getElementById('modal-error');
    if (!el) return;
    if (!msg) {
      el.classList.add('hidden');
      el.textContent = '';
    } else {
      el.textContent = msg;
      el.classList.remove('hidden');
    }
  }

  function colorSwatches(selected) {
    return '<div class="color-picker-row">' + Store.COLOR_CATALOG.map((c) =>
      '<button type="button" class="color-swatch' + (c === selected ? ' active' : '') + '" style="background:' + c + '" data-action="pick-color" data-color="' + c + '" aria-label="Color ' + c + '"></button>'
    ).join('') + '</div>';
  }

  function iconSwatches(selected) {
    return '<div class="icon-picker-grid">' + Store.ICON_CATALOG.map((ic) =>
      '<button type="button" class="icon-swatch' + (ic === selected ? ' active' : '') + '" data-action="pick-icon" data-icon="' + ic + '" aria-label="Ícono ' + ic + '">' + icon(ic, 18) + '</button>'
    ).join('') + '</div>';
  }

  /* ---- Modal Movimiento Rápido (+) / Edición ---- */
  function openTxModal(opts) {
    const o = opts || {};
    const accs = activeAccounts();
    if (!accs.length) {
      showToast('Primero crea una cuenta activa en Ajustes.');
      return;
    }

    let draft;
    if (o.txId) {
      const tx = Store.getState().transactions.find((t) => t.id === o.txId && !t.deletedAt);
      if (!tx) return;
      draft = {
        kind: 'tx',
        id: tx.id,
        type: tx.type,
        amount: String(tx.amount),
        date: tx.date,
        accountId: tx.accountId,
        toAccountId: tx.toAccountId || (accs.find((a) => a.id !== tx.accountId) || accs[0]).id,
        categoryId: tx.categoryId || '',
        note: tx.note || '',
        isAdjustment: tx.isAdjustment
      };
    } else {
      const defaultAcc = accs.some((a) => a.id === Store.getState().meta.lastAccountId)
        ? Store.getState().meta.lastAccountId
        : accs[0].id;
      const fromId = o.fromAccountId || defaultAcc;
      const toId = o.toAccountId || (accs.find((a) => a.id !== fromId) || accs[0]).id;
      const type = o.type || 'expense';
      const cats = activeCategories(type === 'income' ? 'income' : 'expense');
      draft = {
        kind: 'tx',
        id: null,
        type,
        amount: '',
        date: DU.todayISO(),
        accountId: fromId,
        toAccountId: toId,
        categoryId: cats[0] ? cats[0].id : '',
        note: '',
        isAdjustment: false
      };
    }
    renderTxModal(draft);
    setTimeout(() => {
      const input = document.getElementById('tx-amount-input');
      if (input && !draft.id) input.focus();
    }, 60);
  }

  function renderTxModal(draft) {
    const accs = activeAccounts();
    const isTransfer = draft.type === 'transfer';
    const cats = isTransfer ? [] : activeCategories(draft.type === 'income' ? 'income' : 'expense');
    if (!isTransfer && draft.categoryId && !cats.some((c) => c.id === draft.categoryId) && cats[0]) {
      draft.categoryId = cats[0].id;
    }

    const amountNum = U.sanitizeInt(draft.amount, 0, false);

    const accChips = accs.map((a) =>
      '<button type="button" class="chip' + (draft.accountId === a.id ? ' active' : '') + '" data-action="tx-pick-acc" data-id="' + U.escapeHtml(a.id) + '">' +
        '<span class="account-dot" style="background:' + U.escapeHtml(a.color) + '"></span>' + U.escapeHtml(a.name) +
      '</button>'
    ).join('');

    const toAccChips = accs.map((a) =>
      '<button type="button" class="chip' + (draft.toAccountId === a.id ? ' active' : '') + '" data-action="tx-pick-to-acc" data-id="' + U.escapeHtml(a.id) + '">' +
        '<span class="account-dot" style="background:' + U.escapeHtml(a.color) + '"></span>' + U.escapeHtml(a.name) +
      '</button>'
    ).join('');

    const catGrid = cats.map((c) =>
      '<button type="button" class="cat-tile' + (draft.categoryId === c.id ? ' active' : '') + '" data-action="tx-pick-cat" data-id="' + U.escapeHtml(c.id) + '">' +
        '<div class="cat-tile-icon" style="background:' + U.escapeHtml(c.color) + '">' + icon(c.icon, 16) + '</div>' +
        '<span>' + U.escapeHtml(c.name) + '</span>' +
      '</button>'
    ).join('');

    const html =
      modalHeader(draft.id ? 'Editar movimiento' : 'Nuevo movimiento') +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="tx-form" data-action="tx-submit">' +
        (!draft.isAdjustment
          ? '<div class="segmented in-modal" style="margin-bottom:12px">' +
              '<button type="button" class="seg-btn' + (draft.type === 'expense' ? ' active expense' : '') + '" data-action="tx-set-type" data-type="expense">Gasto</button>' +
              '<button type="button" class="seg-btn' + (draft.type === 'income' ? ' active income' : '') + '" data-action="tx-set-type" data-type="income">Ingreso</button>' +
              '<button type="button" class="seg-btn' + (draft.type === 'transfer' ? ' active transfer' : '') + '" data-action="tx-set-type" data-type="transfer">Traspaso</button>' +
            '</div>'
          : '<div class="banner info" style="margin-bottom:12px"><div class="banner-text">Este es un movimiento de <b>ajuste de saldo</b>.</div></div>') +
        '<div class="field">' +
          '<label for="tx-amount-input">Monto (CLP)</label>' +
          '<div class="amount-input-wrap">' +
            '<span class="amount-prefix">$</span>' +
            '<input id="tx-amount-input" class="amount-input" type="text" inputmode="numeric" placeholder="0" value="' + U.escapeHtml(draft.amount) + '" data-action="tx-amount-input" />' +
          '</div>' +
          '<div class="amount-preview tabular" id="tx-amount-preview">' + U.formatCLP(amountNum, false) + '</div>' +
          '<div class="chip-row" style="margin-top:6px">' +
            '<button type="button" class="chip" data-action="tx-add-quick" data-delta="1000">+$1.000</button>' +
            '<button type="button" class="chip" data-action="tx-add-quick" data-delta="5000">+$5.000</button>' +
            '<button type="button" class="chip" data-action="tx-add-quick" data-delta="10000">+$10.000</button>' +
            '<button type="button" class="chip" data-action="tx-add-quick" data-delta="0">Limpiar</button>' +
          '</div>' +
        '</div>' +
        '<div class="field">' +
          '<label>' + (isTransfer ? 'Cuenta origen' : 'Cuenta') + '</label>' +
          '<div class="chip-row">' + accChips + '</div>' +
        '</div>' +
        (isTransfer
          ? '<div class="field"><label>Cuenta destino</label><div class="chip-row">' + toAccChips + '</div></div>'
          : (!draft.isAdjustment
              ? '<div class="field"><label>Categoría</label><div class="cat-grid">' + catGrid + '</div></div>'
              : '')) +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="tx-date-input">Fecha</label><input id="tx-date-input" class="input" type="date" value="' + U.escapeHtml(draft.date) + '" /></div>' +
          '<div class="field"><label for="tx-note-input">Nota (opcional)</label><input id="tx-note-input" class="input" type="text" maxlength="140" placeholder="Ej. Almuerzo" value="' + U.escapeHtml(draft.note) + '" /></div>' +
        '</div>' +
        '<div class="modal-footer">' +
          (draft.id ? '<button type="button" class="btn btn-danger" style="flex:0 0 auto" data-action="tx-delete" data-id="' + U.escapeHtml(draft.id) + '">' + icon('trash', 16) + '</button>' : '') +
          '<button type="submit" class="btn btn-primary">' + (draft.id ? 'Guardar cambios' : 'Guardar') + '</button>' +
        '</div>' +
      '</form>';

    openModal(html, draft);
  }

  /* ---- Modal Confirmar/Ajustar Gasto Fijo ---- */
  function openConfirmRecurringModal(recId, periodKey) {
    const rec = Store.getState().recurring.find((r) => r.id === recId && !r.deletedAt);
    if (!rec) return;
    const accs = activeAccounts();
    const draft = {
      kind: 'rec-confirm',
      recId,
      periodKey,
      amount: String(rec.amount),
      accountId: accs.some((a) => a.id === rec.accountId) ? rec.accountId : (accs[0] ? accs[0].id : ''),
      date: DU.todayISO(),
      updateEstimate: false
    };

    const accOpts = accs.map((a) =>
      '<option value="' + U.escapeHtml(a.id) + '"' + (draft.accountId === a.id ? ' selected' : '') + '>' + U.escapeHtml(a.name) + '</option>'
    ).join('');

    openModal(
      modalHeader('Confirmar: ' + rec.name) +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="rec-confirm-form" data-action="rec-confirm-submit">' +
        '<p class="muted-note" style="margin:0 0 12px">Período: <b>' + U.escapeHtml(periodKey) + '</b> · Estimado actual: <b>' + money(rec.amount) + '</b></p>' +
        '<div class="field">' +
          '<label for="rc-amount-input">Monto final (CLP)</label>' +
          '<div class="amount-input-wrap"><span class="amount-prefix">$</span>' +
            '<input id="rc-amount-input" class="amount-input" type="text" inputmode="numeric" value="' + U.escapeHtml(draft.amount) + '" />' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="rc-acc-select">Cuenta</label><select id="rc-acc-select" class="select">' + accOpts + '</select></div>' +
          '<div class="field"><label for="rc-date-input">Fecha de pago</label><input id="rc-date-input" class="input" type="date" value="' + U.escapeHtml(draft.date) + '" /></div>' +
        '</div>' +
        '<label class="checkbox-row"><input id="rc-update-est" type="checkbox" /><span>Usar como nuevo monto estimado para próximos meses</span></label>' +
        '<div class="modal-footer">' +
          '<button type="button" class="btn btn-outline" data-action="modal-close">Cancelar</button>' +
          '<button type="submit" class="btn btn-success">' + icon('check', 16) + ' Confirmar</button>' +
        '</div>' +
      '</form>',
      draft
    );
  }

  /* ---- Modal Presupuesto ---- */
  function openBudgetModal(catId, budgetId) {
    const expCats = activeCategories('expense');
    if (!expCats.length) {
      showToast('Crea primero una categoría de gasto.');
      return;
    }
    const existing = budgetId ? Store.getState().budgets.find((b) => b.id === budgetId && !b.deletedAt) : null;
    const draft = {
      kind: 'budget',
      id: existing ? existing.id : null,
      categoryId: existing ? existing.categoryId : (catId || expCats[0].id),
      scope: existing && existing.month === uiState.selectedMonth ? 'month' : 'base',
      limit: existing ? String(existing.limit) : '',
      alertPct: existing ? existing.alertPct : 80
    };

    const catOpts = expCats.map((c) =>
      '<option value="' + U.escapeHtml(c.id) + '"' + (draft.categoryId === c.id ? ' selected' : '') + '>' + U.escapeHtml(c.name) + '</option>'
    ).join('');

    openModal(
      modalHeader(existing ? 'Editar presupuesto' : 'Nuevo presupuesto') +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="budget-form" data-action="budget-submit">' +
        '<div class="field"><label for="bud-cat">Categoría de gasto</label><select id="bud-cat" class="select">' + catOpts + '</select></div>' +
        '<div class="field"><label for="bud-limit">Tope mensual (CLP)</label><input id="bud-limit" class="input tabular" type="text" inputmode="numeric" placeholder="Ej. 120000" value="' + U.escapeHtml(draft.limit) + '" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="bud-scope">Aplicar a</label>' +
            '<select id="bud-scope" class="select">' +
              '<option value="base"' + (draft.scope === 'base' ? ' selected' : '') + '>Base (todos los meses)</option>' +
              '<option value="month"' + (draft.scope === 'month' ? ' selected' : '') + '>Solo ' + U.escapeHtml(DU.formatMonthLabel(uiState.selectedMonth)) + '</option>' +
            '</select>' +
          '</div>' +
          '<div class="field"><label for="bud-alert">Alerta desde (%)</label>' +
            '<input id="bud-alert" class="input tabular" type="number" min="10" max="100" value="' + draft.alertPct + '" />' +
          '</div>' +
        '</div>' +
        '<p class="muted-note">Si guardas como <b>Solo ' + U.escapeHtml(DU.formatMonthLabel(uiState.selectedMonth)) + '</b>, reemplaza al límite base únicamente en este mes.</p>' +
        '<div class="modal-footer">' +
          (existing ? '<button type="button" class="btn btn-danger" style="flex:0 0 auto" data-action="budget-delete" data-id="' + U.escapeHtml(existing.id) + '">' + icon('trash', 16) + '</button>' : '') +
          '<button type="submit" class="btn btn-primary">Guardar tope</button>' +
        '</div>' +
      '</form>',
      draft
    );
  }

  /* ---- Modal Gasto/Ingreso Fijo ---- */
  function openRecurringModal(recId) {
    const existing = recId ? Store.getState().recurring.find((r) => r.id === recId && !r.deletedAt) : null;
    const accs = activeAccounts();
    const type = existing ? existing.type : 'expense';
    const cats = activeCategories(type);

    const draft = {
      kind: 'recurring',
      id: existing ? existing.id : null,
      name: existing ? existing.name : '',
      type,
      amount: existing ? String(existing.amount) : '',
      frequency: existing ? existing.frequency : 'monthly',
      dueDay: existing ? existing.dueDay : Number(DU.todayISO().slice(8, 10)),
      startDate: existing ? existing.startDate : DU.todayISO(),
      accountId: existing ? existing.accountId : (accs[0] ? accs[0].id : ''),
      categoryId: existing ? (existing.categoryId || '') : (cats[0] ? cats[0].id : ''),
      active: existing ? existing.active : true
    };
    renderRecurringModal(draft);
  }

  function renderRecurringModal(draft) {
    const accs = activeAccounts();
    const cats = activeCategories(draft.type);
    if (draft.categoryId && !cats.some((c) => c.id === draft.categoryId) && cats[0]) draft.categoryId = cats[0].id;

    const accOpts = accs.map((a) =>
      '<option value="' + U.escapeHtml(a.id) + '"' + (draft.accountId === a.id ? ' selected' : '') + '>' + U.escapeHtml(a.name) + '</option>'
    ).join('');
    const catOpts = cats.map((c) =>
      '<option value="' + U.escapeHtml(c.id) + '"' + (draft.categoryId === c.id ? ' selected' : '') + '>' + U.escapeHtml(c.name) + '</option>'
    ).join('');

    openModal(
      modalHeader(draft.id ? 'Editar fijo' : 'Nuevo gasto o ingreso fijo') +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="rec-form" data-action="rec-submit">' +
        '<div class="segmented in-modal" style="margin-bottom:12px">' +
          '<button type="button" class="seg-btn' + (draft.type === 'expense' ? ' active expense' : '') + '" data-action="rec-set-type" data-type="expense">Gasto fijo</button>' +
          '<button type="button" class="seg-btn' + (draft.type === 'income' ? ' active income' : '') + '" data-action="rec-set-type" data-type="income">Ingreso fijo</button>' +
        '</div>' +
        '<div class="field"><label for="rec-name">Nombre</label><input id="rec-name" class="input" type="text" maxlength="60" placeholder="Ej. Internet hogar, Arriendo, Sueldo" value="' + U.escapeHtml(draft.name) + '" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="rec-amount">Monto estimado (CLP)</label><input id="rec-amount" class="input tabular" type="text" inputmode="numeric" placeholder="25000" value="' + U.escapeHtml(draft.amount) + '" /></div>' +
          '<div class="field"><label for="rec-freq">Frecuencia</label>' +
            '<select id="rec-freq" class="select" data-action="rec-freq-change">' +
              '<option value="monthly"' + (draft.frequency === 'monthly' ? ' selected' : '') + '>Mensual</option>' +
              '<option value="biweekly"' + (draft.frequency === 'biweekly' ? ' selected' : '') + '>Quincenal (14 días)</option>' +
              '<option value="weekly"' + (draft.frequency === 'weekly' ? ' selected' : '') + '>Semanal (7 días)</option>' +
              '<option value="yearly"' + (draft.frequency === 'yearly' ? ' selected' : '') + '>Anual</option>' +
            '</select>' +
          '</div>' +
        '</div>' +
        '<div class="form-grid-2">' +
          (draft.frequency === 'monthly'
            ? '<div class="field"><label for="rec-day">Día de pago (1-31)</label><input id="rec-day" class="input tabular" type="number" min="1" max="31" value="' + draft.dueDay + '" /></div>'
            : '<div class="field"><label for="rec-start">Fecha de referencia</label><input id="rec-start" class="input" type="date" value="' + U.escapeHtml(draft.startDate) + '" /></div>') +
          '<div class="field"><label for="rec-acc">Cuenta</label><select id="rec-acc" class="select">' + accOpts + '</select></div>' +
        '</div>' +
        '<div class="field"><label for="rec-cat">Categoría</label><select id="rec-cat" class="select">' + catOpts + '</select></div>' +
        (draft.frequency === 'monthly'
          ? '<div class="field"><label for="rec-start">Vigente desde</label><input id="rec-start" class="input" type="date" value="' + U.escapeHtml(draft.startDate) + '" /></div>'
          : '') +
        (draft.id ? '<label class="checkbox-row"><input id="rec-active" type="checkbox"' + (draft.active ? ' checked' : '') + ' /><span>Regla activa</span></label>' : '') +
        '<div class="modal-footer">' +
          (draft.id ? '<button type="button" class="btn btn-danger" style="flex:0 0 auto" data-action="rec-delete" data-id="' + U.escapeHtml(draft.id) + '">' + icon('trash', 16) + '</button>' : '') +
          '<button type="submit" class="btn btn-primary">Guardar fijo</button>' +
        '</div>' +
      '</form>',
      draft
    );
  }

  /* ---- Modal Meta / Bolsillo virtual ---- */
  function openGoalModal(goalId) {
    const existing = goalId ? Store.getState().goals.find((g) => g.id === goalId && !g.deletedAt) : null;
    const draft = {
      kind: 'goal',
      id: existing ? existing.id : null,
      name: existing ? existing.name : '',
      targetAmount: existing ? String(existing.targetAmount) : '',
      targetDate: existing ? (existing.targetDate || '') : '',
      mode: existing ? existing.mode : 'virtual',
      linkedAccountId: existing ? (existing.linkedAccountId || '') : '',
      icon: existing ? existing.icon : 'piggy',
      color: existing ? existing.color : '#6366f1'
    };
    renderGoalModal(draft);
  }

  function renderGoalModal(draft) {
    const accs = activeAccounts();
    const accOpts = accs.map((a) =>
      '<option value="' + U.escapeHtml(a.id) + '"' + (draft.linkedAccountId === a.id ? ' selected' : '') + '>' + U.escapeHtml(a.name) + ' (' + U.escapeHtml(ACCOUNT_TYPE_LABELS[a.type]) + ')</option>'
    ).join('');

    openModal(
      modalHeader(draft.id ? 'Editar meta' : 'Nueva meta / bolsillo') +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="goal-form" data-action="goal-submit">' +
        '<div class="field"><label for="goal-name">Nombre de la meta</label><input id="goal-name" class="input" type="text" maxlength="50" placeholder="Ej. Fondo de emergencia" value="' + U.escapeHtml(draft.name) + '" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="goal-target">Objetivo (CLP)</label><input id="goal-target" class="input tabular" type="text" inputmode="numeric" placeholder="500000" value="' + U.escapeHtml(draft.targetAmount) + '" /></div>' +
          '<div class="field"><label for="goal-date">Fecha límite (opc.)</label><input id="goal-date" class="input" type="date" value="' + U.escapeHtml(draft.targetDate) + '" /></div>' +
        '</div>' +
        '<div class="field">' +
          '<label>Modo de ahorro</label>' +
          '<div class="segmented in-modal">' +
            '<button type="button" class="seg-btn' + (draft.mode === 'virtual' ? ' active' : '') + '" data-action="goal-set-mode" data-mode="virtual">Bolsillo virtual</button>' +
            '<button type="button" class="seg-btn' + (draft.mode === 'linked' ? ' active' : '') + '" data-action="goal-set-mode" data-mode="linked">Vincular cuenta</button>' +
          '</div>' +
          (draft.mode === 'linked'
            ? '<select id="goal-linked-acc" class="select" style="margin-top:8px">' + accOpts + '</select><p class="muted-note">Su saldo será el saldo real de esa cuenta (sin duplicar en tu Libre real).</p>'
            : '<p class="muted-note">El dinero sigue en tu cuenta real, pero se aparta en tu cálculo de <b>Libre real</b>.</p>') +
        '</div>' +
        '<div class="field"><label>Color</label>' + colorSwatches(draft.color) + '</div>' +
        '<div class="field"><label>Ícono</label>' + iconSwatches(draft.icon) + '</div>' +
        '<div class="modal-footer">' +
          (draft.id ? '<button type="button" class="btn btn-danger" style="flex:0 0 auto" data-action="goal-delete" data-id="' + U.escapeHtml(draft.id) + '">' + icon('trash', 16) + '</button>' : '') +
          '<button type="submit" class="btn btn-primary">Guardar meta</button>' +
        '</div>' +
      '</form>',
      draft
    );
  }

  /* ---- Modal Abono / Retiro bolsillo virtual ---- */
  function openGoalMoveModal(goalId, type) {
    const goal = Store.getState().goals.find((g) => g.id === goalId && !g.deletedAt);
    if (!goal) return;
    const balance = Engine.getGoalBalance(Store.getState(), goal);
    const isWithdraw = type === 'withdraw';

    openModal(
      modalHeader((isWithdraw ? 'Retirar de: ' : 'Abonar a: ') + goal.name) +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="goal-move-form" data-action="goal-move-submit">' +
        '<p class="muted-note" style="margin:0 0 12px">Reservado actualmente: <b class="tabular" style="color:var(--text)">' + money(balance) + '</b> / ' + money(goal.targetAmount) + '</p>' +
        '<div class="field"><label for="gm-amount">Monto (CLP)</label><input id="gm-amount" class="amount-input" style="padding-left:14px" type="text" inputmode="numeric" placeholder="0" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="gm-date">Fecha</label><input id="gm-date" class="input" type="date" value="' + DU.todayISO() + '" /></div>' +
          '<div class="field"><label for="gm-note">Nota (opcional)</label><input id="gm-note" class="input" type="text" maxlength="100" placeholder="Ej. Ahorro semanal" /></div>' +
        '</div>' +
        '<div class="modal-footer">' +
          '<button type="button" class="btn btn-outline" data-action="modal-close">Cancelar</button>' +
          '<button type="submit" class="btn btn-primary">' + (isWithdraw ? 'Retirar al libre' : 'Reservar') + '</button>' +
        '</div>' +
      '</form>',
      { kind: 'goal-move', goalId, type, currentBalance: balance }
    );
  }

  /* ---- Modal Historial bolsillo virtual ---- */
  function openGoalHistoryModal(goalId) {
    const goal = Store.getState().goals.find((g) => g.id === goalId && !g.deletedAt);
    if (!goal) return;
    const moves = Engine.activeOnly(Store.getState().goalMoves)
      .filter((m) => m.goalId === goalId)
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    const body = moves.length
      ? '<div class="list">' + moves.map((m) =>
          '<div class="item-row">' +
            '<div class="item-body">' +
              '<span class="item-title">' + (m.type === 'deposit' ? 'Abono' : 'Retiro') + (m.note ? ' · ' + U.escapeHtml(m.note) : '') + '</span>' +
              '<span class="item-sub">' + DU.formatShortDate(m.date) + ' ' + m.date.slice(0, 4) + '</span>' +
            '</div>' +
            '<span class="item-amount tabular ' + (m.type === 'deposit' ? 'text-green' : 'text-red') + '">' + signedMoney(m.type === 'deposit' ? m.amount : -m.amount) + '</span>' +
            '<button class="btn btn-danger btn-sm" type="button" data-action="goal-move-delete" data-id="' + U.escapeHtml(m.id) + '" data-goal-id="' + U.escapeHtml(goalId) + '" aria-label="Borrar movimiento">' + icon('trash', 14) + '</button>' +
          '</div>'
        ).join('') + '</div>'
      : '<div class="empty-state"><p>Aún no hay abonos ni retiros en este bolsillo.</p></div>';

    openModal(modalHeader('Historial: ' + goal.name) + body, { kind: 'goal-history', goalId });
  }

  /* ---- Modal Cuenta ---- */
  function openAccountModal(accId) {
    const existing = accId ? Store.getState().accounts.find((a) => a.id === accId && !a.deletedAt) : null;
    const draft = {
      kind: 'account',
      id: existing ? existing.id : null,
      name: existing ? existing.name : '',
      type: existing ? existing.type : 'debit',
      initialBalance: existing ? String(existing.initialBalance) : '0',
      icon: existing ? existing.icon : 'bank',
      color: existing ? existing.color : '#0ea5e9',
      archived: existing ? existing.archived : false
    };
    renderAccountModal(draft);
  }

  function renderAccountModal(draft) {
    openModal(
      modalHeader(draft.id ? 'Editar cuenta' : 'Nueva cuenta') +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="account-form" data-action="account-submit">' +
        '<div class="field"><label for="acc-name">Nombre</label><input id="acc-name" class="input" type="text" maxlength="40" placeholder="Ej. CuentaRUT, Billetera, Ahorro" value="' + U.escapeHtml(draft.name) + '" /></div>' +
        '<div class="form-grid-2">' +
          '<div class="field"><label for="acc-type">Tipo</label>' +
            '<select id="acc-type" class="select">' +
              '<option value="cash"' + (draft.type === 'cash' ? ' selected' : '') + '>Efectivo</option>' +
              '<option value="debit"' + (draft.type === 'debit' ? ' selected' : '') + '>Débito / Vista</option>' +
              '<option value="savings"' + (draft.type === 'savings' ? ' selected' : '') + '>Ahorro</option>' +
            '</select>' +
          '</div>' +
          '<div class="field"><label for="acc-init">Saldo inicial (CLP)</label><input id="acc-init" class="input tabular" type="text" inputmode="numeric" value="' + U.escapeHtml(draft.initialBalance) + '" /></div>' +
        '</div>' +
        '<div class="field"><label>Color</label>' + colorSwatches(draft.color) + '</div>' +
        '<div class="field"><label>Ícono</label>' + iconSwatches(draft.icon) + '</div>' +
        (draft.id ? '<label class="checkbox-row"><input id="acc-archived" type="checkbox"' + (draft.archived ? ' checked' : '') + ' /><span>Archivar cuenta (oculta en selectores nuevos)</span></label>' : '') +
        '<div class="modal-footer">' +
          '<button type="button" class="btn btn-outline" data-action="modal-close">Cancelar</button>' +
          '<button type="submit" class="btn btn-primary">Guardar cuenta</button>' +
        '</div>' +
      '</form>',
      draft
    );
  }

  /* ---- Modal Ajustar saldo real (Cuadrar caja) ---- */
  function openAdjustBalanceModal(accId) {
    const acc = findAccount(accId);
    if (!acc) return;
    const current = Engine.getAccountBalance(Store.getState(), accId);
    openModal(
      modalHeader('Ajustar saldo: ' + acc.name) +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="adjust-form" data-action="adjust-submit">' +
        '<p class="muted-note" style="margin:0 0 12px">Saldo registrado hoy: <b class="tabular" style="color:var(--text)">' + money(current) + '</b>.<br/>Escribe cuánto tienes realmente y crearemos un movimiento de ajuste por la diferencia.</p>' +
        '<div class="field"><label for="adj-real">Saldo real actual (CLP)</label><input id="adj-real" class="amount-input" style="padding-left:14px" type="text" inputmode="numeric" value="' + current + '" /></div>' +
        '<div class="field"><label for="adj-note">Nota (opcional)</label><input id="adj-note" class="input" type="text" maxlength="100" placeholder="Ej. Cuadre de efectivo" value="Cuadre de saldo" /></div>' +
        '<div class="modal-footer">' +
          '<button type="button" class="btn btn-outline" data-action="modal-close">Cancelar</button>' +
          '<button type="submit" class="btn btn-primary">Cuadrar saldo</button>' +
        '</div>' +
      '</form>',
      { kind: 'adjust', accountId: accId, currentBalance: current }
    );
  }

  /* ---- Modal Categoría ---- */
  function openCategoryModal(catId) {
    const existing = catId ? Store.getState().categories.find((c) => c.id === catId && !c.deletedAt) : null;
    const draft = {
      kind: 'category',
      id: existing ? existing.id : null,
      name: existing ? existing.name : '',
      type: existing ? existing.type : uiState.catSettingsType,
      icon: existing ? existing.icon : 'tag',
      color: existing ? existing.color : '#0ea5e9'
    };
    renderCategoryModal(draft);
  }

  function renderCategoryModal(draft) {
    openModal(
      modalHeader(draft.id ? 'Editar categoría' : 'Nueva categoría') +
      '<div id="modal-error" class="form-error hidden"></div>' +
      '<form id="cat-form" data-action="cat-submit">' +
        '<div class="field"><label for="cat-name">Nombre</label><input id="cat-name" class="input" type="text" maxlength="40" placeholder="Ej. Mascota, Farmacia, Educación" value="' + U.escapeHtml(draft.name) + '" /></div>' +
        (!draft.id
          ? '<div class="field"><label>Tipo</label><div class="segmented in-modal">' +
              '<button type="button" class="seg-btn' + (draft.type === 'expense' ? ' active expense' : '') + '" data-action="cat-set-type" data-type="expense">Gasto</button>' +
              '<button type="button" class="seg-btn' + (draft.type === 'income' ? ' active income' : '') + '" data-action="cat-set-type" data-type="income">Ingreso</button>' +
            '</div></div>'
          : '') +
        '<div class="field"><label>Color</label>' + colorSwatches(draft.color) + '</div>' +
        '<div class="field"><label>Ícono</label>' + iconSwatches(draft.icon) + '</div>' +
        '<div class="modal-footer">' +
          (draft.id ? '<button type="button" class="btn btn-danger" style="flex:0 0 auto" data-action="cat-delete" data-id="' + U.escapeHtml(draft.id) + '">' + icon('trash', 16) + '</button>' : '') +
          '<button type="submit" class="btn btn-primary">Guardar categoría</button>' +
        '</div>' +
      '</form>',
      draft
    );
  }

  /* ---- Modal confirmación genérica ---- */
  function openConfirmModal(title, message, confirmLabel, confirmAction, isDanger) {
    openModal(
      modalHeader(title) +
      '<p style="margin:0 0 14px;color:var(--text-muted);font-size:0.9rem">' + U.escapeHtml(message) + '</p>' +
      '<div class="modal-footer">' +
        '<button type="button" class="btn btn-outline" data-action="modal-close">Cancelar</button>' +
        '<button type="button" class="btn ' + (isDanger ? 'btn-danger-solid' : 'btn-primary') + '" data-action="' + confirmAction + '">' + U.escapeHtml(confirmLabel) + '</button>' +
      '</div>',
      { kind: 'confirm' }
    );
  }

  /* ---- Modal vista previa de importación JSON ---- */
  function openImportPreviewModal(preview) {
    uiState.pendingImport = preview.state;
    const c = preview.counts;
    openModal(
      modalHeader('Importar respaldo JSON') +
      '<div class="stats-grid" style="margin-bottom:10px">' +
        '<div class="stat-tile"><span class="stat-label">Movimientos</span><span class="stat-value tabular">' + c.transactions + '</span></div>' +
        '<div class="stat-tile"><span class="stat-label">Cuentas</span><span class="stat-value tabular">' + c.accounts + '</span></div>' +
        '<div class="stat-tile"><span class="stat-label">Metas</span><span class="stat-value tabular">' + c.goals + '</span></div>' +
      '</div>' +
      '<p class="muted-note" style="margin-bottom:12px">Categorías: ' + c.categories + ' · Presupuestos: ' + c.budgets + ' · Fijos: ' + c.recurring + '.<br/><b>Combinar</b> conserva la versión más reciente de cada registro según su fecha de edición. <b>Reemplazar</b> sobrescribe todo.</p>' +
      '<div class="modal-footer">' +
        '<button type="button" class="btn btn-outline" data-action="import-apply-merge">Combinar</button>' +
        '<button type="button" class="btn btn-primary" data-action="import-apply-replace">Reemplazar todo</button>' +
      '</div>',
      { kind: 'import-preview' }
    );
  }

  /* ==================== Acciones centralizadas ==================== */
  function confirmRecurringFast(recId, periodKey) {
    const rec = Store.getState().recurring.find((r) => r.id === recId && !r.deletedAt);
    if (!rec) return;
    const accs = activeAccounts();
    const accountId = accs.some((a) => a.id === rec.accountId) ? rec.accountId : (accs[0] ? accs[0].id : '');
    if (!accountId) {
      showToast('No hay cuentas activas para registrar este pago.');
      return;
    }
    const created = Store.saveTransaction({
      type: rec.type,
      amount: rec.amount,
      date: DU.todayISO(),
      accountId,
      toAccountId: null,
      categoryId: rec.categoryId,
      note: rec.name,
      recurringId: rec.id,
      recurringPeriod: periodKey,
      isAdjustment: false
    });
    render();
    showToast('Confirmado: ' + rec.name + ' (' + U.formatCLP(rec.amount, false) + ')', () => {
      if (created) Store.deleteTransaction(created.id);
      render();
    });
  }

  function syncDraftFieldsFromDOM() {
    const d = uiState.modal;
    if (!d) return;
    if (d.kind === 'tx') {
      const a = document.getElementById('tx-amount-input');
      const dt = document.getElementById('tx-date-input');
      const n = document.getElementById('tx-note-input');
      if (a) d.amount = a.value;
      if (dt) d.date = dt.value;
      if (n) d.note = n.value;
    } else if (d.kind === 'recurring') {
      const nm = document.getElementById('rec-name');
      const am = document.getElementById('rec-amount');
      const dy = document.getElementById('rec-day');
      const st = document.getElementById('rec-start');
      const ac = document.getElementById('rec-acc');
      const ct = document.getElementById('rec-cat');
      const fr = document.getElementById('rec-freq');
      const act = document.getElementById('rec-active');
      if (nm) d.name = nm.value;
      if (am) d.amount = am.value;
      if (dy) d.dueDay = U.sanitizeInt(dy.value, 1, false);
      if (st) d.startDate = st.value;
      if (ac) d.accountId = ac.value;
      if (ct) d.categoryId = ct.value;
      if (fr) d.frequency = fr.value;
      if (act) d.active = act.checked;
    } else if (d.kind === 'goal') {
      const nm = document.getElementById('goal-name');
      const tg = document.getElementById('goal-target');
      const dt = document.getElementById('goal-date');
      const la = document.getElementById('goal-linked-acc');
      if (nm) d.name = nm.value;
      if (tg) d.targetAmount = tg.value;
      if (dt) d.targetDate = dt.value;
      if (la) d.linkedAccountId = la.value;
    } else if (d.kind === 'account') {
      const nm = document.getElementById('acc-name');
      const tp = document.getElementById('acc-type');
      const ib = document.getElementById('acc-init');
      const ar = document.getElementById('acc-archived');
      if (nm) d.name = nm.value;
      if (tp) d.type = tp.value;
      if (ib) d.initialBalance = ib.value;
      if (ar) d.archived = ar.checked;
    } else if (d.kind === 'category') {
      const nm = document.getElementById('cat-name');
      if (nm) d.name = nm.value;
    }
  }

  function handleClick(e) {
    const target = e.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'modal-backdrop-click') {
      if (e.target === target) closeModal();
      return;
    }
    if (action === 'modal-close') { closeModal(); return; }
    if (action === 'toast-undo') {
      const fn = uiState.lastUndoFn;
      uiState.lastUndoFn = null;
      document.getElementById('toast-container').innerHTML = '';
      if (fn) fn();
      return;
    }

    /* Navegación global */
    if (action === 'nav-tab') {
      uiState.activeTab = target.dataset.tab;
      render();
      return;
    }
    if (action === 'goto-plan') {
      uiState.activeTab = 'plan';
      uiState.planSubTab = target.dataset.subtab || 'budgets';
      render();
      return;
    }
    if (action === 'plan-subtab') {
      uiState.planSubTab = target.dataset.subtab;
      render();
      return;
    }
    if (action === 'month-prev') {
      uiState.selectedMonth = DU.shiftMonth(uiState.selectedMonth, -1);
      render();
      return;
    }
    if (action === 'month-next') {
      uiState.selectedMonth = DU.shiftMonth(uiState.selectedMonth, 1);
      render();
      return;
    }
    if (action === 'month-current') {
      uiState.selectedMonth = DU.currentMonth();
      render();
      return;
    }
    if (action === 'toggle-privacy') {
      Store.touchMeta({ hideBalances: !hideBalances() });
      render();
      return;
    }
    if (action === 'toggle-theme') {
      const next = Store.getState().meta.theme === 'light' ? 'dark' : 'light';
      Store.touchMeta({ theme: next });
      render();
      return;
    }

    /* Filtros y atajos */
    if (action === 'filter-by-account') {
      uiState.txFilters.accountId = target.dataset.id;
      uiState.activeTab = 'transactions';
      render();
      return;
    }
    if (action === 'clear-filters') {
      uiState.txFilters = { search: '', type: 'all', accountId: 'all', categoryId: 'all' };
      render();
      return;
    }
    if (action === 'cat-settings-type') {
      uiState.catSettingsType = target.dataset.type;
      render();
      return;
    }

    /* Movimientos */
    if (action === 'open-tx-new') { openTxModal(); return; }
    if (action === 'open-tx-edit') { openTxModal({ txId: target.dataset.id }); return; }
    if (action === 'tx-set-type') {
      syncDraftFieldsFromDOM();
      uiState.modal.type = target.dataset.type;
      renderTxModal(uiState.modal);
      return;
    }
    if (action === 'tx-pick-acc') {
      syncDraftFieldsFromDOM();
      uiState.modal.accountId = target.dataset.id;
      renderTxModal(uiState.modal);
      return;
    }
    if (action === 'tx-pick-to-acc') {
      syncDraftFieldsFromDOM();
      uiState.modal.toAccountId = target.dataset.id;
      renderTxModal(uiState.modal);
      return;
    }
    if (action === 'tx-pick-cat') {
      syncDraftFieldsFromDOM();
      uiState.modal.categoryId = target.dataset.id;
      renderTxModal(uiState.modal);
      return;
    }
    if (action === 'tx-add-quick') {
      const delta = Number(target.dataset.delta);
      const input = document.getElementById('tx-amount-input');
      if (!input) return;
      const next = delta === 0 ? 0 : U.sanitizeInt(input.value, 0, false) + delta;
      input.value = next ? String(next) : '';
      uiState.modal.amount = input.value;
      const prev = document.getElementById('tx-amount-preview');
      if (prev) prev.textContent = U.formatCLP(next, false);
      return;
    }
    if (action === 'tx-delete') {
      const id = target.dataset.id;
      Store.deleteTransaction(id);
      closeModal();
      render();
      showToast('Movimiento eliminado.', () => {
        Store.restoreItem('transactions', id);
        render();
      });
      return;
    }

    /* Fijos / Recurrentes */
    if (action === 'rec-confirm-fast') {
      confirmRecurringFast(target.dataset.id, target.dataset.period);
      return;
    }
    if (action === 'rec-adjust-open') {
      openConfirmRecurringModal(target.dataset.id, target.dataset.period);
      return;
    }
    if (action === 'rec-skip') {
      const id = target.dataset.id;
      const period = target.dataset.period;
      Store.setRecurringSkipped(id, period, true);
      render();
      showToast('Período omitido.', () => {
        Store.setRecurringSkipped(id, period, false);
        render();
      });
      return;
    }
    if (action === 'rec-unskip') {
      Store.setRecurringSkipped(target.dataset.id, target.dataset.period, false);
      render();
      showToast('Fijo reactivado para este período.');
      return;
    }
    if (action === 'open-rec-new') { openRecurringModal(null); return; }
    if (action === 'open-rec-edit') { openRecurringModal(target.dataset.id); return; }
    if (action === 'rec-set-type') {
      syncDraftFieldsFromDOM();
      uiState.modal.type = target.dataset.type;
      renderRecurringModal(uiState.modal);
      return;
    }
    if (action === 'rec-delete') {
      const id = target.dataset.id;
      Store.deleteRecurring(id);
      closeModal();
      render();
      showToast('Regla eliminada.', () => {
        Store.restoreItem('recurring', id);
        render();
      });
      return;
    }

    /* Presupuestos */
    if (action === 'open-budget-new') { openBudgetModal(null, null); return; }
    if (action === 'open-budget-edit') { openBudgetModal(target.dataset.catId, target.dataset.budgetId); return; }
    if (action === 'budget-delete') {
      const id = target.dataset.id;
      Store.deleteBudget(id);
      closeModal();
      render();
      showToast('Presupuesto eliminado.', () => {
        Store.restoreItem('budgets', id);
        render();
      });
      return;
    }

    /* Metas / Bolsillos */
    if (action === 'open-goal-new') { openGoalModal(null); return; }
    if (action === 'open-goal-edit') { openGoalModal(target.dataset.id); return; }
    if (action === 'goal-set-mode') {
      syncDraftFieldsFromDOM();
      uiState.modal.mode = target.dataset.mode;
      if (uiState.modal.mode === 'linked' && !uiState.modal.linkedAccountId) {
        const accs = activeAccounts();
        const sav = accs.find((a) => a.type === 'savings') || accs[0];
        if (sav) uiState.modal.linkedAccountId = sav.id;
      }
      renderGoalModal(uiState.modal);
      return;
    }
    if (action === 'goal-delete') {
      const id = target.dataset.id;
      Store.deleteGoal(id);
      closeModal();
      render();
      showToast('Meta eliminada.', () => {
        Store.restoreItem('goals', id);
        render();
      });
      return;
    }
    if (action === 'open-goal-move') { openGoalMoveModal(target.dataset.id, target.dataset.type); return; }
    if (action === 'open-goal-history') { openGoalHistoryModal(target.dataset.id); return; }
    if (action === 'goal-move-delete') {
      const id = target.dataset.id;
      const goalId = target.dataset.goalId;
      Store.deleteGoalMove(id);
      render();
      openGoalHistoryModal(goalId);
      showToast('Movimiento de bolsillo eliminado.', () => {
        Store.restoreItem('goalMoves', id);
        render();
      });
      return;
    }
    if (action === 'goal-transfer-shortcut') {
      openTxModal({ type: 'transfer', toAccountId: target.dataset.accId });
      return;
    }

    /* Cuentas y Categorías */
    if (action === 'open-account-new') { openAccountModal(null); return; }
    if (action === 'open-account-edit') { openAccountModal(target.dataset.id); return; }
    if (action === 'open-adjust-balance') { openAdjustBalanceModal(target.dataset.id); return; }
    if (action === 'open-cat-new') { openCategoryModal(null); return; }
    if (action === 'open-cat-edit') { openCategoryModal(target.dataset.id); return; }
    if (action === 'cat-set-type') {
      syncDraftFieldsFromDOM();
      uiState.modal.type = target.dataset.type;
      renderCategoryModal(uiState.modal);
      return;
    }
    if (action === 'cat-delete') {
      const id = target.dataset.id;
      Store.deleteCategory(id);
      closeModal();
      render();
      showToast('Categoría eliminada.', () => {
        Store.restoreItem('categories', id);
        render();
      });
      return;
    }

    /* Selectores visuales en modales */
    if (action === 'pick-color' && uiState.modal) {
      syncDraftFieldsFromDOM();
      uiState.modal.color = target.dataset.color;
      if (uiState.modal.kind === 'goal') renderGoalModal(uiState.modal);
      else if (uiState.modal.kind === 'account') renderAccountModal(uiState.modal);
      else if (uiState.modal.kind === 'category') renderCategoryModal(uiState.modal);
      return;
    }
    if (action === 'pick-icon' && uiState.modal) {
      syncDraftFieldsFromDOM();
      uiState.modal.icon = target.dataset.icon;
      if (uiState.modal.kind === 'goal') renderGoalModal(uiState.modal);
      else if (uiState.modal.kind === 'account') renderAccountModal(uiState.modal);
      else if (uiState.modal.kind === 'category') renderCategoryModal(uiState.modal);
      return;
    }

    /* Respaldo JSON / CSV / Ejemplo / Reset */
    if (action === 'export-json') {
      const data = Store.exportJSON();
      triggerDownload('finanzas-respaldo-' + DU.todayISO() + '.json', data, 'application/json');
      render();
      showToast('Respaldo JSON descargado.');
      return;
    }
    if (action === 'export-csv') {
      const csv = Store.exportCSV();
      triggerDownload('finanzas-movimientos-' + DU.todayISO() + '.csv', csv, 'text/csv;charset=utf-8');
      showToast('Movimientos exportados a CSV.');
      return;
    }
    if (action === 'import-json-trigger') {
      const input = document.getElementById('import-json-input');
      input.value = '';
      input.click();
      return;
    }
    if (action === 'import-apply-merge' || action === 'import-apply-replace') {
      if (!uiState.pendingImport) return;
      const mode = action === 'import-apply-merge' ? 'merge' : 'replace';
      Store.applyImport(uiState.pendingImport, mode);
      closeModal();
      render();
      showToast(mode === 'merge' ? 'Datos combinados correctamente.' : 'Respaldo restaurado.');
      return;
    }
    if (action === 'load-demo-confirm') {
      openConfirmModal(
        'Cargar datos de ejemplo',
        'Esto reemplazará los datos actuales por un mes de ejemplo con efectivo, débito, presupuestos, gastos fijos y bolsillos virtuales.',
        'Cargar ejemplo',
        'load-demo-apply',
        false
      );
      return;
    }
    if (action === 'load-demo-apply') {
      Store.loadDemoData();
      uiState.selectedMonth = DU.currentMonth();
      closeModal();
      render();
      showToast('Ejemplo cargado.');
      return;
    }
    if (action === 'reset-all-confirm') {
      openConfirmModal(
        'Reiniciar todos los datos',
        'Se borrarán movimientos, presupuestos, gastos fijos y metas guardados en este dispositivo. Exporta un respaldo JSON antes si los necesitas.',
        'Borrar todo',
        'reset-all-apply',
        true
      );
      return;
    }
    if (action === 'reset-all-apply') {
      Store.resetAll();
      uiState.txFilters = { search: '', type: 'all', accountId: 'all', categoryId: 'all' };
      closeModal();
      render();
      showToast('App reiniciada en limpio.');
    }
  }

  function handleInput(e) {
    const el = e.target;
    const action = el.dataset.action;
    if (action === 'tx-filter-search') {
      uiState.txFilters.search = el.value;
      const pos = el.selectionStart;
      render();
      const refocused = document.getElementById('tx-search-input');
      if (refocused) {
        refocused.focus();
        try { refocused.setSelectionRange(pos, pos); } catch (err) { /* ignore */ }
      }
      return;
    }
    if (action === 'tx-amount-input') {
      const val = U.sanitizeInt(el.value, 0, false);
      if (uiState.modal) uiState.modal.amount = el.value;
      const prev = document.getElementById('tx-amount-preview');
      if (prev) prev.textContent = U.formatCLP(val, false);
    }
  }

  function handleChange(e) {
    const el = e.target;
    const action = el.dataset.action;
    if (action === 'tx-filter-type') { uiState.txFilters.type = el.value; render(); return; }
    if (action === 'tx-filter-account') { uiState.txFilters.accountId = el.value; render(); return; }
    if (action === 'tx-filter-category') { uiState.txFilters.categoryId = el.value; render(); return; }
    if (action === 'pref-notice-days') {
      Store.touchMeta({ recurringNoticeDays: U.sanitizeInt(el.value, 3, false) });
      showToast('Preferencia guardada.');
      return;
    }
    if (action === 'rec-freq-change' && uiState.modal && uiState.modal.kind === 'recurring') {
      syncDraftFieldsFromDOM();
      uiState.modal.frequency = el.value;
      renderRecurringModal(uiState.modal);
      return;
    }
    if (el.id === 'import-json-input' && el.files && el.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        const preview = Store.previewImportJSON(String(reader.result || ''));
        if (!preview.ok) {
          showToast(preview.error);
        } else {
          openImportPreviewModal(preview);
        }
      };
      reader.onerror = () => showToast('No se pudo leer el archivo seleccionado.');
      reader.readAsText(el.files[0]);
    }
  }

  function handleSubmit(e) {
    const form = e.target;
    const action = form.dataset.action;
    if (!action) return;
    e.preventDefault();

    const d = uiState.modal;
    if (!d) return;

    if (action === 'tx-submit') {
      syncDraftFieldsFromDOM();
      const amount = U.sanitizeInt(d.amount, 0, false);
      if (amount <= 0) { setModalError('Ingresa un monto mayor a $0.'); return; }
      if (!d.accountId) { setModalError('Selecciona una cuenta.'); return; }
      if (d.type === 'transfer' && (!d.toAccountId || d.toAccountId === d.accountId)) {
        setModalError('Elige una cuenta destino distinta a la de origen.');
        return;
      }
      if (!DU.isValidISO(d.date)) { setModalError('Selecciona una fecha válida.'); return; }

      Store.saveTransaction({
        id: d.id,
        type: d.type,
        amount,
        date: d.date,
        accountId: d.accountId,
        toAccountId: d.type === 'transfer' ? d.toAccountId : null,
        categoryId: (d.type === 'transfer' || d.isAdjustment) ? null : d.categoryId,
        note: d.note,
        isAdjustment: Boolean(d.isAdjustment)
      });
      if (!d.id) Store.touchMeta({ lastAccountId: d.accountId });
      closeModal();
      render();
      showToast(d.id ? 'Movimiento actualizado.' : 'Movimiento guardado.');
      return;
    }

    if (action === 'rec-confirm-submit') {
      const amount = U.sanitizeInt(document.getElementById('rc-amount-input').value, 0, false);
      const accountId = document.getElementById('rc-acc-select').value;
      const date = document.getElementById('rc-date-input').value;
      const updateEst = document.getElementById('rc-update-est').checked;
      if (amount <= 0) { setModalError('El monto debe ser mayor a $0.'); return; }
      if (!DU.isValidISO(date)) { setModalError('Fecha inválida.'); return; }

      const rec = Store.getState().recurring.find((r) => r.id === d.recId && !r.deletedAt);
      if (!rec) { closeModal(); return; }
      const prevEstimate = rec.amount;
      const created = Store.saveTransaction({
        type: rec.type,
        amount,
        date,
        accountId,
        toAccountId: null,
        categoryId: rec.categoryId,
        note: rec.name,
        recurringId: rec.id,
        recurringPeriod: d.periodKey,
        isAdjustment: false
      });
      if (updateEst) Store.updateRecurringAmount(rec.id, amount);
      closeModal();
      render();
      showToast('Confirmado: ' + rec.name + ' (' + U.formatCLP(amount, false) + ')', () => {
        if (created) Store.deleteTransaction(created.id);
        if (updateEst) Store.updateRecurringAmount(rec.id, prevEstimate);
        render();
      });
      return;
    }

    if (action === 'budget-submit') {
      const categoryId = document.getElementById('bud-cat').value;
      const limit = U.sanitizeInt(document.getElementById('bud-limit').value, 0, false);
      const scope = document.getElementById('bud-scope').value;
      const alertPct = U.clamp(U.sanitizeInt(document.getElementById('bud-alert').value, 80, false), 10, 100);
      if (limit <= 0) { setModalError('Ingresa un límite mayor a $0.'); return; }

      const targetMonth = scope === 'month' ? uiState.selectedMonth : null;
      const existingMatch = Engine.activeOnly(Store.getState().budgets)
        .find((b) => b.categoryId === categoryId && b.month === targetMonth);
      Store.saveBudget({
        id: existingMatch ? existingMatch.id : (d.id && (targetMonth === null) === (Store.getState().budgets.find((x) => x.id === d.id)?.month === null) ? d.id : null),
        categoryId,
        month: targetMonth,
        limit,
        alertPct
      });
      closeModal();
      render();
      showToast('Presupuesto guardado.');
      return;
    }

    if (action === 'rec-submit') {
      syncDraftFieldsFromDOM();
      const amount = U.sanitizeInt(d.amount, 0, false);
      if (!d.name.trim()) { setModalError('Ingresa un nombre.'); return; }
      if (amount <= 0) { setModalError('Ingresa un monto mayor a $0.'); return; }
      if (!d.accountId) { setModalError('Selecciona una cuenta.'); return; }
      if (!DU.isValidISO(d.startDate)) { setModalError('Selecciona una fecha válida.'); return; }

      Store.saveRecurring({
        id: d.id,
        name: d.name.trim(),
        type: d.type,
        amount,
        frequency: d.frequency,
        dueDay: U.clamp(d.dueDay || 1, 1, 31),
        startDate: d.startDate,
        accountId: d.accountId,
        categoryId: d.categoryId || null,
        active: d.active !== false
      });
      closeModal();
      render();
      showToast(d.id ? 'Regla actualizada.' : 'Gasto fijo creado.');
      return;
    }

    if (action === 'goal-submit') {
      syncDraftFieldsFromDOM();
      const targetAmount = U.sanitizeInt(d.targetAmount, 0, false);
      if (!d.name.trim()) { setModalError('Ingresa un nombre para la meta.'); return; }
      if (targetAmount <= 0) { setModalError('Ingresa un objetivo mayor a $0.'); return; }
      if (d.mode === 'linked' && !d.linkedAccountId) { setModalError('Selecciona la cuenta a vincular.'); return; }

      Store.saveGoal({
        id: d.id,
        name: d.name.trim(),
        targetAmount,
        targetDate: DU.isValidISO(d.targetDate) ? d.targetDate : null,
        mode: d.mode,
        linkedAccountId: d.mode === 'linked' ? d.linkedAccountId : null,
        icon: d.icon,
        color: d.color
      });
      closeModal();
      render();
      showToast(d.id ? 'Meta actualizada.' : 'Meta creada.');
      return;
    }

    if (action === 'goal-move-submit') {
      const amount = U.sanitizeInt(document.getElementById('gm-amount').value, 0, false);
      const date = document.getElementById('gm-date').value;
      const note = document.getElementById('gm-note').value;
      if (amount <= 0) { setModalError('Ingresa un monto mayor a $0.'); return; }
      if (d.type === 'withdraw' && amount > d.currentBalance) {
        setModalError('No puedes retirar más de lo reservado en este bolsillo (' + U.formatCLP(d.currentBalance, false) + ').');
        return;
      }
      if (!DU.isValidISO(date)) { setModalError('Fecha inválida.'); return; }
      const move = Store.saveGoalMove({
        goalId: d.goalId,
        type: d.type,
        amount,
        date,
        note
      });
      closeModal();
      render();
      showToast(d.type === 'deposit' ? 'Abonado al bolsillo.' : 'Retirado del bolsillo.', () => {
        if (move) Store.deleteGoalMove(move.id);
        render();
      });
      return;
    }

    if (action === 'account-submit') {
      syncDraftFieldsFromDOM();
      if (!d.name.trim()) { setModalError('Ingresa un nombre para la cuenta.'); return; }
      if (d.id && d.archived) {
        const remaining = activeAccounts().filter((a) => a.id !== d.id);
        if (!remaining.length) {
          setModalError('Debe quedar al menos una cuenta activa.');
          return;
        }
      }
      Store.saveAccount({
        id: d.id,
        name: d.name.trim(),
        type: d.type,
        initialBalance: U.sanitizeInt(d.initialBalance, 0, true),
        icon: d.icon,
        color: d.color,
        archived: Boolean(d.archived)
      });
      closeModal();
      render();
      showToast(d.id ? 'Cuenta actualizada.' : 'Cuenta creada.');
      return;
    }

    if (action === 'adjust-submit') {
      const targetBal = U.sanitizeInt(document.getElementById('adj-real').value, 0, true);
      const note = document.getElementById('adj-note').value.trim() || 'Ajuste de saldo';
      const diff = targetBal - d.currentBalance;
      if (diff === 0) {
        closeModal();
        showToast('El saldo ya cuadra exactamente.');
        return;
      }
      const created = Store.saveTransaction({
        type: diff > 0 ? 'income' : 'expense',
        amount: Math.abs(diff),
        date: DU.todayISO(),
        accountId: d.accountId,
        toAccountId: null,
        categoryId: null,
        note,
        isAdjustment: true
      });
      closeModal();
      render();
      showToast('Saldo cuadrado (' + U.formatSignedCLP(diff, false) + ')', () => {
        if (created) Store.deleteTransaction(created.id);
        render();
      });
      return;
    }

    if (action === 'cat-submit') {
      syncDraftFieldsFromDOM();
      if (!d.name.trim()) { setModalError('Ingresa un nombre para la categoría.'); return; }
      Store.saveCategory({
        id: d.id,
        name: d.name.trim(),
        type: d.type,
        icon: d.icon,
        color: d.color
      });
      closeModal();
      render();
      showToast(d.id ? 'Categoría actualizada.' : 'Categoría creada.');
    }
  }

  /* -------------------- Arranque -------------------- */
  function init() {
    Store.load();
    document.addEventListener('click', handleClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !document.getElementById('modal-backdrop').classList.contains('hidden')) {
        closeModal();
      }
    });
    render();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  global.UI = { render, showToast };
})(window);
