/**
 * StudyFlow — Student Task Manager
 * Manages task creation, completion toggles, deletion, filtering,
 * dashboard statistics, and browser localStorage persistence.
 */

const STORAGE_KEY = "studyflow_student_tasks_v1";

// Application state
let tasks = [];
let currentFilter = "all";

// DOM references
const taskForm = document.getElementById("task-form");
const taskTitleInput = document.getElementById("task-title");
const taskSubjectSelect = document.getElementById("task-subject");
const taskPrioritySelect = document.getElementById("task-priority");
const taskDueInput = document.getElementById("task-due");
const titleErrorEl = document.getElementById("title-error");

const taskListEl = document.getElementById("task-list");
const emptyStateEl = document.getElementById("empty-state");
const emptyTitleEl = document.getElementById("empty-title");
const emptyMessageEl = document.getElementById("empty-message");

const totalTasksEl = document.getElementById("total-tasks");
const completedTasksEl = document.getElementById("completed-tasks");
const pendingTasksEl = document.getElementById("pending-tasks");
const completionPercentEl = document.getElementById("completion-percent");
const progressFillEl = document.getElementById("progress-fill");
const progressBarContainer = document.getElementById("progress-bar-container");
const progressCaptionEl = document.getElementById("progress-caption");
const listSummaryEl = document.getElementById("list-summary");

const filterButtons = document.querySelectorAll(".filter-btn");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const currentDateEl = document.getElementById("current-date");

/**
 * Initialize the application on DOM ready.
 */
function init() {
  renderCurrentDate();
  tasks = loadTasksFromStorage();
  bindEvents();
  renderApp();
}

/**
 * Display the formatted current date in the header.
 */
function renderCurrentDate() {
  const now = new Date();
  currentDateEl.textContent = now.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Attach event listeners for form submission, task actions, and filters.
 */
function bindEvents() {
  taskForm.addEventListener("submit", handleAddTask);

  taskTitleInput.addEventListener("input", () => {
    if (taskTitleInput.value.trim()) {
      clearTitleError();
    }
  });

  // Event delegation for toggle and delete buttons inside the task list
  taskListEl.addEventListener("click", (event) => {
    const toggleBtn = event.target.closest(".task-toggle");
    if (toggleBtn) {
      toggleTaskCompletion(toggleBtn.dataset.id);
      return;
    }

    const deleteBtn = event.target.closest(".task-delete");
    if (deleteBtn) {
      deleteTask(deleteBtn.dataset.id);
    }
  });

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      currentFilter = button.dataset.filter;
      updateFilterTabUI();
      renderTaskList();
    });
  });

  clearCompletedBtn.addEventListener("click", clearCompletedTasks);
}

/**
 * Load saved tasks safely from localStorage.
 * @returns {Array} Array of task objects
 */
function loadTasksFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read tasks from localStorage:", error);
    return [];
  }
}

/**
 * Save current tasks array to localStorage.
 */
function saveTasksToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Failed to save tasks to localStorage:", error);
  }
}

/**
 * Generate a unique identifier for each task.
 * @returns {string}
 */
function createTaskId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Handle adding a new task from the form.
 * @param {SubmitEvent} event
 */
function handleAddTask(event) {
  event.preventDefault();

  const title = taskTitleInput.value.trim();
  if (!title) {
    showTitleError("Please enter a task title before adding.");
    taskTitleInput.focus();
    return;
  }

  clearTitleError();

  const newTask = {
    id: createTaskId(),
    title,
    subject: taskSubjectSelect.value,
    priority: taskPrioritySelect.value,
    dueDate: taskDueInput.value || "",
    completed: false,
    createdAt: new Date().toISOString(),
  };

  tasks.unshift(newTask);
  saveTasksToStorage();

  // Reset form inputs while keeping a smooth workflow
  taskForm.reset();
  taskPrioritySelect.value = "medium";
  taskTitleInput.focus();

  // Switch to All if user is viewing Completed so the new task is visible
  if (currentFilter === "completed") {
    currentFilter = "all";
    updateFilterTabUI();
  }

  renderApp();
}

/**
 * Toggle the completed state of a task by ID.
 * @param {string} taskId
 */
function toggleTaskCompletion(taskId) {
  tasks = tasks.map((task) =>
    task.id === taskId ? { ...task, completed: !task.completed } : task
  );
  saveTasksToStorage();
  renderApp();
}

/**
 * Delete a single task by ID.
 * @param {string} taskId
 */
function deleteTask(taskId) {
  tasks = tasks.filter((task) => task.id !== taskId);
  saveTasksToStorage();
  renderApp();
}

/**
 * Remove all tasks that are marked as completed.
 */
function clearCompletedTasks() {
  tasks = tasks.filter((task) => !task.completed);
  saveTasksToStorage();
  renderApp();
}

/**
 * Show validation error on the task title input.
 * @param {string} message
 */
function showTitleError(message) {
  titleErrorEl.textContent = message;
  taskTitleInput.classList.add("invalid");
}

/**
 * Clear validation error on the task title input.
 */
function clearTitleError() {
  titleErrorEl.textContent = "";
  taskTitleInput.classList.remove("invalid");
}

/**
 * Update active tab styling and ARIA state for filters.
 */
function updateFilterTabUI() {
  filterButtons.forEach((btn) => {
    const isActive = btn.dataset.filter === currentFilter;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-selected", String(isActive));
  });
}

/**
 * Render both statistics and the task list.
 */
function renderApp() {
  renderStats();
  renderTaskList();
}

/**
 * Update dashboard counters, progress bar, and toolbar summary.
 */
function renderStats() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const pending = total - completed;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  totalTasksEl.textContent = total;
  completedTasksEl.textContent = completed;
  pendingTasksEl.textContent = pending;
  completionPercentEl.textContent = `${percent}%`;

  progressFillEl.style.width = `${percent}%`;
  progressBarContainer.setAttribute("aria-valuenow", String(percent));

  if (total === 0) {
    progressCaptionEl.textContent = "Add your first task to start";
  } else if (completed === total) {
    progressCaptionEl.textContent = "All tasks completed! Great job.";
  } else {
    progressCaptionEl.textContent = `${completed} of ${total} tasks finished`;
  }

  listSummaryEl.textContent =
    total === 0
      ? "Manage and track your daily goals"
      : `${pending} remaining • ${completed} completed`;

  clearCompletedBtn.hidden = completed === 0;
}

/**
 * Return tasks filtered by the currently selected tab.
 * @returns {Array}
 */
function getFilteredTasks() {
  if (currentFilter === "pending") {
    return tasks.filter((task) => !task.completed);
  }
  if (currentFilter === "completed") {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

/**
 * Render the visible task list or appropriate empty state.
 */
function renderTaskList() {
  const visibleTasks = getFilteredTasks();
  taskListEl.innerHTML = "";

  if (visibleTasks.length === 0) {
    renderEmptyState();
    return;
  }

  emptyStateEl.hidden = true;

  const fragment = document.createDocumentFragment();
  visibleTasks.forEach((task) => {
    fragment.appendChild(createTaskElement(task));
  });

  taskListEl.appendChild(fragment);
}

/**
 * Configure and display the empty state based on total tasks and active filter.
 */
function renderEmptyState() {
  emptyStateEl.hidden = false;

  if (tasks.length === 0) {
    emptyTitleEl.textContent = "No tasks yet";
    emptyMessageEl.textContent =
      "Add an assignment, lab report, or study session using the form to get started.";
    return;
  }

  if (currentFilter === "pending") {
    emptyTitleEl.textContent = "No pending tasks";
    emptyMessageEl.textContent =
      "You're all caught up! Switch to All or Completed to review finished work.";
    return;
  }

  emptyTitleEl.textContent = "No completed tasks yet";
  emptyMessageEl.textContent =
    "Check off a task once you finish it to see your progress here.";
}

/**
 * Create a single task list item DOM node safely without HTML injection.
 * @param {Object} task
 * @returns {HTMLLIElement}
 */
function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item${task.completed ? " completed" : ""}`;

  const left = document.createElement("div");
  left.className = "task-left";

  // Completion toggle button
  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.className = "task-toggle";
  toggleBtn.dataset.id = task.id;
  toggleBtn.setAttribute(
    "aria-label",
    task.completed ? `Mark "${task.title}" as incomplete` : `Mark "${task.title}" as completed`
  );
  toggleBtn.setAttribute("aria-pressed", String(task.completed));
  toggleBtn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12"></polyline>
    </svg>
  `;

  const content = document.createElement("div");
  content.className = "task-content";

  const titleEl = document.createElement("p");
  titleEl.className = "task-title";
  titleEl.textContent = task.title;

  const meta = document.createElement("div");
  meta.className = "task-meta";

  const subjectBadge = document.createElement("span");
  subjectBadge.className = "badge badge-subject";
  subjectBadge.textContent = task.subject || "General";
  meta.appendChild(subjectBadge);

  const priority = task.priority || "medium";
  const priorityBadge = document.createElement("span");
  priorityBadge.className = `badge badge-priority-${priority}`;
  priorityBadge.textContent = `${capitalize(priority)} Priority`;
  meta.appendChild(priorityBadge);

  if (task.dueDate) {
    const dueInfo = formatDueDate(task.dueDate, task.completed);
    const dueBadge = document.createElement("span");
    dueBadge.className = `badge ${dueInfo.isOverdue ? "badge-overdue" : "badge-due"}`;
    dueBadge.textContent = dueInfo.label;
    meta.appendChild(dueBadge);
  }

  content.appendChild(titleEl);
  content.appendChild(meta);

  left.appendChild(toggleBtn);
  left.appendChild(content);

  // Delete button
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "task-delete";
  deleteBtn.dataset.id = task.id;
  deleteBtn.setAttribute("aria-label", `Delete "${task.title}"`);
  deleteBtn.title = "Delete task";
  deleteBtn.innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <polyline points="3 6 5 6 21 6"></polyline>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
      <path d="M10 11v6"></path>
      <path d="M14 11v6"></path>
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
    </svg>
  `;

  li.appendChild(left);
  li.appendChild(deleteBtn);

  return li;
}

/**
 * Format an ISO YYYY-MM-DD due date string and check if overdue.
 * @param {string} dateStr
 * @param {boolean} isCompleted
 * @returns {{ label: string, isOverdue: boolean }}
 */
function formatDueDate(dateStr, isCompleted) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const due = new Date(year, month - 1, day);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const isOverdue = !isCompleted && due < today;
  const formatted = due.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });

  return {
    label: isOverdue ? `Overdue • ${formatted}` : `Due ${formatted}`,
    isOverdue,
  };
}

/**
 * Capitalize the first letter of a word.
 * @param {string} value
 * @returns {string}
 */
function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

// Start application once DOM is ready
document.addEventListener("DOMContentLoaded", init);
