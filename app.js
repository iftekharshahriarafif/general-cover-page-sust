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
    layout: 'sust_cover_layout_mode_v1'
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
  const btnPrint = document.getElementById('btn-print');
  const printWarningBadge = document.getElementById('print-warning-badge');
  const blankTemplateHint = document.getElementById('blank-template-hint');

  const btnGreekToggle = document.getElementById('btn-greek-toggle');
  const greekPopover = document.getElementById('greek-popover');
  const btnGreekCase = document.getElementById('btn-greek-case');
  const greekGrid = document.getElementById('greek-grid');
  const btnSymbolsToggle = document.getElementById('btn-symbols-toggle');
  const symbolsPopover = document.getElementById('symbols-popover');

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
    if (isBlank && printWarningBadge) {
      printWarningBadge.hidden = true;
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
    const availableWidth = previewWrapperEl.clientWidth - 4;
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
        li.setAttribute('aria-selected', String(opt.value === select.value));

        const labelSpan = document.createElement('span');
        labelSpan.textContent = opt.textContent;
        if (select === titleFontSelect && opt.value) {
          labelSpan.style.fontFamily = opt.value;
        }
        const checkSpan = document.createElement('span');
        checkSpan.className = 'custom-select-check';
        checkSpan.textContent = '\u2713';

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
  document.addEventListener('click', () => closeAllCustomSelects());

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

  /* ================= UNIFIED MODE & DYNAMIC ACCENTCOLOR ================= */
  const systemDarkQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const themeState = readStorage(STORAGE_KEYS.theme, { mode: 'system' });

  if (!['system', 'light', 'dark'].includes(themeState.mode)) {
    themeState.mode = 'system';
  }

  function resolveAccentColor() {
    if (typeof CSS === 'undefined' || !CSS.supports('color', 'AccentColor')) {
      return FALLBACK_ACCENT;
    }

    const probe = document.createElement('span');
    probe.style.color = 'AccentColor';
    probe.style.display = 'none';
    document.body.appendChild(probe);
    const computed = getComputedStyle(probe).color;
    probe.remove();

    const match = computed.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!match) return FALLBACK_ACCENT;

    const r = Number(match[1]);
    const g = Number(match[2]);
    const b = Number(match[3]);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const chroma = (max - min) / 255;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

    // Fall back to SUST Navy if system AccentColor is overly gray or washed out
    if (chroma < 0.14 || lum > 0.88 || lum < 0.08) {
      return FALLBACK_ACCENT;
    }
    return 'AccentColor';
  }

  function applyTheme(animate = true) {
    const root = document.documentElement;
    if (!animate) {
      root.classList.add('theme-switching');
    }

    root.setAttribute('data-theme', themeState.mode);
    root.style.setProperty('--accent', resolveAccentColor());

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

  btnResetForm.addEventListener('click', () => {
    triggerHaptic('toggle');
    if (!confirm('Reset all cover page fields to their default values?')) return;
    triggerHaptic('confirm');
    Object.entries(FORM_DEFAULTS).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.value = value;
    });
    if (prof2Toggle) prof2Toggle.checked = true;
    presetSelect.value = '';
    syncCustomSelect(presetSelect);
    applyTitleFont(DEFAULT_TITLE_FONT, true);
    btnDeletePreset.hidden = true;
    printWarningBadge.hidden = true;
    layoutMode = 'filled';
    setDocType('Lab Report', false);
    applyLayoutMode(true);
  });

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

  function checkBlankKeyFields() {
    if (layoutMode === 'blank') {
      printWarningBadge.hidden = true;
      return false;
    }

    const missing = KEY_PRINT_FIELDS.filter(({ id }) => {
      const el = document.getElementById(id);
      return !el || !el.value.trim();
    }).map((f) => f.label);

    if (missing.length > 0) {
      printWarningBadge.textContent = `Heads up \u2014 blank fields: ${missing.join(', ')}`;
      printWarningBadge.hidden = false;
      clearTimeout(warningHideTimer);
      warningHideTimer = setTimeout(() => {
        printWarningBadge.hidden = true;
      }, 6000);
      return true;
    }

    printWarningBadge.hidden = true;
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

  systemDarkQuery.addEventListener('change', () => {
    if (themeState.mode === 'system') applyTheme(false);
  });

  btnPrint.addEventListener('click', () => {
    const hasMissing = checkBlankKeyFields();
    triggerHaptic(hasMissing ? 'warn' : 'action');
    document.title = buildPdfTitle();
    window.print();
  });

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
  setMobileView('edit');
  renderPresetDropdown('');
  loadStudentInfo();
  loadTitleFont();
  setDocType('Lab Report', false);
  applyTheme(false);
  applyLayoutMode(false);
})();
```[cite: 1]
