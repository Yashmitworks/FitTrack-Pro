/* js/app.js — FitTrack Pro (overview centered, remove gradients, theme toggle, improved spacing + animations) */
(() => {
  'use strict';

  const DEFAULTS = {
    stepsGoal: 10000,
    calsGoal: 700,
    waterGoal: 3000,
    stats: { steps: 4200, calories: 320, water: 1200, activeMinutes: 38 },
    activities: [
      // initial sample items — includes "Morning Walk" for Recent section
      { id: 1, name: 'Morning Walk', duration: 25, calories: 120, timeOfDay: 'morning', ts: Date.now() - 1000 * 60 * 60 * 5 },
      { id: 2, name: 'Lunchtime Cycle', duration: 40, calories: 360, timeOfDay: 'afternoon', ts: Date.now() - 1000 * 60 * 60 * 26 },
      { id: 3, name: 'Evening Yoga', duration: 45, calories: 180, timeOfDay: 'evening', ts: Date.now() - 1000 * 60 * 60 * 14 }
    ],
    meals: {
      breakfast: [{ name: 'Oats', cal: 240 }, { name: 'Banana', cal: 100 }],
      lunch: [{ name: 'Grilled Chicken', cal: 480 }, { name: 'Salad', cal: 120 }],
      dinner: [{ name: 'Salmon', cal: 420 }, { name: 'Quinoa', cal: 210 }]
    },
    user: { name: 'User' }
  };

  const STORAGE_KEY = 'fittrack_state_v2';
  const THEME_KEY = 'fittrack_theme_v2';

  // helpers
  const $ = sel => document.querySelector(sel);
  const $$ = sel => Array.from(document.querySelectorAll(sel));
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(DEFAULTS));
    } catch {
      return JSON.parse(JSON.stringify(DEFAULTS));
    }
  }
  function saveState() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  // theme persistence
  function loadTheme() {
    const t = localStorage.getItem(THEME_KEY) || 'dark';
    applyTheme(t);
    return t;
  }
  function applyTheme(name) {
    if (name === 'light') {
      document.body.classList.remove('theme-dark');
      document.body.classList.add('theme-light');
      $('#themeToggle').textContent = 'Dark';
    } else {
      document.body.classList.remove('theme-light');
      document.body.classList.add('theme-dark');
      $('#themeToggle').textContent = 'Light';
    }
    localStorage.setItem(THEME_KEY, name);
  }

  function deepCopy(v) { return JSON.parse(JSON.stringify(v)); }

  let state = loadState();
  loadTheme();

  // UI animation helpers
  function pulseElement(el, ms = 900) {
    if (!el) return;
    el.classList.add('pulse');
    setTimeout(() => el.classList.remove('pulse'), ms);
  }
  function animateCards(parent = document) {
    const cards = parent.querySelectorAll('.card');
    cards.forEach((c, i) => setTimeout(() => c.classList.add('animate-in'), i * 30));
    setTimeout(() => cards.forEach(c => c.classList.remove('animate-in')), 700);
  }

  // clock
  (function startClock() {
    const el = $('#clock'); if (!el) return;
    function tick() { el.textContent = new Date().toLocaleTimeString(); }
    tick(); setInterval(tick, 1000);
  })();

  // personalization
  function refreshName() {
    const display = $('#displayName');
    const avatar = $('#avatar');
    if (display) display.textContent = state.user?.name || 'User';
    if (avatar) avatar.textContent = (state.user?.name || 'User').slice(0, 1).toUpperCase();
  }
  const editBtn = $('#editNameBtn');
  const editInput = $('#editName');
  if (editBtn && editInput) {
    editBtn.addEventListener('click', () => {
      editInput.value = state.user?.name || '';
      editInput.classList.toggle('hidden');
      if (!editInput.classList.contains('hidden')) editInput.focus();
    });
    editInput.addEventListener('blur', () => {
      const v = editInput.value.trim();
      if (v) state.user.name = v;
      editInput.classList.add('hidden');
      saveState();
      refreshName();
      pulseElement($('#avatar'));
    });
    editInput.addEventListener('keydown', e => { if (e.key === 'Enter') editInput.blur(); });
  }
  refreshName();

  // theme toggle button
  $('#themeToggle')?.addEventListener('click', () => {
    const current = document.body.classList.contains('theme-light') ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    applyTheme(next);
    // gentle page recolor animation
    document.documentElement.style.transition = 'background .28s, color .28s';
    setTimeout(() => document.documentElement.style.transition = '', 300);
  });

  // navigation
  $$('[data-target]').forEach(btn => {
    btn.addEventListener('click', () => {
      $$('[data-target]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const t = btn.dataset.target;
      if (!t) return;
      $$('.panel').forEach(p => p.classList.remove('active'));
      const panel = document.getElementById(t);
      if (panel) {
        panel.classList.add('active');
        animateCards(panel);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // overlay modal
  const overlay = $('#overlay'), modalTitle = $('#modalTitle'), modalMessage = $('#modalMessage'), modalOk = $('#modalOk');
  function showModal(title, message, autoCloseMs = 0) {
    if (!overlay) return;
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    overlay.classList.add('show');
    overlay.setAttribute('aria-hidden', 'false');
    if (autoCloseMs > 0) setTimeout(() => { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); }, autoCloseMs);
  }
  if (modalOk) modalOk.addEventListener('click', () => { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); });

  // svg meter helper
  function setSvgMeter(fillElem, value, max) {
    if (!fillElem) return;
    const r = 44;
    const circumference = 2 * Math.PI * r;
    const pct = Math.max(0, Math.min(100, (value / (max || 1)) * 100));
    const offset = circumference * (1 - pct / 100);
    fillElem.style.strokeDasharray = `${circumference} ${circumference}`;
    fillElem.style.transition = 'stroke-dashoffset 900ms cubic-bezier(.16,.9,.28,1)';
    fillElem.style.strokeDashoffset = offset;
  }

  // renderers
  function renderSidebarStats() {
    $('#statSteps').textContent = state.stats.steps;
    $('#statCals').textContent = `${state.stats.calories} kcal`;
    $('#statWater').textContent = `${state.stats.water} ml`;
    $('#statActive').textContent = `${state.stats.activeMinutes} min`;
    $('#stepsGoalText').textContent = state.stepsGoal || DEFAULTS.stepsGoal;
    $('#calsGoalText').textContent = `${state.calsGoal || DEFAULTS.calsGoal} kcal`;
    $('#waterGoalText').textContent = `${state.waterGoal || DEFAULTS.waterGoal} ml`;
    pulseElement($('#statSteps'));
  }

  function renderOverview() {
    $('#meterStepsVal').textContent = state.stats.steps;
    $('#meterCalsVal').textContent = state.stats.calories;
    $('#meterWaterVal').textContent = state.stats.water;

    $('#stepsText').textContent = state.stats.steps;
    $('#calsText').textContent = `${state.stats.calories} kcal`;
    $('#waterText').textContent = `${state.stats.water} ml`;

    // bars (widths)
    const stepsPct = (state.stats.steps / (state.stepsGoal || DEFAULTS.stepsGoal)) * 100;
    $('#stepsBar').style.width = `${Math.min(100, stepsPct)}%`;
    const calsPct = (state.stats.calories / (state.calsGoal || DEFAULTS.calsGoal)) * 100;
    $('#calsBar').style.width = `${Math.min(100, calsPct)}%`;
    const waterPct = (state.stats.water / (state.waterGoal || DEFAULTS.waterGoal)) * 100;
    $('#waterBar').style.width = `${Math.min(100, waterPct)}%`;

    setSvgMeter(document.getElementById('meterFillSteps'), state.stats.steps, state.stepsGoal || DEFAULTS.stepsGoal);
    setSvgMeter(document.getElementById('meterFillCals'), state.stats.calories, state.calsGoal || DEFAULTS.calsGoal);
    setSvgMeter(document.getElementById('meterFillWater'), state.stats.water, state.waterGoal || DEFAULTS.waterGoal);

    $('#foodCals').textContent = totalFood();
    $('#burnCals').textContent = state.stats.calories;

    pulseElement(document.getElementById('svgSteps'));
    pulseElement(document.getElementById('svgCals'));
    pulseElement(document.getElementById('svgWater'));
  }

  function renderRecentActivities() {
    const wrap = $('#recentActivities'); wrap.innerHTML = '';
    const items = state.activities.slice().sort((a, b) => b.ts - a.ts).slice(0, 6);
    if (!items.length) { wrap.innerHTML = '<div class="muted">No recent activities</div>'; return; }
    items.forEach(act => {
      const d = new Date(act.ts);
      const div = document.createElement('div');
      div.className = 'activity-item';
      div.innerHTML = `<div style="max-width:70%"><strong>${escapeHtml(act.name)}</strong><div class="muted">${d.toLocaleString()}</div><div class="muted" style="margin-top:6px">${act.duration} min · ${act.timeOfDay}</div></div><div style="font-weight:800">${act.calories} kcal</div>`;
      wrap.appendChild(div);
    });
  }

  function renderActivityList(filter = 'all') {
    const wrap = $('#activityList'); wrap.innerHTML = '';
    const list = state.activities.slice().sort((a, b) => b.ts - a.ts);
    if (!list.length) { wrap.innerHTML = '<div class="muted">No activities recorded.</div>'; return; }
    list.forEach(act => {
      if (filter !== 'all' && act.timeOfDay !== filter) return;
      const div = document.createElement('div');
      div.className = 'activity-item';
      div.innerHTML = `<div style="max-width:70%"><strong>${escapeHtml(act.name)}</strong><div class="muted" style="margin-top:6px">${act.duration} min · ${act.timeOfDay} · ${new Date(act.ts).toLocaleString()}</div></div>
        <div style="display:flex;flex-direction:column;align-items:flex-end;gap:8px">
          <div style="font-weight:800">${act.calories} kcal</div>
          <div style="display:flex;gap:8px">
            <button class="btn btn-ghost dup" data-id="${act.id}">Duplicate</button>
            <button class="btn btn-ghost rem" data-id="${act.id}">Remove</button>
          </div>
        </div>`;
      wrap.appendChild(div);
    });

    // attach handlers
    wrap.querySelectorAll('.rem').forEach(btn => btn.addEventListener('click', e => {
      const id = Number(e.currentTarget.dataset.id);
      state.activities = state.activities.filter(a => a.id !== id);
      recalcFromActivities(); saveState(); renderAll();
      showModal('Removed', 'Activity removed', 700);
    }));
    wrap.querySelectorAll('.dup').forEach(btn => btn.addEventListener('click', e => {
      const id = Number(e.currentTarget.dataset.id);
      const src = state.activities.find(a => a.id === id); if (!src) return;
      const dup = { ...src, id: Date.now(), ts: Date.now() };
      state.activities.push(dup);
      state.stats.calories += dup.calories; state.stats.activeMinutes += dup.duration; state.stats.steps += Math.round(dup.duration * 4.5);
      saveState(); renderAll(); showModal('Duplicated', 'Activity duplicated', 700);
    }));
  }

  function renderMeals() {
    ['breakfast', 'lunch', 'dinner'].forEach(key => {
      const listEl = document.getElementById(`${key}List`); listEl.innerHTML = '';
      (state.meals[key] || []).forEach((it, idx) => {
        const row = document.createElement('div'); row.className = 'meal-item';
        row.innerHTML = `<div style="max-width:70%"><strong>${escapeHtml(it.name)}</strong><div class="muted" style="margin-top:6px">${it.cal} kcal</div></div><div><button class="btn btn-ghost rm-meal" data-key="${key}" data-idx="${idx}">Remove</button></div>`;
        listEl.appendChild(row);
      });
      listEl.querySelectorAll('.rm-meal').forEach(b => b.addEventListener('click', e => {
        const key = e.currentTarget.dataset.key; const idx = Number(e.currentTarget.dataset.idx);
        state.meals[key].splice(idx, 1); saveState(); renderAll(); showModal('Removed', 'Meal removed', 650);
      }));
    });
    $('#totalFoodCals').textContent = totalFood();
  }

  // insights helpers & render
  function weeklyData() {
    const now = new Date();
    const counts = new Array(7).fill(0);
    const cals = new Array(7).fill(0);
    state.activities.forEach(a => {
      const daysAgo = Math.floor((now - new Date(a.ts)) / (1000 * 60 * 60 * 24));
      if (daysAgo >= 0 && daysAgo < 7) {
        const idx = 6 - daysAgo;
        counts[idx] += 1;
        cals[idx] += a.calories;
      }
    });
    const labels = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      labels.push(d.toLocaleDateString(undefined, { weekday: 'short' }));
    }
    return { counts, cals, labels };
  }

  function movingAverage(arr, window = 3) {
    const res = [];
    for (let i = 0; i < arr.length; i++) {
      const start = Math.max(0, i - window + 1);
      const slice = arr.slice(start, i + 1);
      const sum = slice.reduce((a, b) => a + b, 0);
      res.push(Number((sum / slice.length).toFixed(2)));
    }
    return res;
  }

  function computeStreak(counts) {
    let streak = 0;
    for (let i = counts.length - 1; i >= 0; i--) {
      if (counts[i] > 0) streak++;
      else break;
    }
    return streak;
  }

  function getTopActivityThisWeek() {
    const cutoff = Date.now() - 1000 * 60 * 60 * 24 * 7;
    const map = new Map();
    state.activities.forEach(a => {
      if (a.ts >= cutoff) map.set(a.name, (map.get(a.name) || 0) + a.calories);
    });
    let top = null;
    for (const [name, cal] of map.entries()) {
      if (!top || cal > top.cal) top = { name, cal };
    }
    return top;
  }

  function recommendGoalAdjustment() {
    const { cals } = weeklyData();
    const weeklyTotal = cals.reduce((a, b) => a + b, 0);
    const avgDaily = weeklyTotal / 7;
    const diff = (avgDaily - (state.calsGoal || DEFAULTS.calsGoal));
    const pct = (diff / (state.calsGoal || DEFAULTS.calsGoal)) * 100;
    if (pct < -15) return `You're burning about ${Math.round(Math.abs(pct))}% less than your daily calories goal. Consider increasing activity or adjusting goal down ~10%.`;
    if (pct > 15) return `You're burning about ${Math.round(pct)}% more than your goal — great work. You might increase your goal by ~10% for a new challenge.`;
    return `You're close to your calories goal on average. Keep the consistency!`;
  }

  function renderInsights() {
    const { counts, cals, labels } = weeklyData();
    paintBars('#weeklyActivityBars', counts, labels, 'col', 'weeklyActivityLabels');
    paintBars('#weeklyCalsBars', cals, labels, 'col', 'weeklyCalsLabels');

    const weeklyTotalActivities = counts.reduce((a, b) => a + b, 0);
    const weeklyTotalCalories = cals.reduce((a, b) => a + b, 0);
    const avgDailyCals = Number((weeklyTotalCalories / 7).toFixed(1));
    const mavg = movingAverage(cals, 3);
    const streak = computeStreak(counts);
    const top = getTopActivityThisWeek();
    const progressPct = Number(((state.stats.calories / (state.calsGoal || DEFAULTS.calsGoal)) * 100).toFixed(1));

    const su = $('#insightSummary'); su.innerHTML = '';
    const items = [
      `Total activities this week: <strong>${weeklyTotalActivities}</strong>`,
      `Total calories burned this week: <strong>${weeklyTotalCalories} kcal</strong>`,
      `Average daily calories (7d): <strong>${avgDailyCals} kcal</strong>`,
      `Recent 3-day moving avg (cal/day): <strong>${mavg.slice(-1)[0] || 0}</strong>`,
      `Current activity streak: <strong>${streak} day(s)</strong>`,
      `Top activity this week: <strong>${top ? `${escapeHtml(top.name)} (${top.cal} kcal)` : '—'}</strong>`
    ];
    items.forEach(t => { const li = document.createElement('li'); li.innerHTML = t; su.appendChild(li); });

    const adv = $('#insightAdvanced'); adv.innerHTML = '';
    const advItems = [
      `Goal progress (active cals): <strong>${progressPct}%</strong> of daily goal`,
      `Recommendation: ${escapeHtml(recommendGoalAdjustment())}`,
      `Tip: Maintain a streak of 3+ days to build a habit.`,
    ];
    advItems.forEach(t => { const li = document.createElement('li'); li.innerHTML = t; adv.appendChild(li); });

    pulseElement($('#insightSummary'));
  }

  function paintBars(containerSel, data, labels, colClass, labelsContainerId) {
    const container = document.querySelector(containerSel);
    if (!container) return;
    container.innerHTML = '';
    const max = Math.max(...data, 1);
    data.forEach((v, i) => {
      const wrap = document.createElement('div'); wrap.className = 'bar';
      const valLabel = document.createElement('div'); valLabel.textContent = v; valLabel.style.fontSize = '12px'; valLabel.style.marginBottom = '6px';
      const col = document.createElement('div'); col.className = 'col'; col.style.height = '0';
      const lbl = document.createElement('small'); lbl.textContent = labels[i];
      const tip = document.createElement('div'); tip.className = 'bar-tooltip'; tip.textContent = `${labels[i]} — ${v}`;
      wrap.appendChild(tip); wrap.appendChild(valLabel); wrap.appendChild(col); wrap.appendChild(lbl);
      container.appendChild(wrap);

      requestAnimationFrame(() => { col.style.height = Math.round((v / max) * 100) + '%'; });

      wrap.addEventListener('mouseenter', () => { tip.style.opacity = '1'; wrap.style.transform = 'translateY(-8px)'; });
      wrap.addEventListener('mouseleave', () => { tip.style.opacity = '0'; wrap.style.transform = ''; });
    });

    const lblRow = document.getElementById(labelsContainerId);
    if (lblRow) {
      lblRow.innerHTML = '';
      labels.forEach(l => { const d = document.createElement('div'); d.textContent = l; lblRow.appendChild(d); });
    }
  }

  // stats helpers
  function totalFood() {
    return ['breakfast', 'lunch', 'dinner'].reduce((s, k) => s + (state.meals[k] || []).reduce((a, b) => a + (b.cal || 0), 0), 0);
  }

  function recalcFromActivities() {
    const base = deepCopy(DEFAULTS.stats);
    const sums = state.activities.reduce((acc, a) => {
      acc.cal += a.calories; acc.min += a.duration; acc.steps += Math.round(a.duration * 4.5);
      return acc;
    }, { cal: 0, min: 0, steps: 0 });
    state.stats.calories = base.calories + sums.cal;
    state.stats.activeMinutes = base.activeMinutes + sums.min;
    state.stats.steps = base.steps + sums.steps;
  }

  // event handlers
  $('#addActivityForm')?.addEventListener('submit', e => {
    e.preventDefault();
    const name = $('#actName').value.trim();
    const duration = Number($('#actDuration').value);
    const calories = Number($('#actCals').value);
    const timeOfDay = $('#actTimeOfDay').value;
    const errs = [];
    if (!name) errs.push('Activity name required');
    if (!Number.isFinite(duration) || duration <= 0) errs.push('Duration must be > 0');
    if (!Number.isFinite(calories) || calories <= 0) errs.push('Calories must be > 0');
    if (errs.length) { showModal('Validation', errs.join('; ')); return; }

    const newAct = { id: Date.now(), name, duration, calories, timeOfDay, ts: Date.now() };
    state.activities.push(newAct);
    state.stats.calories += calories; state.stats.activeMinutes += Math.round(duration); state.stats.steps += Math.round(duration * 4.5);
    saveState(); renderAll(); showModal('Added', 'Activity added successfully', 800);
    $('#addActivityForm').reset();
  });

  $('#clearActForm')?.addEventListener('click', () => $('#addActivityForm')?.reset());

  $$('.pill').forEach(p => p.addEventListener('click', () => {
    $$('.pill').forEach(x => x.classList.remove('active'));
    p.classList.add('active');
    renderActivityList(p.dataset.filter);
  }));

  function attachMeal(buttonId, key, nameId, calId) {
    const btn = document.getElementById(buttonId);
    if (!btn) return;
    btn.addEventListener('click', () => {
      const n = document.getElementById(nameId).value.trim();
      const c = Number(document.getElementById(calId).value);
      if (!n || !Number.isFinite(c) || c <= 0) { showModal('Validation', 'Provide item name and positive kcal'); return; }
      state.meals[key].push({ name: n, cal: c });
      saveState();
      document.getElementById(nameId).value = '';
      document.getElementById(calId).value = '';
      renderAll();
      showModal('Added', 'Meal added', 700);
    });
  }
  attachMeal('addBreakfastBtn', 'breakfast', 'breakfastAddName', 'breakfastAddCals');
  attachMeal('addLunchBtn', 'lunch', 'lunchAddName', 'lunchAddCals');
  attachMeal('addDinnerBtn', 'dinner', 'dinnerAddName', 'dinnerAddCals');

  $('#downloadSummary')?.addEventListener('click', () => {
    const sum = { generatedAt: new Date().toISOString(), user: state.user, stats: state.stats, totalFood: totalFood(), activities: state.activities, meals: state.meals, insights: weeklyData() };
    const blob = new Blob([JSON.stringify(sum, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `fittrack-summary-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
    showModal('Downloaded', 'Summary JSON downloaded', 700);
  });

  $('#resetDashboard')?.addEventListener('click', () => {
    showConfirmation('Reset Dashboard', 'This will clear saved data (localStorage). Continue?', () => {
      localStorage.removeItem(STORAGE_KEY);
      state = loadState();
      saveState();
      renderAll();
      showModal('Reset', 'Dashboard reset to defaults', 900);
    });
  });

  function showConfirmation(title, message, onConfirm) {
    modalTitle.textContent = title; modalMessage.textContent = message; overlay.classList.add('show'); overlay.setAttribute('aria-hidden', 'false');
    const once = () => { overlay.classList.remove('show'); overlay.setAttribute('aria-hidden', 'true'); modalOk.removeEventListener('click', once); if (typeof onConfirm === 'function') onConfirm(); };
    modalOk.addEventListener('click', once);
  }

  // full render
  function renderAll() {
    animateCards();
    renderSidebarStats();
    renderOverview();
    renderRecentActivities();
    renderActivityList($$('.pill.active')?.[0]?.dataset?.filter || 'all');
    renderMeals();
    renderInsights();
    refreshName();
  }

  // initial render
  renderAll();

  // expose for debugging
  window.FitTrack = { state, saveState, renderAll, weeklyData };

})();
