/**
 * Bilingual dictionary and translation helpers (English / Vietnamese)
 * for the Envelope Budget App.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.BudgetI18n = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DEFAULT_CATEGORY_MAP = {
    Rent: { en: 'Rent', vi: 'Tiền nhà' },
    Food: { en: 'Food', vi: 'Ăn uống' },
    Utilities: { en: 'Utilities', vi: 'Tiện ích' },
    Entertainment: { en: 'Entertainment', vi: 'Giải trí' },
    Transportation: { en: 'Transportation', vi: 'Đi lại' }
  };

  const SAMPLE_TEXT_MAP = {
    'Primary Salary': { en: 'Primary Salary', vi: 'Lương chính' },
    'Monthly net paycheck': { en: 'Monthly net paycheck', vi: 'Lương thực nhận hàng tháng' },
    'Freelance Design': { en: 'Freelance Design', vi: 'Thiết kế tự do' },
    'Side project invoice': { en: 'Side project invoice', vi: 'Hóa đơn dự án ngoài' },
    'Monthly Apartment Rent': { en: 'Monthly Apartment Rent', vi: 'Tiền thuê căn hộ tháng' },
    'Auto-transfer': { en: 'Auto-transfer', vi: 'Chuyển khoản tự động' },
    'Neighborhood Grocery Run': { en: 'Neighborhood Grocery Run', vi: 'Đi chợ siêu thị gần nhà' },
    'Weekly staples & produce': { en: 'Weekly staples & produce', vi: 'Thực phẩm thiết yếu hàng tuần' },
    'Electric & Gas Bill': { en: 'Electric & Gas Bill', vi: 'Hóa đơn điện & gas' },
    'Fiber Internet': { en: 'Fiber Internet', vi: 'Internet cáp quang' },
    'Cinema Tickets & Snacks': { en: 'Cinema Tickets & Snacks', vi: 'Vé xem phim & đồ ăn nhẹ' },
    'Weekend movie night': { en: 'Weekend movie night', vi: 'Xem phim cuối tuần' },
    'Farmers Market & Bakery': { en: 'Farmers Market & Bakery', vi: 'Chợ nông sản & tiệm bánh' },
    'Concert Tickets': { en: 'Concert Tickets', vi: 'Vé xem ca nhạc' },
    'Over-budget example in Entertainment': {
      en: 'Over-budget example in Entertainment',
      vi: 'Ví dụ chi vượt mức ở Giải trí'
    },
    'Transit Pass': { en: 'Transit Pass', vi: 'Vé tháng phương tiện công cộng' }
  };

  const TRANSLATIONS = {
    en: {
      pageTitle: 'Envelope Budget — Monthly Income & Expense Planner',
      appTitle: 'Envelope Budget',
      appSubtitle: 'Assign monthly income to categories & track every expense',
      prevMonth: 'Previous month',
      nextMonth: 'Next month',
      loadSample: 'Load Sample',
      copyPrevMonth: 'Copy Prev Month',
      copyPrevTitle: 'Copy envelope categories and targets from previous month',
      clearMonth: 'Clear Month',
      moreActionsLabel: 'More month options',
      langToggleAria: 'Switch language between English and Vietnamese',

      kpiIncome: 'Monthly Income',
      kpiIncomeFoot: 'Total take-home pay logged',
      kpiAssigned: 'Assigned to Envelopes',
      kpiSpent: 'Total Spent',
      kpiBalance: 'Budget Balance',

      entrySingular: 'entry',
      entryPlural: 'entries',
      expenseSingular: 'expense',
      expensePlural: 'expenses',
      categorySingular: 'category',
      categoryPlural: 'categories',
      envelopeSingular: 'envelope is',
      envelopePlural: 'envelopes are',

      assignOverPill: '{amt} over',
      assignOverDetail: 'Assigned more than monthly income',
      assignZeroPill: '{amt} left',
      assignZeroDetail: 'Add income to begin assigning',
      assignFullPill: 'Fully assigned',
      assignFullDetail: '100% of income allocated',
      assignLeftPill: '{amt} to assign',
      assignLeftDetail: 'Unallocated monthly income',

      pctOfIncome: '{pct}% of income',
      acrossExpenses: 'Across {count} {unit}',

      balanceOverVal: '{amt} over',
      balanceOverPill: 'Over budget',
      balanceCatOverPill: '{count} {unit} over',
      balanceOnTrackPill: 'On track',
      balanceOverIncomeDetail: 'Over monthly income by {amt}',
      balanceCashLeftDetail: 'Cash left from income: {amt}',

      bannerOverIncome: 'Spending exceeds monthly income by {amt}.',
      bannerOverEnvelopes: '{count} {unit} over budget.',
      bannerOverAllocated: 'Envelopes are over-allocated by {amt} relative to monthly income.',
      bannerZeroBased: 'Zero-based target hit: every dollar of monthly income is assigned to an envelope.',

      envelopesHeading: 'Budget Envelopes',
      envelopesDesc: 'Set a monthly target per category. Remaining & over-budget amounts update live.',
      newEnvelopeBtn: '+ New Envelope',
      emptyEnvelopesHtml:
        'No envelopes yet for this month. Click <strong>+ New Envelope</strong> or open <strong>⋮ → Copy Prev Month</strong> to get started.',

      monthlyTarget: 'Monthly Target',
      spentLabel: 'Spent:',
      remainingAmt: '{amt} remaining',
      remainingFull: '{amt} remaining (full)',
      overBudgetAmt: '{amt} over budget',
      pctUsed: '{pct}% used',
      quickExpenseBtn: '+ Expense',
      editEnvelopeAria: 'Edit {name}',
      deleteEnvelopeAria: 'Delete {name}',
      editLabel: 'Edit',
      deleteLabel: 'Delete',
      selectColorAria: 'Select color {color}',
      selectIconAria: 'Select icon {icon}',
      monthlyBudgetAria: 'Monthly budget for {name}',

      breakdownHeading: 'Income Allocation Breakdown',
      breakdownDesc: 'How your monthly income is divided across envelopes',
      emptyChart: 'Enter monthly income or envelope budgets to visualize your allocation breakdown.',
      unallocatedIncome: 'Unallocated Income',
      centerAllocated: 'Allocated',
      centerIncome: 'Income',

      tabAddExpense: '+ Add Expense',
      tabAddIncome: '+ Add Income',
      labelDesc: 'Description',
      placeholderExpenseDesc: "e.g., Trader Joe's groceries",
      labelAmount: 'Amount ($)',
      labelEnvelope: 'Envelope',
      labelDate: 'Date',
      labelNoteOptional: 'Note (optional)',
      placeholderNoteOptional: 'Optional note',
      submitExpenseBtn: 'Log Expense',

      labelIncomeSource: 'Income Source',
      placeholderIncomeSource: 'e.g., Monthly Salary',
      placeholderIncomeNote: 'Pay period or details',
      submitIncomeBtn: 'Add Income',

      noEnvelopesOption: 'Create an envelope first',
      noEnvelopesShort: 'No envelopes',

      incomeListHeading: 'Income Entries',
      emptyIncomeList: 'No income recorded for this month yet.',
      expensesHeading: 'Expenses',
      allEnvelopesFilter: 'All Envelopes',
      searchExpensesPlaceholder: 'Search expenses...',
      emptyExpensesNone: 'No expenses logged this month yet.',
      emptyExpensesFiltered: 'No expenses match your filter.',
      uncategorized: 'Uncategorized',

      dialogNewEnvelope: 'New Envelope',
      dialogEditEnvelope: 'Edit Envelope',
      labelCategoryName: 'Category Name',
      placeholderCategoryName: 'e.g., Groceries, Savings, Healthcare',
      labelMonthlyBudget: 'Monthly Budget ($)',
      labelIcon: 'Icon',
      labelColorTag: 'Color Tag',
      cancelBtn: 'Cancel',
      saveEnvelopeBtn: 'Save Envelope',

      dialogEditExpense: 'Edit Expense',
      labelNote: 'Note',
      updateExpenseBtn: 'Update Expense',
      closeAria: 'Close',

      errExpenseDesc: 'Please enter an expense description.',
      errAmountPositive: 'Enter a valid amount greater than {zero}.',
      errSelectEnvelope: 'Please select or create an envelope first.',
      errIncomeSource: 'Please enter an income source.',
      errIncomeAmount: 'Enter a valid income amount greater than {zero}.',
      errCategoryName: 'Category name is required.',
      errBudgetNonNegative: 'Enter a valid budget amount ({zero} or more).',
      errDescRequired: 'Description is required.',

      fxDialogTitle: 'Currency Converter',
      fxDialogDesc: 'Convert between VND and major currencies (USD, EUR, JPY, KRW, CNY, AUD, GBP, CAD).',
      fxFromLabel: 'From',
      fxToLabel: 'To',
      fxSwapAria: 'Swap currencies',
      fxQuickRatesHeading: 'Quick rates to VND (tap to select)',
      fxQuickRatesHint: '1 unit (100 JPY, 1,000 KRW)',
      fxAppRateSummary: 'App EN/VN rate: 1 USD = {rate}',
      fxCurrentRateLabel: 'Current Exchange Rate',
      fxCustomRateLabel: 'Custom App USD/VND Rate (1 USD = ? VND)',
      fxRefreshBtnLabel: 'Refresh Live',
      fxApplyBtn: 'Apply Rate',
      fxCloseBtn: 'Close',
      fxRateTitle: 'Currency Converter',
      fxRefreshTitle: 'Refresh live exchange rates',
      fxInvalidRate: 'Please enter a valid positive exchange rate.',
      fxLiveBadge: 'Live',
      fxCustomBadge: 'Custom',
      fxDefaultBadge: 'Default',
      currencyNameVND: 'Vietnamese Dong',
      currencyNameUSD: 'US Dollar',
      currencyNameEUR: 'Euro',
      currencyNameJPY: 'Japanese Yen',
      currencyNameKRW: 'South Korean Won',
      currencyNameCNY: 'Chinese Yuan',
      currencyNameAUD: 'Australian Dollar',
      currencyNameGBP: 'British Pound',
      currencyNameCAD: 'Canadian Dollar',

      mobileAddExpense: '+ Expense',
      mobileAddIncome: '+ Income',

      tabSalary: 'Gross ↔ Net',
      salaryModeGrossToNet: 'Gross → Net',
      salaryModeNetToGross: 'Net → Gross',
      salaryInputGrossLabel: 'Gross Salary (VND)',
      salaryInputNetLabel: 'Target Net Salary (VND)',
      salaryDependentsLabel: 'Dependents',
      salaryRegionLabel: 'Region (BHTN cap)',
      salaryRegion1: 'Region I (5.31M)',
      salaryRegion2: 'Region II (4.73M)',
      salaryRegion3: 'Region III (4.14M)',
      salaryRegion4: 'Region IV (3.70M)',
      salaryInsModeLabel: 'Insurance Base',
      salaryInsFull: 'Full Gross Salary',
      salaryInsCustom: 'Custom Base',
      salaryInsBaseLabel: 'Insurance Salary Base (VND)',
      salaryPolicyNote: '2026 Vietnam PIT (Law 109/2025/QH15): 15.5M personal + 6.2M/dependent, 5 tax brackets (5%–35%), BHXH/BHYT cap 50.6M.',
      salaryGrossLabel: 'Gross Salary',
      salaryNetLabel: 'Net Take-Home',
      salaryInsTotalLabel: 'Mandatory Insurance (10.5%)',
      salaryInsBreakdown: 'BHXH 8% {bhxh} · BHYT 1.5% {bhyt} · BHTN 1% {bhtn}',
      salaryBeforeTaxLabel: 'Income Before Tax',
      salaryDeductionLabel: 'Family Deductions',
      salaryTaxableLabel: 'Taxable Income',
      salaryPitLabel: 'Personal Income Tax (PIT)',
      salaryThresholdHint: 'Taxable threshold ({deps} dependents): Gross > {gross} (Net > {net})',
      salaryAddNetBtn: '+ Use Net as Monthly Income',
      salaryDefaultSource: 'Monthly Salary (Net)',
      salaryDefaultNote: 'Gross {gross} · PIT {pit}',
      errSalaryAmount: 'Enter a valid salary greater than 0 ₫.',
      errSalaryInsBase: 'Enter a valid insurance salary base greater than 0 ₫.',

      alertNoPrevEnvelopes: 'No envelopes found in {month} to copy.',
      confirmClearMonth: 'Clear all incomes and expenses for {month}?',
      confirmDeleteEnvelope: 'Delete "{name}" and its expenses for this month?'
    },
    vi: {
      pageTitle: 'Phong Bì Ngân Sách — Quản Lý Thu Nhập & Chi Tiêu Tháng',
      appTitle: 'Phong Bì Ngân Sách',
      appSubtitle: 'Phân bổ thu nhập hàng tháng vào từng danh mục & theo dõi chi tiêu',
      prevMonth: 'Tháng trước',
      nextMonth: 'Tháng sau',
      loadSample: 'Dữ liệu mẫu',
      copyPrevMonth: 'Sao chép tháng trước',
      copyPrevTitle: 'Sao chép danh mục và hạn mức phong bì từ tháng trước',
      clearMonth: 'Xóa tháng',
      moreActionsLabel: 'Tùy chọn tháng',
      langToggleAria: 'Chuyển đổi ngôn ngữ giữa Tiếng Việt và Tiếng Anh',

      kpiIncome: 'Thu nhập tháng',
      kpiIncomeFoot: 'Tổng thu nhập đã ghi nhận',
      kpiAssigned: 'Đã phân bổ phong bì',
      kpiSpent: 'Tổng đã chi',
      kpiBalance: 'Số dư ngân sách',

      entrySingular: 'khoản',
      entryPlural: 'khoản',
      expenseSingular: 'khoản chi',
      expensePlural: 'khoản chi',
      categorySingular: 'mục',
      categoryPlural: 'mục',
      envelopeSingular: 'phong bì',
      envelopePlural: 'phong bì',

      assignOverPill: 'Vượt {amt}',
      assignOverDetail: 'Phân bổ vượt quá thu nhập tháng',
      assignZeroPill: 'Còn {amt}',
      assignZeroDetail: 'Thêm thu nhập để bắt đầu phân bổ',
      assignFullPill: 'Đã phân bổ hết',
      assignFullDetail: 'Đã phân bổ 100% thu nhập',
      assignLeftPill: 'Còn {amt}',
      assignLeftDetail: 'Thu nhập tháng chưa phân bổ',

      pctOfIncome: '{pct}% thu nhập',
      acrossExpenses: 'Trên {count} {unit}',

      balanceOverVal: 'Vượt {amt}',
      balanceOverPill: 'Vượt ngân sách',
      balanceCatOverPill: '{count} {unit} vượt mức',
      balanceOnTrackPill: 'Đúng kế hoạch',
      balanceOverIncomeDetail: 'Chi vượt thu nhập tháng {amt}',
      balanceCashLeftDetail: 'Tiền mặt còn từ thu nhập: {amt}',

      bannerOverIncome: 'Chi tiêu vượt thu nhập tháng {amt}.',
      bannerOverEnvelopes: 'Có {count} {unit} vượt ngân sách.',
      bannerOverAllocated: 'Tổng phân bổ phong bì vượt thu nhập tháng {amt}.',
      bannerZeroBased: 'Đạt mục tiêu ngân sách cân bằng: toàn bộ thu nhập tháng đã được phân bổ.',

      envelopesHeading: 'Các phong bì ngân sách',
      envelopesDesc: 'Đặt hạn mức tháng cho từng danh mục. Số dư và mức vượt ngân sách cập nhật tức thì.',
      newEnvelopeBtn: '+ Thêm phong bì',
      emptyEnvelopesHtml:
        'Chưa có phong bì nào cho tháng này. Nhấn <strong>+ Thêm phong bì</strong> hoặc mở <strong>⋮ → Sao chép tháng trước</strong> để bắt đầu.',

      monthlyTarget: 'Hạn mức tháng',
      spentLabel: 'Đã chi:',
      remainingAmt: 'Còn {amt}',
      remainingFull: 'Còn {amt} (đã hết)',
      overBudgetAmt: 'Vượt {amt}',
      pctUsed: 'Đã dùng {pct}%',
      quickExpenseBtn: '+ Chi tiêu',
      editEnvelopeAria: 'Sửa {name}',
      deleteEnvelopeAria: 'Xóa {name}',
      editLabel: 'Sửa',
      deleteLabel: 'Xóa',
      selectColorAria: 'Chọn màu {color}',
      selectIconAria: 'Chọn biểu tượng {icon}',
      monthlyBudgetAria: 'Ngân sách tháng cho {name}',

      breakdownHeading: 'Phân bổ thu nhập theo danh mục',
      breakdownDesc: 'Tỷ lệ thu nhập hàng tháng được chia vào từng phong bì',
      emptyChart: 'Nhập thu nhập tháng hoặc hạn mức phong bì để xem biểu đồ phân bổ.',
      unallocatedIncome: 'Thu nhập chưa phân bổ',
      centerAllocated: 'Đã phân bổ',
      centerIncome: 'Thu nhập',

      tabAddExpense: '+ Thêm chi tiêu',
      tabAddIncome: '+ Thêm thu nhập',
      labelDesc: 'Mô tả',
      placeholderExpenseDesc: 'VD: Đi chợ siêu thị',
      labelAmount: 'Số tiền (₫)',
      labelEnvelope: 'Phong bì',
      labelDate: 'Ngày',
      labelNoteOptional: 'Ghi chú (tùy chọn)',
      placeholderNoteOptional: 'Ghi chú thêm',
      submitExpenseBtn: 'Lưu chi tiêu',

      labelIncomeSource: 'Nguồn thu nhập',
      placeholderIncomeSource: 'VD: Lương tháng',
      placeholderIncomeNote: 'Kỳ lương hoặc chi tiết',
      submitIncomeBtn: 'Thêm thu nhập',

      noEnvelopesOption: 'Hãy tạo phong bì trước',
      noEnvelopesShort: 'Chưa có phong bì',

      incomeListHeading: 'Danh sách thu nhập',
      emptyIncomeList: 'Chưa có khoản thu nhập nào trong tháng này.',
      expensesHeading: 'Danh sách chi tiêu',
      allEnvelopesFilter: 'Tất cả phong bì',
      searchExpensesPlaceholder: 'Tìm khoản chi...',
      emptyExpensesNone: 'Chưa có khoản chi nào trong tháng này.',
      emptyExpensesFiltered: 'Không có khoản chi nào khớp bộ lọc.',
      uncategorized: 'Chưa phân loại',

      dialogNewEnvelope: 'Thêm phong bì mới',
      dialogEditEnvelope: 'Sửa phong bì',
      labelCategoryName: 'Tên danh mục',
      placeholderCategoryName: 'VD: Mua sắm, Tiết kiệm, Y tế',
      labelMonthlyBudget: 'Ngân sách tháng (₫)',
      labelIcon: 'Biểu tượng',
      labelColorTag: 'Màu thẻ',
      cancelBtn: 'Hủy',
      saveEnvelopeBtn: 'Lưu phong bì',

      dialogEditExpense: 'Sửa khoản chi',
      labelNote: 'Ghi chú',
      updateExpenseBtn: 'Cập nhật',
      closeAria: 'Đóng',

      errExpenseDesc: 'Vui lòng nhập mô tả khoản chi.',
      errAmountPositive: 'Nhập số tiền hợp lệ lớn hơn {zero}.',
      errSelectEnvelope: 'Vui lòng chọn hoặc tạo phong bì trước.',
      errIncomeSource: 'Vui lòng nhập nguồn thu nhập.',
      errIncomeAmount: 'Nhập số tiền thu nhập hợp lệ lớn hơn {zero}.',
      errCategoryName: 'Vui lòng nhập tên danh mục.',
      errBudgetNonNegative: 'Nhập ngân sách hợp lệ ({zero} trở lên).',
      errDescRequired: 'Vui lòng nhập mô tả.',

      fxDialogTitle: 'Quy đổi tiền tệ',
      fxDialogDesc: 'Quy đổi hai chiều giữa VND và các ngoại tệ chính (USD, EUR, JPY, KRW, CNY, AUD, GBP, CAD).',
      fxFromLabel: 'Từ tiền tệ',
      fxToLabel: 'Sang tiền tệ',
      fxSwapAria: 'Đổi chiều quy đổi',
      fxQuickRatesHeading: 'Bảng quy đổi nhanh sang VND (chạm để chọn)',
      fxQuickRatesHint: '1 đơn vị (100 JPY, 1.000 KRW)',
      fxAppRateSummary: 'Tỷ giá EN/VN ứng dụng: 1 USD = {rate}',
      fxCurrentRateLabel: 'Tỷ giá hiện tại',
      fxCustomRateLabel: 'Tỷ giá USD/VND tùy chỉnh cho ứng dụng (1 USD = ? VND)',
      fxRefreshBtnLabel: 'Cập nhật tỷ giá',
      fxApplyBtn: 'Áp dụng',
      fxCloseBtn: 'Đóng',
      fxRateTitle: 'Quy đổi tiền tệ',
      fxRefreshTitle: 'Cập nhật tỷ giá trực tuyến cho các loại tiền tệ',
      fxInvalidRate: 'Vui lòng nhập tỷ giá dương hợp lệ.',
      fxLiveBadge: 'Trực tuyến',
      fxCustomBadge: 'Tùy chỉnh',
      fxDefaultBadge: 'Mặc định',
      currencyNameVND: 'Việt Nam Đồng',
      currencyNameUSD: 'Đô la Mỹ',
      currencyNameEUR: 'Euro',
      currencyNameJPY: 'Yên Nhật',
      currencyNameKRW: 'Won Hàn Quốc',
      currencyNameCNY: 'Nhân dân tệ',
      currencyNameAUD: 'Đô la Úc',
      currencyNameGBP: 'Bảng Anh',
      currencyNameCAD: 'Đô la Canada',

      mobileAddExpense: '+ Chi tiêu',
      mobileAddIncome: '+ Thu nhập',

      tabSalary: 'Gross ↔ Net',
      salaryModeGrossToNet: 'Gross → Net',
      salaryModeNetToGross: 'Net → Gross',
      salaryInputGrossLabel: 'Lương Gross (VND)',
      salaryInputNetLabel: 'Lương Net mong muốn (VND)',
      salaryDependentsLabel: 'Người phụ thuộc',
      salaryRegionLabel: 'Vùng (trần BHTN)',
      salaryRegion1: 'Vùng I (5,31 tr)',
      salaryRegion2: 'Vùng II (4,73 tr)',
      salaryRegion3: 'Vùng III (4,14 tr)',
      salaryRegion4: 'Vùng IV (3,70 tr)',
      salaryInsModeLabel: 'Mức đóng BH',
      salaryInsFull: 'Trên 100% lương Gross',
      salaryInsCustom: 'Mức lương đóng BH khác',
      salaryInsBaseLabel: 'Lương đóng BHXH (VND)',
      salaryPolicyNote: 'Luật Thuế TNCN 2026 (109/2025/QH15): Giảm trừ 15,5 tr + 6,2 tr/NPT, biểu thuế 5 bậc (5%–35%), trần BHXH/BHYT 50,6 tr.',
      salaryGrossLabel: 'Lương Gross',
      salaryNetLabel: 'Lương Net thực nhận',
      salaryInsTotalLabel: 'Bảo hiểm bắt buộc (10,5%)',
      salaryInsBreakdown: 'BHXH 8% {bhxh} · BHYT 1,5% {bhyt} · BHTN 1% {bhtn}',
      salaryBeforeTaxLabel: 'Thu nhập trước thuế',
      salaryDeductionLabel: 'Giảm trừ gia cảnh',
      salaryTaxableLabel: 'Thu nhập tính thuế',
      salaryPitLabel: 'Thuế TNCN phải đóng',
      salaryThresholdHint: 'Mức bắt đầu đóng thuế ({deps} NPT): Gross > {gross} (Net > {net})',
      salaryAddNetBtn: '+ Thêm lương Net vào Thu nhập tháng',
      salaryDefaultSource: 'Lương tháng (Net)',
      salaryDefaultNote: 'Gross {gross} · Thuế TNCN {pit}',
      errSalaryAmount: 'Vui lòng nhập mức lương hợp lệ lớn hơn 0 ₫.',
      errSalaryInsBase: 'Vui lòng nhập mức lương đóng bảo hiểm hợp lệ.',

      alertNoPrevEnvelopes: 'Không tìm thấy phong bì nào trong {month} để sao chép.',
      confirmClearMonth: 'Xóa toàn bộ thu nhập và chi tiêu của {month}?',
      confirmDeleteEnvelope: 'Xóa "{name}" và các khoản chi thuộc danh mục này trong tháng?'
    }
  };

  function normalizeLang(lang) {
    return lang === 'vi' ? 'vi' : 'en';
  }

  function t(lang, key, vars) {
    const safeLang = normalizeLang(lang);
    const dict = TRANSLATIONS[safeLang] || TRANSLATIONS.en;
    let template = dict[key];
    if (template === undefined) {
      template = TRANSLATIONS.en[key] || key;
    }
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, (_, k) =>
      vars[k] !== undefined ? String(vars[k]) : `{${k}}`
    );
  }

  function getCategoryDisplayName(name, lang) {
    const safeLang = normalizeLang(lang);
    const entry = DEFAULT_CATEGORY_MAP[name];
    if (entry) return entry[safeLang];
    return name;
  }

  function getSampleDisplayText(text, lang) {
    if (!text) return text;
    const safeLang = normalizeLang(lang);
    const entry = SAMPLE_TEXT_MAP[text];
    if (entry) return entry[safeLang];
    return text;
  }

  const EN_MONTH_FORMATTER = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric'
  });

  function formatMonthLabel(monthKey, lang) {
    if (typeof monthKey !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) {
      return monthKey || '';
    }
    const [yearStr, monthStr] = monthKey.split('-');
    const safeLang = normalizeLang(lang);
    if (safeLang === 'vi') {
      return `Tháng ${Number(monthStr)}, ${yearStr}`;
    }
    const d = new Date(Number(yearStr), Number(monthStr) - 1, 1);
    return EN_MONTH_FORMATTER.format(d);
  }

  return {
    DEFAULT_CATEGORY_MAP,
    SAMPLE_TEXT_MAP,
    TRANSLATIONS,
    normalizeLang,
    t,
    getCategoryDisplayName,
    getSampleDisplayText,
    formatMonthLabel
  };
});
