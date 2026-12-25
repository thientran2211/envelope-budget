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
  let isFetchingFx = false;
  let selectedDialogColor = C.ENVELOPE_COLORS[0];
  let expenseFilterEnvelope = 'all';
  let expenseSearchQuery = '';
  let lastAppliedLang = null;
  let persistQueued = false;
  let searchDebounceTimer = null;

  const els = {
    langToggleBtn: document.getElementById('langToggleBtn'),
    fxOpenBtn: document.getElementById('fxOpenBtn'),
    fxDialog: document.getElementById('fxDialog'),
    fxDialogForm: document.getElementById('fxDialogForm'),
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
    expenseFormPanel: document.getElementById('expenseFormPanel'),
    incomeFormPanel: document.getElementById('incomeFormPanel'),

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

  function fmtInput(usdCents) {
    return C.formatCurrencyForInput(usdCents, currentLang, fxState.rate);
  }

  function parseAmount(rawValue, opts) {
    return C.parseCurrencyInputToUsdCents(rawValue, currentLang, fxState.rate, opts);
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
          return {
            rate: C.normalizeExchangeRate(parsed.rate),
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
      source: 'default',
      updatedAt: 0
    };
  }

  function saveFxState(nextFx) {
    fxState = nextFx;
    try {
      localStorage.setItem(FX_STORAGE_KEY, JSON.stringify(fxState));
    } catch (_) {
      // Ignore storage errors
    }
    render();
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

  async function fetchRateWithTimeout(url, extractor) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const data = await res.json();
      const rate = extractor(data);
      return Number.isFinite(rate) && rate > 0 ? Math.round(rate) : null;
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
      let liveRate = await fetchRateWithTimeout(
        'https://open.er-api.com/v6/latest/USD',
        (d) => d && d.rates && Number(d.rates.VND)
      );

      if (!liveRate) {
        liveRate = await fetchRateWithTimeout(
          'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json',
          (d) => d && d.usd && Number(d.usd.vnd)
        );
      }

      if (liveRate) {
        saveFxState({
          rate: liveRate,
          source: 'live',
          updatedAt: Date.now()
        });
      }
    } finally {
      isFetchingFx = false;
      els.fxRefreshBtn.classList.remove('spinning');
    }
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
    els.tabExpenseBtn.classList.toggle('active', isExpense);
    els.tabExpenseBtn.setAttribute('aria-selected', String(isExpense));
    els.tabIncomeBtn.classList.toggle('active', !isExpense);
    els.tabIncomeBtn.setAttribute('aria-selected', String(!isExpense));
    els.expenseFormPanel.classList.toggle('hidden', !isExpense);
    els.incomeFormPanel.classList.toggle('hidden', isExpense);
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
      els.expenseAmount.setAttribute('placeholder', amountPlaceholder);
      els.incomeAmount.setAttribute('placeholder', amountPlaceholder);
      els.dialogEnvelopeAllocated.setAttribute('placeholder', amountPlaceholder);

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

      for (const btn of cachedCloseBtns) {
        btn.setAttribute('aria-label', tr('closeAria'));
      }

      for (const opt of cachedLangOpts) {
        opt.classList.toggle('active', opt.getAttribute('data-lang-opt') === currentLang);
      }
    }

    const isVi = currentLang === 'vi';
    els.fxOpenBtn.classList.toggle('is-active', isVi);
    els.fxRateLabel.textContent = `1 USD = ${C.formatVnd(fxState.rate)}`;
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
    const summary = C.calculateMonthSummary(monthData);

    els.currentMonthLabel.textContent = I18n.formatMonthLabel(monthKey, currentLang);

    renderBanner(summary);
    renderKpis(monthData, summary);
    renderEnvelopeSelects(monthData.envelopes);
    renderEnvelopes(summary);
    renderAllocationChart(summary);
    renderIncomeList(monthData, summary);
    renderExpenseList(monthData);
  }

  function renderBanner(summary) {
    const messages = [];
    let tone = '';

    if (summary.isOverIncome) {
      tone = 'danger';
      messages.push(tr('bannerOverIncome', { amt: fmt(summary.overIncomeCents) }));
    } else if (summary.overBudgetCount > 0) {
      tone = 'danger';
      const unit = summary.overBudgetCount === 1 ? tr('envelopeSingular') : tr('envelopePlural');
      messages.push(tr('bannerOverEnvelopes', { count: summary.overBudgetCount, unit }));
    }

    if (summary.isOverAllocated) {
      if (!tone) tone = 'warning';
      messages.push(tr('bannerOverAllocated', { amt: fmt(summary.overAllocatedCents) }));
    } else if (
      summary.totalIncomeCents > 0 &&
      summary.unallocatedIncomeCents === 0 &&
      summary.overBudgetCount === 0
    ) {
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
    els.kpiIncome.textContent = fmt(summary.totalIncomeCents);
    const incCount = monthData.incomes.length;
    const incUnit = incCount === 1 ? tr('entrySingular') : tr('entryPlural');
    els.incomeCountPill.textContent = `${incCount} ${incUnit}`;

    els.kpiAllocated.textContent = fmt(summary.totalAllocatedCents);
    if (summary.isOverAllocated) {
      els.assignStatusPill.className = 'pill pill-danger';
      els.assignStatusPill.textContent = tr('assignOverPill', {
        amt: fmt(summary.overAllocatedCents)
      });
      els.kpiAssignDetail.textContent = tr('assignOverDetail');
    } else if (summary.totalIncomeCents === 0 && summary.totalAllocatedCents === 0) {
      els.assignStatusPill.className = 'pill pill-neutral';
      els.assignStatusPill.textContent = tr('assignZeroPill', { amt: fmt(0) });
      els.kpiAssignDetail.textContent = tr('assignZeroDetail');
    } else if (summary.unallocatedIncomeCents === 0) {
      els.assignStatusPill.className = 'pill pill-success';
      els.assignStatusPill.textContent = tr('assignFullPill');
      els.kpiAssignDetail.textContent = tr('assignFullDetail');
    } else {
      els.assignStatusPill.className = 'pill pill-neutral';
      els.assignStatusPill.textContent = tr('assignLeftPill', {
        amt: fmt(summary.unallocatedIncomeCents)
      });
      els.kpiAssignDetail.textContent = tr('assignLeftDetail');
    }

    els.kpiSpent.textContent = fmt(summary.totalSpentCents);
    const expCount = monthData.expenses.length;
    const expUnit = expCount === 1 ? tr('expenseSingular') : tr('expensePlural');
    els.kpiSpentDetail.textContent = tr('acrossExpenses', { count: expCount, unit: expUnit });
    if (summary.totalIncomeCents > 0) {
      const pct = Math.round((summary.totalSpentCents / summary.totalIncomeCents) * 100);
      els.spentPercentPill.textContent = tr('pctOfIncome', { pct });
      els.spentPercentPill.className =
        pct > 100 ? 'pill pill-danger' : pct >= 85 ? 'pill pill-warning' : 'pill pill-neutral';
    } else {
      els.spentPercentPill.textContent = tr('pctOfIncome', { pct: 0 });
      els.spentPercentPill.className = 'pill pill-neutral';
    }

    els.kpiBalanceCard.classList.toggle('is-over', summary.isOverTotalBudget || summary.isOverIncome);

    if (summary.isOverTotalBudget) {
      els.kpiRemaining.textContent = tr('balanceOverVal', {
        amt: fmt(summary.overTotalBudgetCents)
      });
      els.kpiRemaining.className = 'kpi-value negative';
      els.balanceStatusPill.className = 'pill pill-danger';
      els.balanceStatusPill.textContent = tr('balanceOverPill');
    } else {
      els.kpiRemaining.textContent = fmt(summary.envelopeRemainingCents);
      els.kpiRemaining.className =
        summary.envelopeRemainingCents > 0 ? 'kpi-value positive' : 'kpi-value';
      els.balanceStatusPill.className =
        summary.overBudgetCount > 0 ? 'pill pill-warning' : 'pill pill-success';
      if (summary.overBudgetCount > 0) {
        const catUnit =
          summary.overBudgetCount === 1 ? tr('categorySingular') : tr('categoryPlural');
        els.balanceStatusPill.textContent = tr('balanceCatOverPill', {
          count: summary.overBudgetCount,
          unit: catUnit
        });
      } else {
        els.balanceStatusPill.textContent = tr('balanceOnTrackPill');
      }
    }

    if (summary.isOverIncome) {
      els.kpiRemainingDetail.textContent = tr('balanceOverIncomeDetail', {
        amt: fmt(summary.overIncomeCents)
      });
    } else {
      els.kpiRemainingDetail.textContent = tr('balanceCashLeftDetail', {
        amt: fmt(summary.incomeRemainingCents)
      });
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

    els.envelopeList.innerHTML = summary.envelopes
      .map((env) => {
        const displayName = catName(env.name);
        const barWidth = Math.min(100, env.percentUsed);
        const barColor =
          env.status === 'over'
            ? 'var(--danger)'
            : env.status === 'warning'
            ? 'var(--warning)'
            : env.color;

        let remainingText = '';
        let remainingClass = 'healthy';
        if (env.isOverBudget) {
          remainingText = tr('overBudgetAmt', { amt: fmt(env.overBudgetCents) });
          remainingClass = 'over';
        } else if (env.status === 'empty') {
          remainingText = tr('remainingAmt', { amt: fmt(0) });
          remainingClass = 'muted';
        } else if (env.status === 'depleted') {
          remainingText = tr('remainingFull', { amt: fmt(0) });
          remainingClass = 'warning';
        } else if (env.status === 'warning') {
          remainingText = tr('remainingAmt', { amt: fmt(env.remainingCents) });
          remainingClass = 'warning';
        } else {
          remainingText = tr('remainingAmt', { amt: fmt(env.remainingCents) });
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
            value="${fmtInput(env.allocatedCents)}"
            aria-label="${escapeHtml(budgetAria)}"
          >
        `;
        const allocInputHtml = isVi
          ? `${inlineInput}<span>₫</span>`
          : `<span>$</span>${inlineInput}`;

        return `
          <article class="envelope-card ${env.isOverBudget ? 'is-over' : ''}" data-envelope-id="${escapeHtml(env.id)}">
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

            <div class="progress-track" aria-label="${escapeHtml(tr('pctUsed', { pct: env.percentUsed }))}">
              <div class="progress-fill" style="width: ${barWidth}%; background: ${barColor};"></div>
            </div>

            <div class="env-stats tabular">
              <span class="env-spent">${escapeHtml(tr('spentLabel'))} <strong>${fmt(env.spentCents)}</strong></span>
              <span class="env-remaining ${remainingClass}">${escapeHtml(remainingText)}</span>
            </div>

            <div class="env-footer">
              <span class="pill ${
                env.isOverBudget
                  ? 'pill-danger'
                  : env.status === 'warning'
                  ? 'pill-warning'
                  : 'pill-neutral'
              }">${escapeHtml(tr('pctUsed', { pct: env.percentUsed }))}</span>
              <button type="button" class="btn btn-secondary btn-sm" data-action="quick-expense" data-id="${escapeHtml(env.id)}">${escapeHtml(tr('quickExpenseBtn'))}</button>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function renderAllocationChart(summary) {
    const baseTotal = Math.max(summary.totalIncomeCents, summary.totalAllocatedCents);
    if (baseTotal <= 0) {
      els.allocationChartContainer.innerHTML =
        `<div class="empty-state" style="width:100%;">${escapeHtml(tr('emptyChart'))}</div>`;
      return;
    }

    const slices = summary.envelopes
      .filter((e) => e.allocatedCents > 0)
      .map((e) => ({
        label: `${e.icon} ${catName(e.name)}`,
        cents: e.allocatedCents,
        color: e.color
      }));

    if (summary.unallocatedIncomeCents > 0) {
      slices.push({
        label: tr('unallocatedIncome'),
        cents: summary.unallocatedIncomeCents,
        color: '#d6d3c9'
      });
    }

    const radius = 68;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const circles = slices
      .map((slice) => {
        const fraction = slice.cents / baseTotal;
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
        const pct = Math.round((slice.cents / baseTotal) * 100);
        return `
          <div class="legend-item">
            <div class="legend-left">
              <span class="legend-dot" style="background: ${escapeHtml(slice.color)}"></span>
              <span class="legend-label">${escapeHtml(slice.label)}</span>
            </div>
            <span class="legend-vals">${fmt(slice.cents)} (${pct}%)</span>
          </div>
        `;
      })
      .join('');

    const centerLabel = summary.isOverAllocated ? tr('centerAllocated') : tr('centerIncome');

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
          <span class="donut-center-val tabular">${fmt(baseTotal)}</span>
        </div>
      </div>
      <div class="chart-legend">${legendHtml}</div>
    `;
  }

  function renderIncomeList(monthData, summary) {
    els.incomeListTotal.textContent = fmt(summary.totalIncomeCents);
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
        return `
          <div class="entry-item">
            <div class="entry-main">
              <div class="entry-title">${escapeHtml(srcText)}</div>
              <div class="entry-meta">
                <span>${escapeHtml(inc.date || '')}</span>
                ${noteText ? `<span>· ${escapeHtml(noteText)}</span>` : ''}
              </div>
            </div>
            <div class="entry-right">
              <span class="entry-amount income">+${fmt(inc.amountCents)}</span>
              <button type="button" class="icon-btn" data-action="delete-income" data-id="${escapeHtml(inc.id)}" title="${escapeHtml(tr('deleteLabel'))}" aria-label="${escapeHtml(deleteAria)}">✕</button>
            </div>
          </div>
        `;
      })
      .join('');
  }

  function renderExpenseList(monthData) {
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

    const filteredTotal = filtered.reduce((sum, e) => sum + e.amountCents, 0);
    els.expenseListTotal.textContent = fmt(filteredTotal);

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
        return `
          <div class="entry-item">
            <div class="entry-main">
              <div class="entry-title">${escapeHtml(descText)}</div>
              <div class="entry-meta">
                <span class="entry-cat-tag">${escapeHtml(envLabel)}</span>
                <span>${escapeHtml(exp.date || '')}</span>
                ${noteText ? `<span>· ${escapeHtml(noteText)}</span>` : ''}
              </div>
            </div>
            <div class="entry-right">
              <span class="entry-amount">-${fmt(exp.amountCents)}</span>
              <button type="button" class="icon-btn" data-action="edit-expense" data-id="${escapeHtml(exp.id)}" title="${escapeHtml(tr('editLabel'))}" aria-label="${escapeHtml(editAria)}">✎</button>
              <button type="button" class="icon-btn" data-action="delete-expense" data-id="${escapeHtml(exp.id)}" title="${escapeHtml(tr('deleteLabel'))}" aria-label="${escapeHtml(deleteAria)}">✕</button>
            </div>
          </div>
        `;
      })
      .join('');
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
      els.dialogEnvelopeAllocated.value = fmtInput(envelope.allocatedCents);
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
    renderColorPicker();
    els.envelopeDialog.showModal();
    els.dialogEnvelopeName.focus();
  }

  function openEditExpenseDialog(expense) {
    els.editExpenseError.textContent = '';
    els.editExpenseId.value = expense.id;
    els.editExpenseDesc.value = sampleText(expense.description);
    els.editExpenseAmount.value = fmtInput(expense.amountCents);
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
    els.fxCustomRateInput.value = String(Math.round(fxState.rate));
    els.fxDialog.showModal();
  });

  els.fxRefreshBtn.addEventListener('click', async () => {
    await refreshLiveExchangeRate();
    els.fxCustomRateInput.value = String(Math.round(fxState.rate));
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
      source: 'custom',
      updatedAt: Date.now()
    });
    els.fxDialog.close();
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

  els.expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    els.expenseFormError.textContent = '';

    const description = els.expenseDesc.value.trim();
    const amountCents = parseAmount(els.expenseAmount.value, { allowZero: false });
    const envelopeId = els.expenseEnvelope.value;
    const date = els.expenseDate.value || defaultDateForActiveMonth();
    const note = els.expenseNote.value.trim();

    if (!description) {
      els.expenseFormError.textContent = tr('errExpenseDesc');
      return;
    }
    if (amountCents === null) {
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
        amountCents,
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
    const amountCents = parseAmount(els.incomeAmount.value, { allowZero: false });
    const date = els.incomeDate.value || defaultDateForActiveMonth();
    const note = els.incomeNote.value.trim();

    if (!source) {
      els.incomeFormError.textContent = tr('errIncomeSource');
      return;
    }
    if (amountCents === null) {
      els.incomeFormError.textContent = tr('errIncomeAmount', { zero: fmt(0) });
      return;
    }

    saveState(
      C.addIncome(state, state.activeMonth, {
        source,
        amountCents,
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
    const allocatedCents = parseAmount(allocRaw, { allowZero: true });
    const icon = els.dialogEnvelopeIcon.value.trim() || '📁';

    if (!name) {
      els.envelopeDialogError.textContent = tr('errCategoryName');
      return;
    }
    if (allocatedCents === null) {
      els.envelopeDialogError.textContent = tr('errBudgetNonNegative', { zero: fmt(0) });
      return;
    }

    if (id) {
      saveState(
        C.updateEnvelope(state, state.activeMonth, id, {
          name,
          allocatedCents,
          icon,
          color: selectedDialogColor
        })
      );
    } else {
      saveState(
        C.addEnvelope(state, state.activeMonth, {
          name,
          allocatedCents,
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
    const amountCents = parseAmount(els.editExpenseAmount.value, { allowZero: false });
    const envelopeId = els.editExpenseEnvelope.value;
    const date = els.editExpenseDate.value;
    const note = els.editExpenseNote.value.trim();

    if (!description) {
      els.editExpenseError.textContent = tr('errDescRequired');
      return;
    }
    if (amountCents === null) {
      els.editExpenseError.textContent = tr('errAmountPositive', { zero: fmt(0) });
      return;
    }

    saveState(
      C.updateExpense(state, state.activeMonth, id, {
        description,
        amountCents,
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

  els.envelopeList.addEventListener('change', (e) => {
    const input = e.target.closest('[data-action="inline-alloc"]');
    if (!input) return;
    const id = input.getAttribute('data-id');
    const cents = parseAmount(input.value, { allowZero: true });
    if (cents === null) {
      render();
      return;
    }
    saveState(C.updateEnvelope(state, state.activeMonth, id, { allocatedCents: cents }));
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
