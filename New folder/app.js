// Light Pool Calendar Simulator - Logic & State Management

// Official Gazetted Central Government Holidays of India (2026)
const GOVERNMENT_HOLIDAYS_2026 = {
  "2026-01-26": "Republic Day",
  "2026-03-04": "Holi",
  "2026-03-21": "Id-ul-Fitr",
  "2026-03-26": "Ram Navami",
  "2026-03-31": "Mahavir Jayanti",
  "2026-04-03": "Good Friday",
  "2026-05-01": "Buddha Purnima",
  "2026-05-27": "Id-ul-Zuha (Bakrid)",
  "2026-06-26": "Muharram",
  "2026-08-15": "Independence Day",
  "2026-08-26": "Id-e-Milad",
  "2026-09-04": "Janmashtami",
  "2026-10-02": "Mahatma Gandhi's Birthday",
  "2026-10-20": "Dussehra",
  "2026-11-08": "Diwali (Deepavali)",
  "2026-11-24": "Guru Nanak's Birthday",
  "2026-12-25": "Christmas Day"
};

// Color mapping for the 7 light poles
const LIGHT_COLORS = {
  1: { color: 'var(--light-1-color)', glow: 'var(--light-1-glow)' },
  2: { color: 'var(--light-2-color)', glow: 'var(--light-2-glow)' },
  3: { color: 'var(--light-3-color)', glow: 'var(--light-3-glow)' },
  4: { color: 'var(--light-4-color)', glow: 'var(--light-4-glow)' },
  5: { color: 'var(--light-5-color)', glow: 'var(--light-5-glow)' },
  6: { color: 'var(--light-6-color)', glow: 'var(--light-6-glow)' },
  7: { color: 'var(--light-7-color)', glow: 'var(--light-7-glow)' }
};

const WEEKDAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June", 
  "July", "August", "September", "October", "November", "December"
];

// Initial State
let state = {
  currentYear: 2026,
  currentMonth: 6, // July (0-indexed)
  selectedDate: null, // Date object
  view: 'grid', // 'grid' (Visual Grid) or 'terminal' (Monospaced Text Output)
  mode: 'rules', // 'rules' (Mode A) or 'alternation' (Mode B)
  startingPhase: 'ODD', // 'ODD' or 'EVEN' (Starting phase for the month in Mode B)
  globalRules: {
    // Default lights for each day of the week (0 = Sun, 1 = Mon, ..., 6 = Sat)
    days: {
      0: [],       // Sunday: default empty standard day
      1: [],       // Monday
      2: [2, 4, 6], // Tuesday: 2, 4, 6 light up
      3: [],       // Wednesday: default empty standard day
      4: [],       // Thursday: default empty standard day
      5: [],       // Friday
      6: []        // Saturday
    },
    applyGovtHolidays: true
  },
  // Manual overrides per date key: "YYYY-MM-DD"
  dayOverrides: {},
  // Cached calculated states for Mode B
  computedStates: {}
};

// Formatter helper for keys
function formatDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Deep copy of initial configuration
const DEFAULT_RULES = JSON.parse(JSON.stringify(state.globalRules));

// Mode B Sweep: Precalculate all day states for the current month sequentially
function precalculateMonthStates() {
  state.computedStates = {};
  
  const numDays = new Date(state.currentYear, state.currentMonth + 1, 0).getDate();
  let currentPhase = state.startingPhase;
  
  for (let d = 1; d <= numDays; d++) {
    const dayDate = new Date(state.currentYear, state.currentMonth, d);
    const dateStr = formatDateKey(dayDate);
    const dayOfWeek = dayDate.getDay();
    
    // Determine holiday status
    let isHoliday = false;
    let holidayName = null;
    
    // 1. Check Government Holidays
    if (state.globalRules.applyGovtHolidays && GOVERNMENT_HOLIDAYS_2026[dateStr]) {
      isHoliday = true;
      holidayName = GOVERNMENT_HOLIDAYS_2026[dateStr];
    } 
    
    // 2. Apply manual overrides if any
    if (state.dayOverrides[dateStr] !== undefined && state.dayOverrides[dateStr].isHoliday !== undefined) {
      isHoliday = state.dayOverrides[dateStr].isHoliday;
      holidayName = isHoliday ? (state.dayOverrides[dateStr].holidayName || "Manual Holiday Override") : null;
    }
    
    let lights = [];
    let nextPhase = currentPhase;
    let explanation = "";
    let isCustom = false;
    
    // Check if user has custom overridden this day's lights
    if (state.dayOverrides[dateStr] && state.dayOverrides[dateStr].isCustom && state.dayOverrides[dateStr].lights) {
      lights = [...state.dayOverrides[dateStr].lights];
      isCustom = true;
      explanation = `Custom Override: Manual lights applied. Sequence phase propagates based on Holiday Status (${isHoliday ? 'Holiday' : 'Normal'}).`;
      
      // Phase propagation still follows holiday logic (resets to EVEN if holiday)
      if (isHoliday) {
        nextPhase = 'EVEN'; // Forced to EVEN after holiday
      } else {
        nextPhase = currentPhase === 'ODD' ? 'EVEN' : 'ODD'; // Normal toggle
      }
    } else {
      if (isHoliday) {
        // Holiday is forced EVEN, next day starts EVEN too
        lights = [2, 4, 6]; 
        nextPhase = 'EVEN'; 
        explanation = `Holiday (${holidayName}): Forced EVEN set [${lights.join(', ')}]. Transition resets next phase to EVEN.`;
      } else {
        // Normal day: Uses normal phase set
        lights = currentPhase === 'ODD' ? [1, 3, 5, 7] : [2, 4, 6];
        nextPhase = currentPhase === 'ODD' ? 'EVEN' : 'ODD'; // Normal toggle
        explanation = `Normal day: Starts ${currentPhase} -> outputs [${lights.join(', ')}]. Toggles to ${nextPhase} for tomorrow.`;
      }
    }
    
    state.computedStates[dateStr] = {
      isHoliday,
      holidayName,
      lights,
      isCustom,
      explanation,
      startPhase: currentPhase,
      endPhase: nextPhase
    };
    
    currentPhase = nextPhase;
  }
}

// Function to resolve state for a specific date (Mode A or Mode B)
function getDayState(date) {
  const dateStr = formatDateKey(date);
  
  // If Mode B is active, look up from precalculated cache
  if (state.mode === 'alternation') {
    if (state.computedStates && state.computedStates[dateStr]) {
      return state.computedStates[dateStr];
    }
    
    // Out of range default
    return {
      isHoliday: false,
      holidayName: null,
      lights: [],
      isCustom: false,
      explanation: "Outside simulated range.",
      startPhase: 'ODD',
      endPhase: 'ODD'
    };
  }
  
  // Mode A: Weekday Rules
  // 1. Check if there is a manual custom override
  if (state.dayOverrides[dateStr] && state.dayOverrides[dateStr].isCustom) {
    return {
      isHoliday: state.dayOverrides[dateStr].isHoliday,
      holidayName: state.dayOverrides[dateStr].holidayName || (state.dayOverrides[dateStr].isHoliday ? "Manual Holiday" : null),
      lights: [...state.dayOverrides[dateStr].lights],
      isCustom: true,
      explanation: "Manual user override. These lights and holiday settings are custom set."
    };
  }
  
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon, etc.
  let isHoliday = false;
  let holidayName = null;
  let lights = [];
  let explanation = "";
  
  // 2. Determine holiday status
  // 2a. Government holidays check
  if (state.globalRules.applyGovtHolidays && GOVERNMENT_HOLIDAYS_2026[dateStr]) {
    isHoliday = true;
    holidayName = GOVERNMENT_HOLIDAYS_2026[dateStr];
  } 
  // 2b. Other overrides
  else {
    if (state.dayOverrides[dateStr] !== undefined && state.dayOverrides[dateStr].isHoliday !== undefined) {
      isHoliday = state.dayOverrides[dateStr].isHoliday;
      holidayName = isHoliday ? "Manual Holiday Override" : null;
    }
  }
  
  // 3. Determine active lights based on rules
  if (dayOfWeek === 2) {
    // Tuesday rule: lights 2, 4, 6
    lights = [...state.globalRules.days[2]];
    explanation = `Tuesday rule: Active lights are ${lights.join(', ') || 'None'}.`;
  } else if (dayOfWeek === 4) {
    // Thursday rule: check if Wednesday of the same week is a holiday
    const wednesday = new Date(date);
    wednesday.setDate(date.getDate() - 1);
    
    const wedState = getDayState(wednesday);
    if (wedState.isHoliday) {
      lights = [1, 3, 5, 7];
      explanation = `Thursday Propagation: Wednesday of this week is a holiday (${wedState.holidayName || 'Wednesday'}), lighting up 1, 3, 5, and 7.`;
    } else {
      lights = [...state.globalRules.days[4]];
      explanation = `Thursday default active (Wednesday is not a holiday. Lights: ${lights.join(', ') || 'None'}).`;
    }
  } else {
    // Default days
    lights = [...state.globalRules.days[dayOfWeek]];
    if (isHoliday) {
      explanation = `Holiday status active (${holidayName}). Regular weekday default lights applied.`;
    } else {
      explanation = "Standard weekday default pattern applied.";
    }
  }
  
  return {
    isHoliday,
    holidayName,
    lights,
    isCustom: false,
    explanation
  };
}

// DOM Elements
const monthYearDisplay = document.getElementById('month-year-display');
const btnPrevMonth = document.getElementById('btn-prev-month');
const btnNextMonth = document.getElementById('btn-next-month');
const calendarDaysContainer = document.getElementById('calendar-days-container');
const calendarTerminalContainer = document.getElementById('calendar-terminal-container');
const simulationMode = document.getElementById('simulation-mode');
const startingPhaseSelect = document.getElementById('starting-phase-select');
const rulesConfigPanel = document.getElementById('rules-config-panel');
const weekdaysGrid = document.querySelector('.weekdays-grid');

// View Toggle Buttons
const btnViewGrid = document.getElementById('btn-view-grid');
const btnViewTerminal = document.getElementById('btn-view-terminal');

// Inspector DOM Elements
const inspectorActiveContent = document.getElementById('inspector-active-content');
const inspectorEmptyContent = document.getElementById('inspector-empty-content');
const insDayName = document.getElementById('ins-day-name');
const insDayDate = document.getElementById('ins-day-date');
const insBadgesContainer = document.getElementById('ins-badges-container');
const neonPolesContainer = document.getElementById('neon-poles-container');
const toggleHoliday = document.getElementById('toggle-holiday');
const btnResetDay = document.getElementById('btn-reset-day');
const ruleExplanation = document.getElementById('rule-explanation');

// Stats DOM Elements
const valTotalLit = document.getElementById('val-total-lit');
const valHolidays = document.getElementById('val-holidays');

// Global Config DOM Elements
const btnRestoreDefaults = document.getElementById('btn-restore-defaults');
const rulesGovtHolidays = document.getElementById('rules-govt-holidays');

// Initialize Selected Date to today's date if in the current displayed month, or 1st of the month
function initSelectedDate() {
  const today = new Date();
  if (today.getFullYear() === state.currentYear && today.getMonth() === state.currentMonth) {
    state.selectedDate = today;
  } else {
    state.selectedDate = new Date(state.currentYear, state.currentMonth, 1);
  }
}

// Format date for display in Inspector (e.g. "July 7, 2026")
function formatLongDate(date) {
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}

// Update totals stats
function updateStats() {
  let totalLit = 0;
  let totalHolidays = 0;
  
  // Calculate for all days in the current displayed month
  const numDays = new Date(state.currentYear, state.currentMonth + 1, 0).getDate();
  for (let d = 1; d <= numDays; d++) {
    const dayDate = new Date(state.currentYear, state.currentMonth, d);
    const dayState = getDayState(dayDate);
    totalLit += dayState.lights.length;
    if (dayState.isHoliday) {
      totalHolidays++;
    }
  }
  
  valTotalLit.textContent = totalLit;
  valHolidays.textContent = totalHolidays;
}

// Formats a list of active lights into a terminal visual: "[ . 2 . 4 . 6 . ]"
function formatTerminalLights(lights) {
  let sb = "[ ";
  for (let i = 1; i <= 7; i++) {
    if (lights.includes(i)) {
      sb += i + " ";
    } else {
      sb += ". ";
    }
  }
  sb += "]";
  return sb;
}

// Generates the plain text terminal-style table output
function generateTerminalTable() {
  const numDays = new Date(state.currentYear, state.currentMonth + 1, 0).getDate();
  let table = "";
  
  if (state.mode === 'alternation') {
    // Mode B Header
    table += "===========================================================================================================\n";
    table += ` LIGHT POOL ALTERNATING SIMULATOR - ${MONTH_NAMES[state.currentMonth].toUpperCase()} ${state.currentYear}\n`;
    table += "===========================================================================================================\n";
    table += String("Date").padEnd(14) + " | " + 
             String("Status").padEnd(10) + " | " + 
             String("Start Phase").padEnd(12) + " | " + 
             String("End Phase").padEnd(12) + " | " + 
             String("Active Lights").padEnd(18) + " | " +
             "Holiday Name / Explanation\n";
    table += "-----------------------------------------------------------------------------------------------------------\n";
    
    for (let d = 1; d <= numDays; d++) {
      const dayDate = new Date(state.currentYear, state.currentMonth, d);
      const dateStr = formatDateKey(dayDate);
      const dayState = getDayState(dayDate);
      
      const status = dayState.isHoliday ? "HOLIDAY" : "NORMAL";
      const startP = dayState.startPhase || "N/A";
      const endP = dayState.endPhase || "N/A";
      const lightsVisual = formatTerminalLights(dayState.lights);
      const note = dayState.holidayName || "Normal Alternation";
      
      table += dateStr.padEnd(14) + " | " + 
               status.padEnd(10) + " | " + 
               startP.padEnd(12) + " | " + 
               endP.padEnd(12) + " | " + 
               lightsVisual.padEnd(18) + " | " + 
               note + "\n";
    }
    table += "===========================================================================================================\n";
  } else {
    // Mode A Header
    table += "===========================================================================================================\n";
    table += ` LIGHT POOL WEEKDAY CONSTRAINTS - ${MONTH_NAMES[state.currentMonth].toUpperCase()} ${state.currentYear} (MODE A)\n`;
    table += "===========================================================================================================\n";
    table += String("Date").padEnd(14) + " | " + 
             String("Weekday").padEnd(12) + " | " + 
             String("Status").padEnd(10) + " | " + 
             String("Active Lights").padEnd(18) + " | " + 
             "Rule / Applied Constraint\n";
    table += "-----------------------------------------------------------------------------------------------------------\n";
    
    for (let d = 1; d <= numDays; d++) {
      const dayDate = new Date(state.currentYear, state.currentMonth, d);
      const dateStr = formatDateKey(dayDate);
      const dayState = getDayState(dayDate);
      const dayOfWeek = dayDate.getDay();
      
      const status = dayState.isHoliday ? "HOLIDAY" : "NORMAL";
      const weekday = WEEKDAY_NAMES[dayOfWeek];
      const lightsVisual = formatTerminalLights(dayState.lights);
      let shortExp = dayState.explanation.replace("Thursday Propagation: ", "Th. Prop: ").replace("Tuesday rule: ", "Tue Rule: ");
      if (dayState.isCustom) shortExp = "Custom Override";
      
      table += dateStr.padEnd(14) + " | " + 
               weekday.padEnd(12) + " | " + 
               status.padEnd(10) + " | " + 
               lightsVisual.padEnd(18) + " | " + 
               shortExp + "\n";
    }
    table += "===========================================================================================================\n";
  }
  
  return table;
}

// Render Calendar Grid (Handles both visual grid and terminal console text formats)
function renderCalendar() {
  // If Mode B is active, run the sequential month sweep first
  if (state.mode === 'alternation') {
    precalculateMonthStates();
  }
  
  // Set month title
  monthYearDisplay.textContent = `${MONTH_NAMES[state.currentMonth]} ${state.currentYear}`;
  
  if (state.view === 'terminal') {
    // Hide visual components
    weekdaysGrid.style.display = 'none';
    calendarDaysContainer.style.display = 'none';
    
    // Show and populate terminal container
    calendarTerminalContainer.style.display = 'block';
    calendarTerminalContainer.textContent = generateTerminalTable();
  } else {
    // Hide terminal components
    calendarTerminalContainer.style.display = 'none';
    
    // Show visual components
    weekdaysGrid.style.display = 'grid';
    calendarDaysContainer.style.display = 'grid';
    
    // Clear previous grid
    calendarDaysContainer.innerHTML = '';
    
    const firstDay = new Date(state.currentYear, state.currentMonth, 1);
    const numDays = new Date(state.currentYear, state.currentMonth + 1, 0).getDate();
    
    // Get offset (Mon=0, Tue=1, ..., Sun=6)
    const firstDayOfWeek = firstDay.getDay(); // 0 = Sun, 1 = Mon
    const offset = (firstDayOfWeek === 0) ? 6 : (firstDayOfWeek - 1);
    
    // Render empty cells for padding
    for (let i = 0; i < offset; i++) {
      const emptyCell = document.createElement('div');
      emptyCell.className = 'calendar-day empty';
      calendarDaysContainer.appendChild(emptyCell);
    }
    
    // Render active days
    for (let d = 1; d <= numDays; d++) {
      const dayDate = new Date(state.currentYear, state.currentMonth, d);
      const dayState = getDayState(dayDate);
      const dateStr = formatDateKey(dayDate);
      
      const cell = document.createElement('div');
      cell.className = 'calendar-day';
      if (state.selectedDate && formatDateKey(state.selectedDate) === dateStr) {
        cell.className += ' selected';
      }
      
      // Day Header (number & holiday indicator)
      const headerDiv = document.createElement('div');
      headerDiv.className = 'day-header';
      
      const numSpan = document.createElement('span');
      numSpan.className = 'day-num';
      numSpan.textContent = d;
      headerDiv.appendChild(numSpan);
      
      // Holiday indicator
      if (dayState.isHoliday) {
        const holidayBadge = document.createElement('div');
        holidayBadge.className = 'day-holiday-badge';
        holidayBadge.title = dayState.holidayName || "Holiday";
        headerDiv.appendChild(holidayBadge);
      }
      
      cell.appendChild(headerDiv);
      
      // DECLARE GOVERNMENT HOLIDAY NAME IN SMALL FONT BELOW DATE
      if (dayState.isHoliday && dayState.holidayName && dayState.holidayName !== "Wednesday Default Holiday" && dayState.holidayName !== "Sunday Holiday") {
        const nameDiv = document.createElement('div');
        nameDiv.className = 'day-holiday-name';
        nameDiv.style.fontSize = '0.62rem';
        nameDiv.style.color = '#10b981'; // Vibrant green matching theme
        nameDiv.style.fontWeight = '600';
        nameDiv.style.marginTop = '0.2rem';
        nameDiv.style.whiteSpace = 'nowrap';
        nameDiv.style.overflow = 'hidden';
        nameDiv.style.textOverflow = 'ellipsis';
        nameDiv.style.maxWidth = '100%';
        nameDiv.style.textTransform = 'uppercase';
        nameDiv.style.letterSpacing = '0.02em';
        nameDiv.textContent = dayState.holidayName;
        
        cell.appendChild(nameDiv);
      }
      
      // Mini lights display inside the cell
      const poolDiv = document.createElement('div');
      poolDiv.className = 'cell-light-pool';
      
      for (let l = 1; l <= 7; l++) {
        const miniPole = document.createElement('div');
        miniPole.className = 'cell-light-pole';
        miniPole.style.setProperty('--light-color', LIGHT_COLORS[l].color);
        miniPole.style.setProperty('--light-glow', LIGHT_COLORS[l].glow);
        if (dayState.lights.includes(l)) {
          miniPole.className += ' active';
        }
        poolDiv.appendChild(miniPole);
      }
      
      cell.appendChild(poolDiv);
      
      // Click Handler
      cell.addEventListener('click', () => {
        // Unselect previous
        const selectedCell = calendarDaysContainer.querySelector('.calendar-day.selected');
        if (selectedCell) selectedCell.classList.remove('selected');
        
        cell.classList.add('selected');
        state.selectedDate = dayDate;
        renderInspector();
      });
      
      calendarDaysContainer.appendChild(cell);
    }
  }
  
  updateStats();
}

// Render Day Details Inspector
function renderInspector() {
  if (!state.selectedDate) {
    inspectorActiveContent.style.display = 'none';
    inspectorEmptyContent.style.display = 'block';
    return;
  }
  
  inspectorActiveContent.style.display = 'block';
  inspectorEmptyContent.style.display = 'none';
  
  const dayState = getDayState(state.selectedDate);
  const dayOfWeek = state.selectedDate.getDay();
  
  insDayName.textContent = WEEKDAY_NAMES[dayOfWeek];
  insDayDate.textContent = formatLongDate(state.selectedDate);
  
  // Render Badges
  insBadgesContainer.innerHTML = '';
  
  if (dayState.isHoliday) {
    const badge = document.createElement('span');
    badge.className = 'badge badge-holiday';
    // Display actual holiday name if available
    badge.textContent = dayState.holidayName || 'Holiday';
    insBadgesContainer.appendChild(badge);
  }
  
  if (dayState.isCustom) {
    const badge = document.createElement('span');
    badge.className = 'badge badge-override';
    badge.textContent = 'Custom Override';
    insBadgesContainer.appendChild(badge);
  } else if (state.mode === 'alternation') {
    // Mode B Badges: Display Starting Phase and Ending Phase
    const badgeStart = document.createElement('span');
    badgeStart.className = 'badge badge-rule';
    badgeStart.textContent = `Phase: ${dayState.startPhase}`;
    insBadgesContainer.appendChild(badgeStart);

    const badgeEnd = document.createElement('span');
    badgeEnd.className = 'badge badge-rule';
    badgeEnd.style.borderColor = '#8b5cf6';
    badgeEnd.style.color = '#8b5cf6';
    badgeEnd.style.background = 'rgba(139, 92, 246, 0.15)';
    badgeEnd.textContent = `Next: ${dayState.endPhase}`;
    insBadgesContainer.appendChild(badgeEnd);
  } else {
    // Mode A Weekday Rule Badges
    if (dayOfWeek === 2) {
      const badge = document.createElement('span');
      badge.className = 'badge badge-rule';
      badge.textContent = 'Tuesday Rule';
      insBadgesContainer.appendChild(badge);
    } else if (dayOfWeek === 4 && dayState.lights.length > 0 && !dayState.isCustom) {
      const badge = document.createElement('span');
      badge.className = 'badge badge-rule';
      badge.textContent = 'Thursday Propagation';
      insBadgesContainer.appendChild(badge);
    }
  }
  
  // Render large 7 Light Poles
  neonPolesContainer.innerHTML = '';
  for (let l = 1; l <= 7; l++) {
    const active = dayState.lights.includes(l);
    
    const wrapper = document.createElement('div');
    wrapper.className = `pole-wrapper ${active ? 'active' : ''}`;
    wrapper.style.setProperty('--pole-color', LIGHT_COLORS[l].color);
    wrapper.style.setProperty('--pole-glow', LIGHT_COLORS[l].glow);
    wrapper.setAttribute('data-index', l);
    wrapper.setAttribute('title', `Toggle Light Pool ${l}`);
    
    const pole = document.createElement('div');
    pole.className = 'neon-pole';
    
    const filament = document.createElement('div');
    filament.className = 'neon-glow-filament';
    pole.appendChild(filament);
    
    const reflection = document.createElement('div');
    reflection.className = 'pole-reflection';
    
    const label = document.createElement('div');
    label.className = 'pole-index';
    label.textContent = l;
    
    wrapper.appendChild(pole);
    wrapper.appendChild(reflection);
    wrapper.appendChild(label);
    
    // Toggle light on click
    wrapper.addEventListener('click', () => {
      toggleLightOverride(l);
    });
    
    neonPolesContainer.appendChild(wrapper);
  }
  
  // Update Toggles
  toggleHoliday.checked = dayState.isHoliday;
  
  // Reset Day Button state
  btnResetDay.disabled = !dayState.isCustom;
  btnResetDay.style.opacity = dayState.isCustom ? 1 : 0.4;
  btnResetDay.style.cursor = dayState.isCustom ? 'pointer' : 'not-allowed';
  
  // Update Explanation Text
  ruleExplanation.innerHTML = `<strong>Status:</strong> ${dayState.explanation}`;
  if (dayState.isCustom) {
    ruleExplanation.style.borderColor = 'rgba(168, 85, 247, 0.3)';
    ruleExplanation.style.backgroundColor = 'rgba(168, 85, 247, 0.05)';
    ruleExplanation.style.color = '#e9d5ff';
  } else if (dayState.isHoliday) {
    ruleExplanation.style.borderColor = 'rgba(245, 158, 11, 0.3)';
    ruleExplanation.style.backgroundColor = 'rgba(245, 158, 11, 0.05)';
    ruleExplanation.style.color = '#fef3c7';
  } else {
    ruleExplanation.style.borderColor = 'rgba(6, 182, 212, 0.2)';
    ruleExplanation.style.backgroundColor = 'rgba(6, 182, 212, 0.05)';
    ruleExplanation.style.color = '#a5f3fc';
  }
}

// Override logic for specific day
function toggleLightOverride(lightIndex) {
  if (!state.selectedDate) return;
  
  const dateStr = formatDateKey(state.selectedDate);
  const currentDayState = getDayState(state.selectedDate);
  
  // Setup override object if not exist
  if (!state.dayOverrides[dateStr]) {
    state.dayOverrides[dateStr] = {
      isHoliday: currentDayState.isHoliday,
      holidayName: currentDayState.holidayName,
      lights: [...currentDayState.lights],
      isCustom: true
    };
  }
  
  let lights = state.dayOverrides[dateStr].lights;
  const idx = lights.indexOf(lightIndex);
  if (idx > -1) {
    lights.splice(idx, 1); // remove
  } else {
    lights.push(lightIndex); // add
    lights.sort((a, b) => a - b);
  }
  
  state.dayOverrides[dateStr].lights = lights;
  state.dayOverrides[dateStr].isCustom = true;
  
  // Re-evaluate and re-render
  renderCalendar();
  renderInspector();
}

// Setup Event Listeners
function setupEventListeners() {
  // View switches (Visual Grid vs Terminal Console)
  btnViewGrid.addEventListener('click', () => {
    state.view = 'grid';
    
    // Toggle active styles
    btnViewGrid.style.background = 'rgba(56, 189, 248, 0.15)';
    btnViewGrid.style.borderColor = 'rgba(56, 189, 248, 0.3)';
    btnViewGrid.style.color = '#38bdf8';
    
    btnViewTerminal.style.background = 'transparent';
    btnViewTerminal.style.borderColor = 'transparent';
    btnViewTerminal.style.color = 'var(--text-muted)';
    
    renderCalendar();
  });
  
  btnViewTerminal.addEventListener('click', () => {
    state.view = 'terminal';
    
    // Toggle active styles
    btnViewTerminal.style.background = 'rgba(16, 185, 129, 0.15)';
    btnViewTerminal.style.borderColor = 'rgba(16, 185, 129, 0.3)';
    btnViewTerminal.style.color = '#10b981';
    
    btnViewGrid.style.background = 'transparent';
    btnViewGrid.style.borderColor = 'transparent';
    btnViewGrid.style.color = 'var(--text-muted)';
    
    renderCalendar();
  });

  // Mode Select change
  simulationMode.addEventListener('change', (e) => {
    state.mode = e.target.value;
    
    // Hide/Show starting phase selectors
    if (state.mode === 'alternation') {
      startingPhaseSelect.style.display = 'inline-block';
      // Disable global rules editor UI (visual feedback)
      rulesConfigPanel.style.opacity = '0.4';
      rulesConfigPanel.style.pointerEvents = 'none';
    } else {
      startingPhaseSelect.style.display = 'none';
      rulesConfigPanel.style.opacity = '1';
      rulesConfigPanel.style.pointerEvents = 'auto';
    }
    
    renderCalendar();
    if (state.selectedDate) renderInspector();
  });
  
  // Starting Phase Selector change
  startingPhaseSelect.addEventListener('change', (e) => {
    state.startingPhase = e.target.value;
    renderCalendar();
    if (state.selectedDate) renderInspector();
  });

  // Calendar Nav
  btnPrevMonth.addEventListener('click', () => {
    state.currentMonth--;
    if (state.currentMonth < 0) {
      state.currentMonth = 11;
      state.currentYear--;
    }
    initSelectedDate();
    renderCalendar();
    renderInspector();
  });
  
  // Reset Day Override
  btnResetDay.addEventListener('click', () => {
    if (!state.selectedDate) return;
    
    const dateStr = formatDateKey(state.selectedDate);
    delete state.dayOverrides[dateStr];
    
    renderCalendar();
    renderInspector();
  });
  
  btnNextMonth.addEventListener('click', () => {
    state.currentMonth++;
    if (state.currentMonth > 11) {
      state.currentMonth = 0;
      state.currentYear++;
    }
    initSelectedDate();
    renderCalendar();
    renderInspector();
  });
  
  // Holiday switch in Inspector
  toggleHoliday.addEventListener('change', (e) => {
    if (!state.selectedDate) return;
    
    const dateStr = formatDateKey(state.selectedDate);
    const currentDayState = getDayState(state.selectedDate);
    
    if (!state.dayOverrides[dateStr]) {
      state.dayOverrides[dateStr] = {
        isHoliday: e.target.checked,
        holidayName: e.target.checked ? "Manual Holiday" : null,
        lights: [...currentDayState.lights],
        isCustom: true
      };
    } else {
      state.dayOverrides[dateStr].isHoliday = e.target.checked;
      state.dayOverrides[dateStr].holidayName = e.target.checked ? "Manual Holiday" : null;
      state.dayOverrides[dateStr].isCustom = true;
    }
    
    renderCalendar();
    renderInspector();
  });
  
  // Restore Defaults Button
  btnRestoreDefaults.addEventListener('click', () => {
    state.globalRules = JSON.parse(JSON.stringify(DEFAULT_RULES));
    state.dayOverrides = {};
    rulesGovtHolidays.checked = state.globalRules.applyGovtHolidays;
    
    initSelectedDate();
    renderGlobalRulesEditor();
    renderCalendar();
    renderInspector();
  });
  
  // Government Holidays Toggle in global settings
  rulesGovtHolidays.addEventListener('change', (e) => {
    state.globalRules.applyGovtHolidays = e.target.checked;
    renderCalendar();
    if (state.selectedDate) renderInspector();
  });
}

// Render the editor controls for default weekday patterns
function renderGlobalRulesEditor() {
  for (let day = 0; day <= 6; day++) {
    const container = document.getElementById(`pills-day-${day}`);
    if (!container) continue;
    
    container.innerHTML = '';
    
    // Render 7 buttons
    for (let l = 1; l <= 7; l++) {
      const active = state.globalRules.days[day].includes(l);
      const btn = document.createElement('button');
      btn.className = `rule-pill-btn ${active ? 'active' : ''}`;
      btn.style.setProperty('--light-color', LIGHT_COLORS[l].color);
      btn.style.setProperty('--light-glow', LIGHT_COLORS[l].glow);
      btn.textContent = l;
      btn.title = `Toggle default Light ${l} for ${WEEKDAY_NAMES[day]}`;
      
      btn.addEventListener('click', () => {
        let lights = state.globalRules.days[day];
        const idx = lights.indexOf(l);
        if (idx > -1) {
          lights.splice(idx, 1);
        } else {
          lights.push(l);
          lights.sort((a, b) => a - b);
        }
        state.globalRules.days[day] = lights;
        
        // Re-render button state
        if (lights.includes(l)) {
          btn.classList.add('active');
        } else {
          btn.classList.remove('active');
        }
        
        // Re-evaluate calendar
        renderCalendar();
        if (state.selectedDate) renderInspector();
      });
      
      container.appendChild(btn);
    }
  }
  
  // Set switches
  rulesGovtHolidays.checked = state.globalRules.applyGovtHolidays;
}

// Main execution entry point
document.addEventListener('DOMContentLoaded', () => {
  initSelectedDate();
  setupEventListeners();
  renderGlobalRulesEditor();
  renderCalendar();
  renderInspector();
});
