(function () {
  'use strict';

  const C = window.BudgetCore;
  const I18n = window.BudgetI18n;
  const STORAGE_KEY = 'envelope_budget_app_v1';
  const LANG_STORAGE_KEY = 'envelope_budget_lang_v1';
  const FX_STORAGE_KEY = 'envelope_budget_fx_v1';
  const FX_STALE_MS = 60 * 60 * 1000;

  let state = loadState();
  let currentLang = loadLang();
  let fxState = loadFxState();
  let fxFromCurrency = 'USD';
  let fxToCurrency = 'VND';
  let fxActiveSide = 'from';
  let isFetchingFx = false;
  let selectedDialogColor = C.ENVELOPE_COLORS[0];
  let expenseFilterEnvelope = 'all';
  let expenseSearchQuery = '';
  let lastAppliedLang = null;
  let persistQueued = false;
  let searchDebounceTimer = null;
  let salaryMode = 'gross_to_net';
  let latestSalaryResult = null;

  const els = {
    langToggleBtn: document.getElementById('langToggleBtn'),
    fxOpenBtn: document.getElementById('fxOpenBtn'),
    fxDialog: document.getElementById('fxDialog'),
    fxDialogForm: document.getElementById('fxDialogForm'),
    fxFromCurrency: document.getElementById('fxFromCurrency'),
    fxFromFlag: document.getElementById('fxFromFlag'),
    fxFromAmount: document.getElementById('fxFromAmount'),
    fxToCurrency: document.getElementById('fxToCurrency'),
    fxToFlag: document.getElementById('fxToFlag'),
    fxToAmount: document.getElementById('fxToAmount'),
    fxSwapBtn: document.getElementById('fxSwapBtn'),
    fxPairRateText: document.getElementById('fxPairRateText'),
    fxQuickList: document.getElementById('fxQuickList'),
    fxRateLabel: document.getElementById('fxRateLabel'),
    fxSourceBadge: document.getElementById('fxSourceBadge'),
    fxCustomRateInput: document.getElementById('fxCustomRateInput'),
    fxDialogError: document.getElementById('fxDialogError'),
    fxRefreshBtn: document.getElementById('fxRefreshBtn'),

    currentMonthLabel: document.getElementById('currentMonthLabel'),
    prevMonthBtn: document.getElementById('prevMonthBtn'),
    nextMonthBtn: document.getElementById('nextMonthBtn'),
    monthMenuWrap: document.getElementById('monthMenuWrap'),
    monthMenuBtn: document.getElementById('monthMenuBtn'),
    monthMenuDropdown: document.getElementById('monthMenuDropdown'),
    loadSampleBtn: document.getElementById('loadSampleBtn'),
    copyPrevBtn: document.getElementById('copyPrevBtn'),
    resetMonthBtn: document.getElementById('resetMonthBtn'),
    statusBanner: document.getElementById('statusBanner'),

    kpiIncome: document.getElementById('kpiIncome'),
    incomeCountPill: document.getElementById('incomeCountPill'),
    kpiAllocated: document.getElementById('kpiAllocated'),
    assignStatusPill: document.getElementById('assignStatusPill'),
    kpiAssignDetail: document.getElementById('kpiAssignDetail'),
    kpiSpent: document.getElementById('kpiSpent'),
    spentPercentPill: document.getElementById('spentPercentPill'),
    kpiSpentDetail: document.getElementById('kpiSpentDetail'),
    kpiBalanceCard: document.getElementById('kpiBalanceCard'),
    kpiRemaining: document.getElementById('kpiRemaining'),
    balanceStatusPill: document.getElementById('balanceStatusPill'),
    kpiRemainingDetail: document.getElementById('kpiRemainingDetail'),

    envelopeList: document.getElementById('envelopeList'),
    newEnvelopeBtn: document.getElementById('newEnvelopeBtn'),
    allocationChartContainer: document.getElementById('allocationChartContainer'),

    tabExpenseBtn: document.getElementById('tabExpenseBtn'),
    tabIncomeBtn: document.getElementById('tabIncomeBtn'),
    tabSalaryBtn: document.getElementById('tabSalaryBtn'),
    expenseFormPanel: document.getElementById('expenseFormPanel'),
    incomeFormPanel: document.getElementById('incomeFormPanel'),
    salaryCalcPanel: document.getElementById('salaryCalcPanel'),

    salaryGrossToNetBtn: document.getElementById('salaryGrossToNetBtn'),
    salaryNetToGrossBtn: document.getElementById('salaryNetToGrossBtn'),
    salaryAmountLabel: document.getElementById('salaryAmountLabel'),
    salaryAmountInput: document.getElementById('salaryAmountInput'),
    salaryDependentsInput: document.getElementById('salaryDependentsInput'),
    salaryRegionSelect: document.getElementById('salaryRegionSelect'),
    salaryInsModeSelect: document.getElementById('salaryInsModeSelect'),
    salaryInsCustomRow: document.getElementById('salaryInsCustomRow'),
    salaryInsBaseInput: document.getElementById('salaryInsBaseInput'),
    salaryFormError: document.getElementById('salaryFormError'),
    salaryResultCard: document.getElementById('salaryResultCard'),
    salaryThresholdHint: document.getElementById('salaryThresholdHint'),
    salaryAddNetBtn: document.getElementById('salaryAddNetBtn'),

    expenseForm: document.getElementById('expenseForm'),
    expenseDesc: document.getElementById('expenseDesc'),
    expenseAmount: document.getElementById('expenseAmount'),
    expenseEnvelope: document.getElementById('expenseEnvelope'),
    expenseDate: document.getElementById('expenseDate'),
    expenseNote: document.getElementById('expenseNote'),
    expenseFormError: document.getElementById('expenseFormError'),

    incomeForm: document.getElementById('incomeForm'),
    incomeSource: document.getElementById('incomeSource'),
    incomeAmount: document.getElementById('incomeAmount'),
    incomeDate: document.getElementById('incomeDate'),
    incomeNote: document.getElementById('incomeNote'),
    incomeFormError: document.getElementById('incomeFormError'),

    incomeList: document.getElementById('incomeList'),
    incomeListTotal: document.getElementById('incomeListTotal'),
    expenseList: document.getElementById('expenseList'),
    expenseListTotal: document.getElementById('expenseListTotal'),
    filterEnvelopeSelect: document.getElementById('filterEnvelopeSelect'),
    searchExpenseInput: document.getElementById('searchExpenseInput'),

    envelopeDialog: document.getElementById('envelopeDialog'),
    envelopeDialogTitle: document.getElementById('envelopeDialogTitle'),
    envelopeDialogForm: document.getElementById('envelopeDialogForm'),
    dialogEnvelopeId: document.getElementById('dialogEnvelopeId'),
    dialogEnvelopeName: document.getElementById('dialogEnvelopeName'),
    dialogEnvelopeAllocated: document.getElementById('dialogEnvelopeAllocated'),
    dialogEnvelopeIcon: document.getElementById('dialogEnvelopeIcon'),
    iconPickerGroup: document.getElementById('iconPickerGroup'),
    colorPickerGroup: document.getElementById('colorPickerGroup'),
    envelopeDialogError: document.getElementById('envelopeDialogError'),

    editExpenseDialog: document.getElementById('editExpenseDialog'),
    editExpenseForm: document.getElementById('editExpenseForm'),
    editExpenseId: document.getElementById('editExpenseId'),
    editExpenseDesc: document.getElementById('editExpenseDesc'),
    editExpenseAmount: document.getElementById('editExpenseAmount'),
    editExpenseEnvelope: document.getElementById('editExpenseEnvelope'),
    editExpenseDate: document.getElementById('editExpenseDate'),
    editExpenseNote: document.getElementById('editExpenseNote'),
    editExpenseError: document.getElementById('editExpenseError'),

    quickEntryPanel: document.getElementById('quickEntryPanel'),
    mobileAddExpenseBtn: document.getElementById('mobileAddExpenseBtn'),
    mobileAddIncomeBtn: document.getElementById('mobileAddIncomeBtn')
  };

  const cachedTextNodes = document.querySelectorAll('[data-i18n]');
  const cachedPlaceholderNodes = document.querySelectorAll('[data-i18n-placeholder]');
  const cachedCloseBtns = document.querySelectorAll('[data-close-dialog].icon-btn');
  const cachedLangOpts = els.langToggleBtn.querySelectorAll('[data-lang-opt]');

  function tr(key, vars) {
    return I18n.t(currentLang, key, vars);
  }

  function catName(rawName) {
    return I18n.getCategoryDisplayName(rawName, currentLang);
  }

  function sampleText(rawText) {
    return I18n.getSampleDisplayText(rawText, currentLang);
  }

  function fmt(usdCents, opts) {
    return C.formatCurrency(usdCents, currentLang, fxState.rate, opts);
  }

  function fmtDisplay(usdCents, vndVal, opts) {
    if (currentLang === 'vi') {
      return C.formatVnd(vndVal, opts);
    }
    return C.formatCents(usdCents, opts);
  }

  function fmtInput(usdCents, vndVal) {
    if (currentLang === 'vi') {
      if (Number.isInteger(vndVal) && vndVal >= 0) {
        return C.formatVnd(vndVal).replace(/\s*₫$/, '');
      }
      return C.formatCurrencyForInput(usdCents, 'vi', fxState.rate);
    }
    return C.formatCentsForInput(usdCents);
  }

  function applyLiveMoneyFormat(inputEl, options) {
    if (!inputEl) return;
    const opts = options || {};
    const groupSep = opts.groupSep === ',' ? ',' : '.';
    const decimalSep = groupSep === '.' ? ',' : '.';
    const allowDecimal = Boolean(opts.allowDecimal);

    const oldVal = inputEl.value;
    const selStart = typeof inputEl.selectionStart === 'number' ? inputEl.selectionStart : oldVal.length;
    const beforeCursor = oldVal.slice(0, selStart);

    let sigBefore = 0;
    let seenDec = false;
    for (let i = 0; i < beforeCursor.length; i++) {
      const ch = beforeCursor[i];
      if (ch >= '0' && ch <= '9') {
        sigBefore++;
      } else if (allowDecimal && ch === decimalSep && !seenDec) {
        sigBefore++;
        seenDec = true;
      }
    }

    const formatted = C.formatLiveNumberInput(oldVal, opts);
    if (formatted === oldVal) return;

    inputEl.value = formatted;

    if (document.activeElement === inputEl && typeof inputEl.setSelectionRange === 'function') {
      let newPos = 0;
      let counted = 0;
      let seenDecNew = false;
      while (newPos < formatted.length && counted < sigBefore) {
        const ch = formatted[newPos];
        if (ch >= '0' && ch <= '9') {
          counted++;
        } else if (allowDecimal && ch === decimalSep && !seenDecNew) {
          counted++;
          seenDecNew = true;
        }
        newPos++;
      }
      inputEl.setSelectionRange(newPos, newPos);
    }
  }

  function getAppMoneyFormatOptions() {
    if (currentLang === 'vi') {
      return { allowDecimal: false, groupSep: '.' };
    }
    return { allowDecimal: true, groupSep: ',', maxDecimals: 2 };
  }

  function getFxMoneyFormatOptions(currencyCode) {
    const meta = C.getCurrencyMeta(currencyCode);
    const groupSep = currentLang === 'vi' ? '.' : ',';
    return {
      allowDecimal: meta.decimals > 0,
      groupSep,
      maxDecimals: meta.decimals > 0 ? 6 : 0
    };
  }

  function parseInputAmount(rawValue, opts) {
    const o = opts || {};
    if (currentLang === 'vi') {
      const vnd = C.parseVndInput(rawValue, o);
      if (vnd === null) return null;
      let cents = C.vndToUsdCents(vnd, fxState.rate);
      if (!o.allowZero && vnd > 0 && cents === 0) cents = 1;
      return { amountCents: cents, vndAmount: vnd };
    }
    const cents = C.parseCurrencyToCents(rawValue, o);
    if (cents === null) return null;
    return { amountCents: cents, vndAmount: null };
  }

  function loadLang() {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === 'vi' || saved === 'en') return saved;
    } catch (_) {
      // Ignore storage errors
    }
    return 'en';
  }

  function loadFxState() {
    try {
      const raw = localStorage.getItem(FX_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Number.isFinite(Number(parsed.rate)) && Number(parsed.rate) > 0) {
          const safeRate = C.normalizeExchangeRate(parsed.rate);
          return {
            rate: safeRate,
            rates: C.normalizeUsdRates(parsed.rates, safeRate),
            source: parsed.source === 'live' || parsed.source === 'custom' ? parsed.source : 'default',
            updatedAt: Number(parsed.updatedAt) || 0
          };
        }
      }
    } catch (_) {
      // Ignore storage errors
    }
    return {
      rate: C.DEFAULT_USD_TO_VND_RATE,
      rates: C.normalizeUsdRates(null, C.DEFAULT_USD_TO_VND_RATE),
      source: 'default',
      updatedAt: 0
    };
  }

  function saveFxState(nextFx) {
    const safeRate = C.normalizeExchangeRate(nextFx.rate);
    fxState = {
      rate: safeRate,
      rates: C.normalizeUsdRates(nextFx.rates || fxState.rates, safeRate),
      source: nextFx.source || 'default',
      updatedAt: Number(nextFx.updatedAt) || Date.now()
    };
    try {
      localStorage.setItem(FX_STORAGE_KEY, JSON.stringify(fxState));
    } catch (_) {
      // Ignore storage errors
    }
    render();
    renderFxConverter(fxActiveSide);
  }

  function setLang(nextLang) {
    currentLang = I18n.normalizeLang(nextLang);
    try {
      localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch (_) {
      // Ignore storage errors
    }
    render();
    if (
      currentLang === 'vi' &&
      fxState.source !== 'custom' &&
      Date.now() - fxState.updatedAt > FX_STALE_MS
    ) {
      refreshLiveExchangeRate();
    }
  }

  async function fetchRatesWithTimeout(url, extractor) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const rawRates = extractor(data);
      if (!rawRates || typeof rawRates !== 'object') return null;
      const vnd = Number(rawRates.VND !== undefined ? rawRates.VND : rawRates.vnd);
      if (!Number.isFinite(vnd) || vnd <= 0) return null;
      return C.normalizeUsdRates(rawRates, Math.round(vnd));
    } catch (_) {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function refreshLiveExchangeRate() {
    if (isFetchingFx) return;
    isFetchingFx = true;
    els.fxRefreshBtn.classList.add('spinning');

    try {
      let liveRates = await fetchRatesWithTimeout(
        'https://open.er-api.com/v6/latest/USD',
        (d) => d && d.rates
      );

      if (!liveRates) {
        liveRates = await fetchRatesWithTimeout(
          'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
          (d) => d && d.usd
        );
      }

      if (liveRates) {
        saveFxState({
          rate: Math.round(liveRates.VND),
          rates: liveRates,
          source: 'live',
          updatedAt: Date.now()
        });
      }
    } finally {
      isFetchingFx = false;
      els.fxRefreshBtn.classList.remove('spinning');
    }
  }

  const CURRENCY_FLAG_SVGS = {
    VND: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#DA251D"/>
      <polygon points="15,4 16.76,9.4 22.4,9.4 17.8,12.7 19.56,18 15,14.7 10.44,18 12.2,12.7 7.6,9.4 13.24,9.4" fill="#FFCD00"/>
    </svg>`,
    USD: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#FFFFFF"/>
      <rect y="0" width="30" height="1.54" fill="#B22234"/>
      <rect y="3.08" width="30" height="1.54" fill="#B22234"/>
      <rect y="6.16" width="30" height="1.54" fill="#B22234"/>
      <rect y="9.24" width="30" height="1.54" fill="#B22234"/>
      <rect y="12.32" width="30" height="1.54" fill="#B22234"/>
      <rect y="15.4" width="30" height="1.54" fill="#B22234"/>
      <rect y="18.46" width="30" height="1.54" fill="#B22234"/>
      <rect width="13" height="10.78" fill="#3C3B6E"/>
      <g fill="#FFFFFF">
        <circle cx="2.2" cy="2.1" r="0.65"/><circle cx="4.8" cy="2.1" r="0.65"/><circle cx="7.4" cy="2.1" r="0.65"/><circle cx="10" cy="2.1" r="0.65"/>
        <circle cx="3.5" cy="4.2" r="0.65"/><circle cx="6.1" cy="4.2" r="0.65"/><circle cx="8.7" cy="4.2" r="0.65"/>
        <circle cx="2.2" cy="6.3" r="0.65"/><circle cx="4.8" cy="6.3" r="0.65"/><circle cx="7.4" cy="6.3" r="0.65"/><circle cx="10" cy="6.3" r="0.65"/>
        <circle cx="3.5" cy="8.4" r="0.65"/><circle cx="6.1" cy="8.4" r="0.65"/><circle cx="8.7" cy="8.4" r="0.65"/>
      </g>
    </svg>`,
    EUR: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#003399"/>
      <g fill="#FFCC00">
        <circle cx="15" cy="4" r="0.9"/><circle cx="18" cy="4.8" r="0.9"/><circle cx="20.2" cy="7" r="0.9"/>
        <circle cx="21" cy="10" r="0.9"/><circle cx="20.2" cy="13" r="0.9"/><circle cx="18" cy="15.2" r="0.9"/>
        <circle cx="15" cy="16" r="0.9"/><circle cx="12" cy="15.2" r="0.9"/><circle cx="9.8" cy="13" r="0.9"/>
        <circle cx="9" cy="10" r="0.9"/><circle cx="9.8" cy="7" r="0.9"/><circle cx="12" cy="4.8" r="0.9"/>
      </g>
    </svg>`,
    JPY: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#FFFFFF"/>
      <circle cx="15" cy="10" r="5.5" fill="#BC002D"/>
    </svg>`,
    KRW: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#FFFFFF"/>
      <circle cx="15" cy="10" r="4.6" fill="#CD2E3A"/>
      <path d="M10.4,10 A4.6,4.6 0 0,0 19.6,10 A2.3,2.3 0 0,1 15,10 A2.3,2.3 0 0,0 10.4,10 Z" fill="#0047A0"/>
      <g stroke="#111827" stroke-width="1.05" stroke-linecap="square">
        <line x1="5.2" y1="6.4" x2="8.4" y2="3.2"/><line x1="6.5" y1="7.7" x2="9.7" y2="4.5"/><line x1="7.8" y1="9" x2="11" y2="5.8"/>
        <line x1="21.6" y1="3.2" x2="24.8" y2="6.4"/><line x1="20.3" y1="4.5" x2="23.5" y2="7.7"/><line x1="19" y1="5.8" x2="22.2" y2="9"/>
        <line x1="5.2" y1="13.6" x2="8.4" y2="16.8"/><line x1="6.5" y1="12.3" x2="9.7" y2="15.5"/><line x1="7.8" y1="11" x2="11" y2="14.2"/>
        <line x1="21.6" y1="16.8" x2="24.8" y2="13.6"/><line x1="20.3" y1="15.5" x2="23.5" y2="12.3"/><line x1="19" y1="14.2" x2="22.2" y2="11"/>
      </g>
    </svg>`,
    CNY: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#DE2910"/>
      <polygon points="5.5,2.6 6.3,5 8.8,5 6.8,6.5 7.5,8.9 5.5,7.4 3.5,8.9 4.2,6.5 2.2,5 4.7,5" fill="#FFDE00"/>
      <g fill="#FFDE00">
        <circle cx="10.4" cy="2.6" r="0.95"/>
        <circle cx="12.2" cy="4.8" r="0.95"/>
        <circle cx="12.2" cy="7.6" r="0.95"/>
        <circle cx="10.4" cy="9.8" r="0.95"/>
      </g>
    </svg>`,
    AUD: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#012169"/>
      <path d="M0,0 L15,10 M15,0 L0,10" stroke="#FFFFFF" stroke-width="2.2"/>
      <path d="M0,0 L15,10 M15,0 L0,10" stroke="#C8102E" stroke-width="1"/>
      <path d="M7.5,0 V10 M0,5 H15" stroke="#FFFFFF" stroke-width="3.2"/>
      <path d="M7.5,0 V10 M0,5 H15" stroke="#C8102E" stroke-width="1.8"/>
      <g fill="#FFFFFF">
        <circle cx="7.5" cy="14.8" r="1.7"/>
        <circle cx="22.5" cy="4.2" r="1.1"/>
        <circle cx="25.6" cy="8.2" r="1.1"/>
        <circle cx="20.4" cy="9.4" r="1.1"/>
        <circle cx="23.2" cy="15.2" r="1.1"/>
        <circle cx="24.2" cy="11.4" r="0.7"/>
      </g>
    </svg>`,
    GBP: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#012169"/>
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#FFFFFF" stroke-width="4"/>
      <path d="M0,0 L30,20 M30,0 L0,20" stroke="#C8102E" stroke-width="2.1"/>
      <path d="M15,0 V20 M0,10 H30" stroke="#FFFFFF" stroke-width="6.4"/>
      <path d="M15,0 V20 M0,10 H30" stroke="#C8102E" stroke-width="3.8"/>
    </svg>`,
    CAD: `<svg class="fx-flag-svg" viewBox="0 0 30 20" aria-hidden="true">
      <rect width="30" height="20" fill="#FFFFFF"/>
      <rect x="0" y="0" width="7.5" height="20" fill="#D80621"/>
      <rect x="22.5" y="0" width="7.5" height="20" fill="#D80621"/>
      <path d="M15,3.5 L16.2,7 L18.4,6.2 L17.6,9 L19.6,9.5 L18.2,11.6 L18.8,13 L15.6,12.6 L15.6,16.5 L14.4,16.5 L14.4,12.6 L11.2,13 L11.8,11.6 L10.4,9.5 L12.4,9 L11.6,6.2 L13.8,7 Z" fill="#D80621"/>
    </svg>`
  };

  function getCurrencyFlagSvg(code) {
    return CURRENCY_FLAG_SVGS[code] || CURRENCY_FLAG_SVGS.USD;
  }

  function populateCurrencySelects() {
    const optionsHtml = C.SUPPORTED_CURRENCIES.map(
      (cur) =>
        `<option value="${cur.code}">${cur.code} — ${escapeHtml(tr('currencyName' + cur.code))}</option>`
    ).join('');
    els.fxFromCurrency.innerHTML = optionsHtml;
    els.fxToCurrency.innerHTML = optionsHtml;
    els.fxFromCurrency.value = fxFromCurrency;
    els.fxToCurrency.value = fxToCurrency;
    els.fxFromFlag.innerHTML = getCurrencyFlagSvg(fxFromCurrency);
    els.fxToFlag.innerHTML = getCurrencyFlagSvg(fxToCurrency);
  }

  function renderFxQuickList() {
    const foreignCurrencies = C.SUPPORTED_CURRENCIES.filter((cur) => cur.code !== 'VND');
    els.fxQuickList.innerHTML = foreignCurrencies
      .map((cur) => {
        const vndPerUnit = C.convertCurrency(1, cur.code, 'VND', fxState.rates);
        const formattedVnd = C.formatConverterValue(vndPerUnit, 'VND', {
          lang: currentLang,
          rateDisplay: true,
          withSymbol: true
        });
        const isActive =
          (fxFromCurrency === cur.code && fxToCurrency === 'VND') ||
          (fxToCurrency === cur.code && fxFromCurrency === 'VND');
        return `
          <button
            type="button"
            class="fx-quick-chip ${isActive ? 'active' : ''}"
            data-fx-quick="${cur.code}"
          >
            <span class="fx-quick-code">${getCurrencyFlagSvg(cur.code)}<span>1 ${cur.code}</span></span>
            <span class="fx-quick-val tabular">${escapeHtml(formattedVnd)}</span>
          </button>
        `;
      })
      .join('');
  }

  function renderFxConverter(sourceSide) {
    const side = sourceSide === 'to' ? 'to' : 'from';
    fxActiveSide = side;

    if (els.fxFromCurrency.value !== fxFromCurrency) {
      els.fxFromCurrency.value = fxFromCurrency;
    }
    if (els.fxToCurrency.value !== fxToCurrency) {
      els.fxToCurrency.value = fxToCurrency;
    }
    els.fxFromFlag.innerHTML = getCurrencyFlagSvg(fxFromCurrency);
    els.fxToFlag.innerHTML = getCurrencyFlagSvg(fxToCurrency);

    const unitRate = C.convertCurrency(1, fxFromCurrency, fxToCurrency, fxState.rates);
    els.fxPairRateText.textContent = `1 ${fxFromCurrency} = ${C.formatConverterValue(unitRate, fxToCurrency, {
      lang: currentLang,
      rateDisplay: true,
      withCode: true
    })}`;

    els.fxFromAmount.setAttribute('inputmode', C.getCurrencyMeta(fxFromCurrency).decimals === 0 ? 'numeric' : 'decimal');
    els.fxToAmount.setAttribute('inputmode', C.getCurrencyMeta(fxToCurrency).decimals === 0 ? 'numeric' : 'decimal');

    if (side === 'from') {
      const raw = els.fxFromAmount.value;
      if (!raw.trim()) {
        els.fxToAmount.value = '';
      } else {
        const parsed = C.parseConverterAmount(raw, fxFromCurrency, currentLang);
        if (parsed === null) {
          els.fxToAmount.value = '';
        } else {
          const converted = C.convertCurrency(parsed, fxFromCurrency, fxToCurrency, fxState.rates);
          els.fxToAmount.value = C.formatConverterValue(converted, fxToCurrency, { lang: currentLang });
        }
      }
    } else {
      const raw = els.fxToAmount.value;
      if (!raw.trim()) {
        els.fxFromAmount.value = '';
      } else {
        const parsed = C.parseConverterAmount(raw, fxToCurrency, currentLang);
        if (parsed === null) {
          els.fxFromAmount.value = '';
        } else {
          const converted = C.convertCurrency(parsed, fxToCurrency, fxFromCurrency, fxState.rates);
          els.fxFromAmount.value = C.formatConverterValue(converted, fxFromCurrency, { lang: currentLang });
        }
      }
    }

    renderFxQuickList();
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const validated = C.validateImportedState(parsed);
        if (validated) return validated;
      }
    } catch (_) {
      // Fallback to initial state
    }
    return C.createInitialState(C.getMonthKey());
  }

  function flushStateToStorage() {
    persistQueued = false;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota issues gracefully
    }
  }

  function saveState(nextState) {
    state = nextState;
    render();
    if (!persistQueued) {
      persistQueued = true;
      const schedule = typeof queueMicrotask === 'function' ? queueMicrotask : (fn) => setTimeout(fn, 0);
      schedule(flushStateToStorage);
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function defaultDateForActiveMonth() {
    const active = state.activeMonth;
    const today = C.getTodayDateString();
    if (today.startsWith(active)) return today;
    return `${active}-01`;
  }

  function switchTab(tab) {
    const isExpense = tab === 'expense';
    const isIncome = tab === 'income';
    const isSalary = tab === 'salary';
    els.tabExpenseBtn.classList.toggle('active', isExpense);
    els.tabExpenseBtn.setAttribute('aria-selected', String(isExpense));
    els.tabIncomeBtn.classList.toggle('active', isIncome);
    els.tabIncomeBtn.setAttribute('aria-selected', String(isIncome));
    els.tabSalaryBtn.classList.toggle('active', isSalary);
    els.tabSalaryBtn.setAttribute('aria-selected', String(isSalary));
    els.expenseFormPanel.classList.toggle('hidden', !isExpense);
    els.incomeFormPanel.classList.toggle('hidden', !isIncome);
    els.salaryCalcPanel.classList.toggle('hidden', !isSalary);
  }

  function applyStaticTranslations() {
    if (lastAppliedLang !== currentLang) {
      lastAppliedLang = currentLang;
      document.documentElement.lang = currentLang;
      document.title = tr('pageTitle');

      for (const el of cachedTextNodes) {
        const key = el.getAttribute('data-i18n');
        if (key) el.textContent = tr(key);
      }

      for (const el of cachedPlaceholderNodes) {
        const key = el.getAttribute('data-i18n-placeholder');
        if (key) el.setAttribute('placeholder', tr(key));
      }

      const amountPlaceholder = currentLang === 'vi' ? '0' : '0.00';
      const amountInputMode = currentLang === 'vi' ? 'numeric' : 'decimal';
      for (const amtEl of [els.expenseAmount, els.incomeAmount, els.dialogEnvelopeAllocated, els.editExpenseAmount]) {
        amtEl.setAttribute('placeholder', amountPlaceholder);
        amtEl.setAttribute('inputmode', amountInputMode);
      }

      els.prevMonthBtn.title = tr('prevMonth');
      els.prevMonthBtn.setAttribute('aria-label', tr('prevMonth'));
      els.nextMonthBtn.title = tr('nextMonth');
      els.nextMonthBtn.setAttribute('aria-label', tr('nextMonth'));
      els.copyPrevBtn.title = tr('copyPrevTitle');
      els.langToggleBtn.setAttribute('aria-label', tr('langToggleAria'));
      els.monthMenuBtn.title = tr('moreActionsLabel');
      els.monthMenuBtn.setAttribute('aria-label', tr('moreActionsLabel'));

      els.fxOpenBtn.title = tr('fxRateTitle');
      els.fxOpenBtn.setAttribute('aria-label', tr('fxRateTitle'));
      els.fxRefreshBtn.title = tr('fxRefreshTitle');
      els.fxRefreshBtn.setAttribute('aria-label', tr('fxRefreshTitle'));
      els.fxSwapBtn.title = tr('fxSwapAria');
      els.fxSwapBtn.setAttribute('aria-label', tr('fxSwapAria'));
      populateCurrencySelects();

      for (const btn of cachedCloseBtns) {
        btn.setAttribute('aria-label', tr('closeAria'));
      }

      for (const opt of cachedLangOpts) {
        opt.classList.toggle('active', opt.getAttribute('data-lang-opt') === currentLang);
      }
    }

    const isVi = currentLang === 'vi';
    els.fxOpenBtn.classList.toggle('is-active', isVi);
    els.fxRateLabel.textContent = tr('fxAppRateSummary', { rate: C.formatVnd(fxState.rate) });
    const badgeKey =
      fxState.source === 'live'
        ? 'fxLiveBadge'
        : fxState.source === 'custom'
        ? 'fxCustomBadge'
        : 'fxDefaultBadge';
    els.fxSourceBadge.textContent = tr(badgeKey);
  }

  function render() {
    applyStaticTranslations();

    const monthKey = state.activeMonth;
    const monthData = C.getMonthData(state, monthKey);
    const summary = C.calculateMonthSummary(monthData, { rate: fxState.rate });

    els.currentMonthLabel.textContent = I18n.formatMonthLabel(monthKey, currentLang);

    renderBanner(summary);
    renderKpis(monthData, summary);
    renderEnvelopeSelects(monthData.envelopes);
    renderEnvelopes(summary);
    renderAllocationChart(summary);
    renderIncomeList(monthData, summary);
    renderExpenseList(monthData);
    renderSalaryCalculator();
  }

  function renderBanner(summary) {
    const isVi = currentLang === 'vi';
    const isOverIncome = isVi ? summary.isOverIncomeVnd : summary.isOverIncome;
    const overIncomeAmt = isVi ? C.formatVnd(summary.overIncomeVnd) : C.formatCents(summary.overIncomeCents);
    const overBudgetCount = isVi ? summary.overBudgetCountVnd : summary.overBudgetCount;
    const isOverAllocated = isVi ? summary.isOverAllocatedVnd : summary.isOverAllocated;
    const overAllocatedAmt = isVi
      ? C.formatVnd(summary.overAllocatedVnd)
      : C.formatCents(summary.overAllocatedCents);
    const totalIncome = isVi ? summary.totalIncomeVnd : summary.totalIncomeCents;
    const unallocatedIncome = isVi ? summary.unallocatedIncomeVnd : summary.unallocatedIncomeCents;

    const messages = [];
    let tone = '';

    if (isOverIncome) {
      tone = 'danger';
      messages.push(tr('bannerOverIncome', { amt: overIncomeAmt }));
    } else if (overBudgetCount > 0) {
      tone = 'danger';
      const unit = overBudgetCount === 1 ? tr('envelopeSingular') : tr('envelopePlural');
      messages.push(tr('bannerOverEnvelopes', { count: overBudgetCount, unit }));
    }

    if (isOverAllocated) {
      if (!tone) tone = 'warning';
      messages.push(tr('bannerOverAllocated', { amt: overAllocatedAmt }));
    } else if (totalIncome > 0 && unallocatedIncome === 0 && overBudgetCount === 0) {
      tone = 'success';
      messages.push(tr('bannerZeroBased'));
    }

    if (messages.length === 0) {
      els.statusBanner.className = 'status-banner hidden';
      els.statusBanner.textContent = '';
      return;
    }

    els.statusBanner.className = `status-banner ${tone}`;
    els.statusBanner.textContent = messages.join(' ');
  }

  function renderKpis(monthData, summary) {
    const isVi = currentLang === 'vi';
    const totalIncome = isVi ? summary.totalIncomeVnd : summary.totalIncomeCents;
    const totalAllocated = isVi ? summary.totalAllocatedVnd : summary.totalAllocatedCents;
    const unallocatedIncome = isVi ? summary.unallocatedIncomeVnd : summary.unallocatedIncomeCents;
    const isOverAllocated = isVi ? summary.isOverAllocatedVnd : summary.isOverAllocated;
    const overAllocatedAmt = isVi ? summary.overAllocatedVnd : summary.overAllocatedCents;
    const totalSpent = isVi ? summary.totalSpentVnd : summary.totalSpentCents;
    const isOverTotalBudget = isVi ? summary.isOverTotalBudgetVnd : summary.isOverTotalBudget;
    const overTotalBudget = isVi ? summary.overTotalBudgetVnd : summary.overTotalBudgetCents;
    const envelopeRemaining = isVi ? summary.envelopeRemainingVnd : summary.envelopeRemainingCents;
    const overBudgetCount = isVi ? summary.overBudgetCountVnd : summary.overBudgetCount;
    const isOverIncome = isVi ? summary.isOverIncomeVnd : summary.isOverIncome;
    const overIncomeAmt = isVi ? summary.overIncomeVnd : summary.overIncomeCents;
    const incomeRemaining = isVi ? summary.incomeRemainingVnd : summary.incomeRemainingCents;

    const fmtActive = (val) => (isVi ? C.formatVnd(val) : C.formatCents(val));

    els.kpiIncome.textContent = fmtActive(totalIncome);
    const incCount = monthData.incomes.length;
    const incUnit = incCount === 1 ? tr('entrySingular') : tr('entryPlural');
    els.incomeCountPill.textContent = `${incCount} ${incUnit}`;

    els.kpiAllocated.textContent = fmtActive(totalAllocated);
    if (isOverAllocated) {
      els.assignStatusPill.className = 'pill pill-danger';
      els.assignStatusPill.textContent = tr('assignOverPill', { amt: fmtActive(overAllocatedAmt) });
      els.kpiAssignDetail.textContent = tr('assignOverDetail');
    } else if (totalIncome === 0 && totalAllocated === 0) {
      els.assignStatusPill.className = 'pill pill-neutral';
      els.assignStatusPill.textContent = tr('assignZeroPill', { amt: fmtActive(0) });
      els.kpiAssignDetail.textContent = tr('assignZeroDetail');
    } else if (unallocatedIncome === 0) {
      els.assignStatusPill.className = 'pill pill-success';
      els.assignStatusPill.textContent = tr('assignFullPill');
      els.kpiAssignDetail.textContent = tr('assignFullDetail');
    } else {
      els.assignStatusPill.className = 'pill pill-neutral';
      els.assignStatusPill.textContent = tr('assignLeftPill', { amt: fmtActive(unallocatedIncome) });
      els.kpiAssignDetail.textContent = tr('assignLeftDetail');
    }

    els.kpiSpent.textContent = fmtActive(totalSpent);
    const expCount = monthData.expenses.length;
    const expUnit = expCount === 1 ? tr('expenseSingular') : tr('expensePlural');
    els.kpiSpentDetail.textContent = tr('acrossExpenses', { count: expCount, unit: expUnit });
    if (totalIncome > 0) {
      const pct = Math.round((totalSpent / totalIncome) * 100);
      els.spentPercentPill.textContent = tr('pctOfIncome', { pct });
      els.spentPercentPill.className =
        pct > 100 ? 'pill pill-danger' : pct >= 85 ? 'pill pill-warning' : 'pill pill-neutral';
    } else {
      els.spentPercentPill.textContent = tr('pctOfIncome', { pct: 0 });
      els.spentPercentPill.className = 'pill pill-neutral';
    }

    els.kpiBalanceCard.classList.toggle('is-over', isOverTotalBudget || isOverIncome);

    if (isOverTotalBudget) {
      els.kpiRemaining.textContent = tr('balanceOverVal', { amt: fmtActive(overTotalBudget) });
      els.kpiRemaining.className = 'kpi-value negative';
      els.balanceStatusPill.className = 'pill pill-danger';
      els.balanceStatusPill.textContent = tr('balanceOverPill');
    } else {
      els.kpiRemaining.textContent = fmtActive(envelopeRemaining);
      els.kpiRemaining.className =
        envelopeRemaining > 0 ? 'kpi-value positive' : 'kpi-value';
      els.balanceStatusPill.className =
        overBudgetCount > 0 ? 'pill pill-warning' : 'pill pill-success';
      if (overBudgetCount > 0) {
        const catUnit = overBudgetCount === 1 ? tr('categorySingular') : tr('categoryPlural');
        els.balanceStatusPill.textContent = tr('balanceCatOverPill', {
          count: overBudgetCount,
          unit: catUnit
        });
      } else {
        els.balanceStatusPill.textContent = tr('balanceOnTrackPill');
      }
    }

    if (isOverIncome) {
      els.kpiRemainingDetail.textContent = tr('balanceOverIncomeDetail', { amt: fmtActive(overIncomeAmt) });
    } else {
      els.kpiRemainingDetail.textContent = tr('balanceCashLeftDetail', { amt: fmtActive(incomeRemaining) });
    }
  }

  function renderEnvelopeSelects(envelopes) {
    const prevExpenseEnv = els.expenseEnvelope.value;
    const prevFilter = expenseFilterEnvelope;

    if (envelopes.length === 0) {
      els.expenseEnvelope.innerHTML = `<option value="">${escapeHtml(tr('noEnvelopesOption'))}</option>`;
      els.editExpenseEnvelope.innerHTML = `<option value="">${escapeHtml(tr('noEnvelopesShort'))}</option>`;
    } else {
      const optionsHtml = envelopes
        .map(
          (e) =>
            `<option value="${escapeHtml(e.id)}">${escapeHtml(e.icon)} ${escapeHtml(catName(e.name))}</option>`
        )
        .join('');
      els.expenseEnvelope.innerHTML = optionsHtml;
      els.editExpenseEnvelope.innerHTML = optionsHtml;
      if (envelopes.some((e) => e.id === prevExpenseEnv)) {
        els.expenseEnvelope.value = prevExpenseEnv;
      }
    }

    const filterOptions = [
      `<option value="all">${escapeHtml(tr('allEnvelopesFilter'))}</option>`
    ].concat(
      envelopes.map(
        (e) =>
          `<option value="${escapeHtml(e.id)}">${escapeHtml(e.icon)} ${escapeHtml(catName(e.name))}</option>`
      )
    );
    els.filterEnvelopeSelect.innerHTML = filterOptions.join('');
    if (prevFilter === 'all' || envelopes.some((e) => e.id === prevFilter)) {
      els.filterEnvelopeSelect.value = prevFilter;
    } else {
      expenseFilterEnvelope = 'all';
      els.filterEnvelopeSelect.value = 'all';
    }
  }

  function renderEnvelopes(summary) {
    if (summary.envelopes.length === 0) {
      els.envelopeList.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          ${tr('emptyEnvelopesHtml')}
        </div>
      `;
      return;
    }

    const isVi = currentLang === 'vi';
    const fmtActive = (val) => (isVi ? C.formatVnd(val) : C.formatCents(val));

    els.envelopeList.innerHTML = summary.envelopes
      .map((env) => {
        const displayName = catName(env.name);
        const allocatedVal = isVi ? env.allocatedVnd : env.allocatedCents;
        const spentVal = isVi ? env.spentVnd : env.spentCents;
        const remainingVal = isVi ? env.remainingVnd : env.remainingCents;
        const overVal = isVi ? env.overBudgetVnd : env.overBudgetCents;
        const isOver = isVi ? env.isOverBudgetVnd : env.isOverBudget;
        const pctUsed = isVi ? env.percentUsedVnd : env.percentUsed;
        const status = isVi ? env.statusVnd : env.status;

        const barWidth = Math.min(100, pctUsed);
        const barColor =
          status === 'over'
            ? 'var(--danger)'
            : status === 'warning'
            ? 'var(--warning)'
            : env.color;

        let remainingText = '';
        let remainingClass = 'healthy';
        if (isOver) {
          remainingText = tr('overBudgetAmt', { amt: fmtActive(overVal) });
          remainingClass = 'over';
        } else if (status === 'empty') {
          remainingText = tr('remainingAmt', { amt: fmtActive(0) });
          remainingClass = 'muted';
        } else if (status === 'depleted') {
          remainingText = tr('remainingFull', { amt: fmtActive(0) });
          remainingClass = 'warning';
        } else if (status === 'warning') {
          remainingText = tr('remainingAmt', { amt: fmtActive(remainingVal) });
          remainingClass = 'warning';
        } else {
          remainingText = tr('remainingAmt', { amt: fmtActive(remainingVal) });
          remainingClass = 'healthy';
        }

        const editAria = tr('editEnvelopeAria', { name: displayName });
        const deleteAria = tr('deleteEnvelopeAria', { name: displayName });
        const budgetAria = tr('monthlyBudgetAria', { name: displayName });
        const inlineInput = `
          <input
            id="alloc_${escapeHtml(env.id)}"
            type="text"
            inputmode="decimal"
            class="alloc-inline-input"
            data-action="inline-alloc"
            data-id="${escapeHtml(env.id)}"
            value="${fmtInput(env.allocatedCents, env.allocatedVnd)}"
            aria-label="${escapeHtml(budgetAria)}"
          >
        `;
        const allocInputHtml = isVi
          ? `${inlineInput}<span>₫</span>`
          : `<span>$</span>${inlineInput}`;

        return `
          <article class="envelope-card ${isOver ? 'is-over' : ''}" data-envelope-id="${escapeHtml(env.id)}">
            <div class="env-top">
              <div class="env-title-wrap">
                <div class="env-icon" style="background: ${escapeHtml(env.color)}">${escapeHtml(env.icon)}</div>
                <div class="env-name" title="${escapeHtml(displayName)}">${escapeHtml(displayName)}</div>
              </div>
              <div class="env-actions">
                <button type="button" class="icon-btn" data-action="edit-env" data-id="${escapeHtml(env.id)}" title="${escapeHtml(editAria)}" aria-label="${escapeHtml(editAria)}">✎</button>
                <button type="button" class="icon-btn" data-action="delete-env" data-id="${escapeHtml(env.id)}" title="${escapeHtml(deleteAria)}" aria-label="${escapeHtml(deleteAria)}">🗑</button>
              </div>
            </div>

            <div class="env-alloc-row">
              <label class="env-alloc-label" for="alloc_${escapeHtml(env.id)}">${escapeHtml(tr('monthlyTarget'))}</label>
              <span class="alloc-input-wrap">${allocInputHtml}</span>
            </div>

            <div class="progress-track" aria-label="${escapeHtml(tr('pctUsed', { pct: pctUsed }))}">
              <div class="progress-fill" style="width: ${barWidth}%; background: ${barColor};"></div>
            </div>

            <div class="env-stats tabular">
              <span class="env-spent">${escapeHtml(tr('spentLabel'))} <strong>${fmtActive(spentVal)}</strong></span>
              <span class="env-remaining ${remainingClass}">${escapeHtml(remainingText)}</span>
            </div>

            <div class="env-footer">
              <span class="pill ${
                isOver
                  ? 'pill-danger'
                  : status === 'warning'
                  ? 'pill-warning'
                  : 'pill-neutral'
              }">${escapeHtml(tr('pctUsed', { pct: pctUsed }))}</span>
              <button type="button" class="btn btn-secondary btn-sm" data-action="quick-expense" data-id="${escapeHtml(env.id)}">${escapeHtml(tr('quickExpenseBtn'))}</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAllocationChart(summary) {
    const isVi = currentLang === 'vi';
    const fmtActive = (val) => (isVi ? C.formatVnd(val) : C.formatCents(val));
    const totalIncome = isVi ? summary.totalIncomeVnd : summary.totalIncomeCents;
    const totalAllocated = isVi ? summary.totalAllocatedVnd : summary.totalAllocatedCents;
    const unallocatedIncome = isVi ? summary.unallocatedIncomeVnd : summary.unallocatedIncomeCents;
    const isOverAllocated = isVi ? summary.isOverAllocatedVnd : summary.isOverAllocated;

    const baseTotal = Math.max(totalIncome, totalAllocated);
    if (baseTotal <= 0) {
      els.allocationChartContainer.innerHTML =
        `<div class="empty-state" style="width:100%;">${escapeHtml(tr('emptyChart'))}</div>`;
      return;
    }

    const slices = summary.envelopes
      .filter((e) => (isVi ? e.allocatedVnd : e.allocatedCents) > 0)
      .map((e) => ({
        label: `${e.icon} ${catName(e.name)}`,
        val: isVi ? e.allocatedVnd : e.allocatedCents,
        color: e.color
      }));

    if (unallocatedIncome > 0) {
      slices.push({
        label: tr('unallocatedIncome'),
        val: unallocatedIncome,
        color: '#d6d3c9'
      });
    }

    const radius = 68;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const circles = slices
      .map((slice) => {
        const fraction = slice.val / baseTotal;
        const dash = fraction * circumference;
        const circle = `
          <circle
            cx="90"
            cy="90"
            r="${radius}"
            fill="none"
            stroke="${escapeHtml(slice.color)}"
            stroke-width="22"
            stroke-dasharray="${dash} ${circumference - dash}"
            stroke-dashoffset="${-offset}"
          />
        `;
        offset += dash;
        return circle;
      })
      .join('');

    const legendHtml = slices
      .map((slice) => {
        const pct = Math.round((slice.val / baseTotal) * 100);
        return `
          <div class="legend-item">
            <div class="legend-left">
              <span class="legend-dot" style="background: ${escapeHtml(slice.color)}"></span>
              <span class="legend-label">${escapeHtml(slice.label)}</span>
            </div>
            <span class="legend-vals">${fmtActive(slice.val)} (${pct}%)</span>
          </div>
        `;
      })
      .join('');

    const centerLabel = isOverAllocated ? tr('centerAllocated') : tr('centerIncome');

    els.allocationChartContainer.innerHTML = `
      <div class="donut-box">
        <svg viewBox="0 0 180 180" width="180" height="180" aria-label="${escapeHtml(tr('breakdownHeading'))}">
          <g transform="rotate(-90 90 90)">
            <circle cx="90" cy="90" r="${radius}" fill="none" stroke="#efede6" stroke-width="22" />
            ${circles}
          </g>
        </svg>
        <div class="donut-center">
          <span class="donut-center-label">${escapeHtml(centerLabel)}</span>
          <span class="donut-center-val tabular">${fmtActive(baseTotal)}</span>
        </div>
      </div>
      <div class="chart-legend">${legendHtml}</div>
    `;
  }

  function renderIncomeList(monthData, summary) {
    const isVi = currentLang === 'vi';
    els.incomeListTotal.textContent = isVi
      ? C.formatVnd(summary.totalIncomeVnd)
      : C.formatCents(summary.totalIncomeCents);
    if (monthData.incomes.length === 0) {
      els.incomeList.innerHTML = `<div class="empty-state">${escapeHtml(tr('emptyIncomeList'))}</div>`;
      return;
    }

    const sorted = monthData.incomes.slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    els.incomeList.innerHTML = sorted
      .map((inc) => {
        const srcText = sampleText(inc.source);
        const noteText = sampleText(inc.note);
        const deleteAria = tr('deleteEnvelopeAria', { name: srcText });
        const displayAmt = fmtDisplay(inc.amountCents, C.resolveEntryVnd(inc, fxState.rate));
        return `
          <div class="entry-item">
            <div class="entry-main">
              <div class="entry-title">${escapeHtml(srcText)}</div>
              <div class="entry-meta">
                <span>${escapeHtml(inc.date || '')}</span>
              </div>
              ${noteText ? `<div class="entry-note">${escapeHtml(noteText)}</div>` : ''}
            </div>
            <div class="entry-right">
              <span class="entry-amount income">+${displayAmt}</span>
              <button type="button" class="icon-btn" data-action="delete-income" data-id="${escapeHtml(inc.id)}" title="${escapeHtml(tr('deleteLabel'))}" aria-label="${escapeHtml(deleteAria)}">✕</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderExpenseList(monthData) {
    const isVi = currentLang === 'vi';
    const envMap = {};
    for (const e of monthData.envelopes) {
      envMap[e.id] = e;
    }

    const q = expenseSearchQuery.trim().toLowerCase();
    const filtered = monthData.expenses
      .filter((exp) => {
        if (expenseFilterEnvelope !== 'all' && exp.envelopeId !== expenseFilterEnvelope) return false;
        if (!q) return true;
        const envObj = envMap[exp.envelopeId];
        const envRaw = envObj ? envObj.name.toLowerCase() : '';
        const envLocalized = envObj ? catName(envObj.name).toLowerCase() : '';
        const descLocalized = sampleText(exp.description).toLowerCase();
        const noteLocalized = exp.note ? sampleText(exp.note).toLowerCase() : '';
        return (
          exp.description.toLowerCase().includes(q) ||
          descLocalized.includes(q) ||
          (exp.note && exp.note.toLowerCase().includes(q)) ||
          noteLocalized.includes(q) ||
          envRaw.includes(q) ||
          envLocalized.includes(q)
        );
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    const filteredTotal = filtered.reduce(
      (sum, e) => sum + (isVi ? C.resolveEntryVnd(e, fxState.rate) : e.amountCents),
      0
    );
    els.expenseListTotal.textContent = isVi ? C.formatVnd(filteredTotal) : C.formatCents(filteredTotal);

    if (filtered.length === 0) {
      els.expenseList.innerHTML =
        monthData.expenses.length === 0
          ? `<div class="empty-state">${escapeHtml(tr('emptyExpensesNone'))}</div>`
          : `<div class="empty-state">${escapeHtml(tr('emptyExpensesFiltered'))}</div>`;
      return;
    }

    els.expenseList.innerHTML = filtered
      .map((exp) => {
        const env = envMap[exp.envelopeId];
        const envLabel = env ? `${env.icon} ${catName(env.name)}` : tr('uncategorized');
        const descText = sampleText(exp.description);
        const noteText = sampleText(exp.note);
        const editAria = tr('editEnvelopeAria', { name: descText });
        const deleteAria = tr('deleteEnvelopeAria', { name: descText });
        const displayAmt = fmtDisplay(exp.amountCents, C.resolveEntryVnd(exp, fxState.rate));
        return `
          <div class="entry-item">
            <div class="entry-main">
              <div class="entry-title">${escapeHtml(descText)}</div>
              <div class="entry-meta">
                <span class="entry-cat-tag">${escapeHtml(envLabel)}</span>
                <span>${escapeHtml(exp.date || '')}</span>
              </div>
              ${noteText ? `<div class="entry-note">${escapeHtml(noteText)}</div>` : ''}
            </div>
            <div class="entry-right">
              <span class="entry-amount">-${displayAmt}</span>
              <button type="button" class="icon-btn" data-action="edit-expense" data-id="${escapeHtml(exp.id)}" title="${escapeHtml(tr('editLabel'))}" aria-label="${escapeHtml(editAria)}">✎</button>
              <button type="button" class="icon-btn" data-action="delete-expense" data-id="${escapeHtml(exp.id)}" title="${escapeHtml(tr('deleteLabel'))}" aria-label="${escapeHtml(deleteAria)}">✕</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderSalaryCalculator() {
    els.salaryGrossToNetBtn.classList.toggle('active', salaryMode === 'gross_to_net');
    els.salaryNetToGrossBtn.classList.toggle('active', salaryMode === 'net_to_gross');
    els.salaryAmountLabel.textContent = tr(
      salaryMode === 'gross_to_net' ? 'salaryInputGrossLabel' : 'salaryInputNetLabel'
    );

    const isCustomIns = els.salaryInsModeSelect.value === 'custom';
    els.salaryInsCustomRow.classList.toggle('hidden', !isCustomIns);

    els.salaryFormError.textContent = '';
    const amountVnd = C.parseVndInput(els.salaryAmountInput.value, { allowZero: false });
    if (amountVnd === null) {
      latestSalaryResult = null;
      els.salaryFormError.textContent = tr('errSalaryAmount');
      els.salaryResultCard.innerHTML = '';
      els.salaryThresholdHint.textContent = '';
      els.salaryAddNetBtn.disabled = true;
      return;
    }

    let customInsuranceBaseVnd = 0;
    if (isCustomIns) {
      const insBase = C.parseVndInput(els.salaryInsBaseInput.value, { allowZero: false });
      if (insBase === null) {
        latestSalaryResult = null;
        els.salaryFormError.textContent = tr('errSalaryInsBase');
        els.salaryResultCard.innerHTML = '';
        els.salaryThresholdHint.textContent = '';
        els.salaryAddNetBtn.disabled = true;
        return;
      }
      customInsuranceBaseVnd = insBase;
    }

    const dependents = Math.max(0, Math.floor(Number(els.salaryDependentsInput.value) || 0));
    const region = Number(els.salaryRegionSelect.value) || 1;

    const res = C.calculateVietnamGrossNet({
      mode: salaryMode,
      amountVnd,
      dependents,
      region,
      insuranceBaseMode: isCustomIns ? 'custom' : 'full',
      customInsuranceBaseVnd
    });
    latestSalaryResult = res;
    els.salaryAddNetBtn.disabled = res.netVnd <= 0;

    els.salaryResultCard.innerHTML = `
      <div class="salary-row">
        <span>${escapeHtml(tr('salaryGrossLabel'))}</span>
        <span class="salary-val">${C.formatVnd(res.grossVnd)}</span>
      </div>
      <div class="salary-row">
        <div>
          <div>${escapeHtml(tr('salaryInsTotalLabel'))}</div>
          <div class="salary-sub">${escapeHtml(
            tr('salaryInsBreakdown', {
              bhxh: C.formatVnd(res.bhxhVnd),
              bhyt: C.formatVnd(res.bhytVnd),
              bhtn: C.formatVnd(res.bhtnVnd)
            })
          )}</div>
        </div>
        <span class="salary-val">-${C.formatVnd(res.totalInsuranceVnd)}</span>
      </div>
      <div class="salary-row">
        <span>${escapeHtml(tr('salaryBeforeTaxLabel'))}</span>
        <span class="salary-val">${C.formatVnd(res.incomeBeforeTaxVnd)}</span>
      </div>
      <div class="salary-row">
        <span>${escapeHtml(tr('salaryDeductionLabel'))}</span>
        <span class="salary-val">-${C.formatVnd(res.totalDeductionsVnd)}</span>
      </div>
      <div class="salary-row">
        <span>${escapeHtml(tr('salaryTaxableLabel'))}</span>
        <span class="salary-val">${C.formatVnd(res.taxableIncomeVnd)}</span>
      </div>
      <div class="salary-row">
        <span>${escapeHtml(tr('salaryPitLabel'))}</span>
        <span class="salary-val ${res.pitVnd > 0 ? 'tax' : ''}">-${C.formatVnd(res.pitVnd)}</span>
      </div>
      <div class="salary-row salary-row-highlight">
        <span>${escapeHtml(tr('salaryNetLabel'))}</span>
        <span class="salary-val">${C.formatVnd(res.netVnd)}</span>
      </div>
    `;

    els.salaryThresholdHint.textContent = tr('salaryThresholdHint', {
      deps: res.dependents,
      gross: C.formatVnd(res.taxThresholdGrossVnd),
      net: C.formatVnd(res.taxThresholdNetVnd)
    });
  }

  function renderIconPicker() {
    const activeIcon = (els.dialogEnvelopeIcon.value || '').trim();
    els.iconPickerGroup.innerHTML = C.ENVELOPE_ICONS.map(
      (icon) => `
        <button
          type="button"
          class="icon-swatch ${icon === activeIcon ? 'selected' : ''}"
          data-icon="${escapeHtml(icon)}"
          aria-label="${escapeHtml(tr('selectIconAria', { icon }))}"
          aria-pressed="${icon === activeIcon}"
        >${escapeHtml(icon)}</button>
      `
    ).join('');
  }

  function renderColorPicker() {
    els.colorPickerGroup.innerHTML = C.ENVELOPE_COLORS.map(
      (color) => `
        <button
          type="button"
          class="color-swatch ${color === selectedDialogColor ? 'selected' : ''}"
          style="background: ${color}"
          data-color="${color}"
          aria-label="${escapeHtml(tr('selectColorAria', { color }))}"
          aria-pressed="${color === selectedDialogColor}"
        ></button>
      `
    ).join('');
  }

  function openEnvelopeDialog(envelope) {
    els.envelopeDialogError.textContent = '';
    if (envelope) {
      els.envelopeDialogTitle.textContent = tr('dialogEditEnvelope');
      els.dialogEnvelopeId.value = envelope.id;
      els.dialogEnvelopeName.value = envelope.name;
      els.dialogEnvelopeAllocated.value = fmtInput(envelope.allocatedCents, envelope.allocatedVnd);
      els.dialogEnvelopeIcon.value = envelope.icon || '📁';
      selectedDialogColor = envelope.color || C.ENVELOPE_COLORS[0];
    } else {
      const count = C.getMonthData(state, state.activeMonth).envelopes.length;
      els.envelopeDialogTitle.textContent = tr('dialogNewEnvelope');
      els.dialogEnvelopeId.value = '';
      els.dialogEnvelopeName.value = '';
      els.dialogEnvelopeAllocated.value = '';
      els.dialogEnvelopeIcon.value = '📁';
      selectedDialogColor = C.ENVELOPE_COLORS[count % C.ENVELOPE_COLORS.length];
    }
    renderIconPicker();
    renderColorPicker();
    els.envelopeDialog.showModal();
    els.dialogEnvelopeName.focus();
  }

  function openEditExpenseDialog(expense) {
    els.editExpenseError.textContent = '';
    els.editExpenseId.value = expense.id;
    els.editExpenseDesc.value = sampleText(expense.description);
    els.editExpenseAmount.value = fmtInput(expense.amountCents, expense.vndAmount);
    els.editExpenseEnvelope.value = expense.envelopeId;
    els.editExpenseDate.value = expense.date || defaultDateForActiveMonth();
    els.editExpenseNote.value = sampleText(expense.note || '');
    els.editExpenseDialog.showModal();
  }

  // Event Listeners
  els.langToggleBtn.addEventListener('click', () => {
    setLang(currentLang === 'en' ? 'vi' : 'en');
  });

  els.fxOpenBtn.addEventListener('click', () => {
    els.fxDialogError.textContent = '';
    els.fxCustomRateInput.value = C.formatLiveNumberInput(Math.round(fxState.rate), {
      allowDecimal: false,
      groupSep: '.'
    });
    if (!els.fxFromAmount.value.trim()) {
      els.fxFromAmount.value = '1';
    }
    renderFxConverter('from');
    els.fxDialog.showModal();
    if (fxState.source !== 'custom' && Date.now() - fxState.updatedAt > FX_STALE_MS) {
      refreshLiveExchangeRate();
    }
  });

  els.fxFromCurrency.addEventListener('change', () => {
    fxFromCurrency = els.fxFromCurrency.value;
    applyLiveMoneyFormat(els.fxFromAmount, getFxMoneyFormatOptions(fxFromCurrency));
    renderFxConverter('from');
  });

  els.fxToCurrency.addEventListener('change', () => {
    fxToCurrency = els.fxToCurrency.value;
    renderFxConverter('from');
  });

  els.fxFromAmount.addEventListener('input', () => {
    applyLiveMoneyFormat(els.fxFromAmount, getFxMoneyFormatOptions(fxFromCurrency));
    renderFxConverter('from');
  });

  els.fxToAmount.addEventListener('input', () => {
    applyLiveMoneyFormat(els.fxToAmount, getFxMoneyFormatOptions(fxToCurrency));
    renderFxConverter('to');
  });

  els.fxCustomRateInput.addEventListener('input', () => {
    applyLiveMoneyFormat(els.fxCustomRateInput, { allowDecimal: false, groupSep: '.' });
  });

  els.fxSwapBtn.addEventListener('click', () => {
    const prevFrom = fxFromCurrency;
    fxFromCurrency = fxToCurrency;
    fxToCurrency = prevFrom;
    if (!els.fxFromAmount.value.trim()) {
      els.fxFromAmount.value = '1';
    } else {
      applyLiveMoneyFormat(els.fxFromAmount, getFxMoneyFormatOptions(fxFromCurrency));
    }
    renderFxConverter('from');
  });

  els.fxQuickList.addEventListener('click', (e) => {
    const chip = e.target.closest('[data-fx-quick]');
    if (!chip) return;
    const code = chip.getAttribute('data-fx-quick');
    if (!code) return;
    fxFromCurrency = code;
    fxToCurrency = 'VND';
    if (!els.fxFromAmount.value.trim()) {
      els.fxFromAmount.value = '1';
    } else {
      applyLiveMoneyFormat(els.fxFromAmount, getFxMoneyFormatOptions(fxFromCurrency));
    }
    renderFxConverter('from');
  });

  els.fxRefreshBtn.addEventListener('click', async () => {
    await refreshLiveExchangeRate();
    els.fxCustomRateInput.value = C.formatLiveNumberInput(Math.round(fxState.rate), {
      allowDecimal: false,
      groupSep: '.'
    });
    renderFxConverter(fxActiveSide);
  });

  els.fxDialogForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.fxDialogError.textContent = '';
    const parsed = C.parseVndInput(els.fxCustomRateInput.value, { allowZero: false });
    if (!parsed || parsed <= 0) {
      els.fxDialogError.textContent = tr('fxInvalidRate');
      return;
    }
    saveFxState({
      rate: parsed,
      rates: Object.assign({}, fxState.rates, { VND: parsed }),
      source: 'custom',
      updatedAt: Date.now()
    });
  });

  els.prevMonthBtn.addEventListener('click', () => {
    const prevKey = C.shiftMonthKey(state.activeMonth, -1);
    const nextState = C.ensureMonth(Object.assign({}, state, { activeMonth: prevKey }), prevKey);
    saveState(nextState);
    els.expenseDate.value = defaultDateForActiveMonth();
    els.incomeDate.value = defaultDateForActiveMonth();
  });

  els.nextMonthBtn.addEventListener('click', () => {
    const nextKey = C.shiftMonthKey(state.activeMonth, 1);
    const nextState = C.ensureMonth(Object.assign({}, state, { activeMonth: nextKey }), nextKey);
    saveState(nextState);
    els.expenseDate.value = defaultDateForActiveMonth();
    els.incomeDate.value = defaultDateForActiveMonth();
  });

  function closeMonthMenu() {
    els.monthMenuDropdown.classList.add('hidden');
    els.monthMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleMonthMenu() {
    const isOpen = !els.monthMenuDropdown.classList.contains('hidden');
    if (isOpen) {
      closeMonthMenu();
    } else {
      els.monthMenuDropdown.classList.remove('hidden');
      els.monthMenuBtn.setAttribute('aria-expanded', 'true');
    }
  }

  els.monthMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMonthMenu();
  });

  document.addEventListener('click', (e) => {
    if (!els.monthMenuWrap.contains(e.target)) {
      closeMonthMenu();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMonthMenu();
  });

  els.loadSampleBtn.addEventListener('click', () => {
    closeMonthMenu();
    const monthKey = state.activeMonth;
    const sample = C.createSampleMonthState(monthKey);
    const nextState = Object.assign({}, state, {
      months: Object.assign({}, state.months, { [monthKey]: sample })
    });
    saveState(nextState);
  });

  els.copyPrevBtn.addEventListener('click', () => {
    closeMonthMenu();
    const prevKey = C.shiftMonthKey(state.activeMonth, -1);
    const prevMonth = state.months[prevKey];
    if (!prevMonth || prevMonth.envelopes.length === 0) {
      alert(tr('alertNoPrevEnvelopes', { month: I18n.formatMonthLabel(prevKey, currentLang) }));
      return;
    }
    saveState(C.copyEnvelopesFromMonth(state, prevKey, state.activeMonth));
  });

  els.resetMonthBtn.addEventListener('click', () => {
    closeMonthMenu();
    const label = I18n.formatMonthLabel(state.activeMonth, currentLang);
    if (!confirm(tr('confirmClearMonth', { month: label }))) {
      return;
    }
    const freshMonth = C.createEmptyMonth(state.activeMonth, true);
    const nextState = Object.assign({}, state, {
      months: Object.assign({}, state.months, { [state.activeMonth]: freshMonth })
    });
    saveState(nextState);
  });

  els.tabExpenseBtn.addEventListener('click', () => switchTab('expense'));
  els.tabIncomeBtn.addEventListener('click', () => switchTab('income'));
  els.tabSalaryBtn.addEventListener('click', () => switchTab('salary'));

  els.salaryGrossToNetBtn.addEventListener('click', () => {
    salaryMode = 'gross_to_net';
    renderSalaryCalculator();
  });

  els.salaryNetToGrossBtn.addEventListener('click', () => {
    salaryMode = 'net_to_gross';
    renderSalaryCalculator();
  });

  for (const salaryInput of [els.salaryAmountInput, els.salaryInsBaseInput]) {
    salaryInput.addEventListener('input', () => {
      applyLiveMoneyFormat(salaryInput, { allowDecimal: false, groupSep: '.' });
      renderSalaryCalculator();
    });
  }

  for (const appMoneyInput of [
    els.expenseAmount,
    els.incomeAmount,
    els.dialogEnvelopeAllocated,
    els.editExpenseAmount
  ]) {
    appMoneyInput.addEventListener('input', () => {
      applyLiveMoneyFormat(appMoneyInput, getAppMoneyFormatOptions());
    });
  }

  els.salaryDependentsInput.addEventListener('input', renderSalaryCalculator);
  els.salaryRegionSelect.addEventListener('change', renderSalaryCalculator);
  els.salaryInsModeSelect.addEventListener('change', renderSalaryCalculator);

  els.salaryAddNetBtn.addEventListener('click', () => {
    if (!latestSalaryResult || latestSalaryResult.netVnd <= 0) return;
    const netVnd = latestSalaryResult.netVnd;
    const amountCents = Math.max(1, C.vndToUsdCents(netVnd, fxState.rate));
    saveState(
      C.addIncome(state, state.activeMonth, {
        source: tr('salaryDefaultSource'),
        amountCents,
        vndAmount: netVnd,
        date: defaultDateForActiveMonth(),
        note: tr('salaryDefaultNote', {
          gross: C.formatVnd(latestSalaryResult.grossVnd),
          pit: C.formatVnd(latestSalaryResult.pitVnd)
        })
      })
    );
  });

  els.expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.expenseFormError.textContent = '';

    const description = els.expenseDesc.value.trim();
    const parsedAmt = parseInputAmount(els.expenseAmount.value, { allowZero: false });
    const envelopeId = els.expenseEnvelope.value;
    const date = els.expenseDate.value || defaultDateForActiveMonth();
    const note = els.expenseNote.value.trim();

    if (!description) {
      els.expenseFormError.textContent = tr('errExpenseDesc');
      return;
    }
    if (!parsedAmt) {
      els.expenseFormError.textContent = tr('errAmountPositive', { zero: fmt(0) });
      return;
    }
    if (!envelopeId) {
      els.expenseFormError.textContent = tr('errSelectEnvelope');
      return;
    }

    saveState(
      C.addExpense(state, state.activeMonth, {
        description,
        amountCents: parsedAmt.amountCents,
        vndAmount: parsedAmt.vndAmount,
        envelopeId,
        date,
        note
      })
    );
    els.expenseDesc.value = '';
    els.expenseAmount.value = '';
    els.expenseNote.value = '';
    els.expenseDesc.focus();
  });

  els.incomeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.incomeFormError.textContent = '';

    const source = els.incomeSource.value.trim();
    const parsedAmt = parseInputAmount(els.incomeAmount.value, { allowZero: false });
    const date = els.incomeDate.value || defaultDateForActiveMonth();
    const note = els.incomeNote.value.trim();

    if (!source) {
      els.incomeFormError.textContent = tr('errIncomeSource');
      return;
    }
    if (!parsedAmt) {
      els.incomeFormError.textContent = tr('errIncomeAmount', { zero: fmt(0) });
      return;
    }

    saveState(
      C.addIncome(state, state.activeMonth, {
        source,
        amountCents: parsedAmt.amountCents,
        vndAmount: parsedAmt.vndAmount,
        date,
        note
      })
    );
    els.incomeSource.value = '';
    els.incomeAmount.value = '';
    els.incomeNote.value = '';
    els.incomeSource.focus();
  });

  els.newEnvelopeBtn.addEventListener('click', () => openEnvelopeDialog(null));

  els.iconPickerGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-icon]');
    if (!btn) return;
    els.dialogEnvelopeIcon.value = btn.getAttribute('data-icon');
    renderIconPicker();
  });

  els.dialogEnvelopeIcon.addEventListener('input', () => {
    renderIconPicker();
  });

  els.colorPickerGroup.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-color]');
    if (!btn) return;
    selectedDialogColor = btn.getAttribute('data-color');
    renderColorPicker();
  });

  els.envelopeDialogForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.envelopeDialogError.textContent = '';

    const id = els.dialogEnvelopeId.value;
    const name = els.dialogEnvelopeName.value.trim();
    const allocRaw = els.dialogEnvelopeAllocated.value.trim() || '0';
    const parsedAlloc = parseInputAmount(allocRaw, { allowZero: true });
    const icon = els.dialogEnvelopeIcon.value.trim() || '📁';

    if (!name) {
      els.envelopeDialogError.textContent = tr('errCategoryName');
      return;
    }
    if (!parsedAlloc) {
      els.envelopeDialogError.textContent = tr('errBudgetNonNegative', { zero: fmt(0) });
      return;
    }

    if (id) {
      saveState(
        C.updateEnvelope(state, state.activeMonth, id, {
          name,
          allocatedCents: parsedAlloc.amountCents,
          allocatedVnd: parsedAlloc.vndAmount,
          icon,
          color: selectedDialogColor
        })
      );
    } else {
      saveState(
        C.addEnvelope(state, state.activeMonth, {
          name,
          allocatedCents: parsedAlloc.amountCents,
          allocatedVnd: parsedAlloc.vndAmount,
          icon,
          color: selectedDialogColor
        })
      );
    }
    els.envelopeDialog.close();
  });

  els.editExpenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.editExpenseError.textContent = '';

    const id = els.editExpenseId.value;
    const description = els.editExpenseDesc.value.trim();
    const parsedAmt = parseInputAmount(els.editExpenseAmount.value, { allowZero: false });
    const envelopeId = els.editExpenseEnvelope.value;
    const date = els.editExpenseDate.value;
    const note = els.editExpenseNote.value.trim();

    if (!description) {
      els.editExpenseError.textContent = tr('errDescRequired');
      return;
    }
    if (!parsedAmt) {
      els.editExpenseError.textContent = tr('errAmountPositive', { zero: fmt(0) });
      return;
    }

    saveState(
      C.updateExpense(state, state.activeMonth, id, {
        description,
        amountCents: parsedAmt.amountCents,
        vndAmount: parsedAmt.vndAmount,
        envelopeId,
        date,
        note
      })
    );
    els.editExpenseDialog.close();
  });

  els.envelopeList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');
    const monthData = C.getMonthData(state, state.activeMonth);
    const env = monthData.envelopes.find((item) => item.id === id);
    if (!env) return;

    if (action === 'edit-env') {
      openEnvelopeDialog(env);
    } else if (action === 'delete-env') {
      if (confirm(tr('confirmDeleteEnvelope', { name: catName(env.name) }))) {
        saveState(C.deleteEnvelope(state, state.activeMonth, id));
      }
    } else if (action === 'quick-expense') {
      switchTab('expense');
      els.expenseEnvelope.value = id;
      els.expenseDesc.focus();
    }
  });

  els.envelopeList.addEventListener('input', (e) => {
    const input = e.target.closest('[data-action="inline-alloc"]');
    if (!input) return;
    applyLiveMoneyFormat(input, getAppMoneyFormatOptions());
  });

  els.envelopeList.addEventListener('focusout', (e) => {
    const input = e.target.closest('[data-action="inline-alloc"]');
    if (!input || currentLang !== 'vi') return;
    const id = input.getAttribute('data-id');
    const env = C.getMonthData(state, state.activeMonth).envelopes.find((item) => item.id === id);
    if (
      env &&
      C.parseVndInput(input.value, { allowZero: true }) === C.resolveEnvelopeAllocatedVnd(env, fxState.rate)
    ) {
      input.value = fmtInput(env.allocatedCents, env.allocatedVnd);
    }
  });

  els.envelopeList.addEventListener('change', (e) => {
    const input = e.target.closest('[data-action="inline-alloc"]');
    if (!input) return;
    const id = input.getAttribute('data-id');
    const parsed = parseInputAmount(input.value, { allowZero: true });
    if (!parsed) {
      render();
      return;
    }
    saveState(
      C.updateEnvelope(state, state.activeMonth, id, {
        allocatedCents: parsed.amountCents,
        allocatedVnd: parsed.vndAmount
      })
    );
  });

  els.incomeList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="delete-income"]');
    if (!btn) return;
    saveState(C.deleteIncome(state, state.activeMonth, btn.getAttribute('data-id')));
  });

  els.expenseList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const action = btn.getAttribute('data-action');
    const id = btn.getAttribute('data-id');
    if (action === 'delete-expense') {
      saveState(C.deleteExpense(state, state.activeMonth, id));
    } else if (action === 'edit-expense') {
      const monthData = C.getMonthData(state, state.activeMonth);
      const exp = monthData.expenses.find((item) => item.id === id);
      if (exp) openEditExpenseDialog(exp);
    }
  });

  els.filterEnvelopeSelect.addEventListener('change', () => {
    expenseFilterEnvelope = els.filterEnvelopeSelect.value;
    renderExpenseList(C.getMonthData(state, state.activeMonth));
  });

  els.searchExpenseInput.addEventListener('input', () => {
    expenseSearchQuery = els.searchExpenseInput.value;
    if (searchDebounceTimer) clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      searchDebounceTimer = null;
      renderExpenseList(C.getMonthData(state, state.activeMonth));
    }, 120);
  });

  function jumpToQuickEntry(tab) {
    switchTab(tab);
    if (els.quickEntryPanel) {
      els.quickEntryPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    const targetInput = tab === 'income' ? els.incomeSource : els.expenseDesc;
    setTimeout(() => targetInput.focus(), 180);
  }

  if (els.mobileAddExpenseBtn) {
    els.mobileAddExpenseBtn.addEventListener('click', () => jumpToQuickEntry('expense'));
  }
  if (els.mobileAddIncomeBtn) {
    els.mobileAddIncomeBtn.addEventListener('click', () => jumpToQuickEntry('income'));
  }

  window.addEventListener('pagehide', () => {
    if (persistQueued) flushStateToStorage();
  });

  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('[data-close-dialog]');
    if (!closeBtn) return;
    const dialogId = closeBtn.getAttribute('data-close-dialog');
    const dialog = document.getElementById(dialogId);
    if (dialog && dialog.open) dialog.close();
  });

  els.expenseDate.value = defaultDateForActiveMonth();
  els.incomeDate.value = defaultDateForActiveMonth();
  render();
  if (
    currentLang === 'vi' &&
    fxState.source !== 'custom' &&
    Date.now() - fxState.updatedAt > FX_STALE_MS
  ) {
    refreshLiveExchangeRate();
  }

  const isCapacitorNative = Boolean(
    window.Capacitor &&
      typeof window.Capacitor.isNativePlatform === 'function' &&
      window.Capacitor.isNativePlatform()
  );

  if (!isCapacitorNative && 'serviceWorker' in navigator && location.protocol.startsWith('http')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
