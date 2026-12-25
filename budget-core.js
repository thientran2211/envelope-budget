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

  const SUPPORTED_CURRENCIES = [
    { code: 'VND', flag: '🇻🇳', symbol: '₫', decimals: 0 },
    { code: 'USD', flag: '🇺🇸', symbol: '$', decimals: 2 },
    { code: 'EUR', flag: '🇪🇺', symbol: '€', decimals: 2 },
    { code: 'JPY', flag: '🇯🇵', symbol: '¥', decimals: 0 },
    { code: 'KRW', flag: '🇰🇷', symbol: '₩', decimals: 0 },
    { code: 'CNY', flag: '🇨🇳', symbol: '¥', decimals: 2 },
    { code: 'AUD', flag: '🇦🇺', symbol: 'A$', decimals: 2 },
    { code: 'GBP', flag: '🇬🇧', symbol: '£', decimals: 2 },
    { code: 'CAD', flag: '🇨🇦', symbol: 'C$', decimals: 2 }
  ];

  const DEFAULT_USD_RATES = {
    USD: 1,
    VND: DEFAULT_USD_TO_VND_RATE,
    EUR: 0.92,
    JPY: 155,
    KRW: 1420,
    CNY: 7.25,
    AUD: 1.56,
    GBP: 0.79,
    CAD: 1.41
  };

  // Vietnam Personal Income Tax & Insurance Policy (2026: Law 109/2025/QH15 & Decree 161/2026/ND-CP)
  const PIT_2026 = {
    personalDeductionVnd: 15500000,
    dependentDeductionVnd: 6200000,
    bhxhRate: 0.08,
    bhytRate: 0.015,
    bhtnRate: 0.01,
    bhxhCapVnd: 50600000, // 20 x 2,530,000 VND (effective Jul 1, 2026)
    regionalMinWagesVnd: {
      1: 5310000,
      2: 4730000,
      3: 4140000,
      4: 3700000
    },
    brackets: [
      { upToVnd: 10000000, rate: 0.05 },
      { upToVnd: 30000000, rate: 0.10 },
      { upToVnd: 60000000, rate: 0.20 },
      { upToVnd: 100000000, rate: 0.30 },
      { upToVnd: Infinity, rate: 0.35 }
    ]
  };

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

  const ENVELOPE_ICONS = [
    '🏠', '🛒', '🍽️', '☕', '⚡', '🌐', '📱', '🚆',
    '⛽', '✈️', '🎬', '🎮', '🛍️', '👕', '🏥', '🏋️',
    '📚', '🎁', '🐾', '👶', '💰', '📈', '💳', '📁'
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

  function getCurrencyMeta(code) {
    const upper = String(code || '').toUpperCase();
    return SUPPORTED_CURRENCIES.find((c) => c.code === upper) || SUPPORTED_CURRENCIES[0];
  }

  function normalizeUsdRates(rates, usdToVndOverride) {
    const out = Object.assign({}, DEFAULT_USD_RATES);
    if (rates && typeof rates === 'object') {
      for (const cur of SUPPORTED_CURRENCIES) {
        const val = Number(rates[cur.code] !== undefined ? rates[cur.code] : rates[cur.code.toLowerCase()]);
        if (Number.isFinite(val) && val > 0) {
          out[cur.code] = val;
        }
      }
    }
    out.USD = 1;
    if (Number.isFinite(Number(usdToVndOverride)) && Number(usdToVndOverride) > 0) {
      out.VND = Number(usdToVndOverride);
    }
    return out;
  }

  function convertCurrency(amount, fromCode, toCode, usdRates) {
    const num = Number(amount);
    if (!Number.isFinite(num) || num < 0) return null;
    const from = getCurrencyMeta(fromCode).code;
    const to = getCurrencyMeta(toCode).code;
    if (from === to) return num;
    const rates = normalizeUsdRates(usdRates);
    const fromRate = rates[from];
    const toRate = rates[to];
    if (!fromRate || !toRate) return null;
    return (num / fromRate) * toRate;
  }

  function parseConverterAmount(value, currencyCode, lang) {
    if (typeof value === 'number') {
      return Number.isFinite(value) && value >= 0 ? value : null;
    }
    if (typeof value !== 'string') return null;
    const cleaned = value.trim().replace(/[₫$€¥₩£\s]/g, '').replace(/[a-zA-Z]/g, '');
    if (!cleaned) return null;

    let normalized = cleaned;
    if (lang === 'vi') {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else if (lang === 'en') {
      normalized = cleaned.replace(/,/g, '');
    } else {
      const meta = getCurrencyMeta(currencyCode);
      const isZeroDec = meta.decimals === 0;
      const dotCount = (cleaned.match(/\./g) || []).length;
      const commaCount = (cleaned.match(/,/g) || []).length;

      if (dotCount > 0 && commaCount > 0) {
        if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
          normalized = cleaned.replace(/\./g, '').replace(',', '.');
        } else {
          normalized = cleaned.replace(/,/g, '');
        }
      } else if (dotCount > 1) {
        normalized = cleaned.replace(/\./g, '');
      } else if (commaCount > 1) {
        normalized = cleaned.replace(/,/g, '');
      } else if (dotCount === 1) {
        if (isZeroDec && /^\d{1,3}\.\d{3}$/.test(cleaned)) {
          normalized = cleaned.replace('.', '');
        }
      } else if (commaCount === 1) {
        if (/^\d{1,3},\d{3}$/.test(cleaned)) {
          normalized = cleaned.replace(',', '');
        } else {
          normalized = cleaned.replace(',', '.');
        }
      }
    }

    if (!/^\d*(?:\.\d*)?$/.test(normalized) || normalized === '' || normalized === '.') {
      return null;
    }
    const parsed = Number(normalized);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  }

  function formatLiveNumberInput(rawValue, options) {
    const opts = options || {};
    const allowDecimal = Boolean(opts.allowDecimal);
    const groupSep = opts.groupSep === ',' ? ',' : '.';
    const decimalSep = groupSep === '.' ? ',' : '.';
    const maxDecimals = Number.isInteger(opts.maxDecimals) && opts.maxDecimals >= 0 ? opts.maxDecimals : 2;
    const raw = String(rawValue == null ? '' : rawValue);

    if (!allowDecimal) {
      const digits = raw.replace(/\D/g, '');
      if (!digits) return '';
      const trimmed = digits.replace(/^0+(?=\d)/, '');
      return trimmed.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
    }

    const decIdx = raw.indexOf(decimalSep);
    const hasDec = decIdx !== -1;
    const intRaw = hasDec ? raw.slice(0, decIdx) : raw;
    const decRaw = hasDec ? raw.slice(decIdx + 1) : '';

    let intDigits = intRaw.replace(/\D/g, '');
    const decDigits = decRaw.replace(/\D/g, '').slice(0, maxDecimals);

    if (!intDigits && !hasDec) return '';
    if (!intDigits && hasDec) intDigits = '0';

    const trimmedInt = intDigits.replace(/^0+(?=\d)/, '');
    const groupedInt = trimmedInt.replace(/\B(?=(\d{3})+(?!\d))/g, groupSep);
    return hasDec ? `${groupedInt}${decimalSep}${decDigits}` : groupedInt;
  }

  function formatConverterValue(amount, currencyCode, options) {
    const opts = options || {};
    if (!Number.isFinite(amount)) return '';
    const meta = getCurrencyMeta(currencyCode);
    const abs = Math.abs(amount);
    let maxFrac = meta.decimals;
    if (abs > 0 && meta.decimals === 0 && abs < 1) {
      maxFrac = 4;
    } else if (abs > 0 && meta.decimals > 0 && abs < 0.01) {
      maxFrac = 6;
    } else if (opts.rateDisplay) {
      maxFrac = meta.decimals === 0 ? (abs < 10 ? 2 : 0) : (abs < 1 ? 4 : 2);
    }

    if (opts.forInput) {
      if (abs === 0) return '0';
      if (maxFrac === 0) return String(Math.round(amount));
      const fixed = amount.toFixed(maxFrac).replace(/\.?0+$/, '');
      return fixed;
    }

    const locale = opts.lang === 'vi' ? 'vi-VN' : 'en-US';
    const formatter = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxFrac
    });
    const formatted = formatter.format(amount);
    if (opts.withCode) return `${formatted} ${meta.code}`;
    if (opts.withSymbol) {
      return meta.code === 'VND' ? `${formatted} ₫` : `${meta.symbol}${formatted}`;
    }
    return formatted;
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
      return VND_FORMATTER.format(usdCentsToVnd(usdCents, rate));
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

  function resolveEntryVnd(entry, rate) {
    if (entry && Number.isInteger(entry.vndAmount) && entry.vndAmount >= 0) {
      return entry.vndAmount;
    }
    return usdCentsToVnd((entry && entry.amountCents) || 0, rate);
  }

  function resolveEnvelopeAllocatedVnd(env, rate) {
    if (env && Number.isInteger(env.allocatedVnd) && env.allocatedVnd >= 0) {
      return env.allocatedVnd;
    }
    return usdCentsToVnd((env && env.allocatedCents) || 0, rate);
  }

  /**
   * Compute progressive PIT under the 2026 5-bracket schedule (Law 109/2025/QH15).
   */
  function calculateVietnamPit(taxableIncomeVnd) {
    const safeTaxable = Math.max(0, Math.round(Number(taxableIncomeVnd) || 0));
    let prevCap = 0;
    let totalTaxVnd = 0;
    const breakdown = [];

    for (const bracket of PIT_2026.brackets) {
      const cap = bracket.upToVnd;
      const slice = cap === Infinity
        ? Math.max(0, safeTaxable - prevCap)
        : Math.max(0, Math.min(safeTaxable, cap) - prevCap);
      const tax = Math.round(slice * bracket.rate);
      if (slice > 0) {
        breakdown.push({
          fromVnd: prevCap,
          toVnd: cap,
          rate: bracket.rate,
          taxableSliceVnd: slice,
          taxVnd: tax
        });
      }
      totalTaxVnd += tax;
      prevCap = cap;
      if (safeTaxable <= cap) break;
    }

    return { totalTaxVnd, breakdown };
  }

  function evaluateGrossSalary2026(grossVnd, opts) {
    const safeGross = Math.max(0, Math.round(Number(grossVnd) || 0));
    const dependents = Math.max(0, Math.floor(Number(opts.dependents) || 0));
    const region = PIT_2026.regionalMinWagesVnd[opts.region] ? opts.region : 1;
    const bhtnCapVnd = PIT_2026.regionalMinWagesVnd[region] * 20;

    const rawInsBase =
      opts.insuranceBaseMode === 'custom' && Number(opts.customInsuranceBaseVnd) > 0
        ? Math.round(Number(opts.customInsuranceBaseVnd))
        : safeGross;

    const bhxhBase = Math.min(rawInsBase, PIT_2026.bhxhCapVnd);
    const bhtnBase = Math.min(rawInsBase, bhtnCapVnd);

    const bhxhVnd = Math.round(bhxhBase * PIT_2026.bhxhRate);
    const bhytVnd = Math.round(bhxhBase * PIT_2026.bhytRate);
    const bhtnVnd = Math.round(bhtnBase * PIT_2026.bhtnRate);
    const totalInsuranceVnd = bhxhVnd + bhytVnd + bhtnVnd;

    const incomeBeforeTaxVnd = Math.max(0, safeGross - totalInsuranceVnd);
    const personalDeductionVnd = PIT_2026.personalDeductionVnd;
    const dependentDeductionVnd = dependents * PIT_2026.dependentDeductionVnd;
    const totalDeductionsVnd = personalDeductionVnd + dependentDeductionVnd;

    const taxableIncomeVnd = Math.max(0, incomeBeforeTaxVnd - totalDeductionsVnd);
    const pitResult = calculateVietnamPit(taxableIncomeVnd);
    const pitVnd = pitResult.totalTaxVnd;
    const netVnd = safeGross - totalInsuranceVnd - pitVnd;

    return {
      grossVnd: safeGross,
      netVnd,
      dependents,
      region,
      insuranceBaseVnd: rawInsBase,
      bhxhVnd,
      bhytVnd,
      bhtnVnd,
      totalInsuranceVnd,
      incomeBeforeTaxVnd,
      personalDeductionVnd,
      dependentDeductionVnd,
      totalDeductionsVnd,
      taxableIncomeVnd,
      pitVnd,
      pitBreakdown: pitResult.breakdown
    };
  }

  function calculateTaxThresholdGross2026(opts) {
    const dependents = Math.max(0, Math.floor(Number(opts.dependents) || 0));
    const totalDeductionsVnd = PIT_2026.personalDeductionVnd + dependents * PIT_2026.dependentDeductionVnd;

    if (opts.insuranceBaseMode === 'custom' && Number(opts.customInsuranceBaseVnd) > 0) {
      const sample = evaluateGrossSalary2026(totalDeductionsVnd, opts);
      return totalDeductionsVnd + sample.totalInsuranceVnd;
    }

    // Binary search smallest Gross where taxableIncomeVnd > 0 (accounts for BHXH/BHTN caps)
    let lo = totalDeductionsVnd;
    let hi = totalDeductionsVnd * 2 + PIT_2026.bhxhCapVnd;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      const res = evaluateGrossSalary2026(mid, opts);
      if (res.taxableIncomeVnd > 0) {
        hi = mid;
      } else {
        lo = mid + 1;
      }
    }
    return lo;
  }

  function calculateVietnamGrossNet(params) {
    const opts = params || {};
    const mode = opts.mode === 'net_to_gross' ? 'net_to_gross' : 'gross_to_net';
    const amountVnd = Math.max(0, Math.round(Number(opts.amountVnd) || 0));

    let result;
    if (mode === 'gross_to_net') {
      result = evaluateGrossSalary2026(amountVnd, opts);
    } else {
      let lo = amountVnd;
      let hi = Math.max(amountVnd * 2 + 10000000, 100000000);
      while (evaluateGrossSalary2026(hi, opts).netVnd < amountVnd && hi < 100000000000) {
        hi *= 2;
      }
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        const evalRes = evaluateGrossSalary2026(mid, opts);
        if (evalRes.netVnd >= amountVnd) {
          hi = mid;
        } else {
          lo = mid + 1;
        }
      }
      result = evaluateGrossSalary2026(lo, opts);
    }

    return Object.assign({}, result, {
      mode,
      taxThresholdGrossVnd: calculateTaxThresholdGross2026(opts),
      taxThresholdNetVnd: PIT_2026.personalDeductionVnd +
        Math.max(0, Math.floor(Number(opts.dependents) || 0)) * PIT_2026.dependentDeductionVnd
    });
  }

  /**
   * Compute full monthly summary and per-envelope metrics (in both USD cents and exact VND).
   */
  function calculateMonthSummary(monthData, options) {
    const opts = options || {};
    const rate = normalizeExchangeRate(opts.rate);
    const incomes = Array.isArray(monthData.incomes) ? monthData.incomes : [];
    const envelopes = Array.isArray(monthData.envelopes) ? monthData.envelopes : [];
    const expenses = Array.isArray(monthData.expenses) ? monthData.expenses : [];

    const totalIncomeCents = incomes.reduce((sum, item) => sum + (item.amountCents || 0), 0);
    const totalIncomeVnd = incomes.reduce((sum, item) => sum + resolveEntryVnd(item, rate), 0);

    const totalAllocatedCents = envelopes.reduce((sum, env) => sum + (env.allocatedCents || 0), 0);
    const totalAllocatedVnd = envelopes.reduce((sum, env) => sum + resolveEnvelopeAllocatedVnd(env, rate), 0);

    const spentByEnvelopeCents = {};
    const spentByEnvelopeVnd = {};
    let totalSpentCents = 0;
    let totalSpentVnd = 0;
    let uncategorizedSpentCents = 0;

    const envelopeIds = new Set(envelopes.map((e) => e.id));

    for (const exp of expenses) {
      const amtCents = exp.amountCents || 0;
      const amtVnd = resolveEntryVnd(exp, rate);
      totalSpentCents += amtCents;
      totalSpentVnd += amtVnd;
      if (exp.envelopeId && envelopeIds.has(exp.envelopeId)) {
        spentByEnvelopeCents[exp.envelopeId] = (spentByEnvelopeCents[exp.envelopeId] || 0) + amtCents;
        spentByEnvelopeVnd[exp.envelopeId] = (spentByEnvelopeVnd[exp.envelopeId] || 0) + amtVnd;
      } else {
        uncategorizedSpentCents += amtCents;
      }
    }

    function computeStatus(allocated, spent, remaining) {
      if (remaining < 0) return 'over';
      if (allocated === 0 && spent === 0) return 'empty';
      if (remaining === 0) return 'depleted';
      const pct = allocated > 0 ? Math.round((spent / allocated) * 100) : 0;
      return pct >= 85 ? 'warning' : 'healthy';
    }

    function computePercent(allocated, spent) {
      if (allocated > 0) return Math.round((spent / allocated) * 100);
      return spent > 0 ? 100 : 0;
    }

    const envelopeSummaries = envelopes.map((env) => {
      const allocatedCents = env.allocatedCents || 0;
      const spentCents = spentByEnvelopeCents[env.id] || 0;
      const remainingCents = allocatedCents - spentCents;
      const isOverBudget = remainingCents < 0;
      const overBudgetCents = isOverBudget ? Math.abs(remainingCents) : 0;
      const percentUsed = computePercent(allocatedCents, spentCents);
      const status = computeStatus(allocatedCents, spentCents, remainingCents);

      const allocatedVnd = resolveEnvelopeAllocatedVnd(env, rate);
      const spentVnd = spentByEnvelopeVnd[env.id] || 0;
      const remainingVnd = allocatedVnd - spentVnd;
      const isOverBudgetVnd = remainingVnd < 0;
      const overBudgetVnd = isOverBudgetVnd ? Math.abs(remainingVnd) : 0;
      const percentUsedVnd = computePercent(allocatedVnd, spentVnd);
      const statusVnd = computeStatus(allocatedVnd, spentVnd, remainingVnd);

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
        status,
        allocatedVnd,
        spentVnd,
        remainingVnd,
        isOverBudgetVnd,
        overBudgetVnd,
        percentUsedVnd,
        statusVnd
      };
    });

    const unallocatedIncomeCents = totalIncomeCents - totalAllocatedCents;
    const incomeRemainingCents = totalIncomeCents - totalSpentCents;
    const envelopeRemainingCents = totalAllocatedCents - totalSpentCents;
    const overBudgetEnvelopes = envelopeSummaries.filter((e) => e.isOverBudget);

    const unallocatedIncomeVnd = totalIncomeVnd - totalAllocatedVnd;
    const incomeRemainingVnd = totalIncomeVnd - totalSpentVnd;
    const envelopeRemainingVnd = totalAllocatedVnd - totalSpentVnd;
    const overBudgetEnvelopesVnd = envelopeSummaries.filter((e) => e.isOverBudgetVnd);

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

      totalIncomeVnd,
      totalAllocatedVnd,
      unallocatedIncomeVnd,
      isOverAllocatedVnd: unallocatedIncomeVnd < 0,
      overAllocatedVnd: unallocatedIncomeVnd < 0 ? Math.abs(unallocatedIncomeVnd) : 0,

      totalSpentVnd,

      incomeRemainingVnd,
      isOverIncomeVnd: incomeRemainingVnd < 0,
      overIncomeVnd: incomeRemainingVnd < 0 ? Math.abs(incomeRemainingVnd) : 0,

      envelopeRemainingVnd,
      isOverTotalBudgetVnd: envelopeRemainingVnd < 0,
      overTotalBudgetVnd: envelopeRemainingVnd < 0 ? Math.abs(envelopeRemainingVnd) : 0,

      overBudgetCountVnd: overBudgetEnvelopesVnd.length,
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
    if (Number.isInteger(payload.vndAmount) && payload.vndAmount > 0) {
      entry.vndAmount = payload.vndAmount;
    }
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
      if (Number.isInteger(payload.allocatedVnd) && payload.allocatedVnd >= 0) {
        newEnv.allocatedVnd = payload.allocatedVnd;
      }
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
          const updated = Object.assign({}, env, {
            name: nextName,
            allocatedCents: nextAlloc,
            color: nextColor,
            icon: nextIcon
          });
          if (patch.allocatedVnd === null) {
            delete updated.allocatedVnd;
          } else if (Number.isInteger(patch.allocatedVnd) && patch.allocatedVnd >= 0) {
            updated.allocatedVnd = patch.allocatedVnd;
          }
          return updated;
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
    if (Number.isInteger(payload.vndAmount) && payload.vndAmount > 0) {
      entry.vndAmount = payload.vndAmount;
    }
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
          const updated = Object.assign({}, exp, {
            description: nextDesc,
            amountCents: nextAmount,
            envelopeId: patch.envelopeId || exp.envelopeId,
            date: patch.date || exp.date,
            note: patch.note !== undefined ? String(patch.note).trim() : exp.note
          });
          if (patch.vndAmount === null) {
            delete updated.vndAmount;
          } else if (Number.isInteger(patch.vndAmount) && patch.vndAmount > 0) {
            updated.vndAmount = patch.vndAmount;
          }
          return updated;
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
          const updated = Object.assign({}, existingByName[key], {
            allocatedCents: srcEnv.allocatedCents,
            color: srcEnv.color,
            icon: srcEnv.icon
          });
          if (Number.isInteger(srcEnv.allocatedVnd) && srcEnv.allocatedVnd >= 0) {
            updated.allocatedVnd = srcEnv.allocatedVnd;
          } else {
            delete updated.allocatedVnd;
          }
          merged.push(updated);
        } else {
          const cloned = {
            id: createId('env'),
            name: srcEnv.name,
            allocatedCents: srcEnv.allocatedCents,
            color: srcEnv.color,
            icon: srcEnv.icon
          };
          if (Number.isInteger(srcEnv.allocatedVnd) && srcEnv.allocatedVnd >= 0) {
            cloned.allocatedVnd = srcEnv.allocatedVnd;
          }
          merged.push(cloned);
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
            .map((e) => {
              const out = {
                id: String(e.id || createId('env')),
                name: e.name.trim(),
                allocatedCents: Math.max(0, Math.round(Number(e.allocatedCents) || 0)),
                color: typeof e.color === 'string' ? e.color : ENVELOPE_COLORS[0],
                icon: typeof e.icon === 'string' && e.icon.trim() ? e.icon.trim() : '📁'
              };
              if (Number.isInteger(e.allocatedVnd) && e.allocatedVnd >= 0) {
                out.allocatedVnd = e.allocatedVnd;
              }
              return out;
            })
        : [];

      const validEnvIds = new Set(envelopes.map((e) => e.id));

      const incomes = Array.isArray(m.incomes)
        ? m.incomes
            .filter((i) => i && typeof i.source === 'string' && i.source.trim() && Number(i.amountCents) > 0)
            .map((i) => {
              const out = {
                id: String(i.id || createId('inc')),
                source: i.source.trim(),
                amountCents: Math.round(Number(i.amountCents)),
                date: typeof i.date === 'string' ? i.date : `${key}-01`,
                note: typeof i.note === 'string' ? i.note.trim() : ''
              };
              if (Number.isInteger(i.vndAmount) && i.vndAmount > 0) {
                out.vndAmount = i.vndAmount;
              }
              return out;
            })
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
            .map((x) => {
              const out = {
                id: String(x.id || createId('exp')),
                description: x.description.trim(),
                amountCents: Math.round(Number(x.amountCents)),
                envelopeId: String(x.envelopeId),
                date: typeof x.date === 'string' ? x.date : `${key}-01`,
                note: typeof x.note === 'string' ? x.note.trim() : ''
              };
              if (Number.isInteger(x.vndAmount) && x.vndAmount > 0) {
                out.vndAmount = x.vndAmount;
              }
              return out;
            })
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
    SUPPORTED_CURRENCIES,
    DEFAULT_USD_RATES,
    PIT_2026,
    DEFAULT_ENVELOPE_TEMPLATES,
    ENVELOPE_COLORS,
    ENVELOPE_ICONS,
    createId,
    parseCurrencyToCents,
    formatCents,
    formatCentsForInput,
    normalizeExchangeRate,
    getCurrencyMeta,
    normalizeUsdRates,
    convertCurrency,
    parseConverterAmount,
    formatLiveNumberInput,
    formatConverterValue,
    usdCentsToVnd,
    vndToUsdCents,
    formatVnd,
    formatCurrency,
    formatCurrencyForInput,
    parseVndInput,
    parseCurrencyInputToUsdCents,
    resolveEntryVnd,
    resolveEnvelopeAllocatedVnd,
    calculateVietnamPit,
    calculateVietnamGrossNet,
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
