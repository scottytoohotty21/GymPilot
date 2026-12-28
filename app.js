
function exportGymPilotBackup() {
  const savedData = localStorage.getItem("gympilot-data-v1");
  const activeWorkout = localStorage.getItem("gympilot-active-workout-v1");
  const plannedWorkouts = localStorage.getItem("gympilot-planned-workouts-v1");

  if (!savedData) {
    alert("No GymPilot data found to back up.");
    return;
  }

  const backup = {
    app: "GymPilot",
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    
data: JSON.parse(savedData),
activeWorkout: activeWorkout ? JSON.parse(activeWorkout) : null,
plannedWorkouts: plannedWorkouts ? JSON.parse(plannedWorkouts) : []

  };

  const blob = new Blob(
    [JSON.stringify(backup, null, 2)],
    { type: "application/json" }
  );

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `GymPilot-Backup-${new Date().toISOString().slice(0, 10)}.json`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

async function restoreGymPilotBackup(file) {
  if (!file) return;

  let backup;

  try {
    backup = JSON.parse(await file.text());
  } catch (error) {
    alert("This file could not be read as a JSON backup.");
    return;
  }

  if (
    !backup ||
    backup.app !== "GymPilot" ||
    backup.backupVersion !== 1 ||
    !backup.data ||
    typeof backup.data !== "object" ||
    Array.isArray(backup.data)
  ) {
    alert("This is not a recognised GymPilot backup file.");
    return;
  }

  const confirmed = confirm(
    "RESTORE GYMPILOT BACKUP?\n\n" +
    "This will REPLACE all existing GymPilot data " +
    "in this installation, including exercises, " +
    "routines, workouts, planner and PBs.\n\n" +
    "Continue?"
  );

  if (!confirmed) return;

  try {
    const savedData = JSON.stringify(backup.data);
    const savedWorkout = backup.activeWorkout == null
      ? null
      : JSON.stringify(backup.activeWorkout);

    localStorage.setItem("gympilot-data-v1", savedData);

    if (savedWorkout === null) {
      localStorage.removeItem("gympilot-active-workout-v1");
    } else {
      localStorage.setItem(
        "gympilot-active-workout-v1",
        savedWorkout
      );
    }

    if (Array.isArray(backup.plannedWorkouts)) {
      localStorage.setItem(
        "gympilot-planned-workouts-v1",
        JSON.stringify(backup.plannedWorkouts)
      );
    }

    alert("GymPilot backup restored! The app will now reload.");
    window.location.reload();
  } catch (error) {
    alert("Restore failed. Your data may not have been fully restored.");
    console.error("GymPilot restore error:", error);
  }
}

const STORAGE_KEY = "gympilot-data-v1";
const ACTIVE_WORKOUT_STORAGE_KEY = "gympilot-active-workout-v1";

const defaultData = {
  appName: "GymPilot",
  routines: [],
  cardioPresets: [],
  exercises: [],
  completedWorkouts: [],
  personalBests: [],
  nutrition: {
    foods: [],
    meals: [],
    dailyLogs: []
  },
  progress: {
    checkIns: [],
    measurements: [],
    photos: []
  },
  settings: {
  activeProfile: "Scott",
  accountabilityPartner: "Laurie",
  profiles: [
    {
      name: "Scott",
      theme: "blue"
    },
    {
      name: "Laurie",
      theme: "pink"
    },
    {name: "Profile 3", theme: "green"}
  ]
}
};

let gymPilotData = loadData();
let currentRoutineExercises = [];
let activeWorkout = loadActiveWorkout();
let historyFilter = null;
let activeWeekFilter = null; // currently highlighted week in chart
let activeChartFilter = null; // stores currently highlighted month in chart
let plannedWorkouts = JSON.parse(
  localStorage.getItem("gympilot-planned-workouts-v1") || "[]"
);

let plannerCurrentMonth = new Date();
let plannerSelectedDate = null;
let openedRunPlanId = null;
document.addEventListener("DOMContentLoaded", () => {
  setupTabs();
  setupDashboardJumpButtons();
  setupExerciseLibrary();
  setupSavedItemDelete();
  setupSupersetDialog();
  setupRoutineBuilder();
  setupWorkoutMode();
  setupRunLogging();
  setupGarminFitImport();
  setupPbExerciseSearch();
  setupNutritionToday();
  setupMeditation();
  setupProjectMe();
  setupRenpho();
  setupCardioPresets();
  setupSettings();
  setupPlanner();

  applyActiveTheme();
  setDefaultWorkoutDate();
  renderDashboard();
  renderExerciseLibrary();
  renderRoutineBuilder();
  populateRoutineExerciseSelect();
  populateWorkoutRoutineSelect();
  renderWorkoutMode();
  renderHistory();
renderPersonalBests();
renderSettings();

updateSaveStatus("Ready");
});

function loadData() {
  const savedData = localStorage.getItem(STORAGE_KEY);

  if (!savedData) {
    return structuredClone(defaultData);
  }

  try {
    const parsedData = JSON.parse(savedData);

    return {
      ...structuredClone(defaultData),
      ...parsedData,
      routines: parsedData.routines || [],
      exercises: parsedData.exercises || [],
      completedWorkouts: parsedData.completedWorkouts || [],
      personalBests: parsedData.personalBests || [],
nutrition: {
  ...structuredClone(defaultData.nutrition),
  ...(parsedData.nutrition || {})
},
progress: {
  ...structuredClone(defaultData.progress),
  ...(parsedData.progress || {})
},
settings: {
  ...defaultData.settings,
  ...(parsedData.settings || {}),
  profiles: getMergedProfiles(parsedData.settings?.profiles)
}
    };
  } catch (error) {
    console.error("Could not load GymPilot data:", error);
    return structuredClone(defaultData);
  }
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(gymPilotData));
  updateSaveStatus("Saved");
}

function setupTabs() {
  const tabButtons = document.querySelectorAll(".tab-button");
  const screens = document.querySelectorAll(".screen");

  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      showScreen(button.dataset.screen);
    });
  });
}

function showScreen(screenId) {
  if (screenId === "progress") { renderMeditation(); renderProjectMe(); renderRenpho(); }
  if (screenId === "pbs") renderCardioPbs();
  if (screenId === "nutrition") {
    closeNutritionEditor();
    nutritionEl("nutritionStatus").textContent = "";
    renderNutritionToday();
  }
  const tabButtons = document.querySelectorAll(".tab-button");
  const screens = document.querySelectorAll(".screen");

  tabButtons.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.screen === screenId);
  });

  screens.forEach((screen) => {
    screen.classList.toggle("active", screen.id === screenId);
  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function setupDashboardJumpButtons() {
  const jumpButtons = document.querySelectorAll("[data-jump-screen]");

  jumpButtons.forEach((button) => {
    button.addEventListener("click", () => {
      showScreen(button.dataset.jumpScreen);
    });
  });
}

/* ---------------------------
   Active Workout Auto-save
---------------------------- */

function loadActiveWorkout() {
  const savedWorkout = localStorage.getItem(ACTIVE_WORKOUT_STORAGE_KEY);

  if (!savedWorkout) {
    return null;
  }

  try {
    return JSON.parse(savedWorkout);
  } catch (error) {
    console.error("Could not load active workout:", error);
    localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
    return null;
  }
}

function saveActiveWorkout() {
  if (!activeWorkout) {
    localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
    return;
  }

  localStorage.setItem(ACTIVE_WORKOUT_STORAGE_KEY, JSON.stringify(activeWorkout));
}

function clearSavedActiveWorkout() {
  localStorage.removeItem(ACTIVE_WORKOUT_STORAGE_KEY);
}
/* ---------------------------
   Settings / Profiles / Themes
---------------------------- */

function setupSettings() {
  const activeProfileSelect = document.getElementById("activeProfileSelect");
  const scottThemeSelect = document.getElementById("scottThemeSelect");
  const laurieThemeSelect = document.getElementById("laurieThemeSelect");
  const thirdThemeSelect = document.getElementById("thirdThemeSelect");
  const exportBackupBtn = document.getElementById("exportBackupBtn");

if (exportBackupBtn) {
  exportBackupBtn.addEventListener("click", exportGymPilotBackup);
}

const restoreBackupBtn = document.getElementById("restoreBackupBtn");
const restoreBackupFile = document.getElementById("restoreBackupFile");

if (restoreBackupBtn && restoreBackupFile) {
  restoreBackupBtn.addEventListener("click", () => {
    restoreBackupFile.value = "";
    restoreBackupFile.click();
  });
}

if (restoreBackupFile) {
  restoreBackupFile.addEventListener("change", () => {
    const file = restoreBackupFile.files[0];

    if (file) {
      restoreGymPilotBackup(file);
    }
  });
}



  if (activeProfileSelect) {
    activeProfileSelect.addEventListener("change", () => {
      if (window.gymGarminDraft) {
        document.getElementById("runWorkoutForm").reset();
        clearGarminDraft();
      }
      gymPilotData.settings.activeProfile = activeProfileSelect.value;
      openedRunPlanId = null;
      setPreferredRunUnit();
      showWorkoutPlanDetails();
      renderCardioPresets();
      renderCardioPbs();
      renderPlanner();
      saveData();
      applyActiveTheme();
      renderDashboard();
      renderSettings();
    });
  }

  if (scottThemeSelect) {
    scottThemeSelect.addEventListener("change", () => {
      updateProfileTheme("Scott", scottThemeSelect.value);
    });
  }

  if (laurieThemeSelect) {
    laurieThemeSelect.addEventListener("change", () => {
      updateProfileTheme("Laurie", laurieThemeSelect.value);
    });
  }
  if (thirdThemeSelect) {
    thirdThemeSelect.addEventListener("change", () => {
      updateProfileTheme("Profile 3", thirdThemeSelect.value);
    });
  }
}

function renderSettings() {
  const activeProfileSelect = document.getElementById("activeProfileSelect");
  const scottThemeSelect = document.getElementById("scottThemeSelect");
  const laurieThemeSelect = document.getElementById("laurieThemeSelect");
  const thirdThemeSelect = document.getElementById("thirdThemeSelect");
  const settingsSummary = document.getElementById("settingsSummary");

  const activeProfile = getActiveProfile();
  const scottProfile = getProfileByName("Scott");
  const laurieProfile = getProfileByName("Laurie");

  if (activeProfileSelect) {
    activeProfileSelect.value = activeProfile;
  }

  if (scottThemeSelect) {
    scottThemeSelect.value = scottProfile.theme;
  }

  if (laurieThemeSelect) {
    laurieThemeSelect.value = laurieProfile.theme;
  }

  if (thirdThemeSelect) {
    thirdThemeSelect.value = getProfileByName("Profile 3").theme;
  }

  if (settingsSummary) {
    settingsSummary.textContent = `Training as ${profileLabel(activeProfile)}. Theme: ${themeLabel(getActiveTheme())}.`;
  }
}

function updateProfileTheme(profileName, theme) {
  gymPilotData.settings.profiles = getProfiles().map((profile) => {
    if (profile.name === profileName) {
      return {
        ...profile,
        theme
      };
    }

    return profile;
  });

  saveData();
  applyActiveTheme();
  renderSettings();
}

function applyActiveTheme() {
  const theme = getActiveTheme();

  document.body.classList.remove("theme-blue", "theme-pink", "theme-green");
  document.body.classList.add("gym-light");
  document.body.classList.add(`theme-${theme}`);
}

function getActiveProfile() {
  return gymPilotData.settings.activeProfile || "Scott";
}

function getActiveTheme() {
  const profile = getProfileByName(getActiveProfile());
  return ["blue", "pink", "green"].includes(profile.theme) ? profile.theme : "blue";
}

function getProfileByName(profileName) {
  return getProfiles().find((profile) => profile.name === profileName) || {
    name: profileName,
    theme: "blue"
  };
}

function getProfiles() {
  return getMergedProfiles(gymPilotData.settings.profiles);
}

function getMergedProfiles(savedProfiles) {
  const fallbackProfiles = structuredClone(defaultData.settings.profiles);
  const profiles = Array.isArray(savedProfiles) ? savedProfiles : [];

  return fallbackProfiles.map((fallbackProfile) => {
    const savedProfile = profiles.find((profile) => profile.name === fallbackProfile.name);

    return {
      ...fallbackProfile,
      ...(savedProfile || {})
    };
  });
}

function themeLabel(theme) {
  if (theme === "green") return "Sage Green";
  if (theme === "pink") {
    return "Soft Rose";
  }

  return "Blue";
}

// Stable storage identities: never migrate or swap records when changing labels.
function profileKey(profile) {
  return profile || "Scott";
}

function profileLabel(profile) {
  const key = profileKey(profile);
  return key === "Scott" ? "Test" : key === "Profile 3" ? "Scott" : key;
}
/* ---------------------------
   Dashboard
---------------------------- */

function renderDashboard() {
  const dashboardIntro = document.getElementById("dashboardIntro");
const lastWorkoutSummary = document.getElementById("lastWorkoutSummary");
const latestPbSummary = document.getElementById("latestPbSummary");

  const workouts = gymPilotData.completedWorkouts || [];
  const personalBests = gymPilotData.personalBests || [];
  if (dashboardIntro) {
  dashboardIntro.textContent = `Training as ${profileLabel(getActiveProfile())}. Choose a routine in Workout Mode to begin.`;
}

  if (lastWorkoutSummary) {
    if (workouts.length === 0) {
      lastWorkoutSummary.textContent = "No workouts logged yet.";
    } else {
      const latestWorkout = workouts[0];
      const completedSets = latestWorkout.exercises.reduce((total, exercise) => {
        return total + exercise.sets.filter((set) => set.completed).length;
      }, 0);

      const detail = cardioDetails(latestWorkout)
        ? formatRunDetails(latestWorkout) : completedSets + " completed sets";
      lastWorkoutSummary.textContent = `${profileLabel(latestWorkout.profile)} • ${latestWorkout.routineName} • ${formatDate(latestWorkout.date)} • ${detail}`;
    }
  }

  if (latestPbSummary) {
    if (personalBests.length === 0) {
      latestPbSummary.textContent = "No PBs yet.";
    } else {
      const latestPb = personalBests[0];
      latestPbSummary.textContent = `${profileLabel(latestPb.profile)} • ${latestPb.exerciseName} • ${latestPb.label}: ${latestPb.displayValue}`;
    }
  }
}

/* ---------------------------
   Exercise Library
---------------------------- */

function setupExerciseLibrary() {
  const form = document.getElementById("exerciseForm");
  const cancelButton = document.getElementById("cancelEditExerciseButton");

  if (!form) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveExerciseFromForm();
  });

  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      resetExerciseForm();
    });
  }
}

function saveExerciseFromForm() {
  const exerciseId = document.getElementById("exerciseId").value;

  const exercise = {
    id: exerciseId || crypto.randomUUID(),
    name: document.getElementById("exerciseName").value.trim(),
    type: document.getElementById("exerciseType").value,
    muscleGroup: document.getElementById("exerciseMuscleGroup").value.trim(),
    defaultSets: numberOrEmpty(document.getElementById("exerciseSets").value),
    defaultReps: numberOrEmpty(document.getElementById("exerciseReps").value),
    defaultWeight: document.getElementById("exerciseWeight").value.trim(),
defaultUnit: document.getElementById("exerciseUnit").value,
notes: document.getElementById("exerciseNotes").value.trim(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (!exercise.name || !exercise.type) {
    alert("Please add an exercise name and type.");
    return;
  }

  if (exerciseId) {
    const existingExercise = gymPilotData.exercises.find((item) => item.id === exerciseId);

    if (existingExercise) {
      exercise.createdAt = existingExercise.createdAt || new Date().toISOString();
    }

    gymPilotData.exercises = gymPilotData.exercises.map((item) => {
      if (item.id === exerciseId) {
        return exercise;
      }

      return item;
    });
  } else {
    gymPilotData.exercises.push(exercise);
  }

  sortExercises();
  saveData();

  renderDashboard();
  renderExerciseLibrary();
  populateRoutineExerciseSelect();
  renderRoutineDraftList();
  renderRoutineBuilder();
  resetExerciseForm();
}

function renderExerciseLibrary() {
  const exerciseList = document.getElementById("exerciseList");
  const librarySummary = document.getElementById("librarySummary");

  if (!exerciseList) {
    return;
  }

  const exercises = gymPilotData.exercises || [];

  if (librarySummary) {
    const count = exercises.length;
    librarySummary.textContent = `${count} saved ${count === 1 ? "exercise" : "exercises"}`;
  }

  if (exercises.length === 0) {
    exerciseList.innerHTML = `
      <div class="empty-state">
        No exercises yet. Add your first one above.
      </div>
    `;
    return;
  }

  exerciseList.innerHTML = exercises.map((exercise) => {
    const stats = [];

    if (exercise.defaultSets !== "") {
      stats.push(`${exercise.defaultSets} sets`);
    }

    if (exercise.defaultReps !== "") {
      stats.push(`${exercise.defaultReps} reps`);
    }

   if (exercise.defaultWeight) {
  stats.push(`${escapeHTML(formatLoadWithUnit(exercise.defaultWeight, exercise.defaultUnit))}`);
}

    const statChips = stats.map((stat) => {
      return `<span class="stat-chip">${stat}</span>`;
    }).join("");

    return `
      <article class="exercise-item">
        <div class="exercise-item-header">
          <div>
            <h4>${escapeHTML(exercise.name)}</h4>
            <div class="exercise-meta">
              ${escapeHTML(exercise.type || "No type")}
              ${exercise.muscleGroup ? ` • ${escapeHTML(exercise.muscleGroup)}` : ""}
            </div>
          </div>
        </div>

        ${statChips ? `<div class="exercise-stats">${statChips}</div>` : ""}

        ${exercise.notes ? `<div class="exercise-notes">${escapeHTML(exercise.notes)}</div>` : ""}

        <div class="exercise-actions">
          <button class="small-button" type="button" onclick="editExercise('${exercise.id}')">
            Edit
          </button>

          <button class="danger-button" type="button" onclick="deleteExercise('${exercise.id}')">
            Delete
          </button>
        </div>
      </article>
    `;
  }).join("");
}

function editExercise(exerciseId) {
  const exercise = gymPilotData.exercises.find((item) => item.id === exerciseId);

  if (!exercise) {
    return;
  }

  document.getElementById("exerciseId").value = exercise.id;
  document.getElementById("exerciseName").value = exercise.name || "";
  document.getElementById("exerciseType").value = exercise.type || "";
  document.getElementById("exerciseMuscleGroup").value = exercise.muscleGroup || "";
  document.getElementById("exerciseSets").value = exercise.defaultSets ?? "";
  document.getElementById("exerciseReps").value = exercise.defaultReps ?? "";
  document.getElementById("exerciseWeight").value = exercise.defaultWeight || "";
  document.getElementById("exerciseUnit").value = exercise.defaultUnit || "kg";
  document.getElementById("exerciseNotes").value = exercise.notes || "";

  const saveButton = document.getElementById("saveExerciseButton");
  const cancelButton = document.getElementById("cancelEditExerciseButton");

  if (saveButton) {
    saveButton.textContent = "Update exercise";
  }

  if (cancelButton) {
    cancelButton.classList.add("visible");
  }

  document.getElementById("library").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

let savedItemToDelete = null;

function openSavedItemDelete(kind, id) {
  const items = kind === "exercise" ? gymPilotData.exercises : gymPilotData.routines;
  const item = items.find(entry => entry.id === id);
  const dialog = document.getElementById("savedItemDeleteDialog");
  if (!item || dialog.open) return;
  savedItemToDelete = {kind, item};
  document.getElementById("savedItemDeleteTitle").textContent = "Delete " + item.name + "?";
  document.getElementById("savedItemDeleteDetail").textContent = kind === "exercise"
    ? "This also removes the exercise from any saved routines. Your workout history and PBs will stay."
    : "This removes the saved routine. Workouts you’ve already logged or started will stay.";
  document.getElementById("savedItemDeleteError").textContent = "";
  dialog.showModal();
}

function setupSavedItemDelete() {
  const dialog = document.getElementById("savedItemDeleteDialog");
  document.getElementById("savedItemDeleteCancel").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { if (!dialog.open) savedItemToDelete = null; });
  document.getElementById("savedItemDeleteForm").addEventListener("submit", event => {
    event.preventDefault();
    const pending = savedItemToDelete;
    if (!pending || !dialog.open) return;
    const {kind, item} = pending;
    const oldExercises = gymPilotData.exercises;
    const oldRoutines = gymPilotData.routines;
    if (!(kind === "exercise" ? oldExercises : oldRoutines).includes(item)) {
      document.getElementById("savedItemDeleteError").textContent = "This item is no longer in the list.";
      return;
    }

    function removeExerciseAndUnlink(exercises) {
      const severed = new Set(exercises.filter(entry => entry.exerciseId === item.id && entry.supersetId)
        .map(entry => entry.supersetId));
      return exercises.filter(entry => entry.exerciseId !== item.id).map(entry => {
        if (!severed.has(entry.supersetId)) return entry;
        const copy = {...entry};
        delete copy.supersetId;
        delete copy.supersetOrder;
        return copy;
      });
    }

    if (kind === "exercise") {
      gymPilotData.exercises = oldExercises.filter(entry => entry.id !== item.id);
      gymPilotData.routines = oldRoutines.map(routine => ({...routine, exercises: removeExerciseAndUnlink(routine.exercises || [])}));
    } else {
      gymPilotData.routines = oldRoutines.filter(entry => entry.id !== item.id);
    }
    try {
      saveData();
    } catch {
      gymPilotData.exercises = oldExercises;
      gymPilotData.routines = oldRoutines;
      document.getElementById("savedItemDeleteError").textContent = "Couldn’t save on this device. Nothing was deleted.";
      return;
    }
    dialog.close();
    if (kind === "exercise") {
      currentRoutineExercises = removeExerciseAndUnlink(currentRoutineExercises);
      renderExerciseLibrary();
      populateRoutineExerciseSelect();
      renderRoutineDraftList();
      if (document.getElementById("exerciseId").value === item.id) resetExerciseForm();
    } else if (document.getElementById("routineId").value === item.id) {
      resetRoutineForm();
    }
    renderDashboard();
    renderRoutineBuilder();
    populateWorkoutRoutineSelect();
    populatePlannerRoutineSelect();
    renderPlanner();
    const status = document.getElementById(kind + "DeleteStatus");
    status.textContent = item.name + " deleted.";
    status.focus();
  });
}

function deleteExercise(exerciseId) {
  openSavedItemDelete("exercise", exerciseId);
}

function resetExerciseForm() {
  const form = document.getElementById("exerciseForm");
  const saveButton = document.getElementById("saveExerciseButton");
  const cancelButton = document.getElementById("cancelEditExerciseButton");

  if (form) {
    form.reset();
  }

  document.getElementById("exerciseId").value = "";

  if (saveButton) {
    saveButton.textContent = "Save exercise";
  }

  if (cancelButton) {
    cancelButton.classList.remove("visible");
  }
}

/* ---------------------------
   Routine Builder
---------------------------- */

function setupRoutineBuilder() {
  const form = document.getElementById("routineForm");
  const addExerciseButton = document.getElementById("addExerciseToRoutineButton");
  const cancelButton = document.getElementById("cancelEditRoutineButton");

  if (!form) {
    return;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    saveRoutineFromForm();
  });

  if (addExerciseButton) {
    addExerciseButton.addEventListener("click", () => {
      addExerciseToRoutineDraft();
    });
  }

  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      resetRoutineForm();
    });
  }
}

function populateRoutineExerciseSelect() {
  const select = document.getElementById("routineExerciseSelect");

  if (!select) {
    return;
  }

  const exercises = gymPilotData.exercises || [];

  if (exercises.length === 0) {
    select.innerHTML = `<option value="">Add exercises in the Library first</option>`;
    select.disabled = true;
    return;
  }

  select.disabled = false;

  select.innerHTML = `
    <option value="">Choose exercise</option>
    ${exercises.map((exercise) => {
      return `<option value="${exercise.id}">${escapeHTML(exercise.name)}</option>`;
    }).join("")}
  `;
}

let editingRoutineDraftId = null;

function editRoutineDraftExercise(draftId) {
   
  const item = currentRoutineExercises.find(
    (exercise) => exercise.draftId === draftId
  );

  if (!item) return;

  const modal = document.getElementById("routineExerciseEditModal");

if (!modal) {
  alert("Modal NOT found!");
  return;
}


  editingRoutineDraftId = draftId;

  document.getElementById("routineExerciseEditName").textContent = item.name;
  document.getElementById("routineEditSets").value = item.plannedSets ?? "";
  document.getElementById("routineEditReps").value = item.plannedReps ?? "";
  document.getElementById("routineEditWeight").value = item.plannedWeight ?? "";
  document.getElementById("routineEditUnit").value = item.plannedUnit || "kg";

  modal.classList.remove("hidden");
}

function closeRoutineExerciseEditModal() {
  document.getElementById("routineExerciseEditModal").classList.add("hidden");
  editingRoutineDraftId = null;
}

function saveRoutineExerciseEdit() {
  const item = currentRoutineExercises.find(
    (exercise) => exercise.draftId === editingRoutineDraftId
  );

  if (!item) return;

  item.plannedSets = numberOrEmpty(
    document.getElementById("routineEditSets").value
  );

  item.plannedReps = numberOrEmpty(
    document.getElementById("routineEditReps").value
  );

  item.plannedWeight = document.getElementById("routineEditWeight").value.trim();
  item.plannedUnit = document.getElementById("routineEditUnit").value || "kg";
  const pair = getSupersetPair(currentRoutineExercises, item);
  if (pair) pair.forEach(member => member.plannedSets = supersetRoutineCount(item));

  renderRoutineDraftList();
  closeRoutineExerciseEditModal();
}

function addExerciseToRoutineDraft() {
  const exerciseId = document.getElementById("routineExerciseSelect").value;

  if (!exerciseId) {
    alert("Choose an exercise to add.");
    return;
  }

  const exercise = gymPilotData.exercises.find((item) => item.id === exerciseId);

  if (!exercise) {
    alert("Could not find that exercise.");
    return;
  }

  const routineExercise = {
    draftId: crypto.randomUUID(),
    exerciseId: exercise.id,
    name: exercise.name,
    type: exercise.type || "",
    muscleGroup: exercise.muscleGroup || "",
    plannedSets: numberOrEmpty(document.getElementById("routineExerciseSets").value) || exercise.defaultSets || "",
    plannedReps: numberOrEmpty(document.getElementById("routineExerciseReps").value) || exercise.defaultReps || "",
    plannedWeight: document.getElementById("routineExerciseWeight").value.trim() || exercise.defaultWeight || "",
plannedUnit: document.getElementById("routineExerciseUnit").value || exercise.defaultUnit || "kg"
  };

  currentRoutineExercises.push(routineExercise);

  document.getElementById("routineExerciseSelect").value = "";
  document.getElementById("routineExerciseSets").value = "";
  document.getElementById("routineExerciseReps").value = "";
  document.getElementById("routineExerciseWeight").value = "";
  document.getElementById("routineExerciseUnit").value = "kg";

  renderRoutineDraftList();
}

function renderRoutineDraftList() {
  const draftList = document.getElementById("routineDraftList");

  if (!draftList) {
    return;
  }

  if (currentRoutineExercises.length === 0) {
    draftList.innerHTML = `
      <div class="empty-state">
        No exercises added to this routine yet.
      </div>
    `;
    return;
  }

  draftList.innerHTML = currentRoutineExercises.map((item, index) => {
    const pair = getSupersetPair(currentRoutineExercises, item);
    const number = supersetNumbers(currentRoutineExercises).get(item.supersetId);
    const detailParts = [];

    if (item.plannedSets !== "") {
      detailParts.push(`${item.plannedSets} sets`);
    }

    if (item.plannedReps !== "") {
      detailParts.push(`${item.plannedReps} reps`);
    }

   if (item.plannedWeight || item.plannedUnit === "bodyweight") {
  detailParts.push(`${escapeHTML(formatLoadWithUnit(item.plannedWeight, item.plannedUnit))}`);
}

    return `
      <div class="routine-draft-item">
        <div>
          <strong>${index + 1}. ${escapeHTML(item.name)}</strong>
          ${pair ? `<span class="gp-superset-badge">Superset ${number} · ${pair[0] === item ? "A" : "B"}</span>` : ""}
          <div class="routine-exercise-detail">
            ${detailParts.length ? detailParts.join(" • ") : "No plan entered"}
          </div>
        </div>

        <div class="routine-draft-actions">
  ${supersetAction("routine", index, currentRoutineExercises, item)}
  <button class="small-button" type="button" onclick="editRoutineDraftExercise('${item.draftId}')">
    Edit
  </button>

  <button class="danger-button" type="button" onclick="removeExerciseFromRoutineDraft('${item.draftId}')">
    Remove
  </button>
</div>
      </div>
    `;
  }).join("");
}

function removeExerciseFromRoutineDraft(draftId) {
  const item = currentRoutineExercises.find(exercise => exercise.draftId === draftId);
  clearSupersetLink(currentRoutineExercises, item);
  currentRoutineExercises = currentRoutineExercises.filter((item) => item.draftId !== draftId);
  renderRoutineDraftList();
}

function saveRoutineFromForm() {
  const routineId = document.getElementById("routineId").value;

  const routine = {
    id: routineId || crypto.randomUUID(),
    name: document.getElementById("routineName").value.trim(),
    focus: document.getElementById("routineFocus").value.trim(),
    notes: document.getElementById("routineNotes").value.trim(),
    exercises: currentRoutineExercises.map((item) => ({
      routineExerciseId: item.routineExerciseId || crypto.randomUUID(),
      supersetId: item.supersetId || undefined,
      supersetOrder: item.supersetOrder || undefined,
      exerciseId: item.exerciseId,
      name: item.name,
      type: item.type || "",
      muscleGroup: item.muscleGroup || "",
      plannedSets: item.plannedSets,
plannedReps: item.plannedReps,
plannedWeight: item.plannedWeight,
plannedUnit: item.plannedUnit || "kg"
    })),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (!routine.name) {
    alert("Please add a routine name.");
    return;
  }

  if (routine.exercises.length === 0) {
    alert("Please add at least one exercise to the routine.");
    return;
  }

  if (routineId) {
    const existingRoutine = gymPilotData.routines.find((item) => item.id === routineId);

    if (existingRoutine) {
      routine.createdAt = existingRoutine.createdAt || new Date().toISOString();
    }

    gymPilotData.routines = gymPilotData.routines.map((item) => {
      if (item.id === routineId) {
        return routine;
      }

      return item;
    });
  } else {
    gymPilotData.routines.push(routine);
  }

  sortRoutines();
  saveData();

renderDashboard();
renderRoutineBuilder();
populateWorkoutRoutineSelect();
populatePlannerRoutineSelect();
renderPlanner();
resetRoutineForm();
}

function renderRoutineBuilder() {
  const routineList = document.getElementById("routineList");
  const routineSummary = document.getElementById("routineSummary");

  if (!routineList) {
    return;
  }

  const routines = gymPilotData.routines || [];

  if (routineSummary) {
    const count = routines.length;
    routineSummary.textContent = `${count} saved ${count === 1 ? "routine" : "routines"}`;
  }

  renderRoutineDraftList();

  if (routines.length === 0) {
    routineList.innerHTML = `
      <div class="empty-state">
        No routines yet. Build your first one above.
      </div>
    `;
    return;
  }

  routineList.innerHTML = routines.map((routine) => {
    const routineExercises = routine.exercises || [];

    const exerciseRows = routineExercises.map((item, index) => {
      const detailParts = [];

      if (item.plannedSets !== "") {
        detailParts.push(`${item.plannedSets} sets`);
      }

      if (item.plannedReps !== "") {
        detailParts.push(`${item.plannedReps} reps`);
      }

      if (item.plannedWeight || item.plannedUnit === "bodyweight") {
  detailParts.push(`${escapeHTML(formatLoadWithUnit(item.plannedWeight, item.plannedUnit))}`);
}

      return `
        <div class="routine-exercise-row">
          <strong>${index + 1}. ${escapeHTML(item.name)}</strong>
          <div class="routine-exercise-detail">
            ${detailParts.length ? detailParts.join(" • ") : "No plan entered"}
          </div>
        </div>
      `;
    }).join("");

    return `
      <article class="routine-item">
        <div class="routine-item-header">
          <div>
            <h4>${escapeHTML(routine.name)}</h4>
            ${routine.focus ? `<div class="routine-focus">${escapeHTML(routine.focus)}</div>` : ""}
          </div>

          <span class="stat-chip">${routineExercises.length} ${routineExercises.length === 1 ? "exercise" : "exercises"}</span>
        </div>

        <div class="routine-exercise-list">
          ${exerciseRows}
        </div>

        ${routine.notes ? `<div class="routine-notes">${escapeHTML(routine.notes)}</div>` : ""}

        <div class="routine-actions">
          <button class="small-button" type="button" onclick="editRoutine('${routine.id}')">
            Edit
          </button>
          <button class="small-button" type="button" onclick="duplicateRoutine('${routine.id}')">
  Duplicate
</button>

          <button class="danger-button" type="button" onclick="deleteRoutine('${routine.id}')">
            Delete
          </button>
        </div>
      </article>
    `;
  }).join("");
}

function editRoutine(routineId) {
  const routine = gymPilotData.routines.find((item) => item.id === routineId);

  if (!routine) {
    return;
  }

  document.getElementById("routineId").value = routine.id;
  document.getElementById("routineName").value = routine.name || "";
  document.getElementById("routineFocus").value = routine.focus || "";
  document.getElementById("routineNotes").value = routine.notes || "";

  currentRoutineExercises = (routine.exercises || []).map((item) => ({
  draftId: crypto.randomUUID(),
  routineExerciseId: item.routineExerciseId || crypto.randomUUID(),
  supersetId: item.supersetId,
  supersetOrder: item.supersetOrder,
  exerciseId: item.exerciseId,
  name: item.name,
  type: item.type || "",
  muscleGroup: item.muscleGroup || "",
  plannedSets: item.plannedSets,
  plannedReps: item.plannedReps,
  plannedWeight: item.plannedWeight,
  plannedUnit: item.plannedUnit || "kg"
}));

  const saveButton = document.getElementById("saveRoutineButton");
  const cancelButton = document.getElementById("cancelEditRoutineButton");

  if (saveButton) {
    saveButton.textContent = "Update routine";
  }

  if (cancelButton) {
    cancelButton.classList.add("visible");
  }

  renderRoutineDraftList();

  document.getElementById("routines").scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function duplicateRoutine(routineId) {
  const original = gymPilotData.routines.find(
    (item) => item.id === routineId
  );

  if (!original) {
    return;
  }

  const now = new Date().toISOString();

  const duplicate = {
    ...original,

    id: crypto.randomUUID(),

    name: `${original.name} (Copy)`,

    exercises: (original.exercises || []).map((exercise) => ({
      ...exercise,
      routineExerciseId: crypto.randomUUID()
    })),

    createdAt: now,
    updatedAt: now
  };

  gymPilotData.routines.push(duplicate);

  sortRoutines();
  saveData();

  renderDashboard();
  renderRoutineBuilder();
  populateWorkoutRoutineSelect();
  populatePlannerRoutineSelect();
  renderPlanner();
}
function deleteRoutine(routineId) {
  openSavedItemDelete("routine", routineId);
}

function resetRoutineForm() {
  const form = document.getElementById("routineForm");
  const saveButton = document.getElementById("saveRoutineButton");
  const cancelButton = document.getElementById("cancelEditRoutineButton");

  if (form) {
    form.reset();
  }

  document.getElementById("routineId").value = "";

  currentRoutineExercises = [];

  if (saveButton) {
    saveButton.textContent = "Save routine";
  }

  if (cancelButton) {
    cancelButton.classList.remove("visible");
  }

  renderRoutineDraftList();
}

/* ---------------------------
   Workout Mode
---------------------------- */

function setupWorkoutMode() {
  const startButton = document.getElementById("startWorkoutButton");
  const clearButton = document.getElementById("clearWorkoutButton");
  const saveButton = document.getElementById("saveWorkoutButton");

  if (startButton) {
    startButton.addEventListener("click", () => {
      startWorkout();
    });
  }

  if (clearButton) {
    clearButton.addEventListener("click", () => {
      clearActiveWorkout();
    });
  }

  if (saveButton) {
    saveButton.addEventListener("click", () => {
      saveCompletedWorkout();
    });
  }

  const addExerciseSave = document.getElementById(
    "workoutAddExerciseSave"
  );

  if (addExerciseSave) {
    addExerciseSave.addEventListener(
      "click",
      addExerciseToActiveWorkout
    );
  }


  const addExerciseButton = document.getElementById(
    "addWorkoutExerciseButton"
  );

  const addExerciseClose = document.getElementById(
    "workoutAddExerciseClose"
  );

  const addExerciseCancel = document.getElementById(
    "workoutAddExerciseCancel"
  );

  const addExerciseBackdrop = document.getElementById(
    "workoutAddExerciseBackdrop"
  );

  if (addExerciseButton) {
    addExerciseButton.addEventListener(
      "click",
      openWorkoutAddExerciseModal
    );
  }

  [addExerciseClose, addExerciseCancel, addExerciseBackdrop]
    .forEach(button => {
      if (button) {
        button.addEventListener(
          "click",
          closeWorkoutAddExerciseModal
        );
      }
    });

  const swapClose = document.getElementById(
    "workoutSwapExerciseClose"
  );

  const swapCancel = document.getElementById(
    "workoutSwapExerciseCancel"
  );

  const swapBackdrop = document.getElementById(
    "workoutSwapExerciseBackdrop"
  );

  const swapSave = document.getElementById(
    "workoutSwapExerciseSave"
  );

  if (swapSave) {
    swapSave.addEventListener(
      "click",
      saveWorkoutExerciseSwap
    );
  }


  [swapClose, swapCancel, swapBackdrop].forEach(button => {
    if (button) {
      button.addEventListener(
        "click",
        closeWorkoutSwapExerciseModal
      );
    }
  });

  // REST TIMER BUTTON CONTROLS

  const restTimerStartPauseButton = document.getElementById(
    "restTimerStartPause"
  );

  const restTimerResetButton = document.getElementById(
    "restTimerReset"
  );

  if (restTimerStartPauseButton) {
    restTimerStartPauseButton.addEventListener(
      "click",
      startPauseRestTimer
    );
  }

  if (restTimerResetButton) {
    restTimerResetButton.addEventListener(
      "click",
      resetRestTimer
    );
  }

  document.querySelectorAll("[data-rest-seconds]").forEach(button => {
    button.addEventListener("click", () => {
      selectRestTimerDuration(
        Number(button.dataset.restSeconds)
      );
    });
  });


  // FLOATING REST TIMER BUTTONS

  const floatingStartButton = document.getElementById(
    "floatingRestTimerStartPause"
  );

  const floatingResetButton = document.getElementById(
    "floatingRestTimerReset"
  );

  if (floatingStartButton) {
    floatingStartButton.addEventListener(
      "click",
      startPauseRestTimer
    );
  }

  if (floatingResetButton) {
    floatingResetButton.addEventListener(
      "click",
      resetRestTimer
    );
  }

  renderRestTimer();

  window.addEventListener(
    "scroll",
    updateFloatingRestTimerVisibility,
    { passive: true }
  );

  window.addEventListener(
    "resize",
    updateFloatingRestTimerVisibility
  );


}

function setDefaultWorkoutDate() {
  const workoutDate = document.getElementById("workoutDate");

  if (!workoutDate) {
    return;
  }

  workoutDate.value = new Date().toISOString().slice(0, 10);
}

function populateWorkoutRoutineSelect() {
  const select = document.getElementById("workoutRoutineSelect");

  if (!select) {
    return;
  }

  const routines = gymPilotData.routines || [];

  if (routines.length === 0) {
    select.innerHTML = `<option value="">Create a routine first</option>`;
    select.disabled = true;
    return;
  }

  select.disabled = false;

  select.innerHTML = `
    <option value="">Choose routine</option>
    ${routines.map((routine) => {
      return `<option value="${routine.id}">${escapeHTML(routine.name)}</option>`;
    }).join("")}
  `;
}

const CARDIO_LABELS = Object.freeze({run: "Run", swim: "Swim", bike: "Bike"});

function isCardioType(type) {
  return type === "run" || type === "swim" || type === "bike";
}

function cardioDetails(workout) {
  return isCardioType(workout.activityType) ? (workout.cardio || workout.run) : null;
}

function getCardioPresets(type) {
  return (Array.isArray(gymPilotData.cardioPresets) ? gymPilotData.cardioPresets : [])
    .filter(preset => preset && (preset.profile || "Scott") === getActiveProfile() &&
      isCardioType(preset.activityType) && (!type || preset.activityType === type));
}

function saveCardioPresets(next, successMessage) {
  const old = gymPilotData.cardioPresets;
  gymPilotData.cardioPresets = next;
  const status = document.getElementById("cardioPresetStatus");
  try {
    saveData();
  } catch {
    gymPilotData.cardioPresets = old;
    status.textContent = "Could not save changes to presets on this device.";
    return false;
  }
  status.textContent = successMessage;
  renderCardioPresets();
  return true;
}

function renderCardioPresets() {
  const list = document.getElementById("cardioPresetList");
  list.replaceChildren();
  const presets = getCardioPresets();
  if (!presets.length) {
    list.textContent = "No cardio presets yet.";
    return;
  }
  for (const preset of presets) {
    const row = document.createElement("div");
    row.className = "planner-day-entry";
    const name = document.createElement("strong");
    name.textContent = preset.name;
    const summary = document.createElement("span");
    summary.textContent = CARDIO_LABELS[preset.activityType] + (preset.target ? " • " + preset.target : "");
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary-button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove preset " + preset.name);
    remove.addEventListener("click", () => {
      if (!confirm("Remove this preset? Activities already planned from it will stay in Planner.")) return;
      saveCardioPresets(gymPilotData.cardioPresets.filter(item => item !== preset), "Preset removed.");
    });
    row.append(name, summary, remove);
    list.append(row);
  }
}

function setupCardioPresets() {
  const form = document.getElementById("cardioPresetForm");
  form.addEventListener("submit", event => {
    event.preventDefault();
    const activityType = document.getElementById("cardioPresetType").value;
    const name = document.getElementById("cardioPresetName").value.trim();
    const target = document.getElementById("cardioPresetTarget").value.trim();
    if (!name || !isCardioType(activityType)) {
      document.getElementById("cardioPresetStatus").textContent = "Enter a preset name.";
      return;
    }
    const all = Array.isArray(gymPilotData.cardioPresets) ? gymPilotData.cardioPresets : [];
    const preset = {id: crypto.randomUUID(), profile: getActiveProfile(), activityType, name, target};
    if (saveCardioPresets([...all, preset], "Preset saved.")) {
      form.reset();
      document.getElementById("cardioPresetType").value = activityType;
    }
  });
  renderCardioPresets();
}

function showWorkoutPlanDetails() {
  const box = document.getElementById("cardioPlannedDetails");
  const date = document.getElementById("workoutDate").value;
  const type = document.getElementById("workoutActivity").value;
  const plan = plannedWorkouts.find(item => item.id === openedRunPlanId && item.activityType === type &&
    item.date === date && (item.profile || "Scott") === getActiveProfile() && !isPlannerEntryComplete(item));
  box.replaceChildren();
  box.hidden = !plan || (!plan.name && !plan.target);
  if (box.hidden) return;
  if (plan.name) {
    const name = document.createElement("strong");
    name.textContent = plan.name;
    box.append(name);
  }
  if (plan.target) {
    const target = document.createElement("p");
    target.textContent = "Planned target: " + plan.target;
    box.append(target);
  }
}

function unitPreferenceKey(type) {
  return type === "bike" ? "bikeUnits" : "runUnits";
}

function setPreferredRunUnit() {
  const select = document.getElementById("runDistanceUnit");
  const type = document.getElementById("workoutActivity")?.value;
  if (!select) return;
  const isSwim = type === "swim";
  for (const option of select.options) {
    option.hidden = isSwim ? option.value !== "m" : option.value === "m";
    option.disabled = option.hidden;
  }
  select.value = isSwim ? "m" :
    gymPilotData.settings[unitPreferenceKey(type)]?.[getActiveProfile()] === "km" ? "km" : "mi";
  select.disabled = isSwim;
}

function showWorkoutActivity() {
  const type = document.getElementById("workoutActivity").value;
  const isCardio = isCardioType(type);
  document.getElementById("gymRoutineField").hidden = isCardio;
  document.getElementById("gymWorkoutActions").hidden = isCardio;
  document.getElementById("activeWorkoutCard").hidden = isCardio;
  document.getElementById("runWorkoutCard").hidden = !isCardio;
  document.getElementById("garminRunImport").hidden = type !== "run";
  document.getElementById("swimLapsField").hidden = type !== "swim";
  document.getElementById("swimLaps").disabled = type !== "swim";
  if (isCardio) {
    setPreferredRunUnit();
    document.getElementById("saveCardioButton").textContent = "Save " + CARDIO_LABELS[type].toLowerCase();
  }
  showWorkoutPlanDetails();
}

function setupRunLogging() {
  document.getElementById("workoutActivity").addEventListener("change", () => {
    openedRunPlanId = null;
    clearGarminDraft();
    document.getElementById("runWorkoutForm").reset();
    document.getElementById("runSaveFeedback").hidden = true;
    showWorkoutActivity();
  });
  document.getElementById("viewRunHistory").addEventListener("click", openRunHistory);
  document.getElementById("workoutDate").addEventListener("change", showWorkoutPlanDetails);
  document.getElementById("runWorkoutForm").addEventListener("submit", saveRun);
  setPreferredRunUnit();
  showWorkoutActivity();
}

function openRunHistory() {
  showScreen("history");
  document.getElementById("showHistoryTab").click();
}

function clearGarminDraft() {
  window.gymGarminDraft = null;
  const node = document.getElementById("garminFitStatus");
  if (node) node.hidden = true;
}
function hasGarminRun(key, profile) {
  return gymPilotData.completedWorkouts.some(w =>
    w.garminImportKey === key && (w.profile || "Scott") === profile);
}
function gymCardioMetrics(workout) {
  const d = workout.cardio || {};
  const factors = {m:1, km:1000, mi:1609.344};
  if (!Object.hasOwn(factors, d.unit)) return null;
  const exact = d.distanceMetres ?? Number(d.distance) * factors[d.unit];
  const metres = Math.round(exact);
  const seconds = Number.isSafeInteger(d.durationSeconds) ? d.durationSeconds : Math.round(Number(d.duration)*60);
  if (!Number.isSafeInteger(metres) || metres <= 0 || !Number.isSafeInteger(seconds) || seconds <= 0) return null;
  return {metres,seconds,workout};
}
function collectGymCardioPbs(workouts, profile, type) {
  let longest = null;
  const fastest = new Map();
  for (const workout of workouts) {
    if (workout.activityType !== type || (workout.profile || "Scott") !== profile) continue;
    const row = gymCardioMetrics(workout);
    if (!row) continue;
    if (!longest || row.metres > longest.metres || (row.metres === longest.metres && row.seconds < longest.seconds)) longest = row;
    if (!fastest.has(row.metres) || row.seconds < fastest.get(row.metres).seconds) fastest.set(row.metres,row);
  }
  return {longest, fastest:[...fastest.values()].sort((a,b)=>a.metres-b.metres)};
}
function gymPbDistance(row, type) {
  const unit = type === "swim" ? "m" : row.workout.cardio.unit;
  const factor = unit === "mi" ? 1609.344 : unit === "km" ? 1000 : 1;
  return (row.metres/factor).toLocaleString("en-GB",{maximumFractionDigits:3})+" "+unit;
}
function renderCardioPbs() {
  const list = document.getElementById("cardioPbList");
  if (!list) return;
  const profile = getActiveProfile();
  document.getElementById("cardioPbProfile").textContent = profile + "’s records";
  list.innerHTML = ["run","bike","swim"].map(type => {
    const {longest,fastest} = collectGymCardioPbs(gymPilotData.completedWorkouts,profile,type);
    const record = row => escapeHTML(gymPbDistance(row,type)+" • "+formatCardioDuration({durationSeconds:row.seconds}));
    return '<div class="cardio-pb-sport"><h4>'+CARDIO_LABELS[type]+'</h4>'+
      (!longest ? '<p>No sessions with distance yet.</p>' :
      '<p><strong>Longest:</strong> '+record(longest)+'</p><details><summary>Fastest by distance</summary>'+
      fastest.map(row=>'<p>'+record(row)+'</p>').join("")+'</details>')+'</div>';
  }).join("");
}
function setupGarminFitImport() {
  window.gymGarminDraft = null;
  const button = document.getElementById("garminFitButton");
  const input = document.getElementById("garminFitFile");
  const status = document.getElementById("garminFitStatus");
  const activity = document.getElementById("workoutActivity");
  button.addEventListener("click",()=>{ if (activity.value === "run") input.click(); });
  input.addEventListener("change",async()=>{
    const file = input.files[0];
    input.value = "";
    if (!file || activity.value !== "run") return;
    const profile = getActiveProfile();
    status.hidden = false;
    status.textContent = "Reading FIT file…";
    button.disabled = true;
    try {
      const {readGarminRun} = await import("./garmin-run.mjs");
      const data = await readGarminRun(file);
      if (activity.value !== "run" || getActiveProfile() !== profile || !document.getElementById("workout").classList.contains("active")) return;
      if (hasGarminRun(data.key,profile)) {
        status.textContent = "That Garmin run is already in History.";
        return;
      }
      const unit = document.getElementById("runDistanceUnit").value;
      const distanceField = Number((data.metres / (unit === "mi" ? 1609.344 : 1000)).toFixed(5));
      window.gymGarminDraft = {...data,profile,unit,distanceField};
      document.getElementById("workoutDate").value = data.date;
      document.getElementById("cardioHours").value = Math.floor(data.seconds / 3600);
      document.getElementById("runDuration").value = Math.floor(data.seconds / 60) % 60;
      document.getElementById("cardioSeconds").value = data.seconds % 60;
      document.getElementById("runDistance").value = distanceField;
      status.hidden = false;
      status.textContent = "Garmin run loaded. Check the details, then tap Save run.";
      showWorkoutPlanDetails();
    } catch (e) {
      status.textContent = e?.message && e.message.startsWith("GARMIN: ") ? e.message.slice(8) : "Couldn’t read this FIT file. Export one completed run from Garmin Connect and try again.";
    } finally {
      button.disabled = false;
    }
  });
}

function saveRun(event) {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const date = document.getElementById("workoutDate").value;
  const durationParts = ["cardioHours", "runDuration", "cardioSeconds"].map(id => {
    const field = document.getElementById(id);
    return field.value === "" ? 0 : field.valueAsNumber;
  });
  const [hours, minutes, seconds] = durationParts;
  const validTime = durationParts.every(value => Number.isSafeInteger(value) && value >= 0) &&
    hours <= 999 && minutes < 60 && seconds < 60;
  const durationSeconds = hours * 3600 + minutes * 60 + seconds;
  const distanceField = document.getElementById("runDistance");
  const distance = distanceField.value ? distanceField.valueAsNumber : null;
  const type = document.getElementById("workoutActivity").value;
  if (!isCardioType(type)) return;
  const name = CARDIO_LABELS[type];
  const lapsField = document.getElementById("swimLaps");
  const laps = type === "swim" && lapsField.value !== "" ? lapsField.valueAsNumber : null;
  const unit = type === "swim" ? "m" :
    document.getElementById("runDistanceUnit").value === "km" ? "km" : "mi";
  const unitKey = unitPreferenceKey(type);
  const profile = getActiveProfile();
  const status = document.getElementById("runSaveMessage");
  document.getElementById("runSaveFeedback").hidden = false;
  document.getElementById("viewRunHistory").hidden = true;
  if (!date || !validTime || durationSeconds <= 0 ||
      (distance !== null && (!Number.isFinite(distance) || distance <= 0)) ||
      (laps !== null && (!Number.isSafeInteger(laps) || laps < 1 || laps > 99999))) {
    status.textContent = "Enter a date and a duration above zero. Distance and laps are optional.";
    return;
  }
  const plan = plannedWorkouts.find(item => item.id === openedRunPlanId && item.activityType === type &&
    item.date === date && (item.profile || "Scott") === profile && !isPlannerEntryComplete(item));
  const garmin = window.gymGarminDraft?.profile === profile && type === "run" ? window.gymGarminDraft : null;
  if (garmin && hasGarminRun(garmin.key, profile)) {
    status.textContent = "That Garmin run is already in History.";
    return;
  }
  const run = {
    ...(garmin ? {garminImportKey: garmin.key} : {}),
    ...(plan ? {plannedWorkoutId: plan.id} : {}),
    id: crypto.randomUUID(), activityType: type, routineId: null, routineName: plan?.name || name,
    date, profile, exercises: [], completedAt: new Date().toISOString(),
    cardio: {
      duration: durationSeconds / 60, durationSeconds, distance, unit,
      ...(garmin && garmin.distanceField === distance && garmin.unit === unit ? {distanceMetres: garmin.metres} : {}),
      ...(laps !== null ? {laps} : {}),
      notes: document.getElementById("runNotes").value.trim()
    }
  };
  const oldUnits = gymPilotData.settings[unitKey];
  if (type !== "swim") gymPilotData.settings[unitKey] = {...oldUnits, [profile]: unit};
  gymPilotData.completedWorkouts.unshift(run);
  try {
    saveData();
  } catch (error) {
    gymPilotData.completedWorkouts.shift();
    if (type !== "swim") gymPilotData.settings[unitKey] = oldUnits;
    status.textContent = "Could not save this " + name.toLowerCase() + " on this device. Your entries are still in the form.";
    return;
  }
  form.reset();
  clearGarminDraft();
  setPreferredRunUnit();
  openedRunPlanId = null;
  showWorkoutPlanDetails();
  status.textContent = name + " saved: " + formatRunDetails(run) + ".";
  document.getElementById("viewRunHistory").hidden = false;
  renderDashboard();
  renderHistory();
  renderPlanner();
}

function formatCardioDuration(details) {
  const total = Number.isSafeInteger(details.durationSeconds)
    ? details.durationSeconds : Math.round(Number(details.duration) * 60);
  if (!Number.isFinite(total) || total < 0) return "Time not recorded";
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return [hours ? hours + " h" : "", minutes ? minutes + " min" : "",
    seconds ? seconds + " sec" : ""].filter(Boolean).join(" ") || "0 sec";
}

function formatRunDetails(workout) {
  const details = cardioDetails(workout);
  const {distance, unit, laps} = details;
  const parts = [];
  if (distance != null) {
    parts.push(distance + (unit === "m" ? " m" : unit === "km" ? " km" : distance === 1 ? " mile" : " miles"));
  }
  if (workout.activityType === "swim" && Number.isSafeInteger(laps) && laps > 0) {
    parts.push(laps + (laps === 1 ? " lap" : " laps"));
  }
  parts.push(formatCardioDuration(details));
  return parts.join(" • ");
}

function startWorkout() {

  // Protect an existing workout from being replaced
  if (activeWorkout) {
    alert(
      "You already have a workout in progress. " +
      "Please finish or clear it before starting another."
    );
    return;
  }

  const routineId = document.getElementById("workoutRoutineSelect").value;
  const workoutDate = document.getElementById("workoutDate").value || new Date().toISOString().slice(0, 10);

  if (!routineId) {
    alert("Choose a routine to start.");
    return;
  }

  const routine = gymPilotData.routines.find((item) => item.id === routineId);

  if (!routine) {
    alert("Could not find that routine.");
    return;
  }

  document.getElementById("workoutActivity").value = "gym";
  showWorkoutActivity();
  activeWorkout = {
  id: crypto.randomUUID(),
  profile: getActiveProfile(),
  routineId: routine.id,
  routineName: routine.name,
  date: workoutDate,
  startedAt: new Date().toISOString(),
    exercises: (routine.exercises || []).map((exercise) => {
      const setCount = Number(exercise.plannedSets) || 1;

      return {
        workoutExerciseId: crypto.randomUUID(),
        supersetId: exercise.supersetId,
        supersetOrder: exercise.supersetOrder,
        exerciseId: exercise.exerciseId,
        name: exercise.name,
        type: exercise.type || "",
        muscleGroup: exercise.muscleGroup || "",
        plannedSets: exercise.plannedSets,
plannedReps: exercise.plannedReps,
plannedWeight: exercise.plannedWeight,
plannedUnit: exercise.plannedUnit || "kg",
sets: Array.from({ length: setCount }, (_, index) => ({
  setId: crypto.randomUUID(),
  setNumber: index + 1,
  completed: false,
  actualReps: exercise.plannedReps || "",
  actualWeight: exercise.plannedWeight || "",
  actualUnit: exercise.plannedUnit || "kg"
}))
      };
    })
  };

    saveActiveWorkout();
  renderWorkoutMode();
}

/* =====================================
   GYMPILOT — REST TIMER ENGINE
   ===================================== */

let restTimerDuration = 90;
let restTimerRemaining = 90;
let restTimerEndTime = null;
let restTimerInterval = null;
let restTimerRunning = false;

function formatRestTime(seconds) {
  const safeSeconds = Math.max(0, Math.ceil(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;

  return (
    String(minutes).padStart(2, "0") +
    ":" +
    String(remainder).padStart(2, "0")
  );
}

function renderRestTimer() {
  const display = document.getElementById("restTimerDisplay");
  const startButton = document.getElementById("restTimerStartPause");
  const status = document.getElementById("restTimerStatus");

  if (!display || !startButton || !status) return;

  display.textContent = formatRestTime(restTimerRemaining);

  // Keep the floating timer synchronised
  const floatingDisplay = document.getElementById(
    "floatingRestTimerDisplay"
  );

  const floatingStartButton = document.getElementById(
    "floatingRestTimerStartPause"
  );

  if (floatingDisplay) {
    floatingDisplay.textContent = formatRestTime(restTimerRemaining);

    floatingDisplay.classList.toggle(
      "finished",
      !restTimerRunning && restTimerRemaining === 0
    );
  }

  if (floatingStartButton) {
    floatingStartButton.textContent = restTimerRunning
      ? "Pause"
      : restTimerRemaining === 0
        ? "Start again"
        : restTimerRemaining < restTimerDuration
          ? "Resume"
          : "Start";
  }


  display.classList.toggle(
    "finished",
    !restTimerRunning && restTimerRemaining === 0
  );

  startButton.textContent = restTimerRunning
    ? "Pause"
    : restTimerRemaining === 0
      ? "Start again"
      : restTimerRemaining < restTimerDuration
        ? "Resume"
        : "Start";

  status.textContent = restTimerRunning
    ? "Rest countdown running..."
    : restTimerRemaining === 0
      ? "Rest complete! Ready for your next set."
      : restTimerRemaining < restTimerDuration
        ? "Timer paused."
        : "Ready when you are.";

  document.querySelectorAll("[data-rest-seconds]").forEach(button => {
    button.classList.toggle(
      "active",
      Number(button.dataset.restSeconds) === restTimerDuration
    );
  });
}

function tickRestTimer() {
  if (!restTimerRunning || restTimerEndTime === null) return;

  restTimerRemaining = Math.max(
    0,
    Math.ceil((restTimerEndTime - Date.now()) / 1000)
  );

  
  if (restTimerRemaining === 0) {
    restTimerRunning = false;
    restTimerEndTime = null;
    clearInterval(restTimerInterval);
    restTimerInterval = null;

    // Double vibration when rest finishes
    if ("vibrate" in navigator) {
      navigator.vibrate([200, 120, 200]);
    }
  }


  renderRestTimer();
}

function startPauseRestTimer() {
  if (restTimerRunning) {
    tickRestTimer();

    if (!restTimerRunning) return;

    restTimerRunning = false;
    restTimerEndTime = null;
    clearInterval(restTimerInterval);
    restTimerInterval = null;

    renderRestTimer();
    return;
  }

  if (restTimerRemaining === 0) {
    restTimerRemaining = restTimerDuration;
  }

  restTimerEndTime = Date.now() + restTimerRemaining * 1000;
  restTimerRunning = true;

  clearInterval(restTimerInterval);
  restTimerInterval = setInterval(tickRestTimer, 250);

  renderRestTimer();
}

function resetRestTimer() {
  clearInterval(restTimerInterval);
  restTimerInterval = null;
  restTimerRunning = false;
  restTimerEndTime = null;
  restTimerRemaining = restTimerDuration;

  renderRestTimer();
}

function selectRestTimerDuration(seconds) {
  if (![30, 60, 90, 120, 180].includes(seconds)) return;

  restTimerDuration = seconds;
  resetRestTimer();
}


function updateFloatingRestTimerVisibility() {
  const floatingTimer = document.getElementById(
    "floatingRestTimer"
  );

  const mainTimer = document.getElementById(
    "workoutRestTimer"
  );

  if (!floatingTimer || !mainTimer) return;

  if (!activeWorkout || mainTimer.classList.contains("hidden")) {
    floatingTimer.classList.add("hidden");
    return;
  }

  const timerPosition = mainTimer.getBoundingClientRect();

  // Show floating timer once main timer has scrolled above screen
  const shouldFloat = timerPosition.bottom < 0;

  floatingTimer.classList.toggle("hidden", !shouldFloat);
}



function getSupersetPair(exercises, item) {
  if (!item || !item.supersetId) return null;
  const pair = exercises.filter(exercise => exercise.supersetId === item.supersetId);
  return pair.length === 2 ? pair.sort((a, b) => (a.supersetOrder || 0) - (b.supersetOrder || 0)) : null;
}

function supersetNumbers(exercises) {
  const numbers = new Map();
  for (const exercise of exercises) {
    if (!numbers.has(exercise.supersetId) && getSupersetPair(exercises, exercise)) {
      numbers.set(exercise.supersetId, numbers.size + 1);
    }
  }
  return numbers;
}

function clearSupersetLink(exercises, item) {
  const pair = getSupersetPair(exercises, item) || (item ? [item] : []);
  for (const exercise of pair) {
    delete exercise.supersetId;
    delete exercise.supersetOrder;
  }
}

function supersetRoutineCount(item) {
  const count = Number(item.plannedSets);
  return Number.isInteger(count) && count > 0 ? Math.min(count, 100) : 1;
}

function supersetAction(context, index, exercises, exercise) {
  const pair = getSupersetPair(exercises, exercise);
  if (pair) return `<button type="button" class="secondary-button" onclick="unlinkGymSuperset('${context}', ${index})">Unlink</button>`;
  if (!exercises.some(item => item !== exercise && !getSupersetPair(exercises, item))) return "";
  return `<button type="button" class="secondary-button" onclick="openSupersetDialog('${context}', ${index})">Pair exercise</button>`;
}

function supersetExercises(context) {
  return context === "routine" ? currentRoutineExercises : activeWorkout?.exercises;
}

function saveSupersetChange(context) {
  if (context === "routine") renderRoutineDraftList();
  else {
    saveActiveWorkout();
    renderWorkoutMode();
    updateSaveStatus("Saved");
  }
}

function unlinkGymSuperset(context, index) {
  const items = supersetExercises(context);
  if (!items?.[index]) return;
  clearSupersetLink(items, items[index]);
  saveSupersetChange(context);
}

function extendSupersetSets(exercise, count) {
  while (exercise.sets.length < count) {
    const last = exercise.sets.at(-1);
    exercise.sets.push({
      setId: crypto.randomUUID(), setNumber: exercise.sets.length + 1, completed: false,
      actualReps: last ? last.actualReps : (exercise.plannedReps || ""),
      actualWeight: last ? last.actualWeight : (exercise.plannedWeight || ""),
      actualUnit: last ? last.actualUnit : (exercise.plannedUnit || "kg")
    });
  }
  exercise.plannedSets = exercise.sets.length;
}

let supersetDraft = null;
function openSupersetDialog(context, index) {
  const exercises = supersetExercises(context);
  const first = exercises?.[index];
  if (!first || getSupersetPair(exercises, first)) return;
  supersetDraft = {context, first, workoutId: activeWorkout?.id};
  const select = document.getElementById("supersetPartner");
  select.replaceChildren(new Option("Choose second exercise", ""));
  exercises.forEach((item, i) => {
    if (item !== first && !getSupersetPair(exercises, item)) select.add(new Option(item.name, String(i)));
  });
  document.getElementById("supersetPairHint").textContent = "Exercise A: " + first.name;
  document.getElementById("supersetDialog").showModal();
}

function setupSupersetDialog() {
  const dialog = document.getElementById("supersetDialog");
  document.getElementById("supersetCancel").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { if (!dialog.open) supersetDraft = null; });
  document.getElementById("supersetForm").addEventListener("submit", event => {
    event.preventDefault();
    if (!supersetDraft) return;
    const {context, first, workoutId} = supersetDraft;
    const exercises = supersetExercises(context);
    const value = document.getElementById("supersetPartner").value;
    if (!value || !exercises?.includes(first) || (context === "workout" && workoutId !== activeWorkout?.id)) return;
    const second = exercises[Number(value)];
    if (!second || second === first || getSupersetPair(exercises, first) || getSupersetPair(exercises, second)) return;
    const pair = [first, second];
    const id = crypto.randomUUID();
    const rounds = Math.max(...pair.map(item => context === "routine" ? supersetRoutineCount(item) : item.sets.length));
    pair.forEach((item, index) => {
      item.supersetId = id;
      item.supersetOrder = index + 1;
      if (context === "routine") item.plannedSets = rounds;
      else extendSupersetSets(item, rounds);
    });
    dialog.close();
    saveSupersetChange(context);
  });
}

function changeSupersetRound(index, add) {
  const exercises = activeWorkout?.exercises;
  const pair = exercises && getSupersetPair(exercises, exercises[index]);
  if (!pair) return;
  const rounds = Math.max(...pair.map(item => item.sets.length));
  if (add) {
    if (rounds >= 100) return;
    pair.forEach(item => extendSupersetSets(item, rounds + 1));
  } else {
    if (rounds <= 1 || pair.some(item => item.sets[rounds - 1]?.completed)) return;
    pair.forEach(item => {
      if (item.sets.length === rounds) item.sets.pop();
      item.plannedSets = item.sets.length;
    });
  }
  saveSupersetChange("workout");
}

function renderSupersetCard(pair, number, index) {
  const rounds = Math.max(...pair.map(item => item.sets.length));
  const done = Array.from({length:rounds}, (_, i) => pair.every(item => item.sets[i]?.completed)).filter(Boolean).length;
  const lastComplete = pair.some(item => item.sets[rounds - 1]?.completed);
  return `<article class="workout-exercise-card gp-superset-card">
    <div class="workout-exercise-heading">
      <h4 class="gp-superset-kicker">Superset ${number}</h4>
      <span>${done} of ${rounds} rounds complete</span>
    </div>
    <p class="routine-exercise-detail">Do A, then B. Rest starts after both sets are ticked.</p>
    ${Array.from({length:rounds}, (_, i) => {
      const completed = pair.filter(item => item.sets[i]?.completed).length;
      return `<section class="gp-superset-round" aria-label="Round ${i + 1}">
        <h5>Round ${i + 1} <span class="gp-superset-badge">${completed}/2 done</span></h5>
        ${pair.map((exercise,j) => `<strong class="gp-superset-name">${j ? "B" : "A"} · ${escapeHTML(exercise.name)}</strong>
          ${exercise.sets[i] ? renderWorkoutSetRow(exercise, exercise.sets[i], j ? "B" : "A", true) : "<p>No set for this round.</p>"}`).join("")}
      </section>`;
    }).join("")}
    <div class="gp-superset-tools">
      <button type="button" class="secondary-button" onclick="changeSupersetRound(${index},true)" ${rounds >= 100 ? "disabled" : ""}>+ Add round</button>
      <button type="button" class="secondary-button" onclick="changeSupersetRound(${index},false)" ${rounds <= 1 || lastComplete ? "disabled" : ""}>− Remove round</button>
      <button type="button" class="secondary-button" onclick="unlinkGymSuperset('workout',${index})">Unlink</button>
    </div>
  </article>`;
}

function renderWorkoutSetRow(exercise, set, label = "Set " + set.setNumber, paired = false) {
      return `
        <div class="workout-set-row">
          <label class="workout-set-check">
            <input
              type="checkbox"
              ${set.completed ? "checked" : ""}
              data-superset-set="${escapeHTML(set.setId)}"
              aria-label="${escapeHTML(label + (paired ? " " + exercise.name : ""))}"
              onchange="updateWorkoutSet('${exercise.workoutExerciseId}', '${set.setId}', 'completed', this.checked)"
            />
            ${escapeHTML(label)}
          </label>

          <label>
            Reps
            <input
              type="number"
              min="0"
              step="1"
              value="${escapeHTML(set.actualReps)}"
              oninput="updateWorkoutSet('${exercise.workoutExerciseId}', '${set.setId}', 'actualReps', this.value)"
            />
          </label>

          
<label>
  KG / Time
  <input type="text"
    value="${escapeHTML(set.actualWeight)}"
    oninput="updateWorkoutSet('${exercise.workoutExerciseId}', '${set.setId}', 'actualWeight', this.value)" />
</label>

        </div>
      `;
}

function renderWorkoutMode() {
  const title = document.getElementById("activeWorkoutTitle");
  const summary = document.getElementById("activeWorkoutSummary");
  const list = document.getElementById("activeWorkoutList");
  const saveButton = document.getElementById("saveWorkoutButton");
  const addActions = document.getElementById("workoutAddActions");
  const restTimer = document.getElementById("workoutRestTimer");


  if (!title || !summary || !list || !saveButton) {
    return;
  }

  if (!activeWorkout) {
    title.textContent = "No active workout";
    summary.textContent = "Choose a routine above to begin.";
    list.innerHTML = "";

    saveButton.classList.remove("visible");

    if (addActions) {
      addActions.classList.add("hidden");
    }
    if (restTimer) {
  restTimer.classList.add("hidden");
}
updateFloatingRestTimerVisibility();
    return;

  }

  title.textContent = activeWorkout.routineName;
  summary.textContent =
    `Training as ${profileLabel(activeWorkout.profile)} • Workout date: ${formatDate(activeWorkout.date)}`;

  saveButton.classList.add("visible");
  if (addActions) {
    addActions.classList.remove("hidden");
  }
  if (restTimer) {
  restTimer.classList.remove("hidden");
}



  const numbers = supersetNumbers(activeWorkout.exercises);
  const emitted = new Set();
  list.innerHTML = activeWorkout.exercises.map((exercise) => {
    const index = activeWorkout.exercises.indexOf(exercise);
    const pair = getSupersetPair(activeWorkout.exercises, exercise);
    if (pair) {
      if (emitted.has(exercise.supersetId)) return "";
      emitted.add(exercise.supersetId);
      return renderSupersetCard(pair, numbers.get(exercise.supersetId), index);
    }
    const setRows = exercise.sets.map(set => renderWorkoutSetRow(exercise, set)).join("");

    return `
      <article class="workout-exercise-card">

       
        <div class="workout-exercise-heading">
          <h4>${escapeHTML(exercise.name)}</h4>

          <div class="workout-exercise-actions">
            ${supersetAction("workout", index, activeWorkout.exercises, exercise)}

            <button
              type="button"
              class="secondary-button workout-swap-button"
              onclick="openWorkoutSwapExerciseModal('${exercise.workoutExerciseId}')"
              ${exercise.sets.some(set => set.completed) ? "disabled" : ""}
              title="${exercise.sets.some(set => set.completed)
                ? "Completed sets cannot be swapped. Add another exercise instead."
                : "Swap this exercise"}"
            >
              Swap exercise
            </button>

            <button
              type="button"
              class="secondary-button workout-remove-button"
              onclick="removeActiveWorkoutExercise('${exercise.workoutExerciseId}')"
            >
              Remove exercise
            </button>

          </div>
        </div>


        <div class="routine-exercise-detail">
          Planned: ${exercise.plannedSets || "?"} sets
          ${exercise.plannedReps ? ` • ${escapeHTML(exercise.plannedReps)} reps` : ""}
          ${exercise.plannedWeight || exercise.plannedUnit === "bodyweight"
            ? ` • ${escapeHTML(formatLoadWithUnit(exercise.plannedWeight, exercise.plannedUnit))}`
            : ""}
        </div>

       
        <div class="workout-set-list">
          ${setRows}
        </div>

        <!-- LIVE WORKOUT SET CONTROLS -->
        <div class="form-actions workout-set-actions">

          <button
            type="button"
            class="secondary-button"
            onclick="removeActiveWorkoutSet('${exercise.workoutExerciseId}')"
          >
            − Remove set
          </button>

          <button
            type="button"
            class="secondary-button"
            onclick="addActiveWorkoutSet('${exercise.workoutExerciseId}')"
          >
            + Add set
          </button>

        </div>

      </article>

    `;
  }).join("");
    updateFloatingRestTimerVisibility();
}


let workoutExerciseToSwapId = null;

function openWorkoutSwapExerciseModal(workoutExerciseId) {
  if (!activeWorkout) return;

  const exercise = activeWorkout.exercises.find(
    item => item.workoutExerciseId === workoutExerciseId
  );

  if (!exercise) return;

  if (exercise.sets.some(set => set.completed)) {
    alert("This exercise has completed sets. Add another exercise instead.");
    return;
  }

  const modal = document.getElementById("workoutSwapExerciseModal");
  const select = document.getElementById("workoutSwapExerciseSelect");

  if (!modal || !select) return;

  workoutExerciseToSwapId = workoutExerciseId;

  document.getElementById("workoutSwapExerciseName").textContent =
    "Replacing: " + exercise.name;

  const libraryExercises = gymPilotData.exercises || [];

  select.innerHTML = `
    <option value="">Choose replacement exercise</option>
    ${libraryExercises.map(item => `
      <option value="${escapeHTML(item.id)}">
        ${escapeHTML(item.name)}
      </option>
    `).join("")}
  `;

  select.disabled = libraryExercises.length === 0;

  document.getElementById("workoutSwapSets").value = exercise.sets.length;
  document.getElementById("workoutSwapSets").readOnly = !!getSupersetPair(activeWorkout.exercises, exercise);

  document.getElementById("workoutSwapReps").value =
    exercise.plannedReps ?? "";

  document.getElementById("workoutSwapWeight").value =
    exercise.plannedWeight ?? "";

  document.getElementById("workoutSwapUnit").value =
    exercise.plannedUnit || "kg";

  modal.classList.remove("hidden");
}

function closeWorkoutSwapExerciseModal() {
  const modal = document.getElementById("workoutSwapExerciseModal");

  if (modal) {
    modal.classList.add("hidden");
  }

  workoutExerciseToSwapId = null;
}


function openWorkoutAddExerciseModal() {
  if (!activeWorkout) {
    return;
  }

  const modal = document.getElementById("workoutAddExerciseModal");
  const select = document.getElementById("workoutAddExerciseSelect");

  if (!modal || !select) {
    return;
  }

  const exercises = gymPilotData.exercises || [];

  select.innerHTML = `
    <option value="">Choose exercise</option>
    ${exercises.map(exercise => `
      <option value="${escapeHTML(exercise.id)}">
        ${escapeHTML(exercise.name)}
      </option>
    `).join("")}
  `;

  select.disabled = exercises.length === 0;

  document.getElementById("workoutAddSets").value = 3;
  document.getElementById("workoutAddReps").value = 10;
  document.getElementById("workoutAddWeight").value = "";
  document.getElementById("workoutAddUnit").value = "kg";

  modal.classList.remove("hidden");
}

function closeWorkoutAddExerciseModal() {
  const modal = document.getElementById("workoutAddExerciseModal");

  if (modal) {
    modal.classList.add("hidden");
  }
}

function addExerciseToActiveWorkout() {
  if (!activeWorkout) {
    return;
  }

  const exerciseId = document.getElementById(
    "workoutAddExerciseSelect"
  ).value;

  const setsInput = document.getElementById("workoutAddSets");
  const repsInput = document.getElementById("workoutAddReps");
  const weightInput = document.getElementById("workoutAddWeight");
  const unitInput = document.getElementById("workoutAddUnit");

  const exercise = (gymPilotData.exercises || []).find(
    item => item.id === exerciseId
  );

  if (!exercise) {
    alert("Please choose an exercise.");
    return;
  }

  const plannedSets = Number(setsInput.value);
  const plannedReps = repsInput.value;
  const plannedWeight = weightInput.value;
  const plannedUnit = unitInput.value;

  if (
    !Number.isInteger(plannedSets) ||
    plannedSets < 1 ||
    plannedSets > 100
  ) {
    alert("Please enter a valid number of sets.");
    return;
  }

  if (
    plannedReps === "" ||
    !Number.isInteger(Number(plannedReps)) ||
    Number(plannedReps) < 0
  ) {
    alert("Please enter valid planned reps.");
    return;
  }

  if (
    plannedWeight !== "" &&
    (!Number.isFinite(Number(plannedWeight)) ||
      Number(plannedWeight) < 0)
  ) {
    alert("Please enter a valid planned load.");
    return;
  }

  const newExercise = {
    workoutExerciseId: crypto.randomUUID(),
    exerciseId: exercise.id,
    name: exercise.name,
    type: exercise.type || "",
    muscleGroup: exercise.muscleGroup || "",
    plannedSets,
    plannedReps,
    plannedWeight,
    plannedUnit,

    sets: Array.from({ length: plannedSets }, (_, index) => ({
      setId: crypto.randomUUID(),
      setNumber: index + 1,
      completed: false,
      actualReps: plannedReps,
      actualWeight: plannedWeight,
      actualUnit: plannedUnit
    }))
  };

  activeWorkout.exercises.push(newExercise);

  saveActiveWorkout();
  renderWorkoutMode();
  closeWorkoutAddExerciseModal();
  updateSaveStatus("Saved");
}

function saveWorkoutExerciseSwap() {
  if (!activeWorkout || !workoutExerciseToSwapId) return;

  const exerciseIndex = activeWorkout.exercises.findIndex(
    item => item.workoutExerciseId === workoutExerciseToSwapId
  );

  if (exerciseIndex === -1) return;

  const oldExercise = activeWorkout.exercises[exerciseIndex];

  // Protect completed sets
  if (oldExercise.sets.some(set => set.completed)) {
    alert("This exercise has completed sets. Add another exercise instead.");
    closeWorkoutSwapExerciseModal();
    return;
  }

  const exerciseId = document.getElementById(
    "workoutSwapExerciseSelect"
  ).value;

  const replacement = (gymPilotData.exercises || []).find(
    item => item.id === exerciseId
  );

  if (!replacement) {
    alert("Please choose a replacement exercise.");
    return;
  }

  const setsValue = document.getElementById("workoutSwapSets").value;
  const repsValue = document.getElementById("workoutSwapReps").value;
  const weightValue = document.getElementById("workoutSwapWeight").value;
  const unitValue = document.getElementById("workoutSwapUnit").value;

  const plannedSets = getSupersetPair(activeWorkout.exercises, oldExercise) ? oldExercise.sets.length : Number(setsValue);

  if (
    setsValue.trim() === "" ||
    !Number.isInteger(plannedSets) ||
    plannedSets < 1 ||
    plannedSets > 100
  ) {
    alert("Please enter a valid number of sets.");
    return;
  }

  if (
    repsValue !== "" &&
    (!Number.isInteger(Number(repsValue)) ||
      Number(repsValue) < 0)
  ) {
    alert("Please enter valid planned reps.");
    return;
  }

  if (
    weightValue !== "" &&
    (!Number.isFinite(Number(weightValue)) ||
      Number(weightValue) < 0)
  ) {
    alert("Please enter a valid planned load.");
    return;
  }

  if (!["kg", "lb", "bodyweight"].includes(unitValue)) {
    alert("Please choose a valid unit.");
    return;
  }

  const newExercise = {
    supersetId: oldExercise.supersetId,
    supersetOrder: oldExercise.supersetOrder,
    workoutExerciseId: crypto.randomUUID(),
    exerciseId: replacement.id,
    name: replacement.name,
    type: replacement.type || "",
    muscleGroup: replacement.muscleGroup || "",
    plannedSets,
    plannedReps: repsValue,
    plannedWeight: weightValue,
    plannedUnit: unitValue,

    sets: Array.from({ length: plannedSets }, (_, index) => ({
      setId: crypto.randomUUID(),
      setNumber: index + 1,
      completed: false,
      actualReps: repsValue,
      actualWeight: weightValue,
      actualUnit: unitValue
    }))
  };

  // Replace at the same position
  activeWorkout.exercises[exerciseIndex] = newExercise;

  saveActiveWorkout();
  renderWorkoutMode();
  closeWorkoutSwapExerciseModal();
  updateSaveStatus("Saved");
}


function addActiveWorkoutSet(workoutExerciseId) {
  if (!activeWorkout) return;

  const exercise = activeWorkout.exercises.find(
    item => item.workoutExerciseId === workoutExerciseId
  );

  if (!exercise) return;

  const lastSet = exercise.sets[exercise.sets.length - 1];

  const newSet = {
    setId: crypto.randomUUID(),
    setNumber: exercise.sets.length + 1,
    completed: false,
    actualReps: lastSet ? lastSet.actualReps : (exercise.plannedReps || ""),
    actualWeight: lastSet ? lastSet.actualWeight : (exercise.plannedWeight || ""),
    actualUnit: lastSet ? lastSet.actualUnit : (exercise.plannedUnit || "kg")
  };

  exercise.sets.push(newSet);
  exercise.plannedSets = exercise.sets.length;

  saveActiveWorkout();
  renderWorkoutMode();
  updateSaveStatus("Saved");
}


function removeActiveWorkoutSet(workoutExerciseId) {
  if (!activeWorkout) return;

  const exercise = activeWorkout.exercises.find(
    item => item.workoutExerciseId === workoutExerciseId
  );

  if (!exercise) return;

  if (exercise.sets.length <= 1) {
    alert("An exercise must have at least one set.");
    return;
  }

  const lastSet = exercise.sets[exercise.sets.length - 1];

  if (lastSet.completed) {
    alert("The last set is completed and cannot be removed.");
    return;
  }

  exercise.sets.pop();
  exercise.plannedSets = exercise.sets.length;

  saveActiveWorkout();
  renderWorkoutMode();
  updateSaveStatus("Saved");
}

function removeActiveWorkoutExercise(workoutExerciseId) {
  if (!activeWorkout) {
    return;
  }

  const exercise = activeWorkout.exercises.find(
    item => item.workoutExerciseId === workoutExerciseId
  );

  if (!exercise) {
    return;
  }

  const hasCompletedSets = exercise.sets.some(
    set => set.completed
  );

  const warning = hasCompletedSets
    ? "\n\nWARNING: This exercise has completed sets. Removing it will also remove those logged sets from this workout."
    : "";

  const confirmed = confirm(
    "Remove " + exercise.name + " from this workout?" +
    warning +
    "\n\nYour original saved routine will not be changed."
  );

  if (!confirmed) {
    return;
  }

  clearSupersetLink(activeWorkout.exercises, exercise);
  activeWorkout.exercises = activeWorkout.exercises.filter(
    item => item.workoutExerciseId !== workoutExerciseId
  );

  saveActiveWorkout();
  renderWorkoutMode();
  updateSaveStatus("Saved");
}



function updateWorkoutSet(workoutExerciseId, setId, field, value) {
  if (!activeWorkout) {
    return;
  }

  const target = activeWorkout.exercises.find(item => item.workoutExerciseId === workoutExerciseId);
  const roundIndex = target?.sets.findIndex(set => set.setId === setId) ?? -1;
  const pair = getSupersetPair(activeWorkout.exercises, target);
  const startRest = field === "completed" && !!value && roundIndex >= 0 && pair &&
    !target.sets[roundIndex].completed && pair.find(item => item !== target).sets[roundIndex]?.completed;
  activeWorkout.exercises = activeWorkout.exercises.map((exercise) => {
    if (exercise.workoutExerciseId !== workoutExerciseId) {
      return exercise;
    }

    return {
      ...exercise,
      sets: exercise.sets.map((set) => {
        if (set.setId !== setId) {
          return set;
        }

        return {
          ...set,
          [field]: field === "completed" ? Boolean(value) : value
        };
      })
    };
  });

    saveActiveWorkout();

  if (field === "completed") {
    const restoreFocus = pair && document.activeElement?.dataset.supersetSet === setId;
    if (startRest) {
      resetRestTimer();
      startPauseRestTimer();
    }
    renderWorkoutMode();
    if (restoreFocus) Array.from(document.querySelectorAll("[data-superset-set]"))
      .find(input => input.dataset.supersetSet === setId)?.focus({preventScroll:true});
  }
}

function clearActiveWorkout() {
  if (!activeWorkout) {
    renderWorkoutMode();
    return;
  }

  const confirmed = confirm("Clear the active workout? Unsaved results will be lost.");

  if (!confirmed) {
    return;
  }

   activeWorkout = null;
  clearSavedActiveWorkout();
  renderWorkoutMode();
}

/* =========================
   WORKOUT CELEBRATION
========================= */

const workoutCongratulations = [
  "Workout smashed! 💪",
  "Another one in the books! 🔥",
  "Outstanding effort! 🏆",
  "You absolute machine! 💥",
  "Stronger every session! 💪",
  "That's how it's done! 🎯",
  "You showed up and delivered! 👊",
  "Brilliant work. Keep it going! ⭐"
];

function showWorkoutCelebration(completedWorkout, newPersonalBests) {
  const modal = document.getElementById("workoutCelebrationModal");
  if (!modal) return;

  const exercises = completedWorkout.exercises || [];

  const completedSets = exercises.reduce((total, exercise) => {
    return total + exercise.sets.filter((set) => set.completed).length;
  }, 0);

  const message = workoutCongratulations[
    Math.floor(Math.random() * workoutCongratulations.length)
  ];

  document.getElementById("workoutCelebrationTitle").textContent =
    "Workout complete! 🎉";

  document.getElementById("workoutCelebrationMessage").textContent = message;

  document.getElementById("celebrationExercises").textContent =
    exercises.length;

  document.getElementById("celebrationSets").textContent =
    completedSets;

  document.getElementById("celebrationPBCount").textContent =
    newPersonalBests.length;

  const pbSection = document.getElementById("celebrationPBSection");
  const pbList = document.getElementById("celebrationPBList");

  if (newPersonalBests.length > 0) {
    pbList.innerHTML = newPersonalBests.map((pb) => `
      <div class="celebration-pb-item">
        🏆 ${escapeHTML(pb.exerciseName)}:
        ${escapeHTML(pb.label)} —
        ${escapeHTML(pb.displayValue)}
      </div>
    `).join("");

    pbSection.classList.remove("hidden");
  } else {
    pbList.innerHTML = "";
    pbSection.classList.add("hidden");
  }

  modal.classList.remove("hidden");
  launchWorkoutConfetti();
}

function closeWorkoutCelebration() {
  const modal = document.getElementById("workoutCelebrationModal");
  if (modal) modal.classList.add("hidden");

  const confetti = document.getElementById("workoutConfetti");
  if (confetti) confetti.innerHTML = "";
}

function launchWorkoutConfetti() {
  const container = document.getElementById("workoutConfetti");
  if (!container) return;

  container.innerHTML = "";

  const colors = [
    "#ffcc00", "#ff6b6b", "#4ecdc4",
    "#6c5ce7", "#74b9ff", "#fd79a8"
  ];

  for (let i = 0; i < 55; i++) {
    const piece = document.createElement("span");
    piece.className = "workout-confetti-piece";

    piece.style.left = `${Math.random() * 100}%`;
    piece.style.backgroundColor = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 1.2}s`;
    piece.style.animationDuration = `${2 + Math.random() * 2}s`;

    container.appendChild(piece);
  }
}

document.getElementById("workoutCelebrationClose")
  ?.addEventListener("click", closeWorkoutCelebration);

function saveCompletedWorkout() {
      if (!activeWorkout) {
        alert("There is no active workout to save.");
        return;
  }

  const completedSets = activeWorkout.exercises.reduce((total, exercise) => {
    return total + exercise.sets.filter((set) => set.completed).length;
  }, 0);

  if (completedSets === 0) {
    const confirmed = confirm("No sets are ticked as complete. Save anyway?");

    if (!confirmed) {
      return;
    }
  }

  const completedWorkout = {
    ...activeWorkout,
    completedAt: new Date().toISOString()
  };

    let newPersonalBests;

  try {
    newPersonalBests = checkForPersonalBests(completedWorkout);
  } catch (error) {
    alert("PB CHECK ERROR: " + error.message);
    throw error;
  }

  gymPilotData.completedWorkouts.unshift(completedWorkout);

  if (newPersonalBests.length > 0) {
    gymPilotData.personalBests.unshift(...newPersonalBests);
  }

    activeWorkout = null;
  clearSavedActiveWorkout();

  saveData();
  showWorkoutCelebration(completedWorkout, newPersonalBests);
      renderDashboard();
    renderWorkoutMode();
renderHistory();
renderPlanner();
renderPersonalBests();
renderSettings();

  }

/* ---------------------------
   Workout Planner
---------------------------- */

function savePlannedWorkouts() {
  localStorage.setItem(
    "gympilot-planned-workouts-v1",
    JSON.stringify(plannedWorkouts)
  );
}

function formatPlannerDate(dateString) {
  const date = new Date(`${dateString}T12:00:00`);

  return date.toLocaleDateString("default", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  });
}

function getPlannerDateString(year, month, day) {
  const date = new Date(year, month, day);

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function renderPlanner() {
  const calendar = document.getElementById("plannerCalendarGrid");
  const monthLabel = document.getElementById("plannerMonthLabel");

  if (!calendar || !monthLabel) {
    return;
  }

  const year = plannerCurrentMonth.getFullYear();
  const month = plannerCurrentMonth.getMonth();

  monthLabel.textContent = plannerCurrentMonth.toLocaleDateString(
    "default",
    {
      month: "long",
      year: "numeric"
    }
  );

  calendar.innerHTML = "";

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const startingDay = (firstDay.getDay() + 6) % 7;

  // Empty cells before the first day of the month
  for (let i = 0; i < startingDay; i++) {
    const emptyCell = document.createElement("div");
    emptyCell.className = "planner-day planner-day-empty";
    calendar.appendChild(emptyCell);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateString = getPlannerDateString(year, month, day);

    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "planner-day";
    cell.dataset.date = dateString;

    const todayString = getPlannerDateString(
      new Date().getFullYear(),
      new Date().getMonth(),
      new Date().getDate()
    );

    if (dateString === todayString) {
      cell.classList.add("planner-today");
    }

    const dayNumber = document.createElement("span");
    dayNumber.className = "planner-day-number";
    dayNumber.textContent = day;

    cell.appendChild(dayNumber);

    const workoutsForDay = plannedWorkouts.filter(
      workout => workout.date === dateString && (workout.profile || "Scott") === getActiveProfile()
    );


const completedWorkoutsForDay = (
  gymPilotData.completedWorkouts || []
).filter(workout => workout.date === dateString && (workout.profile || "Scott") === getActiveProfile());

const completedCount = completedWorkoutsForDay.length;

const unfinished = workoutsForDay.filter(plan => !isPlannerEntryComplete(plan));
if (unfinished.length) {
  const plannedBadge = document.createElement("span");
  plannedBadge.className = "planner-routine-badge";
  plannedBadge.textContent = unfinished.length > 1
    ? unfinished.length + " planned"
    : isCardioType(unfinished[0].activityType) ? CARDIO_LABELS[unfinished[0].activityType] + " planned" : "Planned";
  plannedBadge.title = plannedBadge.textContent;
  cell.appendChild(plannedBadge);
}

// Show completed workout indicators
if (completedCount > 0) {
  const completedBadge = document.createElement("span");

  completedBadge.className =
    "planner-routine-badge planner-routine-completed";

  
completedBadge.textContent =
  completedCount === 1 ? "✓" : `✓${completedCount}`;


  completedBadge.title =
    `${completedCount} completed workout${
      completedCount === 1 ? "" : "s"
    }`;

  cell.appendChild(completedBadge);
}

// Keep the calendar accessible
const descriptions = [];

if (unfinished.length > 0) {
  descriptions.push(`${unfinished.length} planned activit${unfinished.length === 1 ? "y" : "ies"}`);
}

if (completedCount > 0) {
  descriptions.push(
    `${completedCount} completed workout${
      completedCount === 1 ? "" : "s"
    }`
  );
}

cell.setAttribute(
  "aria-label",
  `${day} ${monthLabel.textContent}: ${
    descriptions.join(", ") || "No workouts"
  }`
);


    cell.addEventListener("click", () => {
      openPlannerModal(dateString);
    });

    calendar.appendChild(cell);
  }
}

function populatePlannerRoutineSelect() {
  const select = document.getElementById("plannerRoutineSelect");

  if (!select) {
    return;
  }

  const routines = gymPilotData.routines || [];

  select.innerHTML = `
    <option value="">Choose a routine</option>
    ${routines.map(routine => `
      <option value="${routine.id}">
        ${escapeHTML(routine.name)}
      </option>
    `).join("")}
  `;

  if (routines.length === 0) {
    select.innerHTML = `
      <option value="">Create a routine first</option>
    `;

    select.disabled = true;
  } else {
    select.disabled = false;
  }
}

function plannerEntriesForDate(date) {
  return plannedWorkouts.filter(item => item.date === date && (item.profile || "Scott") === getActiveProfile());
}

function plannerEntryLabel(entry) {
  return isCardioType(entry.activityType)
    ? (entry.name || CARDIO_LABELS[entry.activityType])
    : (gymPilotData.routines.find(routine => routine.id === entry.routineId)?.name || "Gym");
}

function renderPlannerDayEntries() {
  const list = document.getElementById("plannerDayEntries");
  const entries = plannerEntriesForDate(plannerSelectedDate);
  list.replaceChildren();
  if (!entries.length) {
    list.textContent = "No activities planned yet.";
    return;
  }

  for (const entry of entries) {
    const title = plannerEntryLabel(entry);
    const complete = isPlannerEntryComplete(entry);
    const row = document.createElement("div");
    row.className = "planner-day-entry";
    row.dataset.planId = entry.id;

    const heading = document.createElement("strong");
    heading.textContent = title;
    const state = document.createElement("span");
    const typeLabel = isCardioType(entry.activityType) && entry.name ? CARDIO_LABELS[entry.activityType] + " • " : "";
    state.textContent = typeLabel + (complete ? "Completed" : "Planned");
    const target = document.createElement("span");
    target.textContent = entry.target ? "Target: " + entry.target : "";
    const controls = document.createElement("div");
    controls.className = "planner-day-entry-actions";
    const log = document.createElement("button");
    log.type = "button";
    log.className = "primary-button";
    log.textContent = complete ? "View History" : isCardioType(entry.activityType)
      ? "Log " + CARDIO_LABELS[entry.activityType].toLowerCase() : "Start workout";
    log.addEventListener("click", () => startPlannedWorkout(entry.id));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "secondary-button";
    remove.textContent = "Remove";
    remove.setAttribute("aria-label", "Remove " + title);
    remove.addEventListener("click", () => removePlannerWorkout(entry.id));

    controls.append(log, remove);
    row.append(heading, state);
    if (entry.target) row.append(target);
    row.append(controls);
    list.append(row);
  }
}

function showPlannerDayStatus(text) {
  const status = document.getElementById("plannerDayStatus");
  status.textContent = text;
  status.hidden = !text;
}

function isPlannerEntryComplete(plan) {
  return gymPilotData.completedWorkouts.some(workout => workout.plannedWorkoutId === plan.id);
}

function updatePlannerActivity() {
  const type = document.getElementById("plannerActivity").value;
  const isCardio = isCardioType(type);
  document.getElementById("plannerRoutineField").hidden = isCardio;
  const note = document.getElementById("plannerRunNote");
  note.hidden = !isCardio;
  const fields = document.getElementById("plannerCardioFields");
  fields.hidden = !isCardio;
  document.getElementById("plannerCardioName").value = "";
  document.getElementById("plannerCardioTarget").value = "";
  const select = document.getElementById("plannerCardioPreset");
  select.replaceChildren(new Option("No preset", ""));
  if (isCardio) {
    for (const preset of getCardioPresets(type)) {
      select.add(new Option(preset.name, preset.id));
    }
  }
}

function openPlannerModal(dateString) {
  const modal = document.getElementById("plannerModal");
  const selectedDate = document.getElementById("plannerSelectedDate");
  const select = document.getElementById("plannerRoutineSelect");

  if (!modal || !selectedDate || !select) {
    return;
  }

  plannerSelectedDate = dateString;

  selectedDate.textContent = formatPlannerDate(dateString);

  populatePlannerRoutineSelect();

  document.getElementById("plannerActivity").value = "gym";
  select.value = "";
  updatePlannerActivity();
  showPlannerDayStatus("");
  renderPlannerDayEntries();
  modal.classList.remove("hidden");
}

function startPlannedWorkout(planId) {
  if (!plannerSelectedDate) return;

  const plannedWorkout = plannerEntriesForDate(plannerSelectedDate).find(entry => entry.id === planId);

  if (!plannedWorkout) {
    alert("No workout is planned for this date.");
    return;
  }

  if (isPlannerEntryComplete(plannedWorkout)) {
    closePlannerModal();
    openRunHistory();
    return;
  }

  if (isCardioType(plannedWorkout.activityType)) {
    closePlannerModal();
    openedRunPlanId = plannedWorkout.id;
    clearGarminDraft();
    document.getElementById("workoutDate").value = plannedWorkout.date;
    document.getElementById("runWorkoutForm").reset();
    document.getElementById("workoutActivity").value = plannedWorkout.activityType;
    document.getElementById("runSaveFeedback").hidden = true;
    showWorkoutActivity();
    showScreen("workout");
    return;
  }

  // Never overwrite an existing workout
  if (activeWorkout) {
    alert("You already have a workout in progress. Finish or clear it before starting another.");
    return;
  }

  // Check the saved routine still exists
  const routine = (gymPilotData.routines || []).find(
    item => item.id === plannedWorkout.routineId
  );

  if (!routine) {
    alert("This saved routine could not be found.");
    return;
  }

  // Prepare Workout Mode using the existing controls
  populateWorkoutRoutineSelect();

  const routineSelect = document.getElementById("workoutRoutineSelect");
  const dateInput = document.getElementById("workoutDate");

  if (!routineSelect || !dateInput) return;

  routineSelect.value = plannedWorkout.routineId;
  dateInput.value = plannedWorkout.date;

  // Reuse the existing workout-starting function
  startWorkout();

  // Keep the link to the Planner entry
  if (activeWorkout) {
    activeWorkout.plannedWorkoutId = plannedWorkout.id;
    saveActiveWorkout();
  }

  closePlannerModal();
  showScreen("workout");
}

function closePlannerModal() {
  const modal = document.getElementById("plannerModal");

  if (!modal) {
    return;
  }

  modal.classList.add("hidden");

  plannerSelectedDate = null;
}

function savePlannerWorkout() {
  const select = document.getElementById("plannerRoutineSelect");

  if (!plannerSelectedDate || !select) {
    return;
  }

  const type = document.getElementById("plannerActivity").value;
  const activityType = isCardioType(type) ? type : "gym";
  const routineId = activityType === "gym" ? select.value : null;
  if (activityType === "gym" && !routineId) {
    showPlannerDayStatus("Choose a saved gym routine first.");
    return;
  }
  const plannedWorkout = {
    id: crypto.randomUUID(),
    date: plannerSelectedDate,
    activityType,
    routineId,
    ...(isCardioType(activityType) ? {
      name: document.getElementById("plannerCardioName").value.trim(),
      target: document.getElementById("plannerCardioTarget").value.trim()
    } : {}),
    profile: getActiveProfile()
  };
  plannedWorkouts.push(plannedWorkout);
  try {
    savePlannedWorkouts();
  } catch {
    plannedWorkouts.pop();
    showPlannerDayStatus("Could not save this activity on this device.");
    return;
  }
  const label = plannerEntryLabel(plannedWorkout);
  document.getElementById("plannerActivity").value = "gym";
  select.value = "";
  updatePlannerActivity();
  renderPlanner();
  renderPlannerDayEntries();
  showPlannerDayStatus(label + " added to the plan.");
  updateSaveStatus("Saved");
}

function removePlannerWorkout(planId) {
  const entry = plannerEntriesForDate(plannerSelectedDate).find(item => item.id === planId);
  if (!entry) return;
  const label = plannerEntryLabel(entry);
  if (!confirm("Remove " + label + " from this day's plan? Completed history will not change.")) return;
  const previous = plannedWorkouts;
  plannedWorkouts = plannedWorkouts.filter(item => item !== entry);
  try {
    savePlannedWorkouts();
  } catch {
    plannedWorkouts = previous;
    showPlannerDayStatus("Could not remove this activity on this device.");
    return;
  }
  renderPlanner();
  renderPlannerDayEntries();
  showPlannerDayStatus(label + " removed from the plan.");
  updateSaveStatus("Saved");
}

function setupPlanner() {
  document.getElementById("plannerActivity").addEventListener("change", updatePlannerActivity);
  document.getElementById("plannerCardioPreset").addEventListener("change", event => {
    const type = document.getElementById("plannerActivity").value;
    const preset = getCardioPresets(type).find(item => item.id === event.target.value);
    document.getElementById("plannerCardioName").value = preset?.name || "";
    document.getElementById("plannerCardioTarget").value = preset?.target || "";
  });
    const plannerTab = document.getElementById("showPlannerTab");
const historyTab = document.getElementById("showHistoryTab");
const plannerPanel = document.getElementById("plannerPanel");
const historyPanel = document.getElementById("historyPanel");
  const previousButton = document.getElementById("plannerPreviousMonth");
  const nextButton = document.getElementById("plannerNextMonth");
  const saveButton = document.getElementById("plannerSaveButton");
  const cancelButton = document.getElementById("plannerCancelButton");
  const closeButton = document.getElementById("plannerModalClose");
  const backdrop = document.getElementById("plannerModalBackdrop");

  if (plannerTab && historyTab && plannerPanel && historyPanel) {
  plannerTab.addEventListener("click", () => {
    plannerPanel.classList.remove("hidden");
    historyPanel.classList.add("hidden");

    plannerTab.classList.add("active");
    historyTab.classList.remove("active");

    renderPlanner();
  });

  historyTab.addEventListener("click", () => {
    plannerPanel.classList.add("hidden");
    historyPanel.classList.remove("hidden");

    plannerTab.classList.remove("active");
    historyTab.classList.add("active");

    renderHistory();
  });
}
  if (previousButton) {
    previousButton.addEventListener("click", () => {
      plannerCurrentMonth.setMonth(
        plannerCurrentMonth.getMonth() - 1
      );

      renderPlanner();
    });
  }

  if (nextButton) {
    nextButton.addEventListener("click", () => {
      plannerCurrentMonth.setMonth(
        plannerCurrentMonth.getMonth() + 1
      );

      renderPlanner();
    });
  }

  if (saveButton) {
    saveButton.addEventListener("click", () => {
      savePlannerWorkout();
    });
  }







  if (cancelButton) {
    cancelButton.addEventListener("click", () => {
      closePlannerModal();
    });
  }

  if (closeButton) {
    closeButton.addEventListener("click", () => {
      closePlannerModal();
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", () => {
      closePlannerModal();
    });
  }

  populatePlannerRoutineSelect();
  renderPlanner();
}

function renderHistory() {
  const historySummary = document.getElementById("historySummary");
  const historyList = document.getElementById("historyList");

  if (!historySummary || !historyList) {
    return;
  }

  let workouts = [...(gymPilotData.completedWorkouts || [])]
  .sort((a, b) => {
    const dateA = parseSafeDate(a.date);
    const dateB = parseSafeDate(b.date);

    return (dateB?.getTime() || 0) - (dateA?.getTime() || 0);
  });

if (historyFilter && historyFilter.type === "range") {
  workouts = workouts.filter(w => {
    const d = parseSafeDate(w.date);
    if (!d) return false;

    if (historyFilter.start && d < historyFilter.start) return false;
    if (historyFilter.end && d > historyFilter.end) return false;

    return true;
  });
}

  if (workouts.length === 0) {
    historySummary.textContent = "No workouts logged yet.";
    historyList.innerHTML = `
      <div class="empty-state">
        Complete your first workout and it will appear here.
      </div>
    `;
    renderStats();
    return;
  }

  const totalSets = workouts.reduce((total, workout) => {
    return total + workout.exercises.reduce((exerciseTotal, exercise) => {
      return exerciseTotal + exercise.sets.filter((set) => set.completed).length;
    }, 0);
  }, 0);

  historySummary.textContent = `${workouts.length} completed ${workouts.length === 1 ? "workout" : "workouts"} • ${totalSets} completed sets`;

  historyList.innerHTML = workouts.map((workout) => {
    const numbers = supersetNumbers(workout.exercises);
    const exerciseRows = workout.exercises.map((exercise) => {
      
const completedSets = exercise.sets.filter(
  (set) => set.completed
);

const groupedSets = [];

completedSets.forEach((set) => {
  const parts = [];

  if (set.actualReps !== "" && set.actualReps != null) {
    parts.push(`${set.actualReps} reps`);
  }

  if (
    (set.actualWeight !== "" && set.actualWeight != null) ||
    set.actualUnit === "bodyweight"
  ) {
    parts.push(
      formatLoadWithUnit(set.actualWeight, set.actualUnit)
    );
  }

  const description = parts.length
    ? parts.join(" @ ")
    : "Completed";

  const previousGroup = groupedSets[groupedSets.length - 1];

  if (
    previousGroup &&
    previousGroup.description === description
  ) {
    previousGroup.count += 1;
  } else {
    groupedSets.push({
      description,
      count: 1
    });
  }
});

const completedSetRows = groupedSets.map((group) => {
  const text = group.description === "Completed"
    ? `${group.count} ${group.count === 1 ? "set" : "sets"} completed`
    : `${group.count} × ${group.description}`;

  return `<div class="completed-set">${escapeHTML(text)}</div>`;
}).join("");


      return `
        <div class="history-exercise-row">
          <strong>${escapeHTML(exercise.name)}</strong>
          ${numbers.has(exercise.supersetId) ? `<span class="gp-superset-badge">Superset ${numbers.get(exercise.supersetId)} · ${exercise.supersetOrder === 2 ? "B" : "A"}</span>` : ""}
          ${completedSetRows || `<div class="completed-set">No completed sets ticked.</div>`}
        </div>
      `;
    }).join("");

    return `
  <details class="history-item" ${workouts.indexOf(workout) === 0 ? "open" : ""}>

    <summary class="history-item-header">

      <div class="history-item-heading">
        <h4>${escapeHTML(workout.routineName)}</h4>

        <div class="history-date">
          ${profileLabel(workout.profile)} • ${formatDate(workout.date)}
        </div>

        <div class="history-item-count">
          ${cardioDetails(workout)
            ? escapeHTML(formatRunDetails(workout))
            : workout.exercises.length + " exercises • " +
              workout.exercises.reduce((total, exercise) =>
                total + exercise.sets.filter(set => set.completed).length, 0
              ) + " completed sets"}
        </div>
      </div>

      <span class="history-expand-icon">⌄</span>

    </summary>

    <div class="history-item-details">

      <div class="history-exercise-list">
        ${cardioDetails(workout)
          ? (cardioDetails(workout).notes ? `<p>${escapeHTML(cardioDetails(workout).notes)}</p>` : "")
          : exerciseRows}
      </div>

      <div class="history-actions">
        <button
          class="copy-button"
          type="button"
          onclick="copyWorkoutSummary('${workout.id}')"
        >
          Copy summary
        </button>

        <button
          class="share-button"
          type="button"
          onclick="shareWorkoutSummary('${workout.id}')"
        >
          Share
        </button>
      </div>

    </div>

  </details>
`;
   }).join("");

  
  renderStats();

}
function renderHistoryFiltered(list) {
  const container = document.getElementById("historyList");

  if (!container) return;

  container.innerHTML = list.map(workout => `
    <article class="card">
      <h3>${workout.routineName}</h3>
      <p>${formatDate(workout.date)}</p>
    </article>
  `).join("");
}

/* ---------------------------
   Personal Bests
---------------------------- */

function checkForPersonalBests(workout) {
  const newPersonalBests = [];

  workout.exercises.forEach((exercise) => {
    const completedSets = exercise.sets.filter((set) => set.completed);

    if (completedSets.length === 0) {
      return;
    }

    const maxWeight = Math.max(
      ...completedSets
        .map((set) => extractFirstNumber(set.actualWeight))
        .filter((value) => value !== null)
    );

    const maxReps = Math.max(
      ...completedSets
        .map((set) => Number(set.actualReps))
        .filter((value) => !Number.isNaN(value))
    );

    const completedSetCount = completedSets.length;

    if (Number.isFinite(maxWeight)) {
      const currentBestWeight = getCurrentBestValue(exercise.exerciseId, "maxWeight", workout.profile, getExerciseWorkoutUnit(exercise));

      if (currentBestWeight === null || maxWeight > currentBestWeight) {
        newPersonalBests.push(createPersonalBestRecord({
          exercise,
          workout,
          type: "maxWeight",
          label: "Heaviest weight / resistance",
          value: maxWeight,
          displayValue: formatLoadWithUnit(maxWeight, getExerciseWorkoutUnit(exercise))
        }));
      }
    }

    if (Number.isFinite(maxReps)) {
      const currentBestReps = getCurrentBestValue(exercise.exerciseId, "maxReps", workout.profile, getExerciseWorkoutUnit(exercise));

      if (currentBestReps === null || maxReps > currentBestReps) {
        newPersonalBests.push(createPersonalBestRecord({
          exercise,
          workout,
          type: "maxReps",
          label: "Most reps in one set",
          value: maxReps,
          displayValue: `${maxReps} reps`
        }));
      }
    }

    const currentBestSets = getCurrentBestValue(exercise.exerciseId, "maxSets", workout.profile, getExerciseWorkoutUnit(exercise));

    if (currentBestSets === null || completedSetCount > currentBestSets) {
      newPersonalBests.push(createPersonalBestRecord({
        exercise,
        workout,
        type: "maxSets",
        label: "Most completed sets",
        value: completedSetCount,
        displayValue: `${completedSetCount} sets`
      }));
    }
  });

  return newPersonalBests;
}

function createPersonalBestRecord({ exercise, workout, type, label, value, displayValue }) {
  return {
    id: crypto.randomUUID(),
    profile: profileKey(workout.profile),
unit: getExerciseWorkoutUnit(exercise),
exerciseId: exercise.exerciseId,
exerciseName: exercise.name,
routineId: workout.routineId,
    routineName: workout.routineName,
    workoutId: workout.id,
    date: workout.date,
    type,
    label,
    value,
    displayValue,
    achievedAt: new Date().toISOString()
  };
}

function getCurrentBestValue(exerciseId, type, profile, unit) {
  const activeProfile = profileKey(profile);
  const activeUnit = unit || "kg";

  const matchingBest = (gymPilotData.personalBests || [])
    .filter((pb) => {
      const pbProfile = profileKey(pb.profile);
      const pbUnit = pb.unit || "kg";

      return (
        pb.exerciseId === exerciseId &&
        pb.type === type &&
        pbProfile === activeProfile &&
        pbUnit === activeUnit
      );
    })
    .sort((a, b) => Number(b.value) - Number(a.value))[0];

  if (!matchingBest) {
    return null;
  }

  return Number(matchingBest.value);
}

function setupPbExerciseSearch() {
  const search = document.getElementById("pbExerciseSearch");
  const clear = document.getElementById("clearPbSearch");
  search.addEventListener("input", filterGymPbList);
  clear.addEventListener("click", () => {
    search.value = "";
    search.focus();
    filterGymPbList();
  });
}

function filterGymPbList() {
  const search = document.getElementById("pbExerciseSearch");
  const status = document.getElementById("pbSearchStatus");
  const clear = document.getElementById("clearPbSearch");
  const terms = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const records = document.querySelectorAll("#pbList .pb-item");
  let matches = 0;
  for (const record of records) {
    const exercise = record.querySelector("h4").textContent.toLowerCase();
    record.hidden = !terms.every(term => exercise.includes(term));
    if (!record.hidden) matches++;
  }
  clear.hidden = !search.value;
  status.textContent = !terms.length || !records.length
    ? ""
    : matches === 0
      ? "No gym PBs match that exercise."
      : matches + (matches === 1 ? " matching PB" : " matching PBs");
}

function renderPersonalBests() {
  renderCardioPbs();
  const pbSummary = document.getElementById("pbSummary");
  const latestPbCelebration = document.getElementById("latestPbCelebration");
  const pbList = document.getElementById("pbList");

  if (!pbSummary || !latestPbCelebration || !pbList) {
    return;
  }

  const personalBests = gymPilotData.personalBests || [];

  if (personalBests.length === 0) {
    pbSummary.textContent = "No PBs yet.";
    latestPbCelebration.innerHTML = `
      <div class="pb-celebration-icon">🎉</div>
      <div>
        <h3>PBs will appear here</h3>
        <p>Complete a workout and GymPilot will check for new records.</p>
      </div>
    `;

    pbList.innerHTML = `
      <div class="empty-state">
        No personal bests logged yet.
      </div>
    `;
    filterGymPbList();
    return;
  }

  const latestPb = personalBests[0];

  pbSummary.textContent = `${personalBests.length} saved ${personalBests.length === 1 ? "PB" : "PBs"}`;

  latestPbCelebration.innerHTML = `
    <div class="pb-celebration-icon">🎉</div>
    <div>
      <h3>Latest PB: ${escapeHTML(latestPb.exerciseName)}</h3>
      <p>${escapeHTML(profileLabel(latestPb.profile))} • ${escapeHTML(latestPb.label)} — ${escapeHTML(latestPb.displayValue)}</p>
    </div>
  `;

  pbList.innerHTML = personalBests.map((pb) => {
    return `
      <article class="pb-item">
        <div class="pb-item-header">
          <div>
            <h4>${escapeHTML(pb.exerciseName)}</h4>
            <div class="pb-type">${escapeHTML(pb.label)}${pb.unit ? ` • ${escapeHTML(pb.unit)}` : ""}</div>
          </div>

          <span class="pb-badge">PB</span>
        </div>

        <div class="pb-value">${escapeHTML(pb.displayValue)}</div>
        <div class="pb-date">
  ${escapeHTML(profileLabel(pb.profile))} • ${formatDate(pb.date)} • ${escapeHTML(pb.routineName || "Workout")}
</div>
      </article>
    `;
  }).join("");
  filterGymPbList();
}

/* ---------------------------
   Workout Sharing
---------------------------- */

function getWorkoutById(workoutId) {
  return (gymPilotData.completedWorkouts || []).find((workout) => workout.id === workoutId);
}

function getWorkoutPersonalBests(workoutId) {
  return (gymPilotData.personalBests || []).filter((pb) => pb.workoutId === workoutId);
}

function buildWorkoutSummary(workoutId) {
  const workout = getWorkoutById(workoutId);

  if (!workout) {
    return "Workout not found.";
  }

  const lines = [];

  lines.push("GymPilot Workout");
  lines.push("");
  lines.push(`${profileLabel(workout.profile)} completed ${workout.routineName}`);
  lines.push(`Date: ${formatDate(workout.date)}`);
  lines.push("");
  if (cardioDetails(workout)) {
    lines.push(formatRunDetails(workout));
    if (cardioDetails(workout).notes) lines.push(cardioDetails(workout).notes);
    return lines.join("\n");
  }

  const numbers = supersetNumbers(workout.exercises);
  workout.exercises.forEach((exercise) => {
    const number = numbers.get(exercise.supersetId);
    lines.push(number ? `Superset ${number} · ${exercise.supersetOrder === 2 ? "B" : "A"}: ${exercise.name}` : exercise.name);

    const completedSets = exercise.sets.filter((set) => set.completed);

    if (completedSets.length === 0) {
      lines.push("No completed sets ticked.");
      lines.push("");
      return;
    }

    
/* Group consecutive completed sets with matching results */

const groupedSets = [];

completedSets.forEach((set) => {
  const setParts = [];

  if (set.actualReps !== "" && set.actualReps != null) {
    setParts.push(`${set.actualReps} reps`);
  }

  if (
    (set.actualWeight !== "" && set.actualWeight != null) ||
    set.actualUnit === "bodyweight"
  ) {
    setParts.push(formatLoadWithUnit(set.actualWeight, set.actualUnit));
  }

  const description = setParts.length
    ? setParts.join(" • ")
    : "Completed";

  const previousGroup = groupedSets[groupedSets.length - 1];

  if (previousGroup && previousGroup.description === description) {
    previousGroup.count += 1;
  } else {
    groupedSets.push({
      description,
      count: 1
    });
  }
});

groupedSets.forEach((group) => {
  if (group.count === 1) {
    lines.push(`1 set × ${group.description}`);
  } else {
    lines.push(`${group.count} sets × ${group.description}`);
  }
});

    lines.push("");
  });

  const workoutPBs = getWorkoutPersonalBests(workoutId);

  if (workoutPBs.length > 0) {
    lines.push("PBs:");
    workoutPBs.forEach((pb) => {
      lines.push(`🎉 ${pb.exerciseName} — ${pb.label}: ${pb.displayValue}`);
    });
    lines.push("");
  }

  lines.push("Logged with GymPilot");

  return lines.join("\n");
}

async function copyWorkoutSummary(workoutId) {
  const summary = buildWorkoutSummary(workoutId);

  try {
    await navigator.clipboard.writeText(summary);
    alert("Workout summary copied.");
  } catch (error) {
    console.error("Could not copy workout summary:", error);
    alert(summary);
  }
}

async function shareWorkoutSummary(workoutId) {
  const summary = buildWorkoutSummary(workoutId);
  const workout = getWorkoutById(workoutId);

  if (!workout) {
    alert("Workout not found.");
    return;
  }

  const shareData = {
    title: `GymPilot workout — ${workout.routineName}`,
    text: summary
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      console.error("Share cancelled or failed:", error);
    }
  }

  await copyWorkoutSummary(workoutId);
}
function setHistoryFilter(type, value) {
  const now = new Date();

  if (type === "week") {
    const start = new Date(now);
    start.setDate(now.getDate() - 7);
    historyFilter = { type: "range", start, end: now };
  }

  if (type === "month") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    historyFilter = { type: "range", start, end: now };
  }

  if (type === "year") {
    const start = new Date(now.getFullYear(), 0, 1);
    historyFilter = { type: "range", start, end: now };
  }

  if (type === "monthName") {
    const parts = value.split(" ");
    const monthName = parts[0];
    const year = Number(parts[1]);

    const monthIndex = [
      "January", "February", "March", "April",
      "May", "June", "July", "August",
      "September", "October", "November", "December"
    ].indexOf(monthName);

    if (monthIndex === -1 || !Number.isInteger(year)) {
      return;
    }

    const start = new Date(year, monthIndex, 1);
    const end = new Date(year, monthIndex + 1, 1);
end.setMilliseconds(-1);

    historyFilter = {
      type: "range",
      start,
      end
    };
  }

  renderHistory();
}
function applyHistoryDateRange() {
  const startValue = document.getElementById("statsStartDate").value;
  const endValue = document.getElementById("statsEndDate").value;

  if (!startValue && !endValue) {
    historyFilter = null;
    renderHistory();
    return;
  }

  const start = startValue
    ? new Date(`${startValue}T00:00:00`)
    : null;

  const end = endValue
    ? new Date(`${endValue}T23:59:59.999`)
    : null;

  if (start && end && start > end) {
    alert("The From date must be before the To date.");
    return;
  }

  historyFilter = {
    type: "range",
    start,
    end
  };

  renderHistory();
}
function clearHistoryFilter() {
  historyFilter = null;

  document.getElementById("statsStartDate").value = "";
  document.getElementById("statsEndDate").value = "";

  renderHistory();
}
/* ---------------------------
   Shared helpers
---------------------------- */

function sortExercises() {
  gymPilotData.exercises.sort((a, b) => {
    return a.name.localeCompare(b.name);
  });
}

function sortRoutines() {
  gymPilotData.routines.sort((a, b) => {
    return a.name.localeCompare(b.name);
  });
}

function numberOrEmpty(value) {
  if (value === "" || value === null || value === undefined) {
    return "";
  }

  return Number(value);
}

function getExerciseWorkoutUnit(exercise) {
  const firstSetWithUnit = (exercise.sets || []).find((set) => set.actualUnit);

  if (firstSetWithUnit) {
    return firstSetWithUnit.actualUnit;
  }

  return exercise.plannedUnit || "kg";
}
function parseWorkoutDate(dateStr) {
  return new Date(dateStr);
}
function getFilteredWorkouts(startDate, endDate) {
  const workouts = gymPilotData.completedWorkouts || [];

  return workouts.filter(w => {
    const d = new Date(w.date);

    if (startDate && d < startDate) return false;
    if (endDate && d > endDate) return false;

    return true;
  });
}
function groupByMonth(workouts) {
  const map = {};

  workouts.forEach(w => {
    const d = parseSafeDate(w.date);
    if (!d) return;

    const key = d.toLocaleString('default', {
      month: 'long',
      year: 'numeric'
    });

    map[key] = (map[key] || 0) + 1;
  });

  return map;
}
// --- Streak helper ---
function calculateStreak(workouts, profile = null) {
  if (!workouts || workouts.length === 0) return 0;

  const filtered = profile
    ? workouts.filter(w => w.profile === profile)
    : workouts.slice();

  const sorted = filtered
    .map(w => parseSafeDate(w.date))
    .filter(d => d)
    .sort((a, b) => b - a);

  if (sorted.length === 0) return 0;

  let streak = 1;
  let lastDate = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const diff = Math.round((lastDate - sorted[i]) / (1000 * 60 * 60 * 24));

    if (diff === 1) {
      streak++;
      lastDate = sorted[i];
    } else if (diff > 1) {
      break;
    } else {
      lastDate = sorted[i];
    }
  }

  return streak;
}

// --- Monthly chart helper ---
function renderMonthlyChart(workouts) {
  const canvas = document.getElementById("monthlyChart");
  if (!canvas || typeof Chart !== "function") return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const monthlyCounts = {};
  workouts.forEach(w => {
    const d = parseSafeDate(w.date);
    if (!d) return;
    const key = d.toLocaleString("default", { month: "short", year: "numeric" });
    monthlyCounts[key] = (monthlyCounts[key] || 0) + 1;
  });

  const labels = Object.keys(monthlyCounts).sort((a, b) => {
    const ad = new Date(a);
    const bd = new Date(b);
    return ad - bd;
  });

  const data = labels.map(l => monthlyCounts[l]);

  // Assign colors: highlight active month if any
  const backgroundColors = labels.map(l => (activeChartFilter === l ? "var(--accent)" : "#ccc"));

  // Destroy previous chart if exists
  if (window._monthlyChartInstance) {
    window._monthlyChartInstance.destroy();
  }

  window._monthlyChartInstance = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Workouts",
        data,
        backgroundColor: backgroundColors,
      }]
    },
    options: {
      responsive: true,
      onClick: (evt, elements) => {
        if (!elements.length) return;
        const index = elements[0].index;
        const monthClicked = labels[index];

        // Update active filter
        activeChartFilter = monthClicked;

        // Set history filter to this month and re-render
        const workouts = gymPilotData.completedWorkouts || [];
        const filtered = workouts.filter(w => {
          const d = parseSafeDate(w.date);
          if (!d) return false;
          const name = d.toLocaleString("default", { month: "short", year: "numeric" });
          return name === monthClicked;
        });

        // Store temporarily and re-render history & stats
        gymPilotData._tempHistoryFilter = filtered;
        renderHistory();
        renderStats();
      },
      scales: {
        y: { beginAtZero: true, precision: 0 }
      }
    }
  });
}
function renderWeeklyChart(workouts) {
  const canvas = document.getElementById("weeklyChart");
  if (!canvas || typeof Chart !== "function") return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const weeklyCounts = {};
  workouts.forEach(w => {
    const d = parseSafeDate(w.date);
    if (!d) return;

    // Calculate year + week number
    const firstDayOfYear = new Date(d.getFullYear(),0,1);
    const pastDaysOfYear = (d - firstDayOfYear)/(1000*60*60*24);
    const weekNumber = Math.ceil((pastDaysOfYear + firstDayOfYear.getDay()+1)/7);
    const key = `${d.getFullYear()}-W${weekNumber}`;
    weeklyCounts[key] = (weeklyCounts[key] || 0) + 1;
  });

  const labels = Object.keys(weeklyCounts).sort((a,b) => {
    const [yearA, wA] = a.split("-W");
    const [yearB, wB] = b.split("-W");
    return Number(yearA)*52+Number(wA) - Number(yearB)*52-Number(wB);
  });

  const data = labels.map(l => weeklyCounts[l]);
  const backgroundColors = labels.map(l => (activeWeekFilter===l ? "var(--accent)" : "#ccc"));

  if (window._weeklyChartInstance) {
    window._weeklyChartInstance.destroy();
  }

  window._weeklyChartInstance = new Chart(ctx, {
    type: "bar",
    data: { labels, datasets:[{ label:"Workouts", data, backgroundColor: backgroundColors }] },
    options: {
      responsive:true,
      onClick: (evt,elements) => {
        if(!elements.length) return;
        const index = elements[0].index;
        const weekClicked = labels[index];
        activeWeekFilter = weekClicked;

        // Filter History
        const filtered = (gymPilotData.completedWorkouts||[]).filter(w=>{
          const d = parseSafeDate(w.date);
          if(!d) return false;
          const firstDayOfYear = new Date(d.getFullYear(),0,1);
          const pastDays = (d - firstDayOfYear)/(1000*60*60*24);
          const weekNum = Math.ceil((pastDays + firstDayOfYear.getDay()+1)/7);
          const key = `${d.getFullYear()}-W${weekNum}`;
          return key===weekClicked;
        });

        gymPilotData._tempHistoryFilter = filtered;
        renderHistory();
        renderStats();
      },
      scales:{ y:{ beginAtZero:true, precision:0 } }
    }
  });
}
function renderStats(useCustom = false) {
  const workouts = gymPilotData.completedWorkouts || [];

  const now = new Date();

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  const startOfYear = new Date(now.getFullYear(), 0, 1);

  let filtered = workouts;

  if (useCustom) {
    const start = document.getElementById("statsStartDate").value;
    const end = document.getElementById("statsEndDate").value;

    if (start) {
      filtered = filtered.filter(w => new Date(w.date) >= new Date(start));
    }

    if (end) {
      filtered = filtered.filter(w => new Date(w.date) <= new Date(end));
    }
  }

  const week = workouts.filter(w => {
  const d = parseSafeDate(w.date);
  return d && d >= startOfWeek;
}).length;

const month = workouts.filter(w => {
  const d = parseSafeDate(w.date);
  return d && d >= startOfMonth;
}).length;

const year = workouts.filter(w => {
  const d = parseSafeDate(w.date);
  return d && d >= startOfYear;
}).length;

  const monthly = groupByMonth(workouts);
 
  const container = document.getElementById("statsSummary");

  if (!container) return;

  container.innerHTML = `
    <div class="data-preview-item" onclick="setHistoryFilter('week')">
  <strong>This Week</strong>
  <span>${week}</span>
</div>

    <div class="data-preview-item" onclick="setHistoryFilter('month')">
  <strong>This Month</strong>
  <span>${month}</span>
</div>

    <div class="data-preview-item" onclick="setHistoryFilter('year')">
  <strong>This Year</strong>
  <span>${year}</span>
</div>

    ${Object.entries(monthly).map(([k, v]) => `
      <div class="data-preview-item" onclick="setHistoryFilter('monthName', '${k}')">
  <strong>${k}</strong>
  <span>${v}</span>
</div>
    `).join("")}
  `;
   // Display streak
const currentStreak = calculateStreak(workouts);
const streakEl = document.getElementById("streakDisplay");
if (streakEl) streakEl.textContent = `Your current streak: ${currentStreak} day${currentStreak !== 1 ? 's' : ''}`;

// Draw monthly chart
renderMonthlyChart(workouts);
renderWeeklyChart(workouts);
}
function parseSafeDate(dateStr) {
  if (!dateStr) return null;

  const iso = new Date(dateStr);
  if (!isNaN(iso)) return iso;

  const parts = dateStr.split("/");

  if (parts.length === 3) {
    const [dd, mm, yyyy] = parts;
    return new Date(`${yyyy}-${mm}-${dd}`);
  }

  return null;
}
function formatLoadWithUnit(load, unit) {
  if (!load && unit === "bodyweight") {
    return "bodyweight";
  }

  if (!load) {
    return "";
  }

  if (!unit) {
    return load;
  }

  if (unit === "bodyweight") {
    return "bodyweight";
  }

  return `${load} ${unit}`;
}
function extractFirstNumber(value) {
  if (value === "" || value === null || value === undefined) {
    return null;
  }

  const match = String(value).match(/\d+(\.\d+)?/);

  if (!match) {
    return null;
  }

  return Number(match[0]);
}

function updateSaveStatus(message) {
  const saveStatus = document.getElementById("saveStatus");

  if (!saveStatus) {
    return;
  }

  saveStatus.textContent = message;

  if (message === "Saved") {
    setTimeout(() => {
      saveStatus.textContent = "Ready";
    }, 1200);
  }
}

function formatDate(dateString) {
  if (!dateString) {
    return "No date";
  }

  const date = new Date(`${dateString}T00:00:00`);

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function escapeHTML(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

/* ---------------------------
   GymPilot Offline Support
---------------------------- */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .then(() => {
        console.log("GymPilot offline support registered.");
      })
      .catch((error) => {
        console.error("GymPilot offline registration failed:", error);
      });
  });
}

/* Nutrition Today: local meals and optional targets, scoped to the active profile. */
const nutritionMetrics = [
  ["calories", "Calories", "kcal", "1", "100000"],
  ["protein", "Protein", "g", ".1", "10000"],
  ["carbs", "Carbs", "g", ".1", "10000"],
  ["fat", "Fat", "g", ".1", "10000"]
];
const nutritionServingUnits = new Set(["g", "kg", "oz", "lb", "ml", "L", "item"]);
const nutritionPortionNumber = new Intl.NumberFormat("en-GB", {maximumFractionDigits: 3});
const nutritionMealNames = ["Breakfast", "Lunch", "Dinner", "Snacks"];
const nutritionNumber = new Intl.NumberFormat("en-GB", {maximumFractionDigits: 1});
const nutritionEl = id => document.getElementById(id);
let nutritionDraft = null;
let nutritionPickedFoodId = null;
let nutritionSelectedDate = null;
const nutritionMinDate = "1900-01-01";
const nutritionMaxDate = "9999-12-31";
const nutritionDateLabel = new Intl.DateTimeFormat("en-GB", {weekday:"short", day:"numeric", month:"short", year:"numeric"});

function parseNutritionDate(day) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date, 12);
}

function getNutritionSelectedDay() {
  return nutritionSelectedDate || getNutritionDay();
}

function setNutritionDay(day) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < nutritionMinDate || day > nutritionMaxDate) {
    return;
  }
  closeNutritionEditor();
  nutritionSelectedDate = day === getNutritionDay() ? null : day;
  nutritionEl("nutritionStatus").textContent = "";
  renderNutritionToday();
}

function moveNutritionDay(offset) {
  const date = parseNutritionDate(getNutritionSelectedDay());
  date.setDate(date.getDate() + offset);
  setNutritionDay(getPlannerDateString(date.getFullYear(), date.getMonth(), date.getDate()));
}

function getNutritionDay() {
  const now = new Date();
  return getPlannerDateString(now.getFullYear(), now.getMonth(), now.getDate());
}

function nutritionDaysInMonth(year, month) {
  return new Date(year, month, 0, 12).getDate();
}

function setupNutritionDateWheel() {
  const dialog = nutritionEl("nutritionDateDialog");
  const wheels = nutritionEl("nutritionDateWheels");
  const trigger = nutritionEl("nutritionDate");
  const rowHeight = 44;
  const monthNames = new Intl.DateTimeFormat("en-GB", {month:"long"});
  const columns = {};
  let draft = null;
  const keys = ["day", "month", "year"];
  const range = (from, to) => Array.from({length:to - from + 1}, (_, i) => from + i);

  function readColumn(key) {
    const {list, values} = columns[key];
    const index = Math.min(values.length - 1, Math.max(0, Math.round(list.scrollTop / rowHeight)));
    return values[index];
  }

  function updateColumns() {
    const lastDay = nutritionDaysInMonth(draft.year, draft.month);
    draft.day = Math.min(draft.day, lastDay);
    for (const key of keys) {
      const {list, values, options} = columns[key];
      const index = values.indexOf(draft[key]);
      for (let i = 0; i < options.length; i++) {
        options[i].setAttribute("aria-selected", String(i === index));
        if (key === "day") options[i].setAttribute("aria-disabled", String(values[i] > lastDay));
      }
      list.setAttribute("aria-activedescendant", options[index].id);
      const top = index * rowHeight;
      if (Math.abs(list.scrollTop - top) > 1 && readColumn(key) !== draft[key]) list.scrollTop = top;
    }
  }

  function selectValue(key, value) {
    if (!draft) return;
    draft[key] = value;
    const {list, values} = columns[key];
    list.scrollTop = values.indexOf(value) * rowHeight;
    updateColumns();
  }

  function buildColumn(key, values, format) {
    const col = document.createElement("div");
    col.className = "gp-nut-wheel-column";
    const label = document.createElement("span");
    label.className = "gp-nut-wheel-heading";
    label.id = "nutrition-wheel-" + key;
    label.textContent = key[0].toUpperCase() + key.slice(1);
    const band = document.createElement("div");
    band.className = "gp-nut-wheel-band";
    band.setAttribute("aria-hidden", "true");
    const list = document.createElement("div");
    list.className = "gp-nut-wheel";
    list.tabIndex = 0;
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-labelledby", label.id);
    const options = values.map(value => {
      const option = document.createElement("div");
      option.id = label.id + "-" + value;
      option.setAttribute("role", "option");
      option.textContent = format(value);
      option.addEventListener("click", () => {
        if (option.getAttribute("aria-disabled") !== "true") selectValue(key, value);
      });
      list.append(option);
      return option;
    });
    const state = columns[key] = {list, options, values, timer:null};
    list.addEventListener("scroll", () => {
      clearTimeout(state.timer);
      state.timer = setTimeout(() => {
        if (!draft || columns[key] !== state) return;
        const picked = readColumn(key);
        if (picked === draft[key]) return;
        // Read the other wheels too, so settling one cannot interrupt the others.
        for (const field of keys) draft[field] = readColumn(field);
        updateColumns();
      }, 120);
    }, {passive:true});
    list.addEventListener("keydown", event => {
      const index = values.indexOf(draft[key]);
      const last = key === "day" ? nutritionDaysInMonth(draft.year, draft.month) - 1 : values.length - 1;
      const next = {ArrowUp:index - 1, ArrowDown:index + 1, PageUp:index - 5, PageDown:index + 5, Home:0, End:last}[event.key];
      if (next == null) return;
      event.preventDefault();
      selectValue(key, values[Math.max(0, Math.min(last, next))]);
    });
    col.append(label, band, list);
    wheels.append(col);
  }

  trigger.addEventListener("click", () => {
    if (dialog.open) return;
    const [year, month, day] = getNutritionSelectedDay().split("-").map(Number);
    draft = {year, month, day};
    wheels.replaceChildren();
    buildColumn("day", range(1,31), String);
    buildColumn("month", range(1,12), value => monthNames.format(new Date(2024, value - 1, 1, 12)));
    buildColumn("year", range(Math.max(1900, Math.min(1970, year - 50)), Math.min(9999, Math.max(2100, year + 50))), String);
    dialog.showModal();
    updateColumns();
    columns.day.list.focus({preventScroll:true});
  });
  nutritionEl("nutritionDateCancel").addEventListener("click", () => dialog.close());
  nutritionEl("nutritionDateDone").addEventListener("click", () => {
    const year = readColumn("year"), month = readColumn("month");
    const day = Math.min(readColumn("day"), nutritionDaysInMonth(year, month));
    dialog.close();
    setNutritionDay(getPlannerDateString(year, month - 1, day));
  });
  dialog.addEventListener("close", () => {
    for (const key of keys) clearTimeout(columns[key]?.timer);
    draft = null;
    trigger.focus();
  });
}

function nutritionEntries() {
  return Array.isArray(gymPilotData.nutrition.dailyLogs) ? gymPilotData.nutrition.dailyLogs : [];
}

function nutritionDayEntries(day) {
  return nutritionEntries().filter(entry => entry?.kind === "quickMeal" &&
    entry.profile === getActiveProfile() && entry.date === day);
}

function nutritionFoods() {
  return Array.isArray(gymPilotData.nutrition.savedFoods) ? gymPilotData.nutrition.savedFoods : [];
}

function renderNutritionFoods() {
  const profile = getActiveProfile();
  const query = nutritionEl("nutritionFoodSearch").value.trim().toLowerCase();
  const own = nutritionFoods().filter(food => food?.profile === profile && typeof food.label === "string");
  const hits = query ? own.filter(food => food.label.toLowerCase().includes(query)) : own.slice(0,8);
  nutritionEl("nutritionFoodHeading").textContent = own.length
    ? query ? hits.length ? "Search results" : "No foods match your search." : "Recent foods"
    : "No saved foods yet. Tick Save food when you add one.";
  const choices = nutritionEl("nutritionFoodChoices");
  choices.replaceChildren();
  for (const food of hits) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "secondary-button";
    const label = document.createElement("strong");
    label.textContent = food.label;
    const detail = document.createElement("small");
    const portion = nutritionPortionLabel({...food, servings:1});
    detail.textContent = [portion, ...nutritionValueLabels(food.values, 1)].join(" · ");
    button.append(label, detail);
    button.addEventListener("click", () => {
      if (!nutritionDraft || nutritionDraft.profile !== profile || profile !== getActiveProfile()) return;
      const form = nutritionEl("nutritionMealForm");
      form.elements.namedItem("label").value = food.label;
      form.elements.namedItem("servingSize").value = food.servingSize ?? "";
      form.elements.namedItem("servingUnit").value = nutritionServingUnits.has(food.servingUnit) ? food.servingUnit : "g";
      form.elements.namedItem("servings").value = 1;
      form.elements.namedItem("saveFood").checked = false;
      for (const [key] of nutritionMetrics) form.elements.namedItem(key).value = food.values?.[key] ?? "";
      nutritionPickedFoodId = food.id;
      nutritionEl("nutritionFoodPicker").open = false;
      nutritionEl("nutritionMealMessage").textContent = "";
      updateNutritionMealTotal(form);
      form.elements.namedItem("servings").focus();
    });
    choices.append(button);
  }
}

function savedNutritionFoodsAfterEntry(entry, saveFood, pickedId) {
  const foods = nutritionFoods();
  const matches = food => food.profile === entry.profile && food.label === entry.label &&
    food.servingSize === entry.servingSize && food.servingUnit === entry.servingUnit &&
    nutritionMetrics.every(([key]) => food.values?.[key] === entry.values?.[key]);
  const existing = foods.find(food => food && (saveFood ? matches(food) : food.profile === entry.profile && food.id === pickedId));
  if (existing) return [existing, ...foods.filter(food => food !== existing)];
  if (!saveFood) return null;
  const {profile, label, values, servingSize, servingUnit} = entry;
  return [{id:crypto.randomUUID(), profile, label, values, ...(servingSize == null ? {} : {servingSize, servingUnit})}, ...foods];
}


function savedNutritionMeals() {
  return (Array.isArray(gymPilotData.nutrition.savedMeals) ? gymPilotData.nutrition.savedMeals : [])
    .filter(meal => meal?.profile === getActiveProfile() && typeof meal.name === "string" && Array.isArray(meal.foods) && meal.foods.length);
}

function nutritionMealButton(label, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "secondary-button";
  button.textContent = label;
  button.addEventListener("click", action);
  return button;
}

function nutritionMealFoodSnapshot(entry) {
  const servingSize = Number(entry.servingSize);
  return {
    label: entry.label || "",
    servings: nutritionServingCount(entry),
    values: Object.fromEntries(nutritionMetrics.flatMap(([key]) =>
      Number.isFinite(entry.values?.[key]) && entry.values[key] >= 0 ? [[key, entry.values[key]]] : [])),
    ...(servingSize > 0 && Number.isFinite(servingSize) && nutritionServingUnits.has(entry.servingUnit)
      ? {servingSize, servingUnit: entry.servingUnit} : {})
  };
}

let savedMealDraft = null;
function openSavedNutritionMeal(mode, meal, foods = [], name = "") {
  const dialog = nutritionEl("nutritionSavedMealDialog");
  const list = nutritionEl("nutritionSavedMealList");
  const title = nutritionEl("nutritionSavedMealTitle");
  const hint = nutritionEl("nutritionSavedMealHint");
  const nameInput = nutritionEl("nutritionSavedMealName");
  const submit = nutritionEl("nutritionSavedMealSubmit");
  const date = getNutritionSelectedDay();
  const planned = date > getNutritionDay();
  const snapshot = foods.map(nutritionMealFoodSnapshot);
  savedMealDraft = {mode, meal, date, profile: getActiveProfile(), foods: snapshot, name};
  list.replaceChildren();
  nutritionEl("nutritionSavedMealMessage").textContent = "";
  nutritionEl("nutritionSavedMealNameLabel").hidden = mode !== "save";
  nameInput.value = "";
  nameInput.required = mode === "save";
  submit.hidden = mode === "pick";
  const target = meal.toLowerCase() + " · " + nutritionDateLabel.format(parseNutritionDate(date));

  if (mode === "pick") {
    title.textContent = "My meals";
    hint.textContent = "Choose a saved meal for " + target;
    for (const saved of savedNutritionMeals()) {
      const select = nutritionMealButton(saved.name + " · " + saved.foods.length + (saved.foods.length === 1 ? " food" : " foods"),
        () => openSavedNutritionMeal("use", meal, saved.foods, saved.name));
      select.classList.add("gp-nut-saved-choice");
      list.append(select);
    }
  } else {
    title.textContent = mode === "save" ? "Save as meal" : name;
    hint.textContent = mode === "save" ? "Choose which foods to keep together for next time." :
      (planned ? "Plan for " : "Log for ") + target + ". Portion changes apply only to this diary date.";
    submit.textContent = mode === "save" ? "Save meal" : planned ? "Plan meal" : "Log meal";
    savedMealDraft.controls = snapshot.map((food, index) => {
      const row = document.createElement("label");
      row.className = "gp-nut-saved-row";
      const label = document.createElement("span");
      const foodName = food.label || "Food " + (index + 1);
      label.textContent = (mode === "save" ? [foodName, nutritionPortionLabel(food)] :
        [foodName, food.servingSize ? "Per serving: " + nutritionPortionNumber.format(food.servingSize) + " " + food.servingUnit : "Servings"]).join(" · ");
      const input = document.createElement("input");
      if (mode === "save") {
        input.type = "checkbox";
        input.checked = true;
        row.append(input, label);
      } else {
        input.type = "number";
        input.inputMode = "decimal";
        input.min = "0.001";
        input.max = "1000";
        input.step = "any";
        input.required = true;
        input.value = food.servings;
        input.setAttribute("aria-label", "Servings for " + foodName);
        row.append(label, input);
      }
      list.append(row);
      return input;
    });
  }
  if (!dialog.open) dialog.showModal();
  if (mode === "save") nameInput.focus();
  else (list.querySelector("button") || submit).focus();
}

function setupSavedNutritionMeals() {
  const dialog = nutritionEl("nutritionSavedMealDialog");
  nutritionEl("nutritionSavedMealCancel").addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => { if (!dialog.open) savedMealDraft = null; });
  nutritionEl("nutritionSavedMealForm").addEventListener("submit", event => {
    event.preventDefault();
    const draft = savedMealDraft;
    if (!draft || draft.profile !== getActiveProfile() || draft.date !== getNutritionSelectedDay()) return;
    const message = nutritionEl("nutritionSavedMealMessage");
    if (draft.mode === "save") {
      const field = nutritionEl("nutritionSavedMealName");
      const name = field.value.trim();
      if (!name) { message.textContent = "Enter a meal name."; field.focus(); return; }
      if (savedNutritionMeals().some(meal => meal.name.toLowerCase() === name.toLowerCase())) {
        message.textContent = "You already have a meal with this name. Choose another name.";
        field.focus();
        return;
      }
      const foods = draft.foods.filter((food, i) => draft.controls[i].checked);
      if (!foods.length) { message.textContent = "Choose at least one food."; return; }
      const existing = Array.isArray(gymPilotData.nutrition.savedMeals) ? gymPilotData.nutrition.savedMeals : [];
      const meal = {id: crypto.randomUUID(), profile: draft.profile, name, foods};
      commitNutrition({savedMeals: [...existing, meal]}, name + " saved to My meals.", "nutritionSavedMealMessage");
    } else if (draft.mode === "use") {
      const planned = draft.date > getNutritionDay();
      const entries = draft.foods.map((food, i) => ({
        ...food, values: {...food.values}, servings: draft.controls[i].valueAsNumber,
        id: crypto.randomUUID(), kind: "quickMeal", date: draft.date, profile: draft.profile, meal: draft.meal, planned
      }));
      if (entries.some(entry => !Number.isFinite(entry.servings) || entry.servings < .001 || entry.servings > 1000)) return;
      commitNutrition({dailyLogs: [...nutritionEntries(), ...entries]}, draft.name +
        (planned ? " planned." : " logged."), "nutritionSavedMealMessage");
    }
  });
}

function getNutritionTargets() {
  return gymPilotData.nutrition.targetsByProfile?.[getActiveProfile()] || {};
}

function nutritionInputs(isTarget) {
  return nutritionMetrics.map(([key, label, unit, step, max]) =>
    '<label>' + label + ' (' + unit + ')<input name="' + key +
    '" type="number" inputmode="' + (key === "calories" ? "numeric" : "decimal") +
    '" min="' + (isTarget ? step : "0") + '" step="' + step + '" max="' + max + '"></label>'
  ).join("");
}

function nutritionServingCount(entry) {
  const count = Number(entry.servings);
  return Number.isFinite(count) && count >= .001 && count <= 1000 ? count : 1;
}

function nutritionPortionLabel(entry) {
  if (entry.servings == null) return "";
  const count = nutritionServingCount(entry);
  const size = Number(entry.servingSize);
  const hasSize = Number.isFinite(size) && size > 0 && nutritionServingUnits.has(entry.servingUnit);
  const unit = entry.servingUnit === "item" ? (size === 1 ? "item" : "items") : entry.servingUnit;
  return nutritionPortionNumber.format(count) + (count === 1 ? " serving" : " servings") +
    (hasSize ? " × " + nutritionPortionNumber.format(size) + " " + unit : "");
}

function nutritionValueLabels(values, servings) {
  return nutritionMetrics.filter(([key]) => values?.[key] != null)
    .map(([key, label, unit]) => nutritionNumber.format(Number(values[key]) * servings) + " " + unit +
      (key === "calories" ? "" : " " + label.toLowerCase()));
}

function updateNutritionMealTotal(form) {
  const count = form.elements.namedItem("servings");
  const values = readNutritionValues(form);
  const labels = count.validity.valid && nutritionMetrics.every(([key]) => form.elements.namedItem(key).validity.valid)
    ? nutritionValueLabels(values, Number(count.value)) : [];
  nutritionEl("nutritionMealTotal").textContent = labels.length ? "Total for this entry: " + labels.join(" · ") : "";
}

function nutritionTotals(entries) {
  return Object.fromEntries(nutritionMetrics.map(([key]) => [key,
    entries.reduce((sum, entry) => sum + (Number(entry.values?.[key]) || 0) * nutritionServingCount(entry), 0)
  ]));
}

function renderNutritionMeter(metric, amount, target) {
  const [key, label, unit] = metric;
  const goal = Number(target);
  const hasTarget = Number.isFinite(goal) && goal > 0;
  const delta = Math.round((goal - amount) * 10) / 10;
  const detail = hasTarget ? nutritionNumber.format(Math.abs(delta)) + ' ' + unit +
    (delta < 0 ? ' over' : ' left') : 'No target set';
  return '<div class="gp-nut-meter" data-nut-meter="' + key + '">' +
    '<span>' + label + '</span><strong>' + nutritionNumber.format(amount) + ' ' + unit + '</strong>' +
    (hasTarget ? '<small>of ' + nutritionNumber.format(goal) + ' ' + unit + '</small>' : '') +
    '<small>' + detail + '</small>' +
    (hasTarget ? '<progress class="gp-nut-bar" aria-label="' + label + ' progress" max="' + goal +
      '" value="' + Math.min(amount, goal) + '"></progress>' : '') + '</div>';
}

function closeNutritionEditor() {
  const savedDialog = nutritionEl("nutritionSavedMealDialog");
  if (savedDialog.open) savedDialog.close();
  nutritionDraft = null;
  nutritionPickedFoodId = null;
  nutritionEl("nutritionMealForm").hidden = true;
  nutritionEl("nutritionTargetForm").hidden = true;
  nutritionEl("nutritionTargetButton").setAttribute("aria-expanded", "false");
}

function renderNutritionToday() {
  const today = getNutritionDay();
  const day = getNutritionSelectedDay();
  const future = day > today;
  const entries = nutritionDayEntries(day);
  const targets = getNutritionTargets();
  const totals = nutritionTotals(future ? entries : entries.filter(entry => !entry.planned));
  nutritionEl("nutritionDayHeading").textContent = future ? "Nutrition · Plan" : day === today ? "Nutrition · Today" : "Nutrition · Diary";
  nutritionEl("nutritionTodayDate").textContent = profileLabel(getActiveProfile()) + " · " + nutritionDateLabel.format(parseNutritionDate(day));
  nutritionEl("nutritionDate").textContent = nutritionDateLabel.format(parseNutritionDate(day));
  nutritionEl("nutritionPrevious").disabled = day === nutritionMinDate;
  nutritionEl("nutritionNext").disabled = day === nutritionMaxDate;
  nutritionEl("nutritionBackToday").disabled = day === today;
  nutritionEl("nutritionDayNote").textContent = future ? "These totals are planned, not logged as eaten." :
    entries.some(entry => entry.planned) ? "Planned meals don’t count towards your totals until you log them as eaten." : "";
  nutritionEl("nutritionCalories").innerHTML = renderNutritionMeter(nutritionMetrics[0], totals.calories, targets.calories);
  nutritionEl("nutritionMacros").innerHTML = nutritionMetrics.slice(1).map(metric =>
    renderNutritionMeter(metric, totals[metric[0]], targets[metric[0]])).join("");
  const list = nutritionEl("nutritionMeals");
  list.replaceChildren();
  for (const meal of nutritionMealNames) {
    const section = document.createElement("section");
    section.className = "gp-nut-meal";
    const head = document.createElement("div");
    head.className = "gp-nut-meal-head";
    const title = document.createElement("h4");
    title.textContent = meal;
    const add = document.createElement("button");
    add.type = "button";
    add.className = "secondary-button";
    add.textContent = future ? "Plan meal" : "Quick add";
    add.setAttribute("aria-label", (future ? "Plan " : "Quick add ") + meal.toLowerCase());
    add.dataset.nutMeal = meal;
    add.addEventListener("click", () => openNutritionMeal(meal));
    head.append(title, add);
    section.append(head);
    const saved = entries.filter(entry => entry.meal === meal);
    const tools = document.createElement("div");
    tools.className = "gp-nut-entry-actions gp-nut-meal-tools";
    if (saved.length) tools.append(nutritionMealButton("Save as meal", () => openSavedNutritionMeal("save", meal, saved)));
    if (savedNutritionMeals().length) tools.append(nutritionMealButton("My meals", () => openSavedNutritionMeal("pick", meal)));
    if (tools.childElementCount) section.append(tools);
    if (!saved.length) {
      const empty = document.createElement("p");
      empty.textContent = future ? "Nothing planned" : "Nothing logged";
      section.append(empty);
    }
    for (const entry of saved) {
      const row = document.createElement("div");
      row.className = "gp-nut-entry";
      const text = document.createElement("span");
      const values = nutritionValueLabels(entry.values, nutritionServingCount(entry));
      text.textContent = [entry.planned ? "Planned" : "", entry.label, nutritionPortionLabel(entry), ...values].filter(Boolean).join(" · ");
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "secondary-button";
      edit.textContent = "Edit";
      edit.setAttribute("aria-label", "Edit " + (entry.label || meal.toLowerCase() + " entry"));
      edit.addEventListener("click", () => openNutritionMeal(meal, entry));
      const actions = document.createElement("div");
      actions.className = "gp-nut-entry-actions";
      if (entry.planned && !future) {
        const log = document.createElement("button");
        log.type = "button";
        log.className = "secondary-button";
        log.textContent = "Log as eaten";
        log.setAttribute("aria-label", "Log " + (entry.label || meal.toLowerCase()) + " as eaten");
        log.addEventListener("click", () => {
          if (entry.profile !== getActiveProfile() || entry.date !== getNutritionSelectedDay() || entry.date > getNutritionDay()) return;
          const dailyLogs = nutritionEntries().map(saved => saved === entry ? {...entry, planned:false} : saved);
          commitNutrition({dailyLogs}, entry.meal + " logged as eaten.", "nutritionStatus");
        });
        actions.append(log);
      }
      actions.append(edit);
      row.append(text, actions);
      section.append(row);
    }
    list.append(section);
  }
}

function openNutritionMeal(meal, entry) {
  closeNutritionEditor();
  const form = nutritionEl("nutritionMealForm");
  form.reset();
  nutritionEl("nutritionFoodPicker").open = false;
  renderNutritionFoods();
  const day = getNutritionSelectedDay();
  const planned = entry ? Boolean(entry.planned) : day > getNutritionDay();
  nutritionDraft = {id: entry?.id, meal, profile: getActiveProfile(), date: day, planned};
  nutritionEl("nutritionMealTitle").textContent = (entry ? "Edit " : planned ? "Plan " : "Quick add ") + meal.toLowerCase();
  nutritionEl("nutritionSaveMeal").textContent = planned ? "Save plan" : entry ? "Save changes" : "Log food";
  nutritionEl("nutritionMealMessage").textContent = "";
  nutritionEl("nutritionStatus").textContent = "";
  nutritionEl("nutritionRemoveMeal").hidden = !entry;
  form.elements.namedItem("label").value = entry?.label || "";
  for (const [key] of nutritionMetrics) form.elements.namedItem(key).value = entry?.values?.[key] ?? "";
  form.elements.namedItem("servingSize").value = entry?.servingSize ?? "";
  form.elements.namedItem("servingUnit").value = nutritionServingUnits.has(entry?.servingUnit) ? entry.servingUnit : "g";
  form.elements.namedItem("servings").value = nutritionServingCount(entry || {});
  updateNutritionMealTotal(form);
  form.hidden = false;
  form.elements.namedItem("label").focus();
}

function readNutritionValues(form) {
  return Object.fromEntries(nutritionMetrics.flatMap(([key]) => {
    const field = form.elements.namedItem(key);
    return field.value === "" ? [] : [[key, Number(field.value)]];
  }));
}

function commitNutrition(change, message, errorId) {
  const original = gymPilotData.nutrition;
  gymPilotData.nutrition = {...original, ...change};
  try {
    saveData();
  } catch {
    gymPilotData.nutrition = original;
    nutritionEl(errorId).textContent = "Could not save on this device.";
    return;
  }
  closeNutritionEditor();
  renderNutritionToday();
  nutritionEl("nutritionStatus").textContent = message;
  if (errorId === "nutritionTargetMessage") nutritionEl("nutritionTargetButton").focus();
  else nutritionEl("nutritionStatus").focus();
}

function setupNutritionToday() {
  setupSavedNutritionMeals();
  const targets = nutritionEl("nutritionTargetForm");
  const meal = nutritionEl("nutritionMealForm");
  nutritionEl("nutritionTargetFields").innerHTML = nutritionInputs(true);
  nutritionEl("nutritionMealFields").innerHTML = nutritionInputs(false);
  setupNutritionDateWheel();
  nutritionEl("nutritionPrevious").addEventListener("click", () => moveNutritionDay(-1));
  nutritionEl("nutritionNext").addEventListener("click", () => moveNutritionDay(1));
  nutritionEl("nutritionBackToday").addEventListener("click", () => {
    setNutritionDay(getNutritionDay());
    nutritionEl("nutritionDate").focus();
  });
  nutritionEl("nutritionTargetButton").addEventListener("click", () => {
    const wasOpen = !targets.hidden;
    closeNutritionEditor();
    if (wasOpen) return;
    const values = getNutritionTargets();
    for (const [key] of nutritionMetrics) targets.elements.namedItem(key).value = values[key] ?? "";
    nutritionEl("nutritionTargetMessage").textContent = "";
    nutritionEl("nutritionStatus").textContent = "";
    targets.hidden = false;
    nutritionEl("nutritionTargetButton").setAttribute("aria-expanded", "true");
    targets.elements.namedItem("calories").focus();
  });
  targets.querySelector("[data-nut-cancel]").addEventListener("click", () => {
    closeNutritionEditor();
    nutritionEl("nutritionTargetButton").focus();
  });
  meal.querySelector("[data-nut-cancel]").addEventListener("click", () => {
    const mealName = nutritionDraft?.meal;
    closeNutritionEditor();
    nutritionEl("nutritionMeals").querySelector('[data-nut-meal="' + mealName + '"]')?.focus();
  });
  targets.addEventListener("submit", event => {
    event.preventDefault();
    commitNutrition({targetsByProfile:{
      ...gymPilotData.nutrition.targetsByProfile, [getActiveProfile()]:readNutritionValues(targets)
    }}, "Daily targets saved.", "nutritionTargetMessage");
  });
  nutritionEl("nutritionFoodSearch").addEventListener("input", renderNutritionFoods);
  nutritionEl("nutritionFoodSearch").addEventListener("keydown", event => {
    if (event.key === "Enter") event.preventDefault();
  });
  meal.addEventListener("input", () => updateNutritionMealTotal(meal));
  meal.addEventListener("submit", event => {
    event.preventDefault();
    if (!nutritionDraft || nutritionDraft.profile !== getActiveProfile() || nutritionDraft.date !== getNutritionSelectedDay()) return;
    const values = readNutritionValues(meal);
    if (!Object.keys(values).length) {
      nutritionEl("nutritionMealMessage").textContent = "Enter calories or at least one macro.";
      return;
    }
    const saveFood = meal.elements.namedItem("saveFood").checked;
    const nameField = meal.elements.namedItem("label");
    const label = nameField.value.trim();
    if (saveFood && !label) {
      nutritionEl("nutritionMealMessage").textContent = "Give this food a name so you can find it again.";
      nameField.focus();
      return;
    }
    const servingSize = meal.elements.namedItem("servingSize").valueAsNumber;
    const servingUnit = meal.elements.namedItem("servingUnit").value;
    const entry = {...nutritionDraft, id: nutritionDraft.id || crypto.randomUUID(),
      kind:"quickMeal", label, values,
      servings:meal.elements.namedItem("servings").valueAsNumber,
      ...(Number.isFinite(servingSize) ? {servingSize, servingUnit} : {})};
    const entries = nutritionEntries();
    const dailyLogs = nutritionDraft.id ? entries.map(saved => saved?.id === entry.id && saved?.kind === "quickMeal" &&
      saved.profile === entry.profile && saved.date === entry.date ? entry : saved) : [...entries, entry];
    const savedFoods = savedNutritionFoodsAfterEntry(entry, saveFood, nutritionPickedFoodId);
    commitNutrition({dailyLogs, ...(savedFoods ? {savedFoods} : {})},
      entry.meal + (entry.planned ? " plan saved." : " saved.") + (saveFood ? " Added to My foods." : ""), "nutritionMealMessage");
  });
  nutritionEl("nutritionRemoveMeal").addEventListener("click", () => {
    if (!nutritionDraft?.id || nutritionDraft.profile !== getActiveProfile()) return;
    if (!confirm("Delete this meal entry?")) return;
    const {id, profile, date} = nutritionDraft;
    const dailyLogs = nutritionEntries().filter(entry => !(entry?.kind === "quickMeal" &&
      entry.id === id && entry.profile === profile && entry.date === date));
    commitNutrition({dailyLogs}, "Meal entry deleted.", "nutritionMealMessage");
  });
}

/* Meditation: one 20-minute session per slot, stored with the active profile. */
const tmMonthLabel = new Intl.DateTimeFormat("en-GB", {month:"long", year:"numeric"});
const tmDayLabel = new Intl.DateTimeFormat("en-GB", {weekday:"long", day:"numeric", month:"long", year:"numeric"});
const tmEl = id => document.getElementById(id);
function tmKey(date) {
  return [date.getFullYear(), date.getMonth()+1, date.getDate()].map(v => String(v).padStart(2,"0")).join("-");
}
function tmDate(key) {
  const [y,m,d] = key.split("-").map(Number);
  return new Date(y,m-1,d,12);
}
let tmSelected = tmKey(new Date());
let tmMonth = tmDate(tmSelected);
let tmProfile;
function tmRows() {
  return Array.isArray(gymPilotData.progress.meditation) ? gymPilotData.progress.meditation : [];
}
function setupMeditation() {
  tmEl("tmPrev").addEventListener("click", () => tmChangeMonth(-1));
  tmEl("tmNext").addEventListener("click", () => tmChangeMonth(1));
  tmEl("tmMorning").addEventListener("click", () => tmToggle("morning"));
  tmEl("tmAfternoon").addEventListener("click", () => tmToggle("afternoon"));
}
function tmChangeMonth(offset) {
  tmMonth = new Date(tmMonth.getFullYear(),tmMonth.getMonth()+offset,1,12);
  const today = tmKey(new Date());
  tmSelected = today.slice(0,7) === tmKey(tmMonth).slice(0,7) ? today : tmKey(tmMonth);
  tmEl("tmStatus").textContent = "";
  renderMeditation();
}
function tmToggle(slot) {
  const profile = getActiveProfile();
  if (tmProfile !== profile || tmSelected > tmKey(new Date())) return;
  const oldRows = tmRows();
  const old = oldRows.find(r => r?.profile === profile && r.date === tmSelected);
  const entry = {profile,date:tmSelected,morning:!!old?.morning,afternoon:!!old?.afternoon};
  entry[slot] = !entry[slot];
  const oldProgress = gymPilotData.progress;
  const rows = oldRows.filter(r => !(r?.profile === profile && r.date === tmSelected));
  if (entry.morning || entry.afternoon) rows.push(entry);
  gymPilotData.progress = {...oldProgress,meditation:rows};
  try {
    saveData();
  } catch {
    gymPilotData.progress = oldProgress;
    tmEl("tmStatus").textContent = "Couldn’t save on this device. Try again.";
    return;
  }
  renderMeditation();
  renderProjectMe();
  tmEl("tmStatus").textContent = slot === "morning" ?
    (entry[slot] ? "Morning session saved." : "Morning session removed.") :
    (entry[slot] ? "Afternoon session saved." : "Afternoon session removed.");
}
function renderMeditation() {
  const today = tmKey(new Date());
  const profile = getActiveProfile();
  if (profile !== tmProfile) {
    tmProfile = profile;
    tmSelected = today;
    tmMonth = tmDate(today);
    tmEl("tmStatus").textContent = "";
  }
  const rows = new Map(tmRows().filter(r => r?.profile === profile).map(r => [r.date,r]));
  const year = tmMonth.getFullYear(), month = tmMonth.getMonth();
  const first = new Date(year,month,1,12);
  const prefix = tmKey(first).slice(0,7);
  tmEl("tmMonth").textContent = tmMonthLabel.format(first);
  tmEl("tmNext").disabled = prefix >= today.slice(0,7);
  const grid = tmEl("tmDays");
  const focusedDay = document.activeElement?.dataset.tmKey;
  grid.replaceChildren();
  for (let i=0; i<(first.getDay()+6)%7; i++) grid.append(document.createElement("span"));
  let morning = 0, afternoon = 0;
  for (let d=1; d<=new Date(year,month+1,0).getDate(); d++) {
    const date = new Date(year,month,d,12), key = tmKey(date);
    const row = rows.get(key);
    const am = !!row?.morning, pm = !!row?.afternoon, count = Number(am)+Number(pm);
    morning += Number(am);
    afternoon += Number(pm);
    const button = document.createElement("button");
    button.type = "button";
    button.disabled = key > today;
    button.dataset.tmKey = key;
    button.setAttribute("aria-label", tmDayLabel.format(date) + ", " +
      (count === 2 ? "both sessions" : am ? "morning session" : pm ? "afternoon session" : "no sessions"));
    button.setAttribute("aria-pressed",String(key===tmSelected));
    if (key === today) button.setAttribute("aria-current","date");
    const number = document.createElement("span");
    number.textContent = d;
    const marker = document.createElement("i");
    marker.dataset.count = String(count);
    marker.setAttribute("aria-hidden","true");
    button.append(number,marker);
    button.addEventListener("click", () => {
      tmSelected = key;
      tmEl("tmStatus").textContent = "";
      renderMeditation();
    });
    grid.append(button);
    if (key === focusedDay) button.focus({preventScroll:true});
  }
  tmEl("tmMorningTotal").textContent = morning;
  tmEl("tmAfternoonTotal").textContent = afternoon;
  tmEl("tmDate").textContent = tmSelected === today ? "Today · " + tmDayLabel.format(tmDate(tmSelected)) : tmDayLabel.format(tmDate(tmSelected));
  const row = rows.get(tmSelected);
  for (const [id,slot] of [["tmMorning","morning"],["tmAfternoon","afternoon"]]) {
    const btn = tmEl(id), checked = !!row?.[slot];
    btn.setAttribute("aria-pressed",String(checked));
    btn.firstElementChild.textContent = checked ? "✓" : "○";
  }
}

/* Project Me uses local diary dates, including weeks that span daylight-saving changes. */
const pm = id => document.getElementById(id);
const pmToday = () => tmKey(new Date());
const pmLabel = new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short"});
const pmLong = new Intl.DateTimeFormat("en-GB",{weekday:"short",day:"numeric",month:"short"});
const pmPhases = ["Find your rhythm","Build","Review and refine"];
const pmFocuses = [
  "Get the four gym sessions into your diary and protect your morning TM.",
  "Keep it repeatable. See what helps you show up on busy days.",
  "Give your upper-body lifts steady attention and keep logging the basics.",
  "Look back at the first four weeks. What’s already easier to repeat?",
  "Try two or three afternoon TM sessions this week, alongside the morning anchor.",
  "Build reps or weights gradually. Keep one easy meal handy for busy days.",
  "Check that your extra habit is useful, not just another box to tick.",
  "Review what’s changing in strength, waist and energy.",
  "Keep what works. Try another afternoon TM slot if it fits.",
  "Notice what made your best weeks easier to repeat.",
  "Think about the habits you’d want to keep after week twelve.",
  "Compare where you started with where you are. Keep what’s working."
];
let pmWeek = 0, pmProfile, pmDay, pmDetailDay, pmWeekOpen = true, pmSeenToday;
const pmReflectionDrafts = new Map();
const pmReflectionKey = plan => JSON.stringify([plan.profile, pmPlus(plan.start,pmWeek*7)]);
function pmPlus(key, n) { const d = tmDate(key); d.setDate(d.getDate()+n); return tmKey(d); }
function pmWeekNow(start, today) {
  for (let i=1;i<12;i++) if (pmPlus(start,7*i)>today) return i-1;
  return 11;
}
function pmPlan() {
  const saved = gymPilotData.progress.projectMe?.find?.(p => p?.profile === getActiveProfile());
  return saved || {profile:getActiveProfile(),start:pmToday(),gymGoal:4,habits:[],logs:[]};
}
function pmSave(plan) {
  const old = gymPilotData.progress;
  const plans = Array.isArray(old.projectMe) ? old.projectMe : [];
  gymPilotData.progress = {...old,projectMe:[...plans.filter(p=>p?.profile!==plan.profile),plan]};
  try { saveData(); return true; }
  catch { gymPilotData.progress = old; pm("pmStatus").textContent = "Couldn’t save on this device."; return false; }
}
function pmHabit(plan, week) {
  return [...plan.habits].reverse().find(h => h.from <= week);
}
function pmData(plan, week, today = pmToday()) {
  const dates = Array.from({length:7},(_,i)=>pmPlus(plan.start,week*7+i));
  const eligible = new Set(dates.filter(d=>d<=today));
  const gymDone = gymPilotData.completedWorkouts.filter(w => w && (w.profile || "Scott") === plan.profile &&
    (!w.activityType || w.activityType === "gym") && eligible.has(w.date));
  const inWeek = new Set(dates);
  const gymPlanned = plannedWorkouts.filter(w => w && (w.profile || "Scott") === plan.profile &&
    (!w.activityType || w.activityType === "gym") && inWeek.has(w.date));
  const foodPlanned = nutritionEntries().filter(e=>e?.kind==="quickMeal" && e.profile===plan.profile && e.planned && inWeek.has(e.date));
  const foodByDay = new Map();
  for (const entry of nutritionEntries()) {
    if (entry?.kind!=="quickMeal" || entry.profile!==plan.profile || entry.planned || !eligible.has(entry.date)) continue;
    if (!foodByDay.has(entry.date)) foodByDay.set(entry.date,[]);
    foodByDay.get(entry.date).push(entry);
  }
  const macros = Array.from(foodByDay.values(),entries=>({
    vals:nutritionTotals(entries), keys:new Set(entries.flatMap(e=>Object.keys(e.values || {}).filter(k=>e.values[k]!=null)))
  }));
  const tm = tmRows().filter(r=>r?.profile===plan.profile && eligible.has(r.date));
  const habit = pmHabit(plan, week);
  const logs = habit ? plan.logs.filter(l=>l.habit===habit.id && eligible.has(l.date)) : [];
  const hits = habit?.kind === "number" ? logs.filter(l=>l.value>=habit.target).length : logs.length;
  return {dates,gym:gymDone.length,gymDone,gymPlanned,foodPlanned,foodByDay,tm,macros,morning:tm.filter(r=>r.morning).length,afternoon:tm.filter(r=>r.afternoon).length,habit,logs,hits};
}
function pmNode(tag,text,style) {
  const n=document.createElement(tag);
  if (text!=null) n.textContent=text;
  if (style) n.className=style;
  return n;
}
function setupProjectMe() {
  pm("pmThisWeek").addEventListener("click",()=>{pmSelectWeek(pmWeekNow(pmPlan().start,pmToday()));});
  const reflectionForm=pm("pmReflectionForm");
  reflectionForm.addEventListener("input",()=>{
    pmReflectionDrafts.set(pmReflectionKey(pmPlan()),{worked:pm("pmWorked").value,next:pm("pmNext").value});
    pm("pmReflectionFeedback").textContent="";
  });
  reflectionForm.addEventListener("submit",event=>{
    event.preventDefault();
    const plan=pmPlan(), key=pmPlus(plan.start,pmWeek*7);
    const worked=pm("pmWorked").value.trim(), next=pm("pmNext").value.trim();
    const reflections={...plan.reflections};
    if (worked||next) reflections[key]={worked,next};
    else delete reflections[key];
    if (pmSave({...plan,reflections})) {
      pmReflectionDrafts.delete(pmReflectionKey(plan));
      pmRenderReflection(pmPlan());
      pm("pmReflectionFeedback").textContent=worked||next?"Check-in saved.":"Check-in cleared.";
    } else pm("pmReflectionFeedback").textContent="Couldn’t save on this device.";
  });
  pm("pmOpenTM").addEventListener("click",()=>{tmEl("tmTitle").scrollIntoView({block:"start",behavior:"smooth"});});
  pm("pmPlanForm").addEventListener("submit",event=>{
    event.preventDefault();
    const plan=pmPlan(), input=pm("pmStart"), start=plan.logs.length ? plan.start : input.value;
    const gymGoal=pm("pmGymGoal").valueAsNumber;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isInteger(gymGoal)||gymGoal<1||gymGoal>14) return;
    if (pmSave({...plan,start,gymGoal})) {
      pmSelectWeek(pmWeekNow(start,pmToday())); pm("pmSetup").open=false;
      pm("pmStatus").textContent="Plan saved.";
      pm("pmSetup").querySelector("summary").focus();
    }
  });
  pm("pmHabitKind").addEventListener("change",pmSetNumeric);
  pm("pmHabitForm").addEventListener("submit",event=>{
    event.preventDefault();
    const plan=pmPlan(), name=pm("pmHabitLabel").value.trim(), kind=pm("pmHabitKind").value;
    const target=pm("pmHabitTarget").valueAsNumber, unit=pm("pmHabitUnit").value.trim();
    if (!name || (kind==="number" && (!Number.isFinite(target)||target<=0||target>10000000))) return;
    if (plan.habits.some(h=>h.from===pmWeek) && pmData(plan,pmWeek).logs.length) {
      pm("pmHabitHint").textContent="You’ve already logged this habit in this week. Pick a later week to change it."; return;
    }
    const active=pmHabit(plan,pmWeek);
    if (active && pmData(plan,pmWeek).logs.length) {
      pm("pmHabitHint").textContent="Pick a later week with no logs to change habits."; return;
    }
    const h={id:crypto.randomUUID(),name,kind,from:pmWeek,...(kind==="number"?{target,unit}:{})};
    const habits=[...plan.habits.filter(x=>x.from!==pmWeek),h].sort((a,b)=>a.from-b.from);
    if (pmSave({...plan,habits})) {renderProjectMe();pm("pmHabitDetails").open=false;pm("pmStatus").textContent="Habit saved from week "+(pmWeek+1)+".";pm("pmHabitDetails").querySelector("summary").focus();}
  });
}
function pmSetNumeric() {
  const numeric=pm("pmHabitKind").value==="number";
  pm("pmNumeric").hidden=!numeric;
  pm("pmHabitTarget").required=numeric;
}
function pmLog(entry, value, focus) {
  const plan=pmPlan(), habit=pmHabit(plan,pmWeek);
  const day=pmDay;
  if (!habit || habit.id!==entry.id || !day || day>pmToday() || !pmData(plan,pmWeek).dates.includes(day)) return;
  if (value!==null && habit.kind==="number" && (!Number.isFinite(value)||value<0||value>10000000)) return;
  const logs=plan.logs.filter(l=>!(l.date===day && l.habit===habit.id));
  if (value!==null) logs.push({habit:habit.id,date:day,value});
  if (pmSave({...plan,logs})) {
    renderProjectMe();
    pm("pmStatus").textContent=value===null?"Habit entry removed.":"Habit entry saved.";
    pm(focus)?.focus();
  }
}
function pmRenderHabit(v) {
  const {habit,dates,logs,hits}=v, box=pm("pmHabitLog");
  box.replaceChildren();
  pm("pmHabitName").textContent=habit?.name || "Pick one habit";
  pm("pmHabitCount").textContent=habit ? hits+" / 7 days"+(habit.kind==="number"?" reached "+nutritionNumber.format(habit.target)+(habit.unit?" "+habit.unit:""):" checked off") : "Try water, steps or a lunchtime walk.";
  pm("pmHabitLabel").value=habit?.name || "";
  pm("pmHabitKind").value=habit?.kind || "check";
  pm("pmHabitTarget").value=habit?.target ?? "";
  pm("pmHabitUnit").value=habit?.unit || "";
  pmSetNumeric();
  if (!habit) return;
  const choices=dates.filter(d=>d<=pmToday());
  if (!choices.length) {box.append(pmNode("p","This week hasn’t started yet.","gp-pm-note"));return;}
  if (!choices.includes(pmDay)) pmDay=choices.at(-1);
  const label=pmNode("label","Log for ");
  const select=pmNode("select");select.id="pmHabitDay";
  for(const d of choices) {const opt=pmNode("option",pmLong.format(tmDate(d)));opt.value=d;select.append(opt);}
  select.value=pmDay;
  select.addEventListener("change",()=>{pmDay=select.value;pmRenderHabit(v);pm("pmHabitDay").focus();});
  label.append(select);box.append(label);
  const log=logs.find(l=>l.date===pmDay);
  if (habit.kind==="check") {
    const button=pmNode("button",log?"✓ Done":"Mark done","secondary-button");
    button.type="button";button.id="pmHabitCheck";button.setAttribute("aria-pressed",String(!!log));
    button.addEventListener("click",()=>pmLog(habit,log?null:1,"pmHabitCheck"));
    box.append(button);
  } else {
    const form=pmNode("form",null,"gp-pm-form"), label=pmNode("label",habit.unit?"Amount ("+habit.unit+")":"Amount");
    const input=pmNode("input");input.id="pmHabitValue";input.type="number";input.inputMode="decimal";input.required=true;input.min="0";input.max="10000000";input.step="any";input.value=log?.value??"";
    label.append(input);
    const save=pmNode("button","Save amount","secondary-button");save.type="submit";
    form.append(label,save);
    form.addEventListener("submit",e=>{e.preventDefault(); if(input.validity.valid) pmLog(habit,input.valueAsNumber,"pmHabitValue");});
    box.append(form);
    if(log){const remove=pmNode("button","Remove entry","secondary-button");remove.type="button";remove.addEventListener("click",()=>pmLog(habit,null,"pmHabitValue"));box.append(remove);}
  }
}
function pmList(id,rows,label,empty) {
  const list=pm(id);
  list.replaceChildren();
  for(const row of [...rows].sort((a,b)=>a.date.localeCompare(b.date))) {
    list.append(pmNode("li",pmLong.format(tmDate(row.date))+" · "+label(row)));
  }
  if (!rows.length && empty) list.append(pmNode("li",empty,"gp-pm-note"));
}
function pmSelectWeek(w, toggle=false) {
  const today=pmToday(), start=pmPlus(pmPlan().start,w*7);
  pmWeekOpen=!(toggle && pmWeek===w && pmWeekOpen);
  pmWeek=w;
  pmDay=null;
  pmDetailDay=today>=start && today<=pmPlus(start,6) ? today : null;
  pm("pmStatus").textContent="";
  pm("pmReflectionFeedback").textContent="";
  pm("pmReflection").open=false;
  renderProjectMe();
}
function pmRenderReflection(plan) {
  const start=pmPlus(plan.start,pmWeek*7);
  const saved=plan.reflections?.[start];
  const draft=pmReflectionDrafts.get(pmReflectionKey(plan)) || saved;
  pm("pmWorked").value=draft?.worked || "";
  pm("pmNext").value=draft?.next || "";
  pm("pmReflectionState").textContent=saved?"Saved":"Optional";
  const carry=pmWeek>0 ? plan.reflections?.[pmPlus(start,-7)]?.next : "";
  pm("pmCarry").hidden=!carry;
  pm("pmCarry").textContent=carry?"From last week: "+carry:"";
}
function pmDaySummary(day, today, v, plan, targets) {
  const future=day>today;
  const planned=v.gymPlanned.filter(w=>w.date===day);
  const done=v.gymDone.filter(w=>w.date===day);
  const meals=v.foodByDay.get(day)||[];
  const mealPlan=v.foodPlanned.filter(e=>e.date===day);
  const actual=nutritionTotals(meals);
  const has=key=>meals.some(e=>e.values?.[key]!=null);
  const session=v.tm.find(r=>r.date===day);
  const habit=v.habit, log=v.logs.find(l=>l.date===day);
  const rest=Array.isArray(plan.restDays)&&plan.restDays.includes(day);
  const plannedName=w=>gymPilotData.routines.find(r=>r?.id===w.routineId)?.name||"Gym workout";
  const gym=done.length?done.length+" gym done":
    planned.length?(planned.length===1?plannedName(planned[0])+" planned":planned.length+" gym planned"):
    rest?"Rest day":future?"No gym planned":"Gym not logged";
  const metric=(key,label,unit)=>{
    const goal=Number(targets[key]);
    return label+" "+(has(key)?nutritionNumber.format(actual[key])+(goal>0?" / "+nutritionNumber.format(goal):"")+" "+unit:
      goal>0?("target "+nutritionNumber.format(goal)+" "+unit):"not logged");
  };
  const food=future?(mealPlan.length?"Meals planned":"No meals planned"):
    has("protein")?metric("protein","Protein","g"):meals.length?"Food logged":mealPlan.length?"Meals planned":"Food not logged";
  const tm="TM "+(session?.morning?"✓":"○")+" AM · "+(session?.afternoon?"✓":"○")+" PM";
  let habitLabel=habit?.name;
  if(habit) habitLabel+=" "+(habit.kind==="check"?
    (log?"✓":future?"planned":"not logged"):
    (log?nutritionNumber.format(log.value)+" / ":"target ")+nutritionNumber.format(habit.target)+(habit.unit?" "+habit.unit:""));
  return {future,planned,done,meals,mealPlan,actual,has,session,habit,log,rest,gym,food,tm,habitLabel,metric,plannedName};
}
function pmRenderDays(v, plan, today) {
  const region=pmNode("section",null,"gp-pm-days");
  region.id="pmDays-"+pmWeek;
  region.setAttribute("aria-label","Week "+(pmWeek+1)+" day by day");
  region.append(pmNode("h5","Week "+(pmWeek+1)+" · Day by day","gp-pm-days-title"));
  const targets=getNutritionTargets();
  for (const day of v.dates) {
    const d=pmDaySummary(day,today,v,plan,targets);
    const detail=pmNode("details",null,"gp-pm-track gp-pm-day");
    detail.open=day===pmDetailDay;
    if(day===today) detail.classList.add("gp-pm-today");
    const summary=pmNode("summary");
    const label=pmNode("strong",pmLong.format(tmDate(day))+(day===today?" · Today":""));
    const glance=pmNode("div",null,"gp-pm-glance");
    for(const word of [d.gym,d.food,d.tm,d.habitLabel].filter(Boolean)) glance.append(pmNode("span",word));
    summary.append(label,glance);
    detail.append(summary);
    summary.addEventListener("click",e=>{
      e.preventDefault();
      const open=!detail.open;
      region.querySelectorAll("details[open]").forEach(x=>{x.open=false;});
      detail.open=open;
      pmDetailDay=open?day:null;
    });
    const body=pmNode("div",null,"gp-pm-track-body gp-pm-day-body");
    const section=(title,lines)=>{
      const block=pmNode("div");
      const list=pmNode("ul");
      for(const line of lines) list.append(pmNode("li",line));
      block.append(pmNode("h5",title),list);
      body.append(block);
    };
    section("Gym",[
      "Plan: "+(d.planned.length?d.planned.map(d.plannedName).join(", "):d.rest?"Rest day":"Nothing scheduled"),
      d.future?"Logged: Not due yet":"Logged: "+(d.done.length?d.done.map(w=>w.routineName||"Gym workout").join(", "):d.rest?"Rest day":"No workout logged")
    ]);
    if(!d.planned.length&&!d.done.length) {
      const rest=pmNode("button",d.rest?"Unmark rest day":"Mark as rest day","secondary-button gp-pm-rest");
      rest.type="button";
      rest.addEventListener("click",()=>{
        const latest=pmPlan(), days=new Set(Array.isArray(latest.restDays)?latest.restDays:[]);
        if(days.has(day)) days.delete(day); else days.add(day);
        if(pmSave({...latest,restDays:[...days]})) {
          renderProjectMe();
          pm("pmDays-"+pmWeek)?.querySelector("details[open] .gp-pm-rest")?.focus({preventScroll:true});
        }
      });
      body.lastElementChild.append(rest);
    }
    const mealNames=[...new Set(d.mealPlan.map(e=>e.meal||"Meal"))];
    section("Nutrition",[
      "Plan: "+(mealNames.length?mealNames.join(", "):"No meals planned"),
      ...(d.future?["Logged: Not due yet"]:["Logged: "+(d.meals.length?d.meals.length+(d.meals.length===1?" food entry":" food entries"):"No food logged")]),
      ...nutritionMetrics.filter(([k])=>d.has(k)||Number(targets[k])>0).map(([k,label,unit])=>d.metric(k,label,unit))
    ]);
    section("Meditation",["Morning: "+(d.session?.morning?"Done":d.future?"Not due yet":"Not logged"),
      "Afternoon: "+(d.session?.afternoon?"Done":d.future?"Not due yet":"Not logged")]);
    if(d.habit) section("My habit",[d.habitLabel]);
    detail.append(body);
    region.append(detail);
  }
  return region;
}
function renderProjectMe() {
  const plan=pmPlan(), today=pmToday(), thisWeek=pmWeekNow(plan.start,today);
  if (pmProfile!==plan.profile || pmSeenToday!==today){
    pmProfile=plan.profile;pmSeenToday=today;pmWeek=thisWeek;pmDay=null;pmWeekOpen=true;pmDetailDay=today;
    pm("pmStatus").textContent="";pm("pmReflectionFeedback").textContent="";
    pm("pmReflection").open=false;
  }
  pm("pmStart").value=plan.start;
  pm("pmStart").disabled=plan.logs.length>0;
  pm("pmStartHint").textContent=plan.logs.length ? "The start date is fixed after your first habit entry." : "Pick any start date. Each week covers seven days from that date.";
  pm("pmGymGoal").value=plan.gymGoal;
  const map=pm("pmMap"), focus=document.activeElement?.dataset.pmWeek;
  map.replaceChildren();
  const all=Array.from({length:12},(_,w)=>pmData(plan,w,today));
  for(let phase=0;phase<3;phase++){
    const row=pmNode("div",null,"gp-pm-phase");
    row.append(pmNode("h5",pmPhases[phase]));
    const tiles=pmNode("div",null,"gp-pm-weeks");
    for(let i=0;i<4;i++){
      const w=phase*4+i, v=all[w], n=pmNode("button","Week "+(w+1),"gp-pm-week");
      n.type="button";n.dataset.pmWeek=w;
      n.setAttribute("aria-expanded",String(w===pmWeek&&pmWeekOpen));
      if(w===pmWeek&&pmWeekOpen) n.setAttribute("aria-controls","pmDays-"+w);
      if(w===thisWeek && today>=v.dates[0] && today<=v.dates[6]) n.setAttribute("aria-current","true");
      const dots=pmNode("span",null,"gp-pm-dots");dots.setAttribute("aria-hidden","true");
      const lanes=[["gym",v.gym],["nutrition",v.macros.length],["TM",v.morning+v.afternoon],["habit",v.logs.length]];
      for(const [name,count] of lanes){const dot=pmNode("i");dot.dataset.logged=String(!!count);dots.append(dot);}
      n.setAttribute("aria-label","Week "+(w+1)+", "+(lanes.filter(x=>x[1]).map(x=>x[0]).join(", ")||"nothing")+" logged");
      n.append(dots);
      n.addEventListener("click",()=>pmSelectWeek(w,true));
      tiles.append(n);
    }
    row.append(tiles);
    if(pmWeekOpen&&Math.floor(pmWeek/4)===phase) row.append(pmRenderDays(all[pmWeek],plan,today));
    map.append(row);
  }
  if(focus!=null) map.querySelector('[data-pm-week="'+focus+'"]')?.focus({preventScroll:true});
  const v=all[pmWeek];
  pm("pmWeek").textContent="Week "+(pmWeek+1)+(pmWeek===thisWeek && today>=v.dates[0] && today<=v.dates[6] ? " · This week":"");
  pm("pmRange").textContent=pmLabel.format(tmDate(v.dates[0]))+" – "+pmLabel.format(tmDate(v.dates[6]));
  pm("pmFocus").textContent=pmFocuses[pmWeek];
  pm("pmGym").textContent=v.gym+" / "+plan.gymGoal+" done";
  pmList("pmGymPlanned",v.gymPlanned,w=>(gymPilotData.routines.find(r=>r?.id===w.routineId)?.name || "Gym workout")+(v.gymDone.some(done=>done.plannedWorkoutId===w.id)?" · completed":""),"No gym sessions scheduled in Planner.");
  pmList("pmGymDone",v.gymDone,w=>w.routineName || "Gym workout","No completed gym workouts this week.");
  pm("pmFoodSummary").textContent=v.macros.length===1?"1 day logged":v.macros.length+" days logged";
  const meals=[...new Map(v.foodPlanned.map(e=>[e.date+"|"+e.meal,e])).values()];
  pmList("pmFoodPlan",meals,e=>e.meal||"Meal","No meals planned this week.");
  pm("pmFood").textContent=v.macros.length ? v.macros.length+" "+(v.macros.length===1?"day":"days")+" logged · planned meals excluded" : "No eaten meals logged for this week.";
  const targets=getNutritionTargets(), list=pm("pmMacros");
  list.replaceChildren();
  for(const [key,label,unit] of nutritionMetrics){
    const rows=v.macros.filter(r=>r.keys.has(key)), target=Number(targets[key]);
    if (!rows.length && !(target>0)) continue;
    const avg=rows.length?nutritionNumber.format(rows.reduce((a,b)=>a+b.vals[key],0)/rows.length):"";
    let line=label+": "+(rows.length?avg+" "+unit+" / day average":"no entries");
    if(target>0){
      line+=" · target "+nutritionNumber.format(target)+" "+unit;
      if(key==="protein"&&rows.length) line+=" · "+rows.filter(r=>r.vals[key]+1e-8>=target).length+"/"+rows.length+" logged days met";
    }
    list.append(pmNode("li",line));
  }
  pm("pmTM").textContent="Morning "+v.morning+" / 7";
  pm("pmTMSummary").textContent=v.morning+" AM · "+v.afternoon+" PM";
  pmList("pmTMLog",v.tm.filter(r=>r.morning||r.afternoon),r=>r.morning&&r.afternoon?"Morning + afternoon":r.morning?"Morning":"Afternoon","No TM sessions logged this week.");
  pm("pmHabitSummary").textContent=v.habit?v.hits+" / 7 days":"Not set";
  pmList("pmHabitHistory",v.logs,l=>v.habit.kind==="check"?"Done":nutritionNumber.format(l.value)+(v.habit.unit?" "+v.habit.unit:""),v.habit?"No habit entries this week.":"");
  const goal=pmWeek>=4?3:null;
  pm("pmTMAfter").textContent="Afternoon "+v.afternoon+(goal?" / "+goal+" · starting aim":" · bonus for now");
  pm("pmHabitHint").textContent="Changes start in week "+(pmWeek+1)+". Keep earlier weeks as they were.";
  pmRenderHabit(v);
  pmRenderReflection(plan);
  renderRenphoProject(plan);
}

/* RENPHO CSV: browser-local, opt-in import. */
const rp = id => document.getElementById(id);
const rpMetrics = [
  ["weight","Weight(kg)","Weight","kg"],["fat","Body Fat Percentage(%)","Body fat","%"],
  ["muscle","Muscle Mass(kg)","Muscle mass","kg"],["visceral","Visceral Fat","Visceral fat",""],
  ["bmi","BMI","BMI",""],["fatMass","Body Fat Mass(kg)","Fat mass","kg"],
  ["musclePct","Muscle Percentage(%)","Muscle","%"],
  ["skeletalPct","Skeletal Muscle Percentage(%)","Skeletal muscle","%"],
  ["skeletalMass","Skeletal Muscle Mass(kg)","Skeletal muscle mass","kg"],
  ["bonePct","Bone Percentage(%)","Bone","%"],["boneMass","Bone Mass(kg)","Bone mass","kg"],
  ["proteinPct","Protein Percentage(%)","Protein","%"],["proteinMass","Protein Mass(kg)","Protein mass","kg"],
  ["waterPct","Body Water Percentage(%)","Body water","%"],["waterMass","Body Water Mass(kg)","Water mass","kg"],
  ["fatFree","Fat-Free Mass(kg)","Fat-free mass","kg"],["subcutaneous","Subcutaneous Fat(%)","Subcutaneous fat","%"],
  ["bmr","BMR(kcal)","BMR","kcal"],["age","Metabolic Age","Metabolic age",""],["whr","WHR (Waist-to-Hip Ratio)","Waist-to-hip ratio",""]
];
const rpNumber = new Intl.NumberFormat("en-GB",{maximumFractionDigits:2});
const rpDateLabel = key => new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric"}).format(tmDate(key));
let rpPending=null, rpExample=false, rpLastProfile=null;
function parseRenphoCSV(text) {
  const input=String(text).replace(/^\uFEFF/,"");
  if(input.length>5_000_000) throw Error("Choose a CSV smaller than 5 MB.");
  let row=[],cell="",quoted=false,closed=false;
  const rows=[];
  const endCell=()=>{row.push(cell);cell="";closed=false;};
  const endRow=()=>{endCell();if(row.some(v=>v.trim()!==""))rows.push(row);row=[];};
  for(let i=0;i<input.length;i++){
    const c=input[i];
    if(quoted){if(c==='"'){if(input[i+1]==='"'){cell+='"';i++;}else{quoted=false;closed=true;}}else cell+=c;}
    else if(c==="," ){endCell();}
    else if(c==="\n"||c==="\r"){if(c==="\r"&&input[i+1]==="\n")i++;endRow();}
    else if(c==='"'&&!cell&&!closed){quoted=true;}
    else if(closed&&c.trim()===""){}
    else if(c==='"'||closed)throw Error("The CSV contains an invalid quoted field.");
    else cell+=c;
  }
  if(quoted) throw Error("The CSV contains an unfinished quoted field.");
  if(cell||row.length)endRow();
  if(!rows.length)throw Error("The CSV is empty.");
  const norm=s=>s.trim().toLowerCase().replace(/\s+/g,"");
  const headers=rows.shift().map(norm);
  const dateI=headers.indexOf("date"),timeI=headers.indexOf("time");
  const cols=rpMetrics.map(([key,h])=>[key,headers.indexOf(norm(h))]).filter(([,i])=>i>=0);
  if(dateI<0 || timeI<0 || !cols.some(([k])=>k==="weight")) throw Error("This doesn’t look like a RENPHO export in kilograms. Date, Time and Weight(kg) are required.");
  let invalid=0; const records=[];
  for(const cells of rows){
    if(cells.length!==headers.length){invalid++;continue;}
    const d=(cells[dateI]||"").trim().match(/^(\d{4})[.\/-](\d{1,2})[.\/-](\d{1,2})$/);
    const t=(cells[timeI]||"").trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
    if(!d||!t){invalid++;continue;}
    const y=+d[1],m=+d[2],day=+d[3],hh=+t[1],mi=+t[2],ss=+(t[3]||0);
    const date=new Date(y,m-1,day,12);
    if(y<1900||y>2100||date.getFullYear()!==y||date.getMonth()!==m-1||date.getDate()!==day||hh>23||mi>59||ss>59){invalid++;continue;}
    const values={};
    for(const [key,i] of cols){const raw=(cells[i]||"").trim().replace(",",".");
      if(/^\d+(?:\.\d+)?$/.test(raw)){const n=Number(raw);if(Number.isFinite(n))values[key]=n;}}
    if(!(values.weight>0)){invalid++;continue;}
    records.push({date:tmKey(date),time:[hh,mi,ss].map(n=>String(n).padStart(2,"0")).join(":"),values});
  }
  return {records,invalid};
}
function rpRows(profile=getActiveProfile()){
  const rows=gymPilotData.progress.renpho;
  return (Array.isArray(rows)?rows:[]).filter(r=>r?.profile===profile&&r.date&&r.time&&r.values)
    .sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
}
function renphoMerge(existing, incoming, profile){
  const key=r=>r.date+"T"+r.time;
  const prev=new Map(existing.filter(r=>r.profile===profile).map(r=>[key(r),r]));
  const additions=[];let duplicates=0, conflicts=0;
  for(const record of incoming){
    const found=prev.get(key(record));
    if(found){
      const ks=new Set([...Object.keys(found.values),...Object.keys(record.values)]);
      if([...ks].every(k=>found.values[k]===record.values[k]))duplicates++;else conflicts++;
      continue;
    }
    const r={...record,profile,values:{...record.values}};
    prev.set(key(r),r);additions.push(r);
  }
  return {additions,duplicates,conflicts};
}
function rpSave(rows){
  const before=gymPilotData.progress;
  gymPilotData.progress={...before,renpho:rows};
  try{saveData();return true;}
  catch{gymPilotData.progress=before;rp("rpStatus").textContent="Couldn’t save readings on this device.";return false;}
}
function rpReviewFile(text, profile){
  const parsed=parseRenphoCSV(text);
  const merged=renphoMerge(rpRows(profile),parsed.records,profile);
  rpPending={...parsed,profile};
  rp("rpReview").hidden=false;
  rp("rpReviewHeading").textContent="Review import for "+profileLabel(profile);
  rp("rpReviewText").textContent=merged.additions.length+" new · "+merged.duplicates+" duplicates · "+merged.conflicts+" conflicting timestamps kept unchanged · "+parsed.invalid+" invalid rows skipped.";
  rp("rpImport").disabled=merged.additions.length===0;
}
function rpCancelReview(){rpPending=null;rp("rpReview").hidden=true;rp("rpFile").value="";}
function setupRenpho(){
  if(!rp("rpFile") || !rp("rpMetric")) return; // Older cached shell may not contain the new card.
  for(const [key,,label,unit] of rpMetrics){
    const option=pmNode("option",label+(unit?" ("+unit+")":""));option.value=key;rp("rpMetric").append(option);
  }
  rp("rpFile").addEventListener("change",async e=>{
    const file=e.target.files?.[0], profile=getActiveProfile();
    if(!file)return;
    rpCancelReview();rpExample=false;rp("rpStatus").textContent="";
    try{if(file.size>5_000_000)throw Error("Choose a CSV smaller than 5 MB.");const text=await file.text();
      if(profile!==getActiveProfile())throw Error("Profile changed. Select the file again.");rpReviewFile(text,profile);}
    catch(err){rp("rpStatus").textContent=err.message||"Could not read the CSV.";}
    renderRenpho();
  });
  rp("rpImport").addEventListener("click",()=>{
    if(!rpPending||rpPending.profile!==getActiveProfile()){rpCancelReview();return;}
    const existing=Array.isArray(gymPilotData.progress.renpho)?gymPilotData.progress.renpho:[];
    const m=renphoMerge(existing,rpPending.records,rpPending.profile);
    if(m.additions.length&&rpSave([...existing,...m.additions])){
      rpCancelReview();rp("rpStatus").textContent=m.additions.length+" readings imported. Existing readings unchanged.";
      renderRenpho();renderRenphoProject(pmPlan());
    }
  });
  rp("rpCancel").addEventListener("click",rpCancelReview);
  rp("rpDemo").addEventListener("click",()=>{rpCancelReview();rpExample=true;rp("rpStatus").textContent="";renderRenpho();});
  rp("rpCloseDemo").addEventListener("click",()=>{rpExample=false;renderRenpho();});
  for(const id of ["rpMetric","rpRange"])rp(id).addEventListener("change",renderRenpho);
  rp("rpDelete").addEventListener("click",()=>{rp("rpDeleteConfirm").hidden=false;});
  rp("rpDeleteNo").addEventListener("click",()=>{rp("rpDeleteConfirm").hidden=true;});
  rp("rpDeleteYes").addEventListener("click",()=>{
    const rows=Array.isArray(gymPilotData.progress.renpho)?gymPilotData.progress.renpho:[];
    if(rpSave(rows.filter(r=>r.profile!==getActiveProfile()))){rp("rpDeleteConfirm").hidden=true;rp("rpStatus").textContent="Imported readings removed for this profile.";renderRenpho();renderRenphoProject(pmPlan());}
  });
}
function rpDemoRows(){
  return ["2026-11-10","2026-11-17","2026-11-24","2026-12-01","2026-12-08"].map((date,i)=>({
    date,time:"07:00:00",values:{weight:[72.8,72.6,72.9,72.3,72.1][i],fat:[22.1,22,21.8,21.6,21.5][i],
      muscle:[53.1,53.2,53,53.4,53.5][i],visceral:7,bmi:24.1,waterPct:54+i*.08,bmr:1560+i,age:42,proteinPct:17.4}
  }));
}
function rpFormat(n,unit=""){return rpNumber.format(n)+(unit==="%"?"%":unit?" "+unit:"");}
function rpDelta(n,unit){return (n>0?"+":"")+rpFormat(n,unit);}
function rpSvg(tag,attrs){const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e;}
function rpChart(rows,key,metric){
  const graph=rp("rpGraph");graph.replaceChildren();
  const points=rows.filter(r=>Number.isFinite(r.values[key]));
  if(!points.length){graph.append(pmNode("p","No readings for this measurement in the selected period.","gp-rp-note"));return;}
  const vs=points.map(r=>r.values[key]), first=vs[0], last=vs.at(-1), unit=metric[3];
  const top=pmNode("p",rpFormat(last,unit)+(points.length>1?" · "+rpDelta(last-first,unit)+" over period":" · 1 reading"),"gp-rp-chart-stat");
  graph.append(top);
  const low=Math.min(...vs), high=Math.max(...vs), pad=Math.max((high-low)*.1,.01), min=low-pad,max=high+pad;
  const ts=points.map(r=>new Date(r.date+"T"+r.time).getTime()), span=ts.at(-1)-ts[0];
  const xy=points.map((r,i)=>[18+(span?((ts[i]-ts[0])/span)*264:132),94-(vs[i]-min)/(max-min)*80]);
  const svg=rpSvg("svg",{viewBox:"0 0 300 110",role:"img","aria-label":metric[2]+" trend from "+rpDateLabel(points[0].date)+" to "+rpDateLabel(points.at(-1).date)});
  for(const y of [14,54,94])svg.append(rpSvg("line",{x1:18,x2:282,y1:y,y2:y,stroke:"var(--border)","stroke-width":1}));
  if(xy.length>1)svg.append(rpSvg("polyline",{points:xy.map(p=>p.join(",")).join(" "),fill:"none",stroke:"var(--accent-strong)","stroke-width":2.5,"stroke-linecap":"round","stroke-linejoin":"round"}));
  svg.append(rpSvg("circle",{cx:xy.at(-1)[0],cy:xy.at(-1)[1],r:4,fill:"var(--accent-strong)"}));graph.append(svg);
  const dates=pmNode("div",null,"gp-rp-dates");dates.append(pmNode("span",rpDateLabel(points[0].date)),pmNode("span",rpDateLabel(points.at(-1).date)));graph.append(dates);
}
function renderRenpho(){
  if(!rp("rpFile") || !rp("rpMetric")) return;
  const profile=getActiveProfile();
  if(profile!==rpLastProfile){rpLastProfile=profile;rpExample=false;rpCancelReview();rp("rpDeleteConfirm").hidden=true;rp("rpStatus").textContent="";}
  rp("rpProfile").textContent=profileLabel(profile);
  const rows=rpExample?rpDemoRows():rpRows(profile), last=rows.at(-1);
  rp("rpDemoBanner").hidden=!rpExample;rp("rpManage").hidden=rpExample;
  rp("rpContent").hidden=!last;rp("rpEmpty").hidden=!!last;
  if(!last)return;
  rp("rpDate").textContent="Latest reading · "+rpDateLabel(last.date)+" · "+rows.length+" reading"+(rows.length===1?"":"s");
  const range=rp("rpRange").value;
  const subset=rows.filter(r=>range==="all"||r.date>=pmPlus(last.date,-Number(range)+1));
  const list=rp("rpCards");list.replaceChildren();
  for(const [key,,label,unit] of rpMetrics.slice(0,4)){
    const available=rows.filter(r=>Number.isFinite(r.values[key]));
    const current=available.at(-1), previous=available.at(-2);
    const box=pmNode("div",null,"gp-rp-tile");box.append(pmNode("span",label),pmNode("strong",current?rpFormat(current.values[key],unit):"–"));
    if(current&&previous)box.append(pmNode("small",rpDelta(current.values[key]-previous.values[key],unit)+" since previous"));
    list.append(box);
  }
  const metric=rpMetrics.find(m=>m[0]===rp("rpMetric").value)||rpMetrics[0];rpChart(subset,metric[0],metric);
  const all=rp("rpAll");all.replaceChildren();
  for(const [key,,label,unit] of rpMetrics){if(!Number.isFinite(last.values[key]))continue;all.append(pmNode("dt",label),pmNode("dd",rpFormat(last.values[key],unit)));}
  const hist=rp("rpHistory");hist.replaceChildren();
  for(const r of [...subset].reverse().slice(0,100)){hist.append(pmNode("li",rpDateLabel(r.date)+" · "+r.time.slice(0,5)+" · "+rpFormat(r.values.weight,"kg")));}
  if(subset.length>100)hist.append(pmNode("li","Most recent 100 shown. Chart uses all readings in this period."));
}
function renderRenphoProject(plan){
  const out=rp("rpProject");if(!out)return;
  const data=rpRows(plan.profile).filter(r=>r.date>=plan.start&&r.date<=pmPlus(plan.start,83)&&r.date<=pmToday());
  const summaries=[];
  for(const [key,,label,unit] of rpMetrics.slice(0,4)){const entries=data.filter(r=>Number.isFinite(r.values[key]));if(entries.length>=2)summaries.push(label+" "+rpDelta(entries.at(-1).values[key]-entries[0].values[key],unit));}
  out.hidden=!summaries.length;out.textContent=summaries.length?"RENPHO · recorded change within this 12-week plan: "+summaries.join(" · "):"";
}
