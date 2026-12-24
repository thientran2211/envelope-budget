/**
 * Pure domain logic for the Envelope Budget App.
 * Uses integer cents internally to avoid floating-point rounding bugs.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BudgetCore = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SCHEMA_VERSION = 1;
  const DEFAULT_USD_TO_VND_RATE = 26140;

  const USD_FORMATTER = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  const VND_FORMATTER = new Intl.NumberFormat('vi-VN');

  const DEFAULT_ENVELOPE_TEMPLATES = [
    { name: 'Rent', color: '#2563EB', icon: '🏠' },
    { name: 'Food', color: '#16A34A', icon: '🛒' },
    { name: 'Utilities', color: '#D97706', icon: '⚡' },
    { name: 'Entertainment', color: '#9333EA', icon: '🎬' }
  ];

  const ENVELOPE_COLORS = [
    '#2563EB',
    '#16A34A',
    '#D97706',
    '#9333EA',
    '#0D9488',
    '#E11D48',
    '#4F46E5',
    '#EA580C',
    '#0284C7',
    '#65A30D'
  ];

  function createId(prefix) {
    const rand = Math.random().toString(36).slice(2, 8);
    const ts = Date.now().toString(36);
    return `${prefix}_${ts}_${rand}`;
  }

  /**
   * Parse a user-entered dollar string or number into integer cents.
   * Returns null if invalid or negative (unless allowNegative is true).
   */
  function parseCurrencyToCents(value, options) {
    const opts = options || {};
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return null;
      const cents = Math.round(value * 100);
      if (!opts.allowNegative && cents < 0) return null;
      if (!opts.allowZero && cents === 0) return null;
      return cents;
    }

    if (typeof value !== 'string') return null;
    const cleaned = value.trim().replace(/[$,\s]/g, '');
    if (!cleaned) return null;

    const match = cleaned.match(/^(-)?(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/);
    if (!match) return null;

    const parsed = Number(cleaned);
    if (!Number.isFinite(parsed)) return null;
    const cents = Math.round(parsed * 100);
    if (!opts.allowNegative && cents < 0) return null;
    if (!opts.allowZero && cents === 0) return null;
    return cents;
  }

  /**
   * Format integer cents into a localized USD string, e.g. "$1,250.00" or "-$45.50".
   */
  function formatCents(cents, options) {
    const opts = options || {};
    const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
    const formatted = USD_FORMATTER.format(Math.abs(safeCents) / 100);
    if (safeCents < 0) {
      return `-${formatted}`;
    }
    if (opts.showPlus && safeCents > 0) {
      return `+${formatted}`;
    }
    return formatted;
  }

  function formatCentsForInput(cents) {
    const safeCents = Number.isFinite(cents) ? Math.round(cents) : 0;
    return (safeCents / 100).toFixed(2);
  }

  function normalizeExchangeRate(rate) {
    const num = Number(rate);
    return Number.isFinite(num) && num > 0 ? num : DEFAULT_USD_TO_VND_RATE;
  }

  function usdCentsToVnd(usdCents, rate) {
    const safeCents = Number.isFinite(usdCents) ? Math.round(usdCents) : 0;
    const safeRate = normalizeExchangeRate(rate);
    return Math.round((safeCents / 100) * safeRate);
  }

  function vndToUsdCents(vndAmount, rate) {
    const safeVnd = Number.isFinite(vndAmount) ? vndAmount : 0;
    const safeRate = normalizeExchangeRate(rate);
    return Math.round((safeVnd / safeRate) * 100);
  }

  function formatVnd(vndAmount, options) {
    const opts = options || {};
    const safeVnd = Number.isFinite(vndAmount) ? Math.round(vndAmount) : 0;
    const formatted = VND_FORMATTER.format(Math.abs(safeVnd)) + ' ₫';
    if (safeVnd < 0) return `-${formatted}`;
    if (opts.showPlus && safeVnd > 0) return `+${formatted}`;
    return formatted;
  }

  function formatCurrency(usdCents, lang, rate, options) {
    if (lang === 'vi') {
      return formatVnd(usdCentsToVnd(usdCents, rate), options);
    }
    return formatCents(usdCents, options);
  }

  function formatCurrencyForInput(usdCents, lang, rate) {
    if (lang === 'vi') {
      return String(usdCentsToVnd(usdCents, rate));
    }
    return formatCentsForInput(usdCents);
  }

  function parseVndInput(value, options) {
    const opts = options || {};
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return null;
      const vnd = Math.round(value);
      if (!opts.allowNegative && vnd < 0) return null;
      if (!opts.allowZero && vnd === 0) return null;
      return vnd;
    }

    if (typeof value !== 'string') return null;
    const cleaned = value.trim().replace(/[₫\s]/g, '').replace(/vnd/gi, '');
    if (!cleaned) return null;

    let sign = 1;
    let body = cleaned;
    if (body.startsWith('-')) {
      sign = -1;
      body = body.slice(1);
    }
    if (!body) return null;

    let numericStr;
    if (/^\d{1,3}(\.\d{3})+$/.test(body)) {
      numericStr = body.replace(/\./g, '');
    } else if (/^\d{1,3}(,\d{3})+$/.test(body)) {
      numericStr = body.replace(/,/g, '');
    } else if (/^\d+(\.\d+)?$/.test(body)) {
      numericStr = body;
    } else {
      return null;
    }

    const parsed = sign * Number(numericStr);
    if (!Number.isFinite(parsed)) return null;
    const vnd = Math.round(parsed);
    if (!opts.allowNegative && vnd < 0) return null;
    if (!opts.allowZero && vnd === 0) return null;
    return vnd;
  }

  function parseCurrencyInputToUsdCents(value, lang, rate, options) {
    const opts = options || {};
    if (lang === 'vi') {
      const vnd = parseVndInput(value, opts);
      if (vnd === null) return null;
      const cents = vndToUsdCents(vnd, rate);
      if (!opts.allowZero && vnd > 0 && cents === 0) return 1;
      return cents;
    }
    return parseCurrencyToCents(value, opts);
  }

  /**
   * Get YYYY-MM string for a Date (defaults to today).
   */
  function getMonthKey(date) {
    const d = date instanceof Date ? date : new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
  }

  function getTodayDateString(date) {
    const d = date instanceof Date ? date : new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function isValidMonthKey(monthKey) {
    return typeof monthKey === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey);
  }

  function shiftMonthKey(monthKey, deltaMonths) {
    if (!isValidMonthKey(monthKey)) return getMonthKey();
    const [yearStr, monthStr] = monthKey.split('-');
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1 + deltaMonths;
    const shifted = new Date(year, monthIndex, 1);
    return getMonthKey(shifted);
  }

  function formatMonthLabel(monthKey) {
    if (!isValidMonthKey(monthKey)) return monthKey || '';
    const [yearStr, monthStr] = monthKey.split('-');
    const d = new Date(Number(yearStr), Number(monthStr) - 1, 1);
    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  function createEmptyMonth(monthKey, seedDefaults) {
    const envelopes = seedDefaults
      ? DEFAULT_ENVELOPE_TEMPLATES.map((tpl) => ({
          id: createId('env'),
          name: tpl.name,
          allocatedCents: 0,
          color: tpl.color,
          icon: tpl.icon
        }))
      : [];

    return {
      monthKey,
      incomes: [],
      envelopes,
      expenses: []
    };
  }

  function createInitialState(initialMonthKey) {
    const monthKey = isValidMonthKey(initialMonthKey) ? initialMonthKey : getMonthKey();
    return {
      version: SCHEMA_VERSION,
      activeMonth: monthKey,
      months: {
        [monthKey]: createEmptyMonth(monthKey, true)
      }
    };
  }

  function createSampleMonthState(monthKey) {
    const safeMonth = isValidMonthKey(monthKey) ? monthKey : getMonthKey();
    const rentId = createId('env');
    const foodId = createId('env');
    const utilId = createId('env');
    const entId = createId('env');
    const transId = createId('env');

    return {
      monthKey: safeMonth,
      incomes: [
        {
          id: createId('inc'),
          source: 'Primary Salary',
          amountCents: 420000,
          date: `${safeMonth}-01`,
          note: 'Monthly net paycheck'
        },
        {
          id: createId('inc'),
          source: 'Freelance Design',
          amountCents: 65000,
          date: `${safeMonth}-10`,
          note: 'Side project invoice'
        }
      ],
      envelopes: [
        { id: rentId, name: 'Rent', allocatedCents: 165000, color: '#2563EB', icon: '🏠' },
        { id: foodId, name: 'Food', allocatedCents: 70000, color: '#16A34A', icon: '🛒' },
        { id: utilId, name: 'Utilities', allocatedCents: 28000, color: '#D97706', icon: '⚡' },
        { id: entId, name: 'Entertainment', allocatedCents: 22000, color: '#9333EA', icon: '🎬' },
        { id: transId, name: 'Transportation', allocatedCents: 25000, color: '#0D9488', icon: '🚆' }
      ],
      expenses: [
        {
          id: createId('exp'),
          description: 'Monthly Apartment Rent',
          amountCents: 165000,
          envelopeId: rentId,
          date: `${safeMonth}-01`,
          note: 'Auto-transfer'
        },
        {
          id: createId('exp'),
          description: 'Neighborhood Grocery Run',
          amountCents: 18450,
          envelopeId: foodId,
          date: `${safeMonth}-03`,
          note: 'Weekly staples & produce'
        },
        {
          id: createId('exp'),
          description: 'Electric & Gas Bill',
          amountCents: 19230,
          envelopeId: utilId,
          date: `${safeMonth}-05`,
          note: ''
        },
        {
          id: createId('exp'),
          description: 'Fiber Internet',
          amountCents: 7500,
          envelopeId: utilId,
          date: `${safeMonth}-06`,
          note: ''
        },
        {
          id: createId('exp'),
          description: 'Cinema Tickets & Snacks',
          amountCents: 6800,
          envelopeId: entId,
          date: `${safeMonth}-08`,
          note: 'Weekend movie night'
        },
        {
          id: createId('exp'),
          description: 'Farmers Market & Bakery',
          amountCents: 9420,
          envelopeId: foodId,
          date: `${safeMonth}-11`,
          note: ''
        },
        {
          id: createId('exp'),
          description: 'Concert Tickets',
          amountCents: 19500,
          envelopeId: entId,
          date: `${safeMonth}-14`,
          note: 'Over-budget example in Entertainment'
        },
        {
          id: createId('exp'),
          description: 'Transit Pass',
          amountCents: 12000,
          envelopeId: transId,
          date: `${safeMonth}-02`,
          note: ''
        }
      ]
    };
  }

  function ensureMonth(state, monthKey) {
    const key = isValidMonthKey(monthKey) ? monthKey : state.activeMonth;
    if (!state.months[key]) {
      const nextMonths = Object.assign({}, state.months, {
        [key]: createEmptyMonth(key, true)
      });
      return Object.assign({}, state, { months: nextMonths });
    }
    return state;
  }

  function getMonthData(state, monthKey) {
    const key = monthKey || state.activeMonth;
    return state.months[key] || createEmptyMonth(key, true);
  }

  /**
   * Compute full monthly summary and per-envelope metrics.
   */
  function calculateMonthSummary(monthData) {
    const incomes = Array.isArray(monthData.incomes) ? monthData.incomes : [];
    const envelopes = Array.isArray(monthData.envelopes) ? monthData.envelopes : [];
    const expenses = Array.isArray(monthData.expenses) ? monthData.expenses : [];

    const totalIncomeCents = incomes.reduce((sum, item) => sum + (item.amountCents || 0), 0);
    const totalAllocatedCents = envelopes.reduce((sum, env) => sum + (env.allocatedCents || 0), 0);

    const spentByEnvelope = {};
    let totalSpentCents = 0;
    let uncategorizedSpentCents = 0;

    const envelopeIds = new Set(envelopes.map((e) => e.id));

    for (const exp of expenses) {
      const amt = exp.amountCents || 0;
      totalSpentCents += amt;
      if (exp.envelopeId && envelopeIds.has(exp.envelopeId)) {
        spentByEnvelope[exp.envelopeId] = (spentByEnvelope[exp.envelopeId] || 0) + amt;
      } else {
        uncategorizedSpentCents += amt;
      }
    }

    const envelopeSummaries = envelopes.map((env) => {
      const allocatedCents = env.allocatedCents || 0;
      const spentCents = spentByEnvelope[env.id] || 0;
      const remainingCents = allocatedCents - spentCents;
      const isOverBudget = remainingCents < 0;
      const overBudgetCents = isOverBudget ? Math.abs(remainingCents) : 0;

      let percentUsed = 0;
      if (allocatedCents > 0) {
        percentUsed = Math.round((spentCents / allocatedCents) * 100);
      } else if (spentCents > 0) {
        percentUsed = 100;
      }

      let status = 'healthy';
      if (isOverBudget) {
        status = 'over';
      } else if (allocatedCents === 0 && spentCents === 0) {
        status = 'empty';
      } else if (remainingCents === 0) {
        status = 'depleted';
      } else if (percentUsed >= 85) {
        status = 'warning';
      }

      return {
        id: env.id,
        name: env.name,
        color: env.color || ENVELOPE_COLORS[0],
        icon: env.icon || '📁',
        allocatedCents,
        spentCents,
        remainingCents,
        isOverBudget,
        overBudgetCents,
        percentUsed,
        status
      };
    });

    // Income minus all envelope allocations
    const unallocatedIncomeCents = totalIncomeCents - totalAllocatedCents;
    // Income minus all expenses (net cash left for the month)
    const incomeRemainingCents = totalIncomeCents - totalSpentCents;
    // Total allocated across envelopes minus total spent
    const envelopeRemainingCents = totalAllocatedCents - totalSpentCents;

    const overBudgetEnvelopes = envelopeSummaries.filter((e) => e.isOverBudget);

    return {
      totalIncomeCents,
      totalAllocatedCents,
      unallocatedIncomeCents,
      isOverAllocated: unallocatedIncomeCents < 0,
      overAllocatedCents: unallocatedIncomeCents < 0 ? Math.abs(unallocatedIncomeCents) : 0,

      totalSpentCents,
      uncategorizedSpentCents,

      incomeRemainingCents,
      isOverIncome: incomeRemainingCents < 0,
      overIncomeCents: incomeRemainingCents < 0 ? Math.abs(incomeRemainingCents) : 0,

      envelopeRemainingCents,
      isOverTotalBudget: envelopeRemainingCents < 0,
      overTotalBudgetCents: envelopeRemainingCents < 0 ? Math.abs(envelopeRemainingCents) : 0,

      overBudgetCount: overBudgetEnvelopes.length,
      envelopes: envelopeSummaries
    };
  }

  function updateMonth(state, monthKey, updater) {
    const ensured = ensureMonth(state, monthKey);
    const key = monthKey || ensured.activeMonth;
    const currentMonth = ensured.months[key];
    const nextMonth = updater(currentMonth);
    return Object.assign({}, ensured, {
      months: Object.assign({}, ensured.months, {
        [key]: nextMonth
      })
    });
  }

  function addIncome(state, monthKey, payload) {
    const source = (payload.source || '').trim();
    const amountCents = Number(payload.amountCents);
    if (!source || !Number.isInteger(amountCents) || amountCents <= 0) {
      return state;
    }
    const entry = {
      id: createId('inc'),
      source,
      amountCents,
      date: payload.date || `${monthKey}-01`,
      note: (payload.note || '').trim()
    };
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        incomes: [entry].concat(month.incomes)
      })
    );
  }

  function deleteIncome(state, monthKey, incomeId) {
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        incomes: month.incomes.filter((item) => item.id !== incomeId)
      })
    );
  }

  function addEnvelope(state, monthKey, payload) {
    const name = (payload.name || '').trim();
    const allocatedCents = Number(payload.allocatedCents || 0);
    if (!name || !Number.isInteger(allocatedCents) || allocatedCents < 0) {
      return state;
    }
    return updateMonth(state, monthKey, (month) => {
      const color = payload.color || ENVELOPE_COLORS[month.envelopes.length % ENVELOPE_COLORS.length];
      const icon = (payload.icon || '📁').trim() || '📁';
      const newEnv = {
        id: createId('env'),
        name,
        allocatedCents,
        color,
        icon
      };
      return Object.assign({}, month, {
        envelopes: month.envelopes.concat([newEnv])
      });
    });
  }

  function updateEnvelope(state, monthKey, envelopeId, patch) {
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        envelopes: month.envelopes.map((env) => {
          if (env.id !== envelopeId) return env;
          const nextName = patch.name !== undefined ? String(patch.name).trim() || env.name : env.name;
          const nextAlloc =
            patch.allocatedCents !== undefined && Number.isInteger(patch.allocatedCents) && patch.allocatedCents >= 0
              ? patch.allocatedCents
              : env.allocatedCents;
          const nextColor = patch.color || env.color;
          const nextIcon = patch.icon !== undefined ? String(patch.icon).trim() || env.icon : env.icon;
          return Object.assign({}, env, {
            name: nextName,
            allocatedCents: nextAlloc,
            color: nextColor,
            icon: nextIcon
          });
        })
      })
    );
  }

  function deleteEnvelope(state, monthKey, envelopeId) {
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        envelopes: month.envelopes.filter((env) => env.id !== envelopeId),
        expenses: month.expenses.filter((exp) => exp.envelopeId !== envelopeId)
      })
    );
  }

  function addExpense(state, monthKey, payload) {
    const description = (payload.description || '').trim();
    const amountCents = Number(payload.amountCents);
    const envelopeId = payload.envelopeId;
    if (!description || !Number.isInteger(amountCents) || amountCents <= 0 || !envelopeId) {
      return state;
    }
    const entry = {
      id: createId('exp'),
      description,
      amountCents,
      envelopeId,
      date: payload.date || getTodayDateString(),
      note: (payload.note || '').trim()
    };
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        expenses: [entry].concat(month.expenses)
      })
    );
  }

  function updateExpense(state, monthKey, expenseId, patch) {
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        expenses: month.expenses.map((exp) => {
          if (exp.id !== expenseId) return exp;
          const nextDesc =
            patch.description !== undefined ? String(patch.description).trim() || exp.description : exp.description;
          const nextAmount =
            patch.amountCents !== undefined && Number.isInteger(patch.amountCents) && patch.amountCents > 0
              ? patch.amountCents
              : exp.amountCents;
          return Object.assign({}, exp, {
            description: nextDesc,
            amountCents: nextAmount,
            envelopeId: patch.envelopeId || exp.envelopeId,
            date: patch.date || exp.date,
            note: patch.note !== undefined ? String(patch.note).trim() : exp.note
          });
        })
      })
    );
  }

  function deleteExpense(state, monthKey, expenseId) {
    return updateMonth(state, monthKey, (month) =>
      Object.assign({}, month, {
        expenses: month.expenses.filter((exp) => exp.id !== expenseId)
      })
    );
  }

  /**
   * Copy envelope categories and allocation amounts from sourceMonthKey into targetMonthKey.
   * Preserves existing expenses in targetMonthKey by matching envelope names if they already exist,
   * or replaces empty envelopes cleanly.
   */
  function copyEnvelopesFromMonth(state, sourceMonthKey, targetMonthKey) {
    const source = state.months[sourceMonthKey];
    if (!source || !Array.isArray(source.envelopes) || source.envelopes.length === 0) {
      return state;
    }
    return updateMonth(state, targetMonthKey, (target) => {
      const existingByName = {};
      for (const env of target.envelopes) {
        existingByName[env.name.toLowerCase()] = env;
      }

      const merged = [];
      const seenNames = new Set();

      for (const srcEnv of source.envelopes) {
        const key = srcEnv.name.toLowerCase();
        seenNames.add(key);
        if (existingByName[key]) {
          merged.push(
            Object.assign({}, existingByName[key], {
              allocatedCents: srcEnv.allocatedCents,
              color: srcEnv.color,
              icon: srcEnv.icon
            })
          );
        } else {
          merged.push({
            id: createId('env'),
            name: srcEnv.name,
            allocatedCents: srcEnv.allocatedCents,
            color: srcEnv.color,
            icon: srcEnv.icon
          });
        }
      }

      for (const targetEnv of target.envelopes) {
        if (!seenNames.has(targetEnv.name.toLowerCase())) {
          merged.push(targetEnv);
        }
      }

      return Object.assign({}, target, { envelopes: merged });
    });
  }

  function validateImportedState(raw) {
    if (!raw || typeof raw !== 'object') return null;
    if (!raw.months || typeof raw.months !== 'object') return null;

    const cleanMonths = {};
    for (const key of Object.keys(raw.months)) {
      if (!isValidMonthKey(key)) continue;
      const m = raw.months[key];
      if (!m || typeof m !== 'object') continue;

      const envelopes = Array.isArray(m.envelopes)
        ? m.envelopes
            .filter((e) => e && typeof e.name === 'string' && e.name.trim())
            .map((e) => ({
              id: String(e.id || createId('env')),
              name: e.name.trim(),
              allocatedCents: Math.max(0, Math.round(Number(e.allocatedCents) || 0)),
              color: typeof e.color === 'string' ? e.color : ENVELOPE_COLORS[0],
              icon: typeof e.icon === 'string' && e.icon.trim() ? e.icon.trim() : '📁'
            }))
        : [];

      const validEnvIds = new Set(envelopes.map((e) => e.id));

      const incomes = Array.isArray(m.incomes)
        ? m.incomes
            .filter((i) => i && typeof i.source === 'string' && i.source.trim() && Number(i.amountCents) > 0)
            .map((i) => ({
              id: String(i.id || createId('inc')),
              source: i.source.trim(),
              amountCents: Math.round(Number(i.amountCents)),
              date: typeof i.date === 'string' ? i.date : `${key}-01`,
              note: typeof i.note === 'string' ? i.note.trim() : ''
            }))
        : [];

      const expenses = Array.isArray(m.expenses)
        ? m.expenses
            .filter(
              (x) =>
                x &&
                typeof x.description === 'string' &&
                x.description.trim() &&
                Number(x.amountCents) > 0 &&
                validEnvIds.has(String(x.envelopeId))
            )
            .map((x) => ({
              id: String(x.id || createId('exp')),
              description: x.description.trim(),
              amountCents: Math.round(Number(x.amountCents)),
              envelopeId: String(x.envelopeId),
              date: typeof x.date === 'string' ? x.date : `${key}-01`,
              note: typeof x.note === 'string' ? x.note.trim() : ''
            }))
        : [];

      cleanMonths[key] = { monthKey: key, incomes, envelopes, expenses };
    }

    const monthKeys = Object.keys(cleanMonths);
    if (monthKeys.length === 0) return null;

    const activeMonth = isValidMonthKey(raw.activeMonth) && cleanMonths[raw.activeMonth]
      ? raw.activeMonth
      : monthKeys[0];

    return {
      version: SCHEMA_VERSION,
      activeMonth,
      months: cleanMonths
    };
  }

  return {
    SCHEMA_VERSION,
    DEFAULT_USD_TO_VND_RATE,
    DEFAULT_ENVELOPE_TEMPLATES,
    ENVELOPE_COLORS,
    createId,
    parseCurrencyToCents,
    formatCents,
    formatCentsForInput,
    normalizeExchangeRate,
    usdCentsToVnd,
    vndToUsdCents,
    formatVnd,
    formatCurrency,
    formatCurrencyForInput,
    parseVndInput,
    parseCurrencyInputToUsdCents,
    getMonthKey,
    getTodayDateString,
    isValidMonthKey,
    shiftMonthKey,
    formatMonthLabel,
    createEmptyMonth,
    createInitialState,
    createSampleMonthState,
    ensureMonth,
    getMonthData,
    calculateMonthSummary,
    addIncome,
    deleteIncome,
    addEnvelope,
    updateEnvelope,
    deleteEnvelope,
    addExpense,
    updateExpense,
    deleteExpense,
    copyEnvelopesFromMonth,
    validateImportedState
  };
});
