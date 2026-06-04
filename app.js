/* ==========================================================================
   AuraFit Calorie Tracker - Core Application Logic
   ========================================================================== */

// --- Default Data Initialization ---
const PRESET_FOODS = [
  { name: "Egg (Large)", calories: 70, protein: 6, carbs: 0.6, fat: 5 },
  { name: "Oatmeal (1 cup cooked)", calories: 150, protein: 6, carbs: 27, fat: 3 },
  { name: "Chicken Breast (100g cooked)", calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { name: "White Rice (1 cup cooked)", calories: 205, protein: 4.2, carbs: 44.5, fat: 0.4 },
  { name: "Whole Milk (1 cup / 240ml)", calories: 150, protein: 8, carbs: 12, fat: 8 },
  { name: "Banana (Medium)", calories: 105, protein: 1.3, carbs: 27, fat: 0.3 },
  { name: "Peanut Butter (1 tbsp)", calories: 95, protein: 4, carbs: 3, fat: 8 },
  { name: "Whey Protein (1 scoop)", calories: 120, protein: 24, carbs: 3, fat: 1.5 },
  { name: "Apple (Medium)", calories: 95, protein: 0.5, carbs: 25, fat: 0.3 },
  { name: "Almonds (1 oz / 28g)", calories: 164, protein: 6, carbs: 6, fat: 14 },
  { name: "Salmon Fillet (100g baked)", calories: 206, protein: 22, carbs: 0, fat: 12 },
  { name: "Greek Yogurt (150g plain)", calories: 90, protein: 15, carbs: 5, fat: 1.8 }
];

const DEFAULT_STATE = {
  goals: {
    calories: 2000,
    protein: 130,
    carbs: 220,
    fat: 65,
    water: 2000
  },
  dailyLogs: {}, // Keyed by YYYY-MM-DD
  presets: [...PRESET_FOODS]
};

// --- Application State ---
let state = { ...DEFAULT_STATE };
let currentDateString = getLocalDateString();
let trendsChart = null;

// --- DOM Cache Elements ---
const DOM = {
  // Navigation
  prevDayBtn: document.getElementById('prev-day-btn'),
  nextDayBtn: document.getElementById('next-day-btn'),
  currentDateText: document.getElementById('current-date-text'),
  datePickerInput: document.getElementById('date-picker-input'),
  openSettingsBtn: document.getElementById('open-settings-btn'),
  
  // Dashboard Rings & Cards
  netCalorieValue: document.getElementById('net-calorie-value'),
  calorieStatusLabel: document.getElementById('calorie-status-label'),
  calorieProgressFill: document.getElementById('calorie-progress-fill'),
  baseGoalDisplay: document.getElementById('base-goal-display'),
  foodIntakeDisplay: document.getElementById('food-intake-display'),
  exerciseBurnDisplay: document.getElementById('exercise-burn-display'),
  
  // Macros
  proteinConsumed: document.getElementById('protein-consumed'),
  proteinTarget: document.getElementById('protein-target'),
  proteinProgress: document.getElementById('protein-progress'),
  carbsConsumed: document.getElementById('carbs-consumed'),
  carbsTarget: document.getElementById('carbs-target'),
  carbsProgress: document.getElementById('carbs-progress'),
  fatConsumed: document.getElementById('fat-consumed'),
  fatTarget: document.getElementById('fat-target'),
  fatProgress: document.getElementById('fat-progress'),
  
  // Water Log
  waterCurrent: document.getElementById('water-current'),
  waterTarget: document.getElementById('water-target'),
  waterCupsContainer: document.getElementById('water-cups-container'),
  addWater250: document.getElementById('add-water-250'),
  addWater500: document.getElementById('add-water-500'),
  resetWater: document.getElementById('reset-water'),
  
  // Presets
  presetSearch: document.getElementById('preset-search'),
  presetsListContainer: document.getElementById('presets-list-container'),
  
  // Meal Containers
  breakfastItemsContainer: document.getElementById('breakfast-items-container'),
  breakfastCalories: document.getElementById('breakfast-calories'),
  lunchItemsContainer: document.getElementById('lunch-items-container'),
  lunchCalories: document.getElementById('lunch-calories'),
  dinnerItemsContainer: document.getElementById('dinner-items-container'),
  dinnerCalories: document.getElementById('dinner-calories'),
  snacksItemsContainer: document.getElementById('snacks-items-container'),
  snacksCalories: document.getElementById('snacks-calories'),
  
  // Exercises
  exerciseItemsContainer: document.getElementById('exercise-items-container'),
  exerciseCaloriesSum: document.getElementById('exercise-calories-sum'),
  addExerciseBtn: document.getElementById('add-exercise-btn'),
  
  // Weight & Analytics
  weightInput: document.getElementById('weight-input'),
  saveWeightBtn: document.getElementById('save-weight-btn'),
  
  // Modals
  foodModal: document.getElementById('food-modal'),
  foodLogForm: document.getElementById('food-log-form'),
  foodModalTitle: document.getElementById('food-modal-title'),
  foodCategorySelect: document.getElementById('food-category-select'),
  foodNameInput: document.getElementById('food-name-input'),
  foodCaloriesInput: document.getElementById('food-calories-input'),
  foodProteinInput: document.getElementById('food-protein-input'),
  foodCarbsInput: document.getElementById('food-carbs-input'),
  foodFatInput: document.getElementById('food-fat-input'),
  foodSavePresetCheckbox: document.getElementById('food-save-preset-checkbox'),
  
  exerciseModal: document.getElementById('exercise-modal'),
  exerciseLogForm: document.getElementById('exercise-log-form'),
  exerciseNameInput: document.getElementById('exercise-name-input'),
  exerciseDurationInput: document.getElementById('exercise-duration-input'),
  exerciseCaloriesInput: document.getElementById('exercise-calories-input'),
  
  settingsModal: document.getElementById('settings-modal'),
  settingsForm: document.getElementById('settings-form'),
  goalCaloriesInput: document.getElementById('goal-calories-input'),
  goalProteinInput: document.getElementById('goal-protein-input'),
  goalCarbsInput: document.getElementById('goal-carbs-input'),
  goalFatInput: document.getElementById('goal-fat-input'),
  goalWaterInput: document.getElementById('goal-water-input')
};

// --- Storage Logic ---
function loadState() {
  const stored = localStorage.getItem('auraFitState');
  if (stored) {
    try {
      state = JSON.parse(stored);
      // Ensure default keys are present in case of upgrades
      if (!state.presets || state.presets.length === 0) state.presets = [...PRESET_FOODS];
      if (!state.goals) state.goals = { ...DEFAULT_STATE.goals };
      if (!state.dailyLogs) state.dailyLogs = {};
    } catch (e) {
      console.error("Error parsing stored state, resetting.", e);
      state = { ...DEFAULT_STATE };
    }
  } else {
    state = { ...DEFAULT_STATE };
    saveState();
  }
}

function saveState() {
  localStorage.setItem('auraFitState', JSON.stringify(state));
}

// --- Date Helpers ---
function getLocalDateString(date = new Date()) {
  const offset = date.getTimezoneOffset();
  const adjustedDate = new Date(date.getTime() - (offset * 60 * 1000));
  return adjustedDate.toISOString().split('T')[0];
}

function parseLocalDate(dateStr) {
  const parts = dateStr.split('-');
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatDisplayDate(dateStr) {
  const today = getLocalDateString();
  
  const targetDate = parseLocalDate(dateStr);
  const todayDate = parseLocalDate(today);
  
  const diffTime = targetDate - todayDate;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays === 0) return "Today";
  if (diffDays === -1) return "Yesterday";
  if (diffDays === 1) return "Tomorrow";
  
  const options = { month: 'short', day: 'numeric', year: 'numeric' };
  return targetDate.toLocaleDateString(undefined, options);
}

// Ensure entry exists for current date
function initDayLog(dateStr) {
  if (!state.dailyLogs[dateStr]) {
    state.dailyLogs[dateStr] = {
      foods: [],
      exercises: [],
      water: 0,
      weight: null
    };
  }
}

// --- Dashboard Render Engine ---
function renderAll() {
  initDayLog(currentDateString);
  
  renderDate();
  renderCalorieOverview();
  renderMacros();
  renderWaterLog();
  renderPresets();
  renderMealLogs();
  renderExerciseLogs();
  renderWeightInput();
  renderAnalyticsChart();
}

function renderDate() {
  DOM.currentDateText.innerText = formatDisplayDate(currentDateString);
  DOM.datePickerInput.value = currentDateString;
}

function renderCalorieOverview() {
  const log = state.dailyLogs[currentDateString];
  const goal = state.goals.calories;
  
  const foodKcal = log.foods.reduce((acc, curr) => acc + Number(curr.calories), 0);
  const exerciseKcal = log.exercises.reduce((acc, curr) => acc + Number(curr.calories), 0);
  
  const netKcal = goal + foodKcal - exerciseKcal;
  const consumed = foodKcal - exerciseKcal;
  const remaining = goal - consumed;
  
  // Animate counter values
  animateNumber(DOM.netCalorieValue, Math.abs(remaining));
  
  if (remaining >= 0) {
    DOM.calorieStatusLabel.innerText = "kcal remaining";
    DOM.calorieStatusLabel.classList.remove('val-negative');
    DOM.netCalorieValue.classList.remove('val-negative');
  } else {
    DOM.calorieStatusLabel.innerText = "kcal over goal";
    DOM.calorieStatusLabel.classList.add('val-negative');
    DOM.netCalorieValue.classList.add('val-negative');
  }
  
  DOM.baseGoalDisplay.innerText = goal.toLocaleString();
  DOM.foodIntakeDisplay.innerText = foodKcal.toLocaleString();
  DOM.exerciseBurnDisplay.innerText = exerciseKcal.toLocaleString();
  
  // Calculate SVG circular fill percentage
  // Circumference = 502
  const progressRatio = foodKcal / (goal + exerciseKcal);
  const percent = Math.min(progressRatio || 0, 1);
  const dashoffset = 502 - (percent * 502);
  
  DOM.calorieProgressFill.style.strokeDashoffset = dashoffset;
  
  if (remaining < 0) {
    DOM.calorieProgressFill.classList.add('exceeded');
  } else {
    DOM.calorieProgressFill.classList.remove('exceeded');
  }
}

function animateNumber(element, target) {
  const duration = 800; // ms
  const start = parseInt(element.innerText.replace(/,/g, '')) || 0;
  const startTime = performance.now();
  
  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    
    // Ease out cubic
    const ease = 1 - Math.pow(1 - progress, 3);
    const currentVal = Math.round(start + (target - start) * ease);
    
    element.innerText = currentVal.toLocaleString();
    
    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }
  requestAnimationFrame(update);
}

function renderMacros() {
  const log = state.dailyLogs[currentDateString];
  const goals = state.goals;
  
  const totals = log.foods.reduce((acc, curr) => {
    acc.p += Number(curr.protein || 0);
    acc.c += Number(curr.carbs || 0);
    acc.f += Number(curr.fat || 0);
    return acc;
  }, { p: 0, c: 0, f: 0 });
  
  // Protein
  DOM.proteinConsumed.innerText = `${Math.round(totals.p)}g`;
  DOM.proteinTarget.innerText = `${goals.protein}g`;
  const pPct = Math.min((totals.p / (goals.protein || 1)) * 100, 100);
  DOM.proteinProgress.style.width = `${pPct}%`;
  
  // Carbs
  DOM.carbsConsumed.innerText = `${Math.round(totals.c)}g`;
  DOM.carbsTarget.innerText = `${goals.carbs}g`;
  const cPct = Math.min((totals.c / (goals.carbs || 1)) * 100, 100);
  DOM.carbsProgress.style.width = `${cPct}%`;
  
  // Fat
  DOM.fatConsumed.innerText = `${Math.round(totals.f)}g`;
  DOM.fatTarget.innerText = `${goals.fat}g`;
  const fPct = Math.min((totals.f / (goals.fat || 1)) * 100, 100);
  DOM.fatProgress.style.width = `${fPct}%`;
}

// --- Water Log Render & Events ---
function renderWaterLog() {
  const log = state.dailyLogs[currentDateString];
  const target = state.goals.water;
  
  DOM.waterCurrent.innerText = log.water;
  DOM.waterTarget.innerText = target;
  
  // Calculate standard 250ml cups
  const cupSize = 250;
  const numCups = Math.max(Math.ceil(target / cupSize), 8);
  const filledCups = Math.floor(log.water / cupSize);
  
  DOM.waterCupsContainer.innerHTML = '';
  
  for (let i = 1; i <= numCups; i++) {
    const cup = document.createElement('button');
    cup.className = 'water-cup';
    cup.setAttribute('aria-label', `Water cup ${i}, 250 milliliters`);
    if (i <= filledCups) {
      cup.className += ' filled';
    }
    
    // Add droplet icon
    cup.innerHTML = `<i data-lucide="droplet" style="width: 14px; height: 14px;"></i>`;
    
    cup.addEventListener('click', () => {
      // Set total water based on clicked cup
      let nextWater = i * cupSize;
      // If we clicked the currently highest filled cup, toggle it off (subtract 250ml)
      if (log.water === nextWater && i === filledCups) {
        nextWater -= cupSize;
      }
      log.water = nextWater;
      saveState();
      renderWaterLog();
      renderCalorieOverview();
    });
    
    DOM.waterCupsContainer.appendChild(cup);
  }
  lucide.createIcons();
}

// --- Search and Presets Panel ---
function renderPresets(query = '') {
  DOM.presetsListContainer.innerHTML = '';
  const filtered = state.presets.filter(food => 
    food.name.toLowerCase().includes(query.toLowerCase())
  );
  
  if (filtered.length === 0) {
    DOM.presetsListContainer.innerHTML = `<p class="empty-state">No matching presets.</p>`;
    return;
  }
  
  filtered.forEach(preset => {
    const el = document.createElement('div');
    el.className = 'preset-item';
    el.innerHTML = `
      <div class="preset-info">
        <h4>${preset.name}</h4>
        <p>P: ${preset.protein}g | C: ${preset.carbs}g | F: ${preset.fat}g</p>
      </div>
      <div class="preset-cal">
        <span>${preset.calories} kcal</span>
        <i data-lucide="plus" style="width: 14px; height: 14px;"></i>
      </div>
    `;
    
    el.addEventListener('click', () => {
      // Open modal with prefilled data
      openModal(DOM.foodModal);
      DOM.foodModalTitle.innerText = "Log Preset Food";
      DOM.foodNameInput.value = preset.name;
      DOM.foodCaloriesInput.value = preset.calories;
      DOM.foodProteinInput.value = preset.protein;
      DOM.foodCarbsInput.value = preset.carbs;
      DOM.foodFatInput.value = preset.fat;
      DOM.foodSavePresetCheckbox.checked = false; // already in presets
    });
    
    DOM.presetsListContainer.appendChild(el);
  });
  
  lucide.createIcons();
}

// --- Meal Logs Render ---
function renderMealLogs() {
  const log = state.dailyLogs[currentDateString];
  
  const meals = {
    Breakfast: { container: DOM.breakfastItemsContainer, calEl: DOM.breakfastCalories, total: 0, items: [] },
    Lunch: { container: DOM.lunchItemsContainer, calEl: DOM.lunchCalories, total: 0, items: [] },
    Dinner: { container: DOM.dinnerItemsContainer, calEl: DOM.dinnerCalories, total: 0, items: [] },
    Snacks: { container: DOM.snacksItemsContainer, calEl: DOM.snacksCalories, total: 0, items: [] }
  };
  
  log.foods.forEach(food => {
    // Graceful mapping for old/custom values
    const cat = food.meal || 'Snacks';
    if (meals[cat]) {
      meals[cat].items.push(food);
      meals[cat].total += Number(food.calories);
    }
  });
  
  Object.keys(meals).forEach(key => {
    const meal = meals[key];
    meal.calEl.innerText = `${meal.total} kcal`;
    
    meal.container.innerHTML = '';
    
    if (meal.items.length === 0) {
      meal.container.innerHTML = `<div class="empty-state">No foods logged for ${key.toLowerCase()}.</div>`;
    } else {
      meal.items.forEach(food => {
        const itemRow = document.createElement('div');
        itemRow.className = 'log-row';
        itemRow.innerHTML = `
          <div class="log-row-details">
            <h4>${food.name}</h4>
            <p>P: ${food.protein || 0}g | C: ${food.carbs || 0}g | F: ${food.fat || 0}g</p>
          </div>
          <div class="log-row-right">
            <span class="log-row-calories">${food.calories} kcal</span>
            <button class="delete-entry-btn" aria-label="Delete food item" data-id="${food.id}">
              <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
            </button>
          </div>
        `;
        
        itemRow.querySelector('.delete-entry-btn').addEventListener('click', (e) => {
          const id = e.currentTarget.getAttribute('data-id');
          log.foods = log.foods.filter(f => f.id !== id);
          saveState();
          renderAll();
        });
        
        meal.container.appendChild(itemRow);
      });
    }
  });
  
  lucide.createIcons();
}

function renderExerciseLogs() {
  const log = state.dailyLogs[currentDateString];
  const burnSum = log.exercises.reduce((acc, curr) => acc + Number(curr.calories), 0);
  
  DOM.exerciseCaloriesSum.innerText = `${burnSum} kcal burned`;
  DOM.exerciseItemsContainer.innerHTML = '';
  
  if (log.exercises.length === 0) {
    DOM.exerciseItemsContainer.innerHTML = `<div class="empty-state">No exercises logged for today.</div>`;
  } else {
    log.exercises.forEach(ex => {
      const itemRow = document.createElement('div');
      itemRow.className = 'log-row';
      itemRow.innerHTML = `
        <div class="log-row-details">
          <h4>${ex.name}</h4>
          <p>${ex.duration || 0} minutes</p>
        </div>
        <div class="log-row-right">
          <span class="log-row-calories val-negative">-${ex.calories} kcal</span>
          <button class="delete-entry-btn" aria-label="Delete exercise log" data-id="${ex.id}">
            <i data-lucide="trash-2" style="width: 14px; height: 14px;"></i>
          </button>
        </div>
      `;
      
      itemRow.querySelector('.delete-entry-btn').addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        log.exercises = log.exercises.filter(x => x.id !== id);
        saveState();
        renderAll();
      });
      
      DOM.exerciseItemsContainer.appendChild(itemRow);
    });
  }
  lucide.createIcons();
}

function renderWeightInput() {
  const log = state.dailyLogs[currentDateString];
  DOM.weightInput.value = log.weight !== null ? log.weight : '';
}

// --- Chart.js Progress Chart ---
function renderAnalyticsChart() {
  const ctx = document.getElementById('trends-chart').getContext('2d');
  
  // Calculate labels for the last 7 calendar days up to currentDateString
  const datesList = [];
  const chartDate = parseLocalDate(currentDateString);
  
  for (let i = 6; i >= 0; i--) {
    const d = new Date(chartDate);
    d.setDate(chartDate.getDate() - i);
    datesList.push(getLocalDateString(d));
  }
  
  const labels = datesList.map(dStr => formatDisplayDate(dStr));
  
  // Fetch values from logs
  const caloriesConsumedData = [];
  const weightData = [];
  
  datesList.forEach(dStr => {
    const day = state.dailyLogs[dStr];
    if (day) {
      const foodKcal = day.foods.reduce((acc, curr) => acc + Number(curr.calories), 0);
      caloriesConsumedData.push(foodKcal);
      weightData.push(day.weight); // can be null
    } else {
      caloriesConsumedData.push(0);
      weightData.push(null);
    }
  });
  
  // Handle instance cleanup
  if (trendsChart) {
    trendsChart.destroy();
  }
  
  trendsChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Calories Consumed (kcal)',
          data: caloriesConsumedData,
          backgroundColor: 'rgba(99, 102, 241, 0.4)',
          borderColor: 'rgba(99, 102, 241, 0.9)',
          borderWidth: 1.5,
          borderRadius: 4,
          yAxisID: 'yCalories',
          order: 2
        },
        {
          label: 'Weight (kg)',
          data: weightData,
          type: 'line',
          borderColor: 'rgba(16, 185, 129, 0.8)',
          backgroundColor: 'rgba(16, 185, 129, 0.1)',
          pointBackgroundColor: 'rgba(16, 185, 129, 1)',
          pointRadius: 4,
          borderWidth: 2.5,
          tension: 0.35,
          spanGaps: true,
          yAxisID: 'yWeight',
          order: 1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: '#94a3b8',
            font: { family: 'Outfit', size: 12 }
          }
        },
        tooltip: {
          mode: 'index',
          intersect: false
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(255, 255, 255, 0.03)' },
          ticks: { color: '#94a3b8', font: { family: 'Outfit' } }
        },
        yCalories: {
          type: 'linear',
          position: 'left',
          grid: { color: 'rgba(255, 255, 255, 0.03)' },
          ticks: { color: '#94a3b8', font: { family: 'Outfit' } },
          title: { display: true, text: 'Calories (kcal)', color: '#94a3b8', font: { family: 'Outfit' } }
        },
        yWeight: {
          type: 'linear',
          position: 'right',
          grid: { drawOnChartArea: false }, // avoid double grid overlap
          ticks: { color: '#94a3b8', font: { family: 'Outfit' } },
          title: { display: true, text: 'Weight (kg)', color: '#94a3b8', font: { family: 'Outfit' } },
          suggestedMin: 50,
          suggestedMax: 100
        }
      }
    }
  });
}

// --- Modal Utilities ---
function openModal(modalEl) {
  modalEl.classList.add('active');
  document.body.style.overflow = 'hidden'; // Lock back scrolling
}

function closeModal(modalEl) {
  modalEl.classList.remove('active');
  document.body.style.overflow = '';
}

// --- Event Handlers & Submissions ---
function registerEventListeners() {
  
  // Date system
  DOM.prevDayBtn.addEventListener('click', () => {
    const d = parseLocalDate(currentDateString);
    d.setDate(d.getDate() - 1);
    currentDateString = getLocalDateString(d);
    renderAll();
  });
  
  DOM.nextDayBtn.addEventListener('click', () => {
    const d = parseLocalDate(currentDateString);
    d.setDate(d.getDate() + 1);
    currentDateString = getLocalDateString(d);
    renderAll();
  });
  
  DOM.datePickerInput.addEventListener('change', (e) => {
    if (e.target.value) {
      currentDateString = e.target.value;
      renderAll();
    }
  });
  
  // Water buttons
  DOM.addWater250.addEventListener('click', () => {
    const log = state.dailyLogs[currentDateString];
    log.water += 250;
    saveState();
    renderWaterLog();
    renderCalorieOverview();
  });

  DOM.addWater500.addEventListener('click', () => {
    const log = state.dailyLogs[currentDateString];
    log.water += 500;
    saveState();
    renderWaterLog();
    renderCalorieOverview();
  });

  DOM.resetWater.addEventListener('click', () => {
    const log = state.dailyLogs[currentDateString];
    log.water = 0;
    saveState();
    renderWaterLog();
    renderCalorieOverview();
  });
  
  // Presets Search
  DOM.presetSearch.addEventListener('input', (e) => {
    renderPresets(e.target.value);
  });
  
  // Weight Log
  DOM.saveWeightBtn.addEventListener('click', () => {
    const val = parseFloat(DOM.weightInput.value);
    const log = state.dailyLogs[currentDateString];
    log.weight = !isNaN(val) ? val : null;
    saveState();
    renderAnalyticsChart();
  });
  
  // Modal toggle bindings
  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const mId = e.currentTarget.getAttribute('data-close-modal');
      closeModal(document.getElementById(mId));
    });
  });
  
  // Add meal button routing
  document.querySelectorAll('.add-meal-item-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const category = e.currentTarget.getAttribute('data-meal-category');
      openModal(DOM.foodModal);
      DOM.foodModalTitle.innerText = `Log Food for ${category}`;
      DOM.foodCategorySelect.value = category;
      
      // Reset inputs
      DOM.foodNameInput.value = '';
      DOM.foodCaloriesInput.value = '';
      DOM.foodProteinInput.value = '';
      DOM.foodCarbsInput.value = '';
      DOM.foodFatInput.value = '';
      DOM.foodSavePresetCheckbox.checked = true;
    });
  });
  
  // Add Exercise Modal routing
  DOM.addExerciseBtn.addEventListener('click', () => {
    openModal(DOM.exerciseModal);
    DOM.exerciseNameInput.value = '';
    DOM.exerciseDurationInput.value = '';
    DOM.exerciseCaloriesInput.value = '';
  });
  
  // Settings Modal routing
  DOM.openSettingsBtn.addEventListener('click', () => {
    openModal(DOM.settingsModal);
    DOM.goalCaloriesInput.value = state.goals.calories;
    DOM.goalProteinInput.value = state.goals.protein;
    DOM.goalCarbsInput.value = state.goals.carbs;
    DOM.goalFatInput.value = state.goals.fat;
    DOM.goalWaterInput.value = state.goals.water;
  });
  
  // Form submissions
  DOM.foodLogForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const foodItem = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: DOM.foodNameInput.value,
      calories: Number(DOM.foodCaloriesInput.value),
      protein: Number(DOM.foodProteinInput.value) || 0,
      carbs: Number(DOM.foodCarbsInput.value) || 0,
      fat: Number(DOM.foodFatInput.value) || 0,
      meal: DOM.foodCategorySelect.value
    };
    
    // Append to daily log
    const log = state.dailyLogs[currentDateString];
    log.foods.push(foodItem);
    
    // Preset preservation
    if (DOM.foodSavePresetCheckbox.checked) {
      const exists = state.presets.some(p => p.name.toLowerCase() === foodItem.name.toLowerCase());
      if (!exists) {
        state.presets.push({
          name: foodItem.name,
          calories: foodItem.calories,
          protein: foodItem.protein,
          carbs: foodItem.carbs,
          fat: foodItem.fat
        });
      }
    }
    
    saveState();
    closeModal(DOM.foodModal);
    renderAll();
  });
  
  DOM.exerciseLogForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const exerciseItem = {
      id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
      name: DOM.exerciseNameInput.value,
      duration: Number(DOM.exerciseDurationInput.value) || 0,
      calories: Number(DOM.exerciseCaloriesInput.value)
    };
    
    const log = state.dailyLogs[currentDateString];
    log.exercises.push(exerciseItem);
    
    saveState();
    closeModal(DOM.exerciseModal);
    renderAll();
  });
  
  DOM.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    
    state.goals = {
      calories: Number(DOM.goalCaloriesInput.value),
      protein: Number(DOM.goalProteinInput.value) || 0,
      carbs: Number(DOM.goalCarbsInput.value) || 0,
      fat: Number(DOM.goalFatInput.value) || 0,
      water: Number(DOM.goalWaterInput.value)
    };
    
    saveState();
    closeModal(DOM.settingsModal);
    renderAll();
  });

  // Modal dismiss on backdrop click
  window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
      closeModal(e.target);
    }
  });
}

// --- Application Entry Point ---
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  registerEventListeners();
  renderAll();
  lucide.createIcons();
});
