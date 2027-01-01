/* =========================================================================
   SUST General Cover Page Generator — Application Logic
   ========================================================================= */

(() => {
  'use strict';

  const DEFAULT_COURSE_PRESETS = [];
  const FALLBACK_ACCENT = '#1e4b8f';

  const STORAGE_KEYS = {
    student: 'sust_cover_student_info_v2',
    presets: 'sust_cover_course_presets_v2',
    theme: 'sust_cover_material_theme_v1',
    titleFont: 'sust_cover_title_font_v1',
    layout: 'sust_cover_layout_mode_v1',
    palette: 'sust_cover_palette_v1',
    customPalettes: 'sust_cover_custom_palettes_v1'
  };

  const PALETTES = {
    classic: {
      uiAccent: '#1e4b8f',
      pagePrimary: '#1c355e',
      tertiary: '#6e3b52',
      surface: '#edf1f7',
      surfaceHigh: '#e2e8f2',
      tertiaryContainer: '#f5e1ea',
      onTertiaryContainer: '#381224'
    },
    emerald: {
      uiAccent: '#1b5e43',
      pagePrimary: '#1b5e43',
      tertiary: '#8c6d1f',
      surface: '#ecf3ef',
      surfaceHigh: '#dfe9e3',
      tertiaryContainer: '#f3eedf',
      onTertiaryContainer: '#3b2c06'
    },
    graphite: {
      uiAccent: '#1F2933',
      pagePrimary: '#1F2933',
      tertiary: '#4E6E5D',
      surface: '#F0F2F4',
      surfaceHigh: '#e3e7eb',
      tertiaryContainer: '#e6ece9',
      onTertiaryContainer: '#1d2d25'
    },
    teal: {
      uiAccent: '#0d5c63',
      pagePrimary: '#0d5c63',
      tertiary: '#b5651d',
      surface: '#e9f3f3',
      surfaceHigh: '#dceaea',
      tertiaryContainer: '#f8ece0',
      onTertiaryContainer: '#4a2505'
    },
    sepia: {
      uiAccent: '#4a3525',
      pagePrimary: '#4a3525',
      tertiary: '#2e6b62',
      surface: '#f4efe9',
      surfaceHigh: '#eae2d8',
      tertiaryContainer: '#e3f0ee',
      onTertiaryContainer: '#12332e'
    },
    slate: {
      uiAccent: '#2c4a6b',
      pagePrimary: '#2c4a6b',
      tertiary: '#8f6b29',
      surface: '#eef2f6',
      surfaceHigh: '#e1e8ef',
      tertiaryContainer: '#f5eedf',
      onTertiaryContainer: '#3d2c0b'
    }
  };

  const STUDENT_DEFAULTS = {
    department: 'Chemistry',
    studentName: 'Student Name',
    regNo: '202553101000',
    groupNo: '00',
    session: '2025-2026',
    semester: ''
  };

  /* ================= HAPTIC FEEDBACK HELPER ================= */
  const HAPTIC_PATTERNS = {
    tap: 12,                 // subtle tick for pills, tabs, dropdowns, toolbar & symbols
    toggle: 15,              // slightly firmer bump for switches & resets
    action: 18,              // primary actions (Save PDF, Today)
    confirm: [10, 40, 12],   // double pulse on saved preset / confirmed reset
    warn: [18, 45, 18]       // gentle alert for blank fields on print
  };

  function triggerHaptic(type = 'tap') {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    try {
      const pattern = Object.prototype.hasOwnProperty.call(HAPTIC_PATTERNS, type)
        ? HAPTIC_PATTERNS[type]
        : HAPTIC_PATTERNS.tap;
      navigator.vibrate(pattern);
    } catch {
      // Ignore browsers or permission states that block vibration
    }
  }

  /* ================= SAFE STORAGE HELPERS ================= */
  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  function removeStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore storage restrictions
    }
  }

  /* ================= SAFE INLINE HTML FORMATTING ================= */
  function formatRichHTML(rawText) {
    if (!rawText) return '';
    let escaped = rawText
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    escaped = escaped.replace(
      /&lt;(\/?)(sub|sup|i|em|b|strong)&gt;/gi,
      (_, slash, tag) => `<${slash}${tag.toLowerCase()}>`
    );
    escaped = escaped.replace(/&lt;br\s*\/?&gt;/gi, '<br>');
    escaped = escaped.replace(/\r?\n/g, '<br>');
    return escaped;
  }

  /* ================= DOM REFERENCES ================= */
  const boundInputs = document.querySelectorAll('[data-target]');
  const saveableInputs = document.querySelectorAll('[data-save]');

  const deptInput = document.getElementById('in-dept');
  const deptOut = document.getElementById('out-dept');
  const regInput = document.getElementById('in-reg');
  const regOut = document.getElementById('out-reg');
  const docTypeInput = document.getElementById('in-doc-type');

  const titleLabelEl = document.getElementById('label-in-title');
  const subtitleLabelEl = document.getElementById('label-in-subtitle');
  const subtitlePrefixEl = document.getElementById('prefix-subtitle');
  const titleInput = document.getElementById('in-title');
  const subtitleInput = document.getElementById('in-subtitle');
  const titleFontSelect = document.getElementById('in-title-font');

  const prof1Out = document.getElementById('out-prof1');
  const prof1DesRow = document.getElementById('prof1-des-row');
  const prof1DesOut = document.getElementById('out-prof1-des');
  const prof1DeptInput = document.getElementById('in-prof1-dept');
  const prof1DeptOut = document.getElementById('out-prof1-dept');

  const prof2Toggle = document.getElementById('toggle-prof2');
  const prof2Fields = document.getElementById('prof2-fields');
  const prof2Input = document.getElementById('in-prof2');
  const prof2Block = document.getElementById('prof2-block');
  const prof2Out = document.getElementById('out-prof2');
  const prof2DesRow = document.getElementById('prof2-des-row');
  const prof2DesOut = document.getElementById('out-prof2-des');
  const prof2DeptInput = document.getElementById('in-prof2-dept');
  const prof2DeptOut = document.getElementById('out-prof2-dept');

  const codeOut = document.getElementById('out-code');
  const courseOut = document.getElementById('out-course');
  const studentOut = document.getElementById('out-student');
  const groupRow = document.getElementById('group-row');
  const groupOut = document.getElementById('out-group');
  const sessionRow = document.getElementById('session-row');
  const sessionOut = document.getElementById('out-session');
  const sessionInput = document.getElementById('in-session');
  const semRow = document.getElementById('sem-row');
  const semOut = document.getElementById('out-sem');
  const semInput = document.getElementById('in-sem');

  const date1LabelSidebar = document.getElementById('label-date1-picker');
  const date1LabelOut = document.getElementById('out-date1-label');
  const date1Picker = document.getElementById('in-date1-picker');
  const date2Picker = document.getElementById('in-date2-picker');
  const date1Out = document.getElementById('out-date1-val');
  const date2Out = document.getElementById('out-date2-val');

  const titleEl = document.getElementById('out-title');
  const subtitleEl = document.getElementById('out-subtitle');
  const heroEl = document.getElementById('hero-section');
  const pageEl = document.getElementById('a4-page');
  const scaleBoxEl = document.getElementById('page-scale-box');
  const previewWrapperEl = document.getElementById('preview-wrapper');
  const previewMetaLabel = document.getElementById('preview-meta-label');
  const titleScaleBadge = document.getElementById('title-scale-badge');

  const saveBadgeEl = document.getElementById('student-save-badge');
  const presetSelect = document.getElementById('course-preset-select');
  const btnSavePreset = document.getElementById('btn-save-preset');
  const btnDeletePreset = document.getElementById('btn-delete-preset');
  const btnResetStudent = document.getElementById('btn-reset-student');
  const btnResetForm = document.getElementById('btn-reset-form');
  const btnResetFormMobile = document.getElementById('btn-reset-form-mobile');
  const btnPrint = document.getElementById('btn-print');
  const btnPrintMobile = document.getElementById('btn-print-mobile');
  const printWarningBadge = document.getElementById('print-warning-badge');
  const mobilePrintWarningBadge = document.getElementById('mobile-print-warning-badge');
  const blankTemplateHint = document.getElementById('blank-template-hint');

  const btnGreekToggle = document.getElementById('btn-greek-toggle');
  const greekPopover = document.getElementById('greek-popover');
  const btnGreekCase = document.getElementById('btn-greek-case');
  const greekGrid = document.getElementById('greek-grid');
  const btnSymbolsToggle = document.getElementById('btn-symbols-toggle');
  const symbolsPopover = document.getElementById('symbols-popover');

  const paletteSwatchesEl = document.getElementById('palette-swatches');
  const btnCustomPaletteToggle = document.getElementById('btn-custom-palette-toggle');
  const customPalettePopover = document.getElementById('custom-palette-popover');
  const customPalettePrimary = document.getElementById('custom-palette-primary');
  const customPaletteTertiary = document.getElementById('custom-palette-tertiary');
  const customPaletteName = document.getElementById('custom-palette-name');
  const btnSaveCustomPalette = document.getElementById('btn-save-custom-palette');
  const btnDeleteCustomPalette = document.getElementById('btn-delete-custom-palette');
  const triggerColorPrimary = document.getElementById('trigger-color-primary');
  const triggerColorTertiary = document.getElementById('trigger-color-tertiary');
  const dotColorPrimary = document.getElementById('dot-color-primary');
  const dotColorTertiary = document.getElementById('dot-color-tertiary');
  const hexLabelPrimary = document.getElementById('hex-label-primary');
  const hexLabelTertiary = document.getElementById('hex-label-tertiary');
  const colorSvWrap = document.getElementById('color-sv-wrap');
  const colorSvCanvas = document.getElementById('color-sv-canvas');
  const colorSvCursor = document.getElementById('color-sv-cursor');
  const colorHueSlider = document.getElementById('color-hue-slider');
  const colorLiveSwatch = document.getElementById('color-live-swatch');
  const colorHexInput = document.getElementById('color-hex-input');
  const colorPresetDots = document.getElementById('color-preset-dots');

  const ORIGINAL_DOC_TITLE = document.title;
  let warningHideTimer = null;

  /* ================= SEGMENTED PILL INDICATOR HELPERS ================= */
  const modeIndicator = document.querySelector('.mode-pill-indicator');
  const layoutIndicator = document.querySelector('.layout-pill-indicator');
  const docTypeIndicator = document.querySelector('.doc-type-pill-indicator');
  const mobileTabIndicator = document.querySelector('.mobile-tab-indicator');

  function positionIndicator(containerSelector, indicatorEl) {
    const container = document.querySelector(containerSelector);
    const activePill = container && container.querySelector('.seg-pill.active, .mobile-tab.active');
    if (!indicatorEl || !activePill || activePill.offsetWidth === 0) return;
    indicatorEl.style.width = `${activePill.offsetWidth}px`;
    indicatorEl.style.transform = `translateX(${activePill.offsetLeft}px)`;
  }

  function positionModeIndicator() {
    positionIndicator('.mode-pills', modeIndicator);
  }

  function positionLayoutIndicator() {
    positionIndicator('.layout-pills', layoutIndicator);
  }

  function positionDocTypeIndicator() {
    positionIndicator('.doc-type-pills', docTypeIndicator);
  }

  function positionMobileTabIndicator() {
    positionIndicator('.mobile-tabs', mobileTabIndicator);
  }

  function positionAllIndicators() {
    positionModeIndicator();
    positionLayoutIndicator();
    positionDocTypeIndicator();
    positionMobileTabIndicator();
  }

  /* ================= COVER PAGE TYPE (LAB REPORT / ASSIGNMENT) ================= */
  function setDocType(value, shouldSync = true) {
    const chosen = value === 'Assignment' ? 'Assignment' : 'Lab Report';
    docTypeInput.value = chosen;
    document.querySelectorAll('.doc-type-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.docType === chosen);
    });
    updateAdaptiveDocLabels();
    requestAnimationFrame(positionDocTypeIndicator);
    if (shouldSync) syncFields();
  }

  /* ================= LAYOUT PRESET (FILLED / BLANK TEMPLATE) ================= */
  let layoutMode = readStorage(STORAGE_KEYS.layout, 'filled');
  if (layoutMode !== 'filled' && layoutMode !== 'blank') layoutMode = 'filled';

  function applyLayoutMode(persist = true) {
    const isBlank = layoutMode === 'blank';
    pageEl.classList.toggle('is-blank-template', isBlank);
    if (blankTemplateHint) blankTemplateHint.hidden = !isBlank;
    if (previewMetaLabel) {
      previewMetaLabel.innerHTML = isBlank
        ? 'Blank Reusable Template &bull; A4 (210 &times; 297 mm)'
        : 'Live A4 Preview (210 &times; 297 mm)';
    }
    if (isBlank) {
      setPrintWarning('');
    }

    document.querySelectorAll('.layout-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.layout === layoutMode);
    });

    if (persist) {
      writeStorage(STORAGE_KEYS.layout, layoutMode);
    }

    requestAnimationFrame(positionLayoutIndicator);
    syncFields();
  }

  function syncProf2Visibility() {
    const enabled = Boolean(prof2Toggle && prof2Toggle.checked);
    if (prof2Fields) prof2Fields.hidden = !enabled;
  }

  function renderBlankTemplateFields() {
    const isAssignment = docTypeInput.value.trim().toLowerCase().includes('assignment');
    const subPrefix = isAssignment ? 'Assignment No.' : 'Experiment No.';

    // Header Department remains shown (or placeholder if cleared)
    renderDepartment();

    // Title & Subtitle (open writing space, no lines)
    titleEl.innerHTML = '<span class="write-space-title" aria-hidden="true"></span>';
    titleEl.style.fontSize = '24pt';
    titleScaleBadge.textContent = '';

    subtitleEl.innerHTML = `${subPrefix}<span class="write-space write-space-sub" aria-hidden="true"></span>`;
    subtitleEl.style.display = 'block';

    // Course Code (hollow pill) & Course Title
    codeOut.innerHTML = '<span class="write-space-code" aria-hidden="true"></span>';
    courseOut.innerHTML = '<span class="write-space-course" aria-hidden="true"></span>';

    // Student Info
    studentOut.innerHTML = '<span class="write-space-name" aria-hidden="true"></span>';
    regOut.innerHTML = '<span class="write-space" aria-hidden="true"></span>';

    if (groupRow) groupRow.style.display = 'flex';
    groupOut.innerHTML = '<span class="write-space" aria-hidden="true"></span>';

    if (sessionRow) sessionRow.style.display = 'flex';
    if (sessionInput && sessionInput.value.trim()) {
      sessionOut.textContent = sessionInput.value.trim();
    } else {
      sessionOut.innerHTML = '<span class="write-space" aria-hidden="true"></span>';
    }

    if (semRow) semRow.style.display = 'flex';
    if (semInput && semInput.value.trim()) {
      semOut.textContent = semInput.value.trim();
    } else {
      semOut.innerHTML = '<span class="write-space" aria-hidden="true"></span>';
    }

    // Instructor 1
    prof1Out.innerHTML = '<span class="write-space-name" aria-hidden="true"></span>';
    if (prof1DesRow) prof1DesRow.style.display = 'flex';
    prof1DesOut.innerHTML = '<span class="write-space" aria-hidden="true"></span>';
    prof1DeptOut.innerHTML =
      'Department of <span class="write-space-dept" aria-hidden="true"></span>, SUST';
    prof1DeptOut.style.display = 'block';

    // Instructor 2 (controlled by the toggle)
    const showProf2 = Boolean(prof2Toggle && prof2Toggle.checked);
    if (prof2Block) {
      prof2Block.style.display = showProf2 ? 'block' : 'none';
      if (showProf2) {
        prof2Out.innerHTML = '<span class="write-space-name" aria-hidden="true"></span>';
        if (prof2DesRow) prof2DesRow.style.display = 'flex';
        prof2DesOut.innerHTML = '<span class="write-space" aria-hidden="true"></span>';
        prof2DeptOut.innerHTML =
          'Department of <span class="write-space-dept" aria-hidden="true"></span>, SUST';
        prof2DeptOut.style.display = 'block';
      }
    }

    // Dates
    date1Out.innerHTML = '<span class="write-space-date" aria-hidden="true"></span>';
    date2Out.innerHTML = '<span class="write-space-date" aria-hidden="true"></span>';

    updatePreviewScale();
  }

  /* ================= DEPARTMENT, PREFIXED FIELDS & REG NO. ================= */
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function renderDepartment() {
    const cleaned = deptInput.value.trim().replace(/^department\s+of\s+/i, '');
    if (cleaned) {
      deptOut.textContent = `Department of ${cleaned}`;
      deptOut.classList.remove('is-placeholder');
    } else {
      deptOut.textContent = 'Department';
      deptOut.classList.add('is-placeholder');
    }
  }

  function renderPrefixedText(inputEl, outputEl, prefix, suffix = '') {
    if (!inputEl || !outputEl) return;
    const prefixRegex = new RegExp(`^${escapeRegExp(prefix)}\\s*`, 'i');
    const cleaned = inputEl.value
      .trim()
      .replace(prefixRegex, '')
      .replace(/,\s*SUST$/i, '');

    if (cleaned) {
      outputEl.innerHTML = `${prefix} ${formatRichHTML(cleaned)}${suffix}`;
      outputEl.style.display = 'block';
    } else {
      outputEl.textContent = '';
      outputEl.style.display = 'none';
    }
  }

  function renderRegNo() {
    const val = regInput.value;
    regOut.textContent = '';
    if (!val) return;

    const boldPart = document.createElement('b');
    if (val.length > 3) {
      regOut.appendChild(document.createTextNode(val.slice(0, -3)));
      boldPart.textContent = val.slice(-3);
    } else {
      boldPart.textContent = val;
    }
    regOut.appendChild(boldPart);
  }

  /* ================= SMART DATES & ADAPTIVE LABELS ================= */
  function formatISODate(isoStr) {
    if (!isoStr) return '';
    const parts = isoStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
    const localDate = new Date(parts[0], parts[1] - 1, parts[2]);
    return localDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function syncDates() {
    if (layoutMode === 'blank') return;
    date1Out.textContent = formatISODate(date1Picker.value);
    date2Out.textContent = formatISODate(date2Picker.value);
  }

  function updateAdaptiveDocLabels() {
    const docType = docTypeInput.value.trim().toLowerCase();
    const isAssignment = docType.includes('assignment');

    const dateLabel = isAssignment ? 'Date of Assignment' : 'Date of Experiment';
    if (date1LabelSidebar) date1LabelSidebar.textContent = dateLabel;
    if (date1LabelOut) date1LabelOut.textContent = dateLabel;

    if (titleLabelEl) {
      titleLabelEl.textContent = isAssignment ? 'Assignment Title' : 'Experiment Name';
    }
    if (titleInput) {
      titleInput.placeholder = isAssignment
        ? 'Supports <sub> and <sup>, e.g. Quantum Mechanics of H<sub>2</sub><sup>+</sup>'
        : 'Supports <sub> and <sup>, e.g. Titration of H<sub>2</sub>SO<sub>4</sub> with NaOH';
    }
    if (subtitleLabelEl) {
      subtitleLabelEl.textContent = isAssignment
        ? 'Assignment No. (leave blank to hide)'
        : 'Experiment No. (leave blank to hide)';
    }
    if (subtitlePrefixEl) {
      subtitlePrefixEl.textContent = isAssignment ? 'Assignment No.' : 'Experiment No.';
    }
    if (subtitleInput) {
      subtitleInput.placeholder = 'e.g. 01';
    }

    if (titleInput) {
      if (isAssignment && titleInput.value.trim() === 'Experiment Name') {
        titleInput.value = 'Assignment Title';
      } else if (!isAssignment && titleInput.value.trim() === 'Assignment Title') {
        titleInput.value = 'Experiment Name';
      }
    }
  }

  /* ================= OVERFLOW PROTECTION & VIEWPORT SCALING ================= */
  function fitReportTitle() {
    if (layoutMode === 'blank') return;

    let fontSize = 30;
    titleEl.style.fontSize = `${fontSize}pt`;
    subtitleEl.style.marginBottom = '24px';
    heroEl.style.padding = '7mm 0';

    while (pageEl.scrollHeight > pageEl.clientHeight + 1 && fontSize > 12) {
      fontSize -= 0.5;
      titleEl.style.fontSize = `${fontSize}pt`;
    }

    if (pageEl.scrollHeight > pageEl.clientHeight + 1) {
      subtitleEl.style.marginBottom = '14px';
      heroEl.style.padding = '4mm 0';
      while (pageEl.scrollHeight > pageEl.clientHeight + 1 && fontSize > 10.5) {
        fontSize -= 0.5;
        titleEl.style.fontSize = `${fontSize}pt`;
      }
    }

    titleScaleBadge.textContent = fontSize < 30 ? `Auto-scaled: ${fontSize}pt` : '';
  }

  function updatePreviewScale() {
    const cs = getComputedStyle(previewWrapperEl);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const availableWidth = previewWrapperEl.clientWidth - padX - 8;
    const naturalWidth = pageEl.offsetWidth;
    const naturalHeight = pageEl.offsetHeight;
    if (!naturalWidth || !naturalHeight || availableWidth <= 0) return;

    const scale = Math.min(1, availableWidth / naturalWidth);
    pageEl.style.transform = `scale(${scale})`;
    scaleBoxEl.style.width = `${Math.round(naturalWidth * scale)}px`;
    scaleBoxEl.style.height = `${Math.round(naturalHeight * scale)}px`;
  }

  /* ================= LIVE FORM-TO-PAGE SYNC ================= */
  const OPTIONAL_ROWS = [
    { inputSelector: '[data-target="out-prof1-des"]', rowId: 'prof1-des-row' },
    { inputSelector: '[data-target="out-prof2-des"]', rowId: 'prof2-des-row' },
    { inputSelector: '[data-target="out-group"]', rowId: 'group-row' },
    { inputSelector: '[data-target="out-session"]', rowId: 'session-row' },
    { inputSelector: '[data-target="out-sem"]', rowId: 'sem-row' }
  ];

  function syncFields() {
    syncProf2Visibility();

    // Always keep document type badge updated
    const docTagEl = document.getElementById('out-type');
    if (docTagEl) docTagEl.textContent = docTypeInput.value;

    if (layoutMode === 'blank') {
      renderBlankTemplateFields();
      return;
    }

    boundInputs.forEach((input) => {
      const targetEl = document.getElementById(input.dataset.target);
      if (!targetEl) return;

      if (input.classList.contains('rich-input')) {
        targetEl.innerHTML = formatRichHTML(input.value);
      } else {
        targetEl.textContent = input.value;
      }
    });

    if (!titleInput.value.trim()) {
      const isAssignment = docTypeInput.value.trim().toLowerCase().includes('assignment');
      titleEl.textContent = isAssignment ? 'Assignment Title' : 'Experiment Name';
    }

    const subPrefix = docTypeInput.value.trim().toLowerCase().includes('assignment')
      ? 'Assignment No.'
      : 'Experiment No.';

    renderDepartment();
    renderPrefixedText(subtitleInput, subtitleEl, subPrefix);
    renderPrefixedText(prof1DeptInput, prof1DeptOut, 'Department of', ', SUST');
    renderPrefixedText(prof2DeptInput, prof2DeptOut, 'Department of', ', SUST');
    renderRegNo();
    syncDates();

    OPTIONAL_ROWS.forEach(({ inputSelector, rowId }) => {
      const inputEl = document.querySelector(inputSelector);
      const rowEl = document.getElementById(rowId);
      if (inputEl && rowEl) {
        rowEl.style.display = inputEl.value.trim() ? 'block' : 'none';
      }
    });

    if (prof2Block) {
      const showProf2 =
        Boolean(prof2Toggle && prof2Toggle.checked) &&
        Boolean(prof2Input && prof2Input.value.trim());
      prof2Block.style.display = showProf2 ? 'block' : 'none';
    }

    fitReportTitle();
    updatePreviewScale();
  }

  /* ================= STUDENT PROFILE AUTO-SAVE ================= */
  let saveFlashTimer = null;

  function loadStudentInfo() {
    const saved = readStorage(STORAGE_KEYS.student, null);
    if (!saved) return;
    saveableInputs.forEach((input) => {
      const key = input.dataset.save;
      if (Object.prototype.hasOwnProperty.call(saved, key)) {
        input.value = saved[key];
      }
    });
  }

  function saveStudentInfo() {
    const payload = {};
    saveableInputs.forEach((input) => {
      payload[input.dataset.save] = input.value;
    });
    if (writeStorage(STORAGE_KEYS.student, payload)) {
      saveBadgeEl.textContent = 'Saved \u2713';
      clearTimeout(saveFlashTimer);
      saveFlashTimer = setTimeout(() => {
        saveBadgeEl.textContent = 'Auto-saved';
      }, 1200);
    }
  }

  btnResetStudent.addEventListener('click', () => {
    triggerHaptic('toggle');
    removeStorage(STORAGE_KEYS.student);
    saveableInputs.forEach((input) => {
      const key = input.dataset.save;
      if (Object.prototype.hasOwnProperty.call(STUDENT_DEFAULTS, key)) {
        input.value = STUDENT_DEFAULTS[key];
      }
    });
    saveBadgeEl.textContent = 'Reset';
    syncFields();
  });

  /* ================= CUSTOM THEMED DROPDOWNS ================= */
  const customSelects = [];

  function closeAllCustomSelects(except = null) {
    customSelects.forEach((ctrl) => {
      if (ctrl !== except) ctrl.close(false);
    });
  }

  function syncCustomSelect(selectEl) {
    const ctrl = customSelects.find((c) => c.select === selectEl);
    if (ctrl) ctrl.render();
  }

  function initCustomSelect(wrapper) {
    const select = wrapper.querySelector('select');
    const trigger = wrapper.querySelector('.custom-select-trigger');
    const valueSpan = wrapper.querySelector('.custom-select-value');
    const menu = wrapper.querySelector('.custom-select-menu');
    const parentIsland = wrapper.closest('.island');
    if (!select || !trigger || !valueSpan || !menu) return;

    let focusedIdx = -1;

    function updateFocusedOption(idx) {
      const items = menu.querySelectorAll('.custom-select-option');
      if (items.length === 0) return;
      focusedIdx = ((idx % items.length) + items.length) % items.length;
      items.forEach((el, i) => el.classList.toggle('is-focused', i === focusedIdx));
      items[focusedIdx].scrollIntoView({ block: 'nearest' });
    }

    function render() {
      menu.innerHTML = '';
      const options = Array.from(select.options);
      const selectedOpt = options[select.selectedIndex] || options[0];
      valueSpan.textContent = selectedOpt ? selectedOpt.textContent : '';

      options.forEach((opt, idx) => {
        const li = document.createElement('li');
        li.className = 'custom-select-option';
        li.setAttribute('role', 'option');
        li.dataset.value = opt.value;
        const isSelected = Boolean(opt.value) && opt.value === select.value;
        li.setAttribute('aria-selected', String(isSelected));

        const labelSpan = document.createElement('span');
        labelSpan.textContent = opt.textContent;
        if (select === titleFontSelect && opt.value) {
          labelSpan.style.fontFamily = opt.value;
        }
        const checkSpan = document.createElement('span');
        checkSpan.className = 'custom-select-check';
        checkSpan.setAttribute('aria-hidden', 'true');
        checkSpan.innerHTML =
          '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M2.3 6.3l2.4 2.4 5-5"/></svg>';

        li.append(labelSpan, checkSpan);
        li.addEventListener('click', (e) => {
          e.stopPropagation();
          triggerHaptic('tap');
          selectOption(idx);
        });
        menu.appendChild(li);
      });
    }

    function selectOption(idx) {
      const opt = select.options[idx];
      if (!opt) return;
      const changed = select.value !== opt.value;
      select.value = opt.value;
      render();
      close(true);
      if (changed) {
        select.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }

    function open() {
      closeAllCustomSelects(ctrl);
      render();
      menu.hidden = false;
      wrapper.classList.add('is-open');
      if (parentIsland) parentIsland.classList.add('has-open-select');
      trigger.setAttribute('aria-expanded', 'true');
      focusedIdx = Math.max(0, select.selectedIndex);
      updateFocusedOption(focusedIdx);
    }

    function close(restoreFocus = false) {
      if (menu.hidden) return;
      menu.hidden = true;
      wrapper.classList.remove('is-open');
      if (parentIsland) parentIsland.classList.remove('has-open-select');
      trigger.setAttribute('aria-expanded', 'false');
      focusedIdx = -1;
      if (restoreFocus) trigger.focus();
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerHaptic('tap');
      if (menu.hidden) open();
      else close(false);
    });

    trigger.addEventListener('keydown', (e) => {
      if (menu.hidden) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
          e.preventDefault();
          open();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateFocusedOption(focusedIdx + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateFocusedOption(focusedIdx - 1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        updateFocusedOption(0);
      } else if (e.key === 'End') {
        e.preventDefault();
        updateFocusedOption(select.options.length - 1);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (focusedIdx >= 0) selectOption(focusedIdx);
      }
    });

    select.addEventListener('change', render);

    const ctrl = { select, render, open, close };
    customSelects.push(ctrl);
    render();
  }

  document.querySelectorAll('.custom-select').forEach(initCustomSelect);

  /* ================= CUSTOM GLASSMORPHIC DATE PICKERS ================= */
  const customDates = [];
  const MONTH_NAMES = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const WEEKDAYS_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  function closeAllCustomDates(except = null) {
    customDates.forEach((ctrl) => {
      if (ctrl !== except) ctrl.close(false);
    });
  }

  function syncCustomDate(inputEl) {
    const ctrl = customDates.find((c) => c.input === inputEl);
    if (ctrl) ctrl.syncDisplay();
  }

  function parseISOParts(iso) {
    if (!iso) return null;
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return null;
    return { year: parts[0], month: parts[1] - 1, day: parts[2] };
  }

  function toISOStr(year, month, day) {
    const y = String(year).padStart(4, '0');
    const m = String(month + 1).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function initCustomDatePicker(wrapper) {
    const input = wrapper.querySelector('input[type="date"]');
    const trigger = wrapper.querySelector('.custom-date-trigger');
    const valueSpan = wrapper.querySelector('.custom-date-value');
    const popover = wrapper.querySelector('.custom-date-popover');
    const parentIsland = wrapper.closest('.island');
    if (!input || !trigger || !valueSpan || !popover) return;

    const now = new Date();
    let viewYear = now.getFullYear();
    let viewMonth = now.getMonth();

    function syncDisplay() {
      const formatted = formatISODate(input.value);
      if (formatted) {
        valueSpan.textContent = formatted;
        valueSpan.classList.remove('is-placeholder');
      } else {
        valueSpan.textContent = 'Select date';
        valueSpan.classList.add('is-placeholder');
      }
    }

    function renderCalendar() {
      popover.innerHTML = '';
      const todayISO = getTodayISO();
      const selectedISO = input.value;

      const header = document.createElement('div');
      header.className = 'cal-header';

      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'cal-nav-btn';
      prevBtn.setAttribute('aria-label', 'Previous month');
      prevBtn.textContent = '\u2039';
      prevBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerHaptic('tap');
        viewMonth -= 1;
        if (viewMonth < 0) {
          viewMonth = 11;
          viewYear -= 1;
        }
        renderCalendar();
      });

      const monthLabel = document.createElement('span');
      monthLabel.className = 'cal-month-label';
      monthLabel.textContent = `${MONTH_NAMES[viewMonth]} ${viewYear}`;

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'cal-nav-btn';
      nextBtn.setAttribute('aria-label', 'Next month');
      nextBtn.textContent = '\u203a';
      nextBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerHaptic('tap');
        viewMonth += 1;
        if (viewMonth > 11) {
          viewMonth = 0;
          viewYear += 1;
        }
        renderCalendar();
      });

      header.append(prevBtn, monthLabel, nextBtn);

      const weekdays = document.createElement('div');
      weekdays.className = 'cal-weekdays';
      WEEKDAYS_SHORT.forEach((wd) => {
        const span = document.createElement('span');
        span.textContent = wd;
        weekdays.appendChild(span);
      });

      const grid = document.createElement('div');
      grid.className = 'cal-grid';

      const firstDay = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

      for (let i = 0; i < 42; i++) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cal-day';

        let cellYear = viewYear;
        let cellMonth = viewMonth;
        let cellDay;

        if (i < firstDay) {
          cellDay = daysInPrevMonth - firstDay + 1 + i;
          cellMonth -= 1;
          if (cellMonth < 0) {
            cellMonth = 11;
            cellYear -= 1;
          }
          btn.classList.add('is-outside');
        } else if (i >= firstDay + daysInMonth) {
          cellDay = i - firstDay - daysInMonth + 1;
          cellMonth += 1;
          if (cellMonth > 11) {
            cellMonth = 0;
            cellYear += 1;
          }
          btn.classList.add('is-outside');
        } else {
          cellDay = i - firstDay + 1;
        }

        const iso = toISOStr(cellYear, cellMonth, cellDay);
        btn.textContent = String(cellDay);
        btn.dataset.iso = iso;
        if (iso === todayISO) btn.classList.add('is-today');
        if (iso === selectedISO) btn.classList.add('is-selected');

        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          triggerHaptic('tap');
          input.value = iso;
          syncDisplay();
          syncDates();
          close(true);
        });

        grid.appendChild(btn);
      }

      const footer = document.createElement('div');
      footer.className = 'cal-footer';

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'cal-footer-btn';
      clearBtn.textContent = 'Clear';
      clearBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerHaptic('tap');
        input.value = '';
        syncDisplay();
        syncDates();
        close(true);
      });

      const todayBtn = document.createElement('button');
      todayBtn.type = 'button';
      todayBtn.className = 'cal-footer-btn';
      todayBtn.textContent = 'Today';
      todayBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        triggerHaptic('action');
        input.value = getTodayISO();
        syncDisplay();
        syncDates();
        close(true);
      });

      footer.append(clearBtn, todayBtn);
      popover.append(header, weekdays, grid, footer);
    }

    function open() {
      closeAllCustomSelects();
      closeAllCustomDates(ctrl);
      const parsed = parseISOParts(input.value);
      const ref = parsed || { year: new Date().getFullYear(), month: new Date().getMonth() };
      viewYear = ref.year;
      viewMonth = ref.month;

      const rect = trigger.getBoundingClientRect();
      const shouldFlipUp = window.innerHeight - rect.bottom < 305 && rect.top > 305;
      wrapper.classList.toggle('open-up', shouldFlipUp);

      renderCalendar();
      popover.hidden = false;
      wrapper.classList.add('is-open');
      if (parentIsland) parentIsland.classList.add('has-open-select');
      trigger.setAttribute('aria-expanded', 'true');
    }

    function close(restoreFocus = false) {
      if (popover.hidden) return;
      popover.hidden = true;
      wrapper.classList.remove('is-open', 'open-up');
      if (parentIsland) parentIsland.classList.remove('has-open-select');
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) trigger.focus();
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerHaptic('tap');
      if (popover.hidden) open();
      else close(false);
    });

    popover.addEventListener('click', (e) => e.stopPropagation());

    const ctrl = { input, wrapper, popover, trigger, syncDisplay, open, close };
    customDates.push(ctrl);
    syncDisplay();
  }

  document.querySelectorAll('.custom-date').forEach(initCustomDatePicker);

  document.addEventListener('click', (e) => {
    closeAllCustomSelects();
    closeAllCustomDates();
    if (
      customPalettePopover &&
      !customPalettePopover.hidden &&
      !customPalettePopover.contains(e.target) &&
      btnCustomPaletteToggle &&
      !btnCustomPaletteToggle.contains(e.target)
    ) {
      setDrawerOpen(btnCustomPaletteToggle, customPalettePopover, false);
      applyPalette(currentPaletteId, false);
    }
  });

  /* ================= TITLE FONT SELECTOR ================= */
  const DEFAULT_TITLE_FONT = '"Cooper-Black", Georgia, serif';
  const ALLOWED_TITLE_FONTS = [
    DEFAULT_TITLE_FONT,
    '"Times New Roman", Times, serif'
  ];

  function applyTitleFont(fontFamily, persist = true) {
    const chosen = ALLOWED_TITLE_FONTS.includes(fontFamily) ? fontFamily : DEFAULT_TITLE_FONT;
    pageEl.style.setProperty('--title-font', chosen);
    if (titleFontSelect && titleFontSelect.value !== chosen) {
      titleFontSelect.value = chosen;
      syncCustomSelect(titleFontSelect);
    }
    if (persist) {
      writeStorage(STORAGE_KEYS.titleFont, chosen);
    }
    fitReportTitle();
    updatePreviewScale();
  }

  function loadTitleFont() {
    const saved = readStorage(STORAGE_KEYS.titleFont, DEFAULT_TITLE_FONT);
    const validFont = ALLOWED_TITLE_FONTS.includes(saved) ? saved : DEFAULT_TITLE_FONT;
    applyTitleFont(validFont, validFont !== saved);
  }

  if (titleFontSelect) {
    titleFontSelect.addEventListener('change', () => {
      applyTitleFont(titleFontSelect.value, true);
    });
  }

  /* ================= COURSE PRESETS ================= */
  let memoryPresets = null;

  function getAllPresets() {
    if (Array.isArray(memoryPresets)) return memoryPresets;
    const stored = readStorage(STORAGE_KEYS.presets, null);
    if (Array.isArray(stored) && stored.length > 0) {
      memoryPresets = stored;
      return memoryPresets;
    }
    memoryPresets = DEFAULT_COURSE_PRESETS.map((p) => ({ ...p }));
    return memoryPresets;
  }

  function saveAllPresets(presets) {
    memoryPresets = presets;
    return writeStorage(STORAGE_KEYS.presets, presets);
  }

  function renderPresetDropdown(selectedId = '') {
    const presets = getAllPresets();
    presetSelect.innerHTML = '<option value="">-- Choose a course preset --</option>';
    presets.forEach((preset) => {
      const opt = document.createElement('option');
      opt.value = preset.id;
      opt.textContent = preset.label;
      presetSelect.appendChild(opt);
    });
    presetSelect.value = selectedId;
    btnDeletePreset.hidden = !presetSelect.value;
    syncCustomSelect(presetSelect);
  }

  function applyPreset(presetId) {
    const preset = getAllPresets().find((p) => p.id === presetId);
    btnDeletePreset.hidden = !preset;
    if (!preset) return;

    if (preset.docType) {
      setDocType(preset.docType, false);
    }

    if (prof2Toggle) {
      prof2Toggle.checked = Boolean(preset.prof2 && preset.prof2.trim());
    }

    const fieldMap = {
      'in-code': preset.code,
      'in-course': preset.course,
      'in-prof1': preset.prof1,
      'in-prof1-des': preset.prof1Des,
      'in-prof1-dept': (preset.prof1Dept || '')
        .replace(/^department\s+of\s+/i, '')
        .replace(/,\s*SUST$/i, ''),
      'in-prof2': preset.prof2,
      'in-prof2-des': preset.prof2Des,
      'in-prof2-dept': (preset.prof2Dept || '')
        .replace(/^department\s+of\s+/i, '')
        .replace(/,\s*SUST$/i, '')
    };

    Object.entries(fieldMap).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.value = value || '';
    });

    syncFields();
  }

  presetSelect.addEventListener('change', () => {
    applyPreset(presetSelect.value);
  });

  btnSavePreset.addEventListener('click', () => {
    const code = document.getElementById('in-code').value.trim();
    const course = document.getElementById('in-course').value.trim();
    if (!code && !course) {
      triggerHaptic('warn');
      alert('Enter a Course Code or Course Title before saving a preset.');
      return;
    }

    triggerHaptic('confirm');

    const includeProf2 = Boolean(prof2Toggle && prof2Toggle.checked);
    const label = [code, course].filter(Boolean).join(' \u2014 ');
    const presets = getAllPresets();
    const newId = `preset-${Date.now()}`;
    const newPreset = {
      id: newId,
      label,
      docType: docTypeInput.value.trim(),
      code,
      course,
      prof1: document.getElementById('in-prof1').value.trim(),
      prof1Des: document.getElementById('in-prof1-des').value.trim(),
      prof1Dept: prof1DeptInput.value
        .trim()
        .replace(/^department\s+of\s+/i, '')
        .replace(/,\s*SUST$/i, ''),
      prof2: includeProf2 ? document.getElementById('in-prof2').value.trim() : '',
      prof2Des: includeProf2 ? document.getElementById('in-prof2-des').value.trim() : '',
      prof2Dept: includeProf2
        ? prof2DeptInput.value
            .trim()
            .replace(/^department\s+of\s+/i, '')
            .replace(/,\s*SUST$/i, '')
        : ''
    };

    const existingIdx = presets.findIndex(
      (p) => p.label.toLowerCase() === label.toLowerCase()
    );
    let activeId = newId;
    if (existingIdx >= 0) {
      activeId = presets[existingIdx].id;
      presets[existingIdx] = { ...newPreset, id: activeId };
    } else {
      presets.push(newPreset);
    }

    const persisted = saveAllPresets(presets);
    renderPresetDropdown(activeId);

    const originalText = btnSavePreset.textContent;
    btnSavePreset.textContent = persisted ? 'Saved \u2713' : 'Saved (Session Only)';
    setTimeout(() => {
      btnSavePreset.textContent = originalText;
    }, 1500);

    if (!persisted) {
      alert(
        'Preset saved for this session, but your browser blocked permanent storage. To save presets permanently on Android/iOS, open this file directly in Chrome or Safari rather than an in-app preview.'
      );
    }
  });

  btnDeletePreset.addEventListener('click', () => {
    const currentId = presetSelect.value;
    if (!currentId) return;
    triggerHaptic('toggle');
    const remaining = getAllPresets().filter((p) => p.id !== currentId);
    saveAllPresets(remaining);
    renderPresetDropdown('');
  });

  /* ================= FORMAT TOOLBAR, SYMBOLS & GREEK ALPHABET ================= */
  let activeRichField = titleInput;

  document.querySelectorAll('.rich-input').forEach((el) => {
    el.addEventListener('focus', () => {
      activeRichField = el;
    });
  });

  function wrapSelectionInActiveField(tag) {
    const field = activeRichField || titleInput;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? field.value.length;
    const selected = field.value.slice(start, end);
    const openTag = `<${tag}>`;
    const closeTag = `</${tag}>`;
    const inner = selected || '2';
    const replacement = `${openTag}${inner}${closeTag}`;

    field.value = field.value.slice(0, start) + replacement + field.value.slice(end);
    field.focus();

    if (!selected) {
      field.setSelectionRange(start + openTag.length, start + openTag.length + 1);
    } else {
      const endPos = start + replacement.length;
      field.setSelectionRange(endPos, endPos);
    }

    syncFields();
  }

  function insertSymbolInActiveField(symbol) {
    const field = activeRichField || titleInput;
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? field.value.length;
    field.value = field.value.slice(0, start) + symbol + field.value.slice(end);
    field.focus();
    const pos = start + symbol.length;
    field.setSelectionRange(pos, pos);
    syncFields();
  }

  const GREEK_LOWER = [
    'α', 'β', 'γ', 'δ', 'ε', 'ζ', 'η', 'θ',
    'ι', 'κ', 'λ', 'μ', 'ν', 'ξ', 'ο', 'π',
    'ρ', 'σ', 'τ', 'υ', 'φ', 'χ', 'ψ', 'ω'
  ];
  const GREEK_UPPER = [
    'Α', 'Β', 'Γ', 'Δ', 'Ε', 'Ζ', 'Η', 'Θ',
    'Ι', 'Κ', 'Λ', 'Μ', 'Ν', 'Ξ', 'Ο', 'Π',
    'Ρ', 'Σ', 'Τ', 'Υ', 'Φ', 'Χ', 'Ψ', 'Ω'
  ];
  let greekUppercase = false;

  function renderGreekGrid() {
    if (!greekGrid) return;
    const letters = greekUppercase ? GREEK_UPPER : GREEK_LOWER;
    greekGrid.innerHTML = '';
    letters.forEach((ch) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sym-btn';
      btn.textContent = ch;
      btn.addEventListener('mousedown', (e) => e.preventDefault());
      btn.addEventListener('click', () => {
        triggerHaptic('tap');
        insertSymbolInActiveField(ch);
      });
      greekGrid.appendChild(btn);
    });
    if (btnGreekCase) {
      btnGreekCase.textContent = greekUppercase ? 'A / a' : 'a / A';
    }
  }

  function setDrawerOpen(toggleBtn, popoverEl, isOpen) {
    if (!toggleBtn || !popoverEl) return;
    popoverEl.hidden = !isOpen;
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  }

  renderGreekGrid();

  document.querySelectorAll('.fmt-btn[data-wrap]').forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      triggerHaptic('tap');
      wrapSelectionInActiveField(btn.dataset.wrap);
    });
  });

  if (btnGreekToggle && greekPopover) {
    btnGreekToggle.addEventListener('mousedown', (e) => e.preventDefault());
    btnGreekToggle.addEventListener('click', () => {
      triggerHaptic('tap');
      const willOpen = greekPopover.hidden;
      setDrawerOpen(btnGreekToggle, greekPopover, willOpen);
      if (willOpen) setDrawerOpen(btnSymbolsToggle, symbolsPopover, false);
    });
  }

  if (btnGreekCase) {
    btnGreekCase.addEventListener('mousedown', (e) => e.preventDefault());
    btnGreekCase.addEventListener('click', () => {
      triggerHaptic('tap');
      greekUppercase = !greekUppercase;
      renderGreekGrid();
    });
  }

  if (btnSymbolsToggle && symbolsPopover) {
    btnSymbolsToggle.addEventListener('mousedown', (e) => e.preventDefault());
    btnSymbolsToggle.addEventListener('click', () => {
      triggerHaptic('tap');
      const willOpen = symbolsPopover.hidden;
      setDrawerOpen(btnSymbolsToggle, symbolsPopover, willOpen);
      if (willOpen) setDrawerOpen(btnGreekToggle, greekPopover, false);
    });
  }

  document.querySelectorAll('.sym-btn').forEach((btn) => {
    btn.addEventListener('mousedown', (e) => e.preventDefault());
    btn.addEventListener('click', () => {
      if (btn.dataset.insert) {
        triggerHaptic('tap');
        insertSymbolInActiveField(btn.dataset.insert);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (greekPopover && !greekPopover.hidden) {
      const wasInside = greekPopover.contains(document.activeElement);
      setDrawerOpen(btnGreekToggle, greekPopover, false);
      if (wasInside && btnGreekToggle) btnGreekToggle.focus();
    }
    if (symbolsPopover && !symbolsPopover.hidden) {
      const wasInside = symbolsPopover.contains(document.activeElement);
      setDrawerOpen(btnSymbolsToggle, symbolsPopover, false);
      if (wasInside && btnSymbolsToggle) btnSymbolsToggle.focus();
    }
    if (customPalettePopover && !customPalettePopover.hidden) {
      const wasInside = customPalettePopover.contains(document.activeElement);
      setDrawerOpen(btnCustomPaletteToggle, customPalettePopover, false);
      applyPalette(currentPaletteId, false);
      if (wasInside && btnCustomPaletteToggle) btnCustomPaletteToggle.focus();
    }
    customDates.forEach((ctrl) => {
      if (!ctrl.popover.hidden) {
        const wasInside =
          ctrl.popover.contains(document.activeElement) ||
          ctrl.trigger === document.activeElement;
        ctrl.close(wasInside);
      }
    });
  });

  /* ================= UNIFIED MODE, PALETTE & DYNAMIC ACCENT ================= */
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const themeState = readStorage(STORAGE_KEYS.theme, { mode: 'system' });

  let customPalettes = readStorage(STORAGE_KEYS.customPalettes, []);
  if (!Array.isArray(customPalettes)) customPalettes = [];

  function buildCustomPaletteObject({ id, name, primary, tertiary }) {
    const safePrimary = /^#[0-9a-fA-F]{6}$/.test(primary) ? primary : '#1e4b8f';
    const safeTertiary = /^#[0-9a-fA-F]{6}$/.test(tertiary) ? tertiary : '#6e3b52';
    return {
      id,
      name: (name || '').trim() || 'Custom Palette',
      isCustom: true,
      uiAccent: safePrimary,
      pagePrimary: safePrimary,
      tertiary: safeTertiary,
      surface: `color-mix(in srgb, ${safePrimary} 8%, #ffffff)`,
      surfaceHigh: `color-mix(in srgb, ${safePrimary} 14%, #ffffff)`,
      tertiaryContainer: `color-mix(in srgb, ${safeTertiary} 13%, #ffffff)`,
      onTertiaryContainer: `color-mix(in srgb, ${safeTertiary} 72%, #000000)`
    };
  }

  customPalettes = customPalettes
    .filter((p) => p && typeof p.id === 'string')
    .map((p) => buildCustomPaletteObject(p));

  function getPaletteById(id) {
    if (Object.prototype.hasOwnProperty.call(PALETTES, id)) {
      return PALETTES[id];
    }
    return customPalettes.find((p) => p.id === id) || null;
  }

  function saveCustomPalettes() {
    const compact = customPalettes.map((p) => ({
      id: p.id,
      name: p.name,
      primary: p.uiAccent,
      tertiary: p.tertiary
    }));
    writeStorage(STORAGE_KEYS.customPalettes, compact);
  }

  function renderCustomPaletteSwatches() {
    if (!paletteSwatchesEl || !btnCustomPaletteToggle) return;
    paletteSwatchesEl.querySelectorAll('.palette-swatch[data-custom="true"]').forEach((el) => el.remove());

    customPalettes.forEach((cp) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palette-swatch';
      btn.dataset.palette = cp.id;
      btn.dataset.custom = 'true';
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', String(cp.id === currentPaletteId));
      btn.title = cp.name;
      btn.setAttribute('aria-label', cp.name);
      btn.style.setProperty('--swatch-primary', cp.uiAccent);
      btn.style.setProperty('--swatch-tertiary', cp.tertiary);
      btn.classList.toggle('active', cp.id === currentPaletteId);
      btn.addEventListener('click', () => {
        triggerHaptic('tap');
        applyPalette(cp.id, true);
      });
      paletteSwatchesEl.insertBefore(btn, btnCustomPaletteToggle);
    });
  }

  let currentPaletteId = readStorage(STORAGE_KEYS.palette, 'classic');
  if (!getPaletteById(currentPaletteId)) {
    currentPaletteId = 'classic';
  }

  if (!['system', 'light', 'dark'].includes(themeState.mode)) {
    themeState.mode = 'system';
  }

  function applyPalette(paletteId, persist = true) {
    const found = getPaletteById(paletteId);
    const id = found ? paletteId : 'classic';
    currentPaletteId = id;
    const p = found || PALETTES.classic;
    const root = document.documentElement;

    root.style.setProperty('--accent', p.uiAccent);
    root.style.setProperty('--palette-tertiary', p.tertiary);

    if (pageEl) {
      pageEl.style.setProperty('--md-primary', p.pagePrimary);
      pageEl.style.setProperty('--md-tertiary', p.tertiary);
      pageEl.style.setProperty('--md-surface-container', p.surface);
      pageEl.style.setProperty('--md-surface-container-high', p.surfaceHigh);
      pageEl.style.setProperty('--md-tertiary-container', p.tertiaryContainer);
      pageEl.style.setProperty('--md-on-tertiary-container', p.onTertiaryContainer);
      pageEl.style.setProperty('--md-outline-variant', `color-mix(in srgb, ${p.pagePrimary} 18%, #cfd6e2)`);
    }

    document.querySelectorAll('.palette-swatch').forEach((btn) => {
      const isSelected = btn.dataset.palette === id;
      btn.classList.toggle('active', isSelected);
      btn.setAttribute('aria-checked', String(isSelected));
    });

    if (btnDeleteCustomPalette) {
      btnDeleteCustomPalette.hidden = !p.isCustom;
    }

    if (persist) {
      writeStorage(STORAGE_KEYS.palette, id);
    }
  }

  function applyTheme(animate = true) {
    const root = document.documentElement;
    if (!animate) {
      root.classList.add('theme-switching');
    }

    root.setAttribute('data-theme', themeState.mode);
    applyPalette(currentPaletteId, false);

    document.querySelectorAll('.mode-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === themeState.mode);
    });

    if (!animate) {
      void root.offsetWidth;
      requestAnimationFrame(() => {
        positionAllIndicators();
        root.classList.remove('theme-switching');
      });
    } else {
      requestAnimationFrame(positionAllIndicators);
    }
  }

  /* ================= RESET FORM ================= */
  const FORM_DEFAULTS = {
    'in-dept': 'Chemistry',
    'in-code': 'CHE 0531 0000',
    'in-course': 'The Course Title',
    'in-title': 'Experiment Name',
    'in-subtitle': '00',
    'in-prof1': 'Prof. name 01',
    'in-prof1-des': 'Professor',
    'in-prof1-dept': 'Chemistry',
    'in-prof2': 'Prof. name 02',
    'in-prof2-des': 'Associate Professor',
    'in-prof2-dept': 'Chemistry',
    'in-student': 'Student Name',
    'in-reg': '202553101000',
    'in-group': '00',
    'in-session': '2025-2026',
    'in-sem': '',
    'in-date1-picker': '',
    'in-date2-picker': ''
  };

  function handleResetForm() {
    triggerHaptic('toggle');
    if (!confirm('Reset all cover page fields to their default values?')) return;
    triggerHaptic('confirm');
    removeStorage(STORAGE_KEYS.student);
    if (saveBadgeEl) saveBadgeEl.textContent = 'Auto-saved';
    Object.entries(FORM_DEFAULTS).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.value = value;
    });
    if (prof2Toggle) prof2Toggle.checked = true;
    presetSelect.value = '';
    syncCustomSelect(presetSelect);
    applyTitleFont(DEFAULT_TITLE_FONT, true);
    applyPalette('classic', true);
    btnDeletePreset.hidden = true;
    setPrintWarning('');
    layoutMode = 'filled';
    setDocType('Lab Report', false);
    applyLayoutMode(true);
    syncCustomDate(date1Picker);
    syncCustomDate(date2Picker);
  }

  if (btnResetForm) btnResetForm.addEventListener('click', handleResetForm);
  if (btnResetFormMobile) btnResetFormMobile.addEventListener('click', handleResetForm);

  /* ================= MOBILE EDIT / PREVIEW TABS ================= */
  const mobileTabs = document.querySelectorAll('.mobile-tab');

  function setMobileView(view) {
    document.body.classList.toggle('mobile-view-edit', view === 'edit');
    document.body.classList.toggle('mobile-view-preview', view === 'preview');
    mobileTabs.forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.mobileTab === view);
    });
    requestAnimationFrame(() => {
      positionMobileTabIndicator();
      if (view === 'preview') {
        updatePreviewScale();
      } else {
        positionModeIndicator();
        positionLayoutIndicator();
        positionDocTypeIndicator();
      }
    });
  }

  mobileTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      triggerHaptic('tap');
      setMobileView(tab.dataset.mobileTab);
    });
  });

  /* ================= PDF NAMING & MISSING FIELD WARNING ================= */
  const KEY_PRINT_FIELDS = [
    { id: 'in-dept', label: 'Department' },
    { id: 'in-code', label: 'Course Code' },
    { id: 'in-course', label: 'Course Title' },
    { id: 'in-title', label: 'Title' },
    { id: 'in-prof1', label: 'Instructor' },
    { id: 'in-student', label: 'Student Name' },
    { id: 'in-reg', label: 'Reg. No.' }
  ];

  function setPrintWarning(message) {
    [printWarningBadge, mobilePrintWarningBadge].forEach((badge) => {
      if (!badge) return;
      badge.textContent = message;
      badge.hidden = !message;
    });
  }

  function checkBlankKeyFields() {
    if (layoutMode === 'blank') {
      setPrintWarning('');
      return false;
    }

    const missing = KEY_PRINT_FIELDS.filter(({ id }) => {
      const el = document.getElementById(id);
      return !el || !el.value.trim();
    }).map((f) => f.label);

    if (missing.length > 0) {
      setPrintWarning(`Heads up \u2014 blank fields: ${missing.join(', ')}`);
      clearTimeout(warningHideTimer);
      warningHideTimer = setTimeout(() => {
        setPrintWarning('');
      }, 6000);
      return true;
    }

    setPrintWarning('');
    return false;
  }

  function formatShortCourseCode(rawCode) {
    const tokens = rawCode.trim().split(/\s+/).filter(Boolean);
    if (tokens.length >= 3 && /^[A-Za-z]+$/.test(tokens[0])) {
      return `${tokens[0]} ${tokens[tokens.length - 1]}`;
    }
    return rawCode.trim();
  }

  function buildPdfTitle() {
    const docType = docTypeInput.value.trim();
    if (layoutMode === 'blank') {
      const parts = [docType || 'Cover Page', 'Blank Template'];
      return parts.join(' - ').replace(/[\\/:*?"<>|]+/g, '');
    }

    const regRaw = regInput.value.trim();
    const regShort = regRaw.length > 3 ? regRaw.slice(-3) : regRaw;

    const codeRaw = document.getElementById('in-code').value.trim();
    const codeShort = codeRaw ? formatShortCourseCode(codeRaw) : '';

    const isAssignment = docType.toLowerCase().includes('assignment');
    const shortLabel = isAssignment ? 'Asn' : 'Exp';
    const subPrefix = subtitlePrefixEl ? subtitlePrefixEl.textContent.trim() : '';
    const rawSub = subtitleInput
      ? subtitleInput.value.replace(/<[^>]*>/g, '').trim()
      : '';
    const cleanedSub = subPrefix
      ? rawSub.replace(new RegExp(`^${escapeRegExp(subPrefix)}\\s*`, 'i'), '').trim()
      : rawSub;
    const formattedSub = /^\d+$/.test(cleanedSub) ? cleanedSub.padStart(2, '0') : cleanedSub;
    const itemShort = formattedSub ? `${shortLabel}${formattedSub}` : '';

    const parts = [regShort, codeShort, itemShort].filter(Boolean);
    if (parts.length === 0) return ORIGINAL_DOC_TITLE;
    return parts.join(' ').replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim();
  }

  /* ================= EVENT WIRING ================= */
  boundInputs.forEach((input) => {
    input.addEventListener('input', syncFields);
    input.addEventListener('change', syncFields);
  });

  [subtitleInput, prof1DeptInput, prof2DeptInput].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', syncFields);
    input.addEventListener('change', syncFields);
  });

  if (prof2Toggle) {
    prof2Toggle.addEventListener('change', () => {
      triggerHaptic('toggle');
      syncFields();
    });
  }

  saveableInputs.forEach((input) => {
    const onSaveChange = () => {
      saveStudentInfo();
      syncFields();
    };
    input.addEventListener('input', onSaveChange);
    input.addEventListener('change', onSaveChange);
  });

  document.querySelectorAll('.doc-type-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('tap');
      setDocType(btn.dataset.docType, true);
    });
  });

  [date1Picker, date2Picker].forEach((picker) => {
    picker.addEventListener('input', syncDates);
    picker.addEventListener('change', syncDates);
  });

  document.querySelectorAll('[data-today]').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('action');
      const picker = document.getElementById(btn.dataset.today);
      if (picker) {
        picker.value = getTodayISO();
        syncCustomDate(picker);
        syncDates();
      }
    });
  });

  document.querySelectorAll('.mode-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('tap');
      themeState.mode = btn.dataset.mode;
      writeStorage(STORAGE_KEYS.theme, { mode: themeState.mode });
      applyTheme(false);
    });
  });

  document.querySelectorAll('.layout-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('tap');
      layoutMode = btn.dataset.layout;
      applyLayoutMode(true);
    });
  });

  document.querySelectorAll('.palette-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      triggerHaptic('tap');
      applyPalette(btn.dataset.palette, true);
    });
  });

  /* ================= CUSTOM GLASSMORPHIC COLOR PICKER ================= */
  const INK_PRESETS = [
    '#1e4b8f', '#1b5e43', '#1F2933', '#0d5c63', '#4a3525',
    '#2c4a6b', '#6e3b52', '#8c6d1f', '#b5651d', '#2e6b62'
  ];

  let activeColorRole = 'primary';
  let pickerHsv = { h: 216, s: 0.79, v: 0.56 };

  function hexToRgb(hex) {
    const clean = (hex || '').replace('#', '').trim();
    if (!/^[0-9a-fA-F]{6}$/.test(clean)) return { r: 30, g: 75, b: 143 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  function rgbToHex(r, g, b) {
    const toHex = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  function rgbToHsv(r, g, b) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const d = max - min;
    let h = 0;
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h = Math.round(h * 60);
      if (h < 0) h += 360;
    }
    const s = max === 0 ? 0 : d / max;
    return { h, s, v: max };
  }

  function hsvToRgb(h, s, v) {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = v - c;
    let rn = 0;
    let gn = 0;
    let bn = 0;
    if (h < 60) [rn, gn, bn] = [c, x, 0];
    else if (h < 120) [rn, gn, bn] = [x, c, 0];
    else if (h < 180) [rn, gn, bn] = [0, c, x];
    else if (h < 240) [rn, gn, bn] = [0, x, c];
    else if (h < 300) [rn, gn, bn] = [x, 0, c];
    else [rn, gn, bn] = [c, 0, x];
    return {
      r: (rn + m) * 255,
      g: (gn + m) * 255,
      b: (bn + m) * 255
    };
  }

  function drawSvCanvas(hue) {
    if (!colorSvCanvas) return;
    const ctx = colorSvCanvas.getContext('2d');
    const w = colorSvCanvas.width;
    const h = colorSvCanvas.height;
    const pure = hsvToRgb(hue, 1, 1);

    ctx.fillStyle = rgbToHex(pure.r, pure.g, pure.b);
    ctx.fillRect(0, 0, w, h);

    const whiteGrad = ctx.createLinearGradient(0, 0, w, 0);
    whiteGrad.addColorStop(0, 'rgba(255,255,255,1)');
    whiteGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = whiteGrad;
    ctx.fillRect(0, 0, w, h);

    const blackGrad = ctx.createLinearGradient(0, 0, 0, h);
    blackGrad.addColorStop(0, 'rgba(0,0,0,0)');
    blackGrad.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = blackGrad;
    ctx.fillRect(0, 0, w, h);
  }

  function updateColorPickerUI(hex, shouldPreview = true) {
    const upper = hex.toUpperCase();
    if (activeColorRole === 'primary') {
      if (customPalettePrimary) customPalettePrimary.value = hex;
      if (dotColorPrimary) dotColorPrimary.style.background = hex;
      if (hexLabelPrimary) hexLabelPrimary.textContent = upper;
    } else {
      if (customPaletteTertiary) customPaletteTertiary.value = hex;
      if (dotColorTertiary) dotColorTertiary.style.background = hex;
      if (hexLabelTertiary) hexLabelTertiary.textContent = upper;
    }

    if (colorLiveSwatch) colorLiveSwatch.style.background = hex;
    if (colorHexInput && document.activeElement !== colorHexInput) {
      colorHexInput.value = upper;
    }
    if (colorHueSlider) colorHueSlider.value = String(pickerHsv.h);
    if (colorSvCursor) {
      colorSvCursor.style.left = `${pickerHsv.s * 100}%`;
      colorSvCursor.style.top = `${(1 - pickerHsv.v) * 100}%`;
    }
    drawSvCanvas(pickerHsv.h);

    if (shouldPreview) {
      const pHex = customPalettePrimary ? customPalettePrimary.value : '#1e4b8f';
      const tHex = customPaletteTertiary ? customPaletteTertiary.value : '#6e3b52';
      const previewObj = buildCustomPaletteObject({
        id: '__preview__',
        name: 'Preview',
        primary: pHex,
        tertiary: tHex
      });
      const root = document.documentElement;
      root.style.setProperty('--accent', previewObj.uiAccent);
      root.style.setProperty('--palette-tertiary', previewObj.tertiary);
      if (pageEl) {
        pageEl.style.setProperty('--md-primary', previewObj.pagePrimary);
        pageEl.style.setProperty('--md-tertiary', previewObj.tertiary);
        pageEl.style.setProperty('--md-surface-container', previewObj.surface);
        pageEl.style.setProperty('--md-surface-container-high', previewObj.surfaceHigh);
        pageEl.style.setProperty('--md-tertiary-container', previewObj.tertiaryContainer);
        pageEl.style.setProperty('--md-on-tertiary-container', previewObj.onTertiaryContainer);
        pageEl.style.setProperty('--md-outline-variant', `color-mix(in srgb, ${previewObj.pagePrimary} 18%, #cfd6e2)`);
      }
    }
  }

  function setPickerFromHex(hex, shouldPreview = true) {
    const rgb = hexToRgb(hex);
    pickerHsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
    updateColorPickerUI(rgbToHex(rgb.r, rgb.g, rgb.b), shouldPreview);
  }

  function setActiveColorRole(role) {
    activeColorRole = role === 'tertiary' ? 'tertiary' : 'primary';
    if (triggerColorPrimary) triggerColorPrimary.classList.toggle('is-editing', activeColorRole === 'primary');
    if (triggerColorTertiary) triggerColorTertiary.classList.toggle('is-editing', activeColorRole === 'tertiary');
    const hex =
      activeColorRole === 'primary'
        ? (customPalettePrimary ? customPalettePrimary.value : '#1e4b8f')
        : (customPaletteTertiary ? customPaletteTertiary.value : '#6e3b52');
    setPickerFromHex(hex, false);
  }

  if (colorPresetDots) {
    INK_PRESETS.forEach((hex) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'color-preset-dot';
      dot.style.background = hex;
      dot.title = hex.toUpperCase();
      dot.setAttribute('aria-label', `Preset ${hex.toUpperCase()}`);
      dot.addEventListener('click', () => {
        triggerHaptic('tap');
        setPickerFromHex(hex, true);
      });
      colorPresetDots.appendChild(dot);
    });
  }

  if (triggerColorPrimary) {
    triggerColorPrimary.addEventListener('click', () => {
      triggerHaptic('tap');
      setActiveColorRole('primary');
    });
  }

  if (triggerColorTertiary) {
    triggerColorTertiary.addEventListener('click', () => {
      triggerHaptic('tap');
      setActiveColorRole('tertiary');
    });
  }

  if (colorSvWrap) {
    let draggingSv = false;
    function updateSvFromEvent(e) {
      const rect = colorSvWrap.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
      const y = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
      pickerHsv.s = x / rect.width;
      pickerHsv.v = 1 - y / rect.height;
      const rgb = hsvToRgb(pickerHsv.h, pickerHsv.s, pickerHsv.v);
      updateColorPickerUI(rgbToHex(rgb.r, rgb.g, rgb.b), true);
    }

    colorSvWrap.addEventListener('pointerdown', (e) => {
      draggingSv = true;
      colorSvWrap.setPointerCapture(e.pointerId);
      updateSvFromEvent(e);
    });
    colorSvWrap.addEventListener('pointermove', (e) => {
      if (draggingSv) updateSvFromEvent(e);
    });
    colorSvWrap.addEventListener('pointerup', () => {
      draggingSv = false;
    });
    colorSvWrap.addEventListener('pointercancel', () => {
      draggingSv = false;
    });
  }

  if (colorHueSlider) {
    colorHueSlider.addEventListener('input', () => {
      pickerHsv.h = Number(colorHueSlider.value) || 0;
      const rgb = hsvToRgb(pickerHsv.h, pickerHsv.s, pickerHsv.v);
      updateColorPickerUI(rgbToHex(rgb.r, rgb.g, rgb.b), true);
    });
  }

  if (colorHexInput) {
    colorHexInput.addEventListener('input', () => {
      const val = colorHexInput.value.trim();
      if (/^#[0-9a-fA-F]{6}$/.test(val)) {
        setPickerFromHex(val, true);
      }
    });
    colorHexInput.addEventListener('blur', () => {
      const current =
        activeColorRole === 'primary'
          ? (customPalettePrimary ? customPalettePrimary.value : '#1e4b8f')
          : (customPaletteTertiary ? customPaletteTertiary.value : '#6e3b52');
      colorHexInput.value = current.toUpperCase();
    });
  }

  if (btnCustomPaletteToggle && customPalettePopover) {
    btnCustomPaletteToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      triggerHaptic('tap');
      const willOpen = customPalettePopover.hidden;
      if (willOpen) {
        const active = getPaletteById(currentPaletteId) || PALETTES.classic;
        if (customPalettePrimary) customPalettePrimary.value = active.uiAccent;
        if (dotColorPrimary) dotColorPrimary.style.background = active.uiAccent;
        if (hexLabelPrimary) hexLabelPrimary.textContent = active.uiAccent.toUpperCase();

        if (customPaletteTertiary) customPaletteTertiary.value = active.tertiary;
        if (dotColorTertiary) dotColorTertiary.style.background = active.tertiary;
        if (hexLabelTertiary) hexLabelTertiary.textContent = active.tertiary.toUpperCase();

        if (customPaletteName) customPaletteName.value = active.isCustom ? active.name : '';
        if (btnDeleteCustomPalette) btnDeleteCustomPalette.hidden = !active.isCustom;
        setActiveColorRole('primary');
      } else {
        applyPalette(currentPaletteId, false);
      }
      setDrawerOpen(btnCustomPaletteToggle, customPalettePopover, willOpen);
    });
  }

  if (btnSaveCustomPalette) {
    btnSaveCustomPalette.addEventListener('click', () => {
      triggerHaptic('confirm');
      const primary = customPalettePrimary ? customPalettePrimary.value : '#1e4b8f';
      const tertiary = customPaletteTertiary ? customPaletteTertiary.value : '#6e3b52';
      const name = customPaletteName ? customPaletteName.value.trim() : '';
      const newPalette = buildCustomPaletteObject({
        id: `custom-${Date.now()}`,
        name: name || `Custom ${customPalettes.length + 1}`,
        primary,
        tertiary
      });
      customPalettes.push(newPalette);
      saveCustomPalettes();
      renderCustomPaletteSwatches();
      applyPalette(newPalette.id, true);
      if (customPaletteName) customPaletteName.value = '';
      setDrawerOpen(btnCustomPaletteToggle, customPalettePopover, false);
    });
  }

  if (btnDeleteCustomPalette) {
    btnDeleteCustomPalette.addEventListener('click', () => {
      const active = getPaletteById(currentPaletteId);
      if (!active || !active.isCustom) return;
      triggerHaptic('toggle');
      customPalettes = customPalettes.filter((p) => p.id !== active.id);
      saveCustomPalettes();
      renderCustomPaletteSwatches();
      applyPalette('classic', true);
      setDrawerOpen(btnCustomPaletteToggle, customPalettePopover, false);
    });
  }

  systemDarkQuery.addEventListener('change', () => {
    if (themeState.mode === 'system') applyTheme(false);
  });

  function handlePrint() {
    const hasMissing = checkBlankKeyFields();
    triggerHaptic(hasMissing ? 'warn' : 'action');
    document.title = buildPdfTitle();
    window.print();
  }

  if (btnPrint) btnPrint.addEventListener('click', handlePrint);
  if (btnPrintMobile) btnPrintMobile.addEventListener('click', handlePrint);

  window.addEventListener('resize', () => {
    updatePreviewScale();
    positionAllIndicators();
  });
  window.addEventListener('beforeprint', () => {
    fitReportTitle();
    document.title = buildPdfTitle();
  });
  window.addEventListener('afterprint', () => {
    document.title = ORIGINAL_DOC_TITLE;
  });

  if (typeof ResizeObserver !== 'undefined') {
    new ResizeObserver(updatePreviewScale).observe(previewWrapperEl);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      fitReportTitle();
      updatePreviewScale();
      positionAllIndicators();
    });
  }

  /* ================= INITIALIZE ================= */
  renderCustomPaletteSwatches();
  setMobileView('edit');
  renderPresetDropdown('');
  loadStudentInfo();
  loadTitleFont();
  setDocType('Lab Report', false);
  applyTheme(false);
  applyLayoutMode(false);
})();
