/**
 * FocusFlow Dashboard Logic Engine
 * Handles State persistence via LocalStorage, UI state rendering,
 * the Pomodoro interval routine, and systemic Theme toggles.
 */

document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================================================
    // 1. App State & LocalStorage Configurations
    // ==========================================================================
    let state = {
        tasks: JSON.parse(localStorage.getItem('ff_tasks')) || [],
        journal: localStorage.getItem('ff_journal') || '',
        theme: localStorage.getItem('ff_theme') || 'light'
    };

    const saveState = (key, data) => {
        state[key] = data;
        localStorage.setItem(`ff_${key}`, typeof data === 'string' ? data : JSON.stringify(data));
    };

    // ==========================================================================
    // 2. DOM Elements Cache
    // ==========================================================================
    const liveClockEl = document.getElementById('live-clock');
    const themeToggleBtn = document.getElementById('theme-toggle');
    const modeIconEl = themeToggleBtn.querySelector('.mode-icon');
    
    const taskInput = document.getElementById('task-input');
    const addTaskBtn = document.getElementById('add-task-btn');
    const taskList = document.getElementById('task-list');
    const completedCountEl = document.getElementById('completed-count');

    const timerStatus = document.getElementById('timer-status');
    const timerDisplay = document.getElementById('timer-display');
    const timerStartBtn = document.getElementById('timer-start');
    const timerPauseBtn = document.getElementById('timer-pause');
    const timerResetBtn = document.getElementById('timer-reset');

    const journalInput = document.getElementById('journal-input');

    // ==========================================================================
    // 3. Live Clock Framework
    // ==========================================================================
    function updateClock() {
        const now = new Date();
        const options = { 
            weekday: 'short', 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        };
        liveClockEl.textContent = now.toLocaleDateString('en-US', options);
    }
    setInterval(updateClock, 1000);
    updateClock(); // Initial paint

    // ==========================================================================
    // 4. Global Theme System
    // ==========================================================================
    function applyTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-theme');
            modeIconEl.textContent = '☀️';
        } else {
            document.body.classList.remove('dark-theme');
            modeIconEl.textContent = '🌙';
        }
    }

    themeToggleBtn.addEventListener('click', () => {
        const newTheme = state.theme === 'light' ? 'dark' : 'light';
        applyTheme(newTheme);
        saveState('theme', newTheme);
    });
    applyTheme(state.theme); // Initialize current saved user preference

    // ==========================================================================
    // 5. Task Manager Engine
    // ==========================================================================
    function renderTasks() {
        taskList.innerHTML = '';
        let completeCount = 0;

        state.tasks.forEach((task) => {
            if (task.completed) completeCount++;

            const li = document.createElement('li');
            li.className = 'task-item';
            li.dataset.id = task.id;

            li.innerHTML = `
                <div class="task-item-left">
                    <input type="checkbox" ${task.completed ? 'checked' : ''} class="task-checkbox">
                    <span class="task-text ${task.completed ? 'completed' : ''}">${escapeHTML(task.text)}</span>
                </div>
                <button class="btn-delete">Delete</button>
            `;
            taskList.appendChild(li);
        });

        completedCountEl.textContent = completeCount;
    }

    function createNewTask() {
        const text = taskInput.value.trim();
        if (!text) return;

        const newTask = {
            id: Date.now().toString(),
            text: text,
            completed: false
        };

        const updatedTasks = [...state.tasks, newTask];
        saveState('tasks', updatedTasks);
        renderTasks();
        taskInput.value = '';
    }

    // Task Interactions (Delegated Listeners)
    taskList.addEventListener('click', (e) => {
        const li = e.target.closest('.task-item');
        if (!li) return;
        const taskId = li.dataset.id;

        if (e.target.classList.contains('task-checkbox')) {
            const updatedTasks = state.tasks.map(task => {
                if (task.id === taskId) {
                    return { ...task, completed: e.target.checked };
                }
                return task;
            });
            saveState('tasks', updatedTasks);
            renderTasks();
        }

        if (e.target.classList.contains('btn-delete')) {
            const updatedTasks = state.tasks.filter(task => task.id !== taskId);
            saveState('tasks', updatedTasks);
            renderTasks();
        }
    });

    addTaskBtn.addEventListener('click', createNewTask);
    taskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') createNewTask();
    });

    // Helper function to mitigate Cross-Site Scripting (XSS) vectors inside custom strings
    function escapeHTML(str) {
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ==========================================================================
    // 6. Pomodoro Timer Engine
    // ==========================================================================
    let timerInterval = null;
    let timeRemaining = 25 * 60; // 25 minutes flat in absolute seconds
    let currentMode = 'focus';   // Options: 'focus' | 'break'

    function updateTimerUI() {
        const minutes = Math.floor(timeRemaining / 60);
        const seconds = timeRemaining % 60;
        timerDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }

    function startTimer() {
        if (timerInterval) return;

        timerInterval = setInterval(() => {
            if (timeRemaining > 0) {
                timeRemaining--;
                updateTimerUI();
            } else {
                handleTimerExpiry();
            }
        }, 1000);

        timerStartBtn.disabled = true;
        timerPauseBtn.disabled = false;
    }

    function pauseTimer() {
        clearInterval(timerInterval);
        timerInterval = null;
        timerStartBtn.disabled = false;
        timerPauseBtn.disabled = true;
    }

    function resetTimer() {
        pauseTimer();
        currentMode = 'focus';
        timerStatus.textContent = 'Focus Session';
        timerStatus.style.color = 'var(--accent-color)';
        timeRemaining = 25 * 60;
        updateTimerUI();
    }

    function handleTimerExpiry() {
        pauseTimer();
        
        if (currentMode === 'focus') {
            alert('Time for a break!');
            currentMode = 'break';
            timerStatus.textContent = 'Short Break';
            timerStatus.style.color = 'var(--success-color)';
            timeRemaining = 5 * 60; // Switch countdown over to 5 minute break rule
        } else {
            alert('Break is over! Time to focus.');
            currentMode = 'focus';
            timerStatus.textContent = 'Focus Session';
            timerStatus.style.color = 'var(--accent-color)';
            timeRemaining = 25 * 60;
        }
        
        updateTimerUI();
        startTimer(); // Fire the transition automatically
    }

    timerStartBtn.addEventListener('click', startTimer);
    timerPauseBtn.addEventListener('click', pauseTimer);
    timerResetBtn.addEventListener('click', resetTimer);

    // ==========================================================================
    // 7. Auto-Saving Journal Engine
    // ==========================================================================
    journalInput.value = state.journal;

    journalInput.addEventListener('input', (e) => {
        saveState('journal', e.target.value);
    });

    // ==========================================================================
    // 8. Runtime Initialization Boilerplate
    // ==========================================================================
    renderTasks();
    updateTimerUI();
});