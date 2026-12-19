/* ============================================================================
   engine.js — Motor financiero puro (sin acceso al DOM)
   Calcula saldos, Libre Real, presupuestos, gastos fijos y metas/bolsillos.
   ============================================================================ */
(function (global) {
  'use strict';

  const DU = global.DateUtils;

  function activeOnly(list) {
    return (list || []).filter((item) => item && !item.deletedAt);
  }

  /* -------------------- Cuentas y saldos reales -------------------- */
  function getAccountBalance(state, accountId) {
    const acc = activeOnly(state.accounts).find((a) => a.id === accountId);
    if (!acc) return 0;
    let balance = acc.initialBalance || 0;
    const txs = activeOnly(state.transactions);
    for (let i = 0; i < txs.length; i++) {
      const t = txs[i];
      if (t.type === 'income' && t.accountId === accountId) {
        balance += t.amount;
      } else if (t.type === 'expense' && t.accountId === accountId) {
        balance -= t.amount;
      } else if (t.type === 'transfer') {
        if (t.accountId === accountId) balance -= t.amount;
        if (t.toAccountId === accountId) balance += t.amount;
      }
    }
    return balance;
  }

  function getAllAccountBalances(state, includeArchived) {
    return activeOnly(state.accounts)
      .filter((a) => includeArchived || !a.archived)
      .map((a) => ({
        account: a,
        balance: getAccountBalance(state, a.id)
      }));
  }

  function getTotalLiquid(state) {
    /* Incluye todas las cuentas activas (y archivadas con saldo si tienen historial real) */
    return activeOnly(state.accounts).reduce((sum, acc) => sum + getAccountBalance(state, acc.id), 0);
  }

  /* -------------------- Metas / Bolsillos virtuales -------------------- */
  function getGoalBalance(state, goal) {
    if (!goal) return 0;
    if (goal.mode === 'linked' && goal.linkedAccountId) {
      return getAccountBalance(state, goal.linkedAccountId);
    }
    return activeOnly(state.goalMoves)
      .filter((m) => m.goalId === goal.id)
      .reduce((sum, m) => sum + (m.type === 'deposit' ? m.amount : -m.amount), 0);
  }

  function getGoalProjection(goal, balance, todayIso) {
    const target = goal.targetAmount || 0;
    const remaining = Math.max(0, target - balance);
    const pct = target > 0 ? Math.min(100, Math.round((Math.max(0, balance) / target) * 100)) : 0;
    let monthlyNeeded = null;
    let monthsLeft = null;
    if (goal.targetDate && remaining > 0) {
      const ref = todayIso || DU.todayISO();
      const diff = DU.diffDays(goal.targetDate, ref);
      monthsLeft = Math.max(1, Math.ceil(diff / 30.4375));
      monthlyNeeded = Math.ceil(remaining / monthsLeft);
    }
    return {
      balance,
      remaining,
      pct,
      isCompleted: target > 0 && balance >= target,
      monthlyNeeded,
      monthsLeft
    };
  }

  function getGoalsSummary(state, todayIso) {
    const goals = activeOnly(state.goals).filter((g) => !g.archived);
    let virtualReserved = 0;
    const linkedAccountIds = new Set();

    const items = goals.map((goal) => {
      const balance = getGoalBalance(state, goal);
      if (goal.mode === 'linked' && goal.linkedAccountId) {
        linkedAccountIds.add(goal.linkedAccountId);
      } else if (balance > 0) {
        virtualReserved += balance;
      }
      return {
        goal,
        balance,
        projection: getGoalProjection(goal, balance, todayIso)
      };
    });

    let linkedReserved = 0;
    linkedAccountIds.forEach((accId) => {
      const bal = getAccountBalance(state, accId);
      if (bal > 0) linkedReserved += bal;
    });

    return {
      items,
      virtualReserved,
      linkedReserved,
      totalReserved: virtualReserved + linkedReserved
    };
  }

  /* -------------------- Gastos e ingresos fijos (Recurrentes) -------------------- */
  function getRecurringOccurrencesForMonth(rec, monthStr) {
    if (!rec || !rec.active || rec.deletedAt) return [];
    const parts = monthStr.split('-').map(Number);
    const year = parts[0];
    const month1 = parts[1];
    const monthStart = monthStr + '-01';
    const monthEnd = monthStr + '-' + String(DU.daysInMonth(monthStr)).padStart(2, '0');

    const startMonth = rec.startDate ? rec.startDate.slice(0, 7) : monthStr;
    const occs = [];

    if (rec.frequency === 'monthly') {
      if (monthStr < startMonth) return [];
      const dueDate = DU.clampDate(year, month1, rec.dueDay || 1);
      occs.push({ dueDate, periodKey: monthStr });
      return occs;
    }

    if (rec.frequency === 'yearly') {
      const startParts = (rec.startDate || monthStart).split('-').map(Number);
      if (year < startParts[0]) return [];
      if (month1 !== startParts[1]) return [];
      const dueDate = DU.clampDate(year, month1, startParts[2] || rec.dueDay || 1);
      occs.push({ dueDate, periodKey: String(year) });
      return occs;
    }

    /* weekly (7) o biweekly (14): avanza desde startDate */
    const step = rec.frequency === 'weekly' ? 7 : 14;
    let cursor = DU.isValidISO(rec.startDate) ? rec.startDate : monthStart;
    if (cursor > monthEnd) return [];

    /* Salta rápido cerca del inicio del mes para evitar bucles largos */
    const diffToStart = DU.diffDays(monthStart, cursor);
    if (diffToStart > 0) {
      const stepsToJump = Math.floor(diffToStart / step);
      cursor = DU.addDays(cursor, stepsToJump * step);
      while (cursor < monthStart) cursor = DU.addDays(cursor, step);
    }

    let guard = 0;
    while (cursor <= monthEnd && guard < 10) {
      occs.push({ dueDate: cursor, periodKey: cursor });
      cursor = DU.addDays(cursor, step);
      guard++;
    }
    return occs;
  }

  function getRecurringBoardForMonth(state, monthStr, todayIso) {
    const refToday = todayIso || DU.todayISO();
    const noticeDays = state.meta && typeof state.meta.recurringNoticeDays === 'number'
      ? state.meta.recurringNoticeDays
      : 3;

    const rules = activeOnly(state.recurring).filter((r) => r.active);
    const txs = activeOnly(state.transactions).filter((t) => t.recurringId && t.recurringPeriod);
    const confirmedMap = new Map();
    txs.forEach((t) => {
      confirmedMap.set(t.recurringId + '|' + t.recurringPeriod, t);
    });

    const pending = [];
    const alerts = [];
    const completed = [];
    const skipped = [];

    rules.forEach((rule) => {
      const occs = getRecurringOccurrencesForMonth(rule, monthStr);
      const skippedSet = new Set(rule.skippedPeriods || []);

      occs.forEach((occ) => {
        const key = rule.id + '|' + occ.periodKey;
        const confirmedTx = confirmedMap.get(key) || null;
        const diffDays = DU.diffDays(occ.dueDate, refToday);

        const baseEntry = {
          rule,
          dueDate: occ.dueDate,
          periodKey: occ.periodKey,
          diffDays,
          confirmedTx
        };

        if (confirmedTx) {
          completed.push(Object.assign(baseEntry, { status: 'confirmed' }));
        } else if (skippedSet.has(occ.periodKey)) {
          skipped.push(Object.assign(baseEntry, { status: 'skipped' }));
        } else {
          let status = 'upcoming';
          if (diffDays < 0) status = 'overdue';
          else if (diffDays === 0) status = 'today';
          else if (diffDays <= noticeDays) status = 'soon';
          const item = Object.assign(baseEntry, { status });
          pending.push(item);
          if (status !== 'upcoming') alerts.push(item);
        }
      });
    });

    const sortByDue = (a, b) => (a.dueDate < b.dueDate ? -1 : a.dueDate > b.dueDate ? 1 : 0);
    pending.sort(sortByDue);
    alerts.sort(sortByDue);
    completed.sort(sortByDue);
    skipped.sort(sortByDue);

    const pendingExpenseTotal = pending
      .filter((p) => p.rule.type === 'expense')
      .reduce((sum, p) => sum + (p.rule.amount || 0), 0);

    const pendingIncomeTotal = pending
      .filter((p) => p.rule.type === 'income')
      .reduce((sum, p) => sum + (p.rule.amount || 0), 0);

    return {
      pending,
      alerts,
      completed,
      skipped,
      pendingExpenseTotal,
      pendingIncomeTotal
    };
  }

  /* -------------------- Libre real (indicador estrella) -------------------- */
  function getLibreReal(state, monthStr, todayIso) {
    const saldoReal = getTotalLiquid(state);
    const goalsSummary = getGoalsSummary(state, todayIso);
    const recBoard = getRecurringBoardForMonth(state, monthStr, todayIso);
    const pendingRecurringExpense = recBoard.pendingExpenseTotal;
    const libreReal = saldoReal - goalsSummary.totalReserved - pendingRecurringExpense;

    return {
      saldoReal,
      reservedInGoals: goalsSummary.totalReserved,
      virtualReserved: goalsSummary.virtualReserved,
      linkedReserved: goalsSummary.linkedReserved,
      pendingRecurringExpense,
      libreReal,
      recBoard,
      goalsSummary
    };
  }

  /* -------------------- Resumen mensual y categorías -------------------- */
  function getMonthSummary(state, monthStr) {
    const catMap = new Map(activeOnly(state.categories).map((c) => [c.id, c]));
    let income = 0;
    let expense = 0;
    const byCat = new Map();

    activeOnly(state.transactions).forEach((t) => {
      if (!t.date || t.date.slice(0, 7) !== monthStr) return;
      if (t.type === 'transfer' || t.isAdjustment) return;
      if (t.type === 'income') {
        income += t.amount;
      } else if (t.type === 'expense') {
        expense += t.amount;
        const key = t.categoryId || '__none__';
        byCat.set(key, (byCat.get(key) || 0) + t.amount);
      }
    });

    const topCategories = Array.from(byCat.entries())
      .map(([catId, total]) => ({
        category: catMap.get(catId) || { id: catId, name: 'Sin categoría', icon: 'tag', color: '#64748b' },
        total,
        pct: expense > 0 ? Math.round((total / expense) * 100) : 0
      }))
      .sort((a, b) => b.total - a.total);

    return {
      income,
      expense,
      net: income - expense,
      topCategories
    };
  }

  /* -------------------- Presupuestos mensuales (base + ajuste puntual) -------------------- */
  function getBudgetsForMonth(state, monthStr, todayIso) {
    const refToday = todayIso || DU.todayISO();
    const curMonth = refToday.slice(0, 7);
    const totalDays = DU.daysInMonth(monthStr);
    let daysLeft = totalDays;
    let monthState = 'future';
    if (monthStr === curMonth) {
      const todayNum = Number(refToday.slice(8, 10));
      daysLeft = Math.max(1, totalDays - todayNum + 1);
      monthState = 'current';
    } else if (monthStr < curMonth) {
      daysLeft = 0;
      monthState = 'past';
    }

    const activeBudgets = activeOnly(state.budgets);
    const catMap = new Map(activeOnly(state.categories).map((c) => [c.id, c]));

    /* Para cada categoría, gana el ajuste específico del mes sobre el límite base (month: null) */
    const chosenByCat = new Map();
    activeBudgets.forEach((b) => {
      if (b.month === null) {
        if (!chosenByCat.has(b.categoryId)) {
          chosenByCat.set(b.categoryId, { budget: b, isOverride: false });
        }
      }
    });
    activeBudgets.forEach((b) => {
      if (b.month === monthStr) {
        chosenByCat.set(b.categoryId, { budget: b, isOverride: true });
      }
    });

    /* Gasto real por categoría en el mes (excluye traspasos y ajustes de caja) */
    const spentByCat = new Map();
    activeOnly(state.transactions).forEach((t) => {
      if (t.type !== 'expense' || t.isAdjustment) return;
      if (!t.date || t.date.slice(0, 7) !== monthStr) return;
      if (!t.categoryId) return;
      spentByCat.set(t.categoryId, (spentByCat.get(t.categoryId) || 0) + t.amount);
    });

    let totalLimit = 0;
    let totalSpent = 0;

    const items = Array.from(chosenByCat.values()).map(({ budget, isOverride }) => {
      const category = catMap.get(budget.categoryId) || { id: budget.categoryId, name: 'Categoría', icon: 'tag', color: '#64748b' };
      const spent = spentByCat.get(budget.categoryId) || 0;
      const limit = budget.limit || 0;
      const remaining = limit - spent;
      const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
      let status = 'ok';
      if (pct >= 100) status = 'over';
      else if (pct >= (budget.alertPct || 80)) status = 'warn';
      const dailyPace = daysLeft > 0 && remaining > 0 ? Math.floor(remaining / daysLeft) : 0;

      totalLimit += limit;
      totalSpent += spent;

      return {
        budget,
        category,
        isOverride,
        spent,
        limit,
        remaining,
        pct,
        status,
        dailyPace,
        daysLeft,
        monthState
      };
    }).sort((a, b) => b.pct - a.pct);

    return {
      items,
      totalLimit,
      totalSpent,
      totalRemaining: totalLimit - totalSpent,
      overallPct: totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0,
      alerts: items.filter((i) => i.status === 'warn' || i.status === 'over'),
      daysLeft,
      monthState
    };
  }

  /* -------------------- Filtrado de movimientos -------------------- */
  function getFilteredTransactions(state, filters) {
    const f = filters || {};
    const q = (f.search || '').trim().toLowerCase();
    const catMap = new Map(activeOnly(state.categories).map((c) => [c.id, c]));
    const accMap = new Map(activeOnly(state.accounts).map((a) => [a.id, a]));

    return activeOnly(state.transactions)
      .filter((t) => {
        if (f.month && (!t.date || t.date.slice(0, 7) !== f.month)) return false;
        if (f.type && f.type !== 'all') {
          if (f.type === 'adjustment') {
            if (!t.isAdjustment) return false;
          } else {
            if (t.type !== f.type || t.isAdjustment) return false;
          }
        }
        if (f.accountId && f.accountId !== 'all') {
          if (t.accountId !== f.accountId && t.toAccountId !== f.accountId) return false;
        }
        if (f.categoryId && f.categoryId !== 'all') {
          if (t.categoryId !== f.categoryId) return false;
        }
        if (q) {
          const catName = (catMap.get(t.categoryId) || {}).name || '';
          const accName = (accMap.get(t.accountId) || {}).name || '';
          const toAccName = (accMap.get(t.toAccountId) || {}).name || '';
          const hay = (t.note + ' ' + catName + ' ' + accName + ' ' + toAccName + ' ' + t.amount).toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? 1 : -1;
        return (a.updatedAt || '') < (b.updatedAt || '') ? 1 : -1;
      });
  }

  global.Engine = {
    activeOnly,
    getAccountBalance,
    getAllAccountBalances,
    getTotalLiquid,
    getGoalBalance,
    getGoalProjection,
    getGoalsSummary,
    getRecurringOccurrencesForMonth,
    getRecurringBoardForMonth,
    getLibreReal,
    getMonthSummary,
    getBudgetsForMonth,
    getFilteredTransactions
  };
})(window);
