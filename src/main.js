import { Timer } from './modules/timer.js';
import { Tasks } from './modules/tasks.js';
import { Tree } from './modules/tree.js';
import { Stats } from './modules/stats.js';
import { Sound } from './modules/sound.js';
import { Notifications } from './modules/notification.js';
import { Storage } from './utils/storage.js';
import { formatTime, escapeHtml, addSwipeListener, isTouchDevice } from './utils/helpers.js';

/**
 * Main Application - Forest Pomodoro
 * Orchestrates all modules and handles UI interactions
 */
class PomodoroApp {
  constructor() {
    this.timer = null;
    this.tasks = null;
    this.tree = null;
    this.stats = null;
    this.sound = null;
    this.notifications = null;
    
    this.elements = {};
    this.selectedEstimate = 1;
    this.darkMode = false;
    
    this.init();
  }
  
  async init() {
    this.cacheElements();
    this.initModules();
    this.setupEventListeners();
    this.setupKeyboardShortcuts();
    this.setupGestures();
    this.registerServiceWorker();
    
    this.renderTasks();
    this.updateTimerDisplay();
    this.updateProgressRing();
    this.updateStats();
    this.initTheme();
    
    // Initialize tree visualization
    this.tree.render();
  }
  
  cacheElements() {
    this.elements = {
      timer: document.getElementById('timer'),
      timerStatus: document.getElementById('timerStatus'),
      startBtn: document.getElementById('startBtn'),
      pauseBtn: document.getElementById('pauseBtn'),
      resetBtn: document.getElementById('resetBtn'),
      modeBtns: document.querySelectorAll('.mode-btn'),
      progressRing: document.querySelector('.progress-ring-fill'),
      timeSlider: document.getElementById('timeSlider'),
      customMinutes: document.getElementById('customMinutes'),
      tasksList: document.getElementById('tasksList'),
      addTaskBtn: document.getElementById('addTaskBtn'),
      taskModal: document.getElementById('taskModal'),
      closeModal: document.getElementById('closeModal'),
      cancelTask: document.getElementById('cancelTask'),
      saveTask: document.getElementById('saveTask'),
      taskNameInput: document.getElementById('taskNameInput'),
      estimateBtns: document.querySelectorAll('.estimate-btn'),
      currentTaskName: document.getElementById('currentTaskName'),
      completionToast: document.getElementById('completionToast'),
      completedCount: document.getElementById('completedCount'),
      todayMinutes: document.getElementById('todayMinutes'),
      treeContainer: document.getElementById('treeContainer'),
      soundToggle: document.getElementById('soundToggle'),
      soundPanel: document.getElementById('soundPanel'),
      themeToggle: document.getElementById('themeToggle'),
      statsPanel: document.getElementById('statsPanel'),
      notificationToggle: document.getElementById('notificationToggle')
    };
  }
  
  initModules() {
    // Timer
    this.timer = new Timer();
    this.timer.on('tick', () => this.onTimerTick());
    this.timer.on('complete', () => this.onTimerComplete());
    this.timer.on('start', () => this.onTimerStart());
    this.timer.on('pause', () => this.onTimerPause());
    this.timer.on('reset', () => this.onTimerReset());
    this.timer.on('modeChanged', (data) => this.onModeChanged(data));
    
    // Tasks
    this.tasks = new Tasks();
    this.tasks.on('taskAdded', () => this.renderTasks());
    this.tasks.on('taskDeleted', () => this.renderTasks());
    this.tasks.on('taskToggled', () => this.renderTasks());
    this.tasks.on('taskSelected', () => this.onTaskSelected());
    this.tasks.on('pomodoroCompleted', () => this.renderTasks());
    
    // Tree
    this.tree = new Tree('treeContainer');
    this.tree.on('stageChanged', (data) => this.onTreeStageChanged(data));
    
    // Stats
    this.stats = new Stats();
    
    // Sound
    this.sound = new Sound();
    
    // Notifications
    this.notifications = new Notifications();
    this.notifications.checkPermission();
  }
  
  setupEventListeners() {
    // Mode buttons
    this.elements.modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.timer.setMode(btn.dataset.mode);
      });
    });
    
    // Control buttons
    this.elements.startBtn.addEventListener('click', () => this.timer.start());
    this.elements.pauseBtn.addEventListener('click', () => this.timer.pause());
    this.elements.resetBtn.addEventListener('click', () => this.timer.reset());
    
    // Time controls
    this.elements.timeSlider.addEventListener('input', (e) => {
      const minutes = parseInt(e.target.value);
      this.elements.customMinutes.value = minutes;
      this.timer.setTime(minutes);
    });
    
    this.elements.customMinutes.addEventListener('change', (e) => {
      let minutes = parseInt(e.target.value);
      minutes = Math.max(1, Math.min(60, minutes));
      e.target.value = minutes;
      this.elements.timeSlider.value = minutes;
      this.timer.setTime(minutes);
    });
    
    // Task modal
    this.elements.addTaskBtn.addEventListener('click', () => this.openModal());
    this.elements.closeModal.addEventListener('click', () => this.closeModal());
    this.elements.cancelTask.addEventListener('click', () => this.closeModal());
    this.elements.saveTask.addEventListener('click', () => this.saveTask());
    
    this.elements.taskModal.addEventListener('click', (e) => {
      if (e.target === this.elements.taskModal) this.closeModal();
    });
    
    // Estimate buttons
    this.elements.estimateBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        this.selectedEstimate = parseInt(btn.dataset.count);
        this.updateEstimateButtons();
      });
    });
    
    // Sound toggle
    this.elements.soundToggle?.addEventListener('click', () => {
      this.elements.soundPanel?.classList.toggle('show');
    });
    
    // Sound type buttons
    document.querySelectorAll('.sound-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const type = e.currentTarget.dataset.sound;
        this.sound.play(type);
        this.updateSoundButtons(type);
      });
    });
    
    // Theme toggle
    this.elements.themeToggle?.addEventListener('click', () => this.toggleTheme());
    
    // Stats toggle
    document.getElementById('statsToggle')?.addEventListener('click', () => {
      this.elements.statsPanel?.classList.toggle('show');
      if (this.elements.statsPanel?.classList.contains('show')) {
        this.renderStats();
      }
    });
    
    // Notification toggle
    this.elements.notificationToggle?.addEventListener('click', () => {
      this.notifications.toggle();
      this.updateNotificationButton();
    });
    
    // Visibility change
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) {
        // Sync timer when returning to tab
        this.updateTimerDisplay();
        this.updateProgressRing();
      }
    });
  }
  
  setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT') return;
      
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          if (this.timer.isRunning) {
            this.timer.pause();
          } else {
            this.timer.start();
          }
          break;
        case 'KeyR':
          e.preventDefault();
          this.timer.reset();
          break;
        case 'KeyN':
          e.preventDefault();
          this.openModal();
          break;
        case 'Escape':
          this.closeModal();
          break;
      }
    });
  }
  
  setupGestures() {
    if (!isTouchDevice()) return;
    
    addSwipeListener(document.body, {
      onSwipeLeft: () => {
        // Next mode
        const modes = ['pomodoro', 'shortBreak', 'longBreak'];
        const currentIndex = modes.indexOf(this.timer.mode);
        const nextMode = modes[(currentIndex + 1) % modes.length];
        this.timer.setMode(nextMode);
      },
      onSwipeRight: () => {
        // Previous mode
        const modes = ['pomodoro', 'shortBreak', 'longBreak'];
        const currentIndex = modes.indexOf(this.timer.mode);
        const prevMode = modes[(currentIndex - 1 + modes.length) % modes.length];
        this.timer.setMode(prevMode);
      }
    });
  }
  
  async registerServiceWorker() {
    if ('serviceWorker' in navigator) {
      try {
        const registration = await navigator.serviceWorker.register('./sw.js');
        console.log('Service Worker registered:', registration);
        
        // Request notification permission on first visit
        if (this.notifications.getPermission() === 'default') {
          setTimeout(() => {
            this.notifications.requestPermission();
          }, 3000);
        }
      } catch (error) {
        console.log('Service Worker registration failed:', error);
      }
    }
  }
  
  // Timer event handlers
  onTimerTick() {
    this.updateTimerDisplay();
    this.updateProgressRing();
    this.tree.updateProgress(this.timer.getProgress());
  }
  
  onTimerComplete() {
    const config = this.timer.getModeConfig(this.timer.mode);
    
    if (this.timer.mode === 'pomodoro') {
      // Record stats
      const minutes = Math.floor(this.timer.totalTime / 60);
      this.stats.recordPomodoro(minutes);
      
      // Update task
      if (this.tasks.currentTaskId) {
        this.tasks.incrementPomodoro(this.tasks.currentTaskId);
      }
      
      // Show completion
      this.showCompletionToast();
      this.tree.complete();
      this.sound.playCompletion();
      
      // Update UI
      this.updateStats();
    } else {
      this.showToast('🌿 休息结束', '准备好种下一棵树了吗？');
      this.sound.playNotification();
    }
    
    // Send notification
    this.notifications.notifyTimerComplete(this.timer.mode);
    
    this.updateControlButtons();
    this.elements.timerStatus.textContent = config.ready;
  }
  
  onTimerStart() {
    this.updateControlButtons();
    const config = this.timer.getModeConfig(this.timer.mode);
    this.elements.timerStatus.textContent = config.status;
    document.querySelector('.timer-ring')?.classList.add('running');
    
    // Play ambient sound if selected
    if (this.sound.getCurrentType()) {
      this.sound.play(this.sound.getCurrentType());
    }
  }
  
  onTimerPause() {
    this.updateControlButtons();
    this.elements.timerStatus.textContent = '已暂停';
    document.querySelector('.timer-ring')?.classList.remove('running');
    
    // Fade out sound
    this.sound.stop();
  }
  
  onTimerReset() {
    this.updateTimerDisplay();
    this.updateProgressRing();
    this.updateControlButtons();
    const config = this.timer.getModeConfig(this.timer.mode);
    this.elements.timerStatus.textContent = config.ready;
    document.querySelector('.timer-ring')?.classList.remove('running');
    this.tree.reset();
  }
  
  onModeChanged(data) {
    // Update mode buttons
    this.elements.modeBtns.forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === data.mode);
    });
    
    // Update color
    const config = this.timer.getModeConfig(data.mode);
    this.elements.progressRing.style.stroke = config.color;
    
    // Update time inputs
    const minutes = Math.floor(data.timeLeft / 60);
    this.elements.timeSlider.value = minutes;
    this.elements.customMinutes.value = minutes;
    
    // Update display
    this.elements.timerStatus.textContent = config.ready;
    this.updateTimerDisplay();
    this.updateProgressRing();
    
    // Update body class
    document.body.className = `mode-${data.mode}`;
    
    // Reset tree
    this.tree.reset();
  }
  
  onTaskSelected() {
    const task = this.tasks.getCurrentTask();
    this.elements.currentTaskName.textContent = task ? task.name : '选择一棵树苗';
  }
  
  onTreeStageChanged(data) {
    // Optional: Add visual feedback for stage changes
    console.log('Tree stage:', data.stage);
  }
  
  // UI update methods
  updateTimerDisplay() {
    this.elements.timer.textContent = this.timer.formatTime();
    const config = this.timer.getModeConfig(this.timer.mode);
    document.title = `${this.timer.formatTime()} - ${config.label}`;
  }
  
  updateProgressRing() {
    const circumference = 2 * Math.PI * 110;
    const progress = this.timer.getProgress();
    const offset = circumference - (progress * circumference);
    this.elements.progressRing.style.strokeDashoffset = offset;
  }
  
  updateControlButtons() {
    this.elements.startBtn.disabled = this.timer.isRunning;
    this.elements.pauseBtn.disabled = !this.timer.isRunning;
    
    this.elements.startBtn.innerHTML = this.timer.isRunning 
      ? '<span class="btn-icon">▶</span><span>生长中</span>' 
      : '<span class="btn-icon">▶</span><span>开始</span>';
  }
  
  updateStats() {
    const totalStats = this.stats.getTotalStats();
    const todayStats = this.stats.getTodayStats();
    
    this.elements.completedCount.textContent = totalStats.totalPomodoros;
    if (this.elements.todayMinutes) {
      this.elements.todayMinutes.textContent = todayStats.minutes;
    }
  }
  
  updateEstimateButtons() {
    this.elements.estimateBtns.forEach(btn => {
      btn.classList.toggle('selected', parseInt(btn.dataset.count) === this.selectedEstimate);
    });
  }
  
  updateSoundButtons(activeType) {
    document.querySelectorAll('.sound-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.sound === activeType);
    });
  }
  
  updateNotificationButton() {
    const btn = this.elements.notificationToggle;
    if (btn) {
      btn.classList.toggle('active', this.notifications.isEnabled());
      btn.textContent = this.notifications.isEnabled() ? '🔔' : '🔕';
    }
  }
  
  // Task management
  openModal() {
    this.elements.taskModal.classList.add('show');
    this.elements.taskNameInput.value = '';
    this.elements.taskNameInput.focus();
    this.selectedEstimate = 1;
    this.updateEstimateButtons();
  }
  
  closeModal() {
    this.elements.taskModal.classList.remove('show');
  }
  
  saveTask() {
    const name = this.elements.taskNameInput.value.trim();
    if (!name) {
      this.elements.taskNameInput.focus();
      return;
    }
    
    this.tasks.addTask(name, this.selectedEstimate);
    this.closeModal();
  }
  
  renderTasks() {
    const tasks = this.tasks.getAllTasks();
    
    if (tasks.length === 0) {
      this.elements.tasksList.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🌿</div>
          <p>还没有树苗</p>
          <p class="empty-hint">种下一棵小树苗，开始专注之旅</p>
        </div>
      `;
      return;
    }
    
    this.elements.tasksList.innerHTML = tasks.map(task => `
      <div class="task-item ${task.id === this.tasks.currentTaskId ? 'active' : ''} ${task.completed ? 'completed' : ''}" 
           data-id="${task.id}">
        <div class="task-checkbox" onclick="app.toggleTaskComplete('${task.id}', event)"></div>
        <div class="task-info" onclick="app.selectTask('${task.id}')">
          <div class="task-title">${escapeHtml(task.name)}</div>
          <div class="task-meta">
            <span class="task-pomodoros">
              ${this.renderPomodoroDots(task.completedPomodoros || 0, task.estimatedPomodoros)}
            </span>
            <span>${task.completedPomodoros || 0}/${task.estimatedPomodoros} 周期</span>
          </div>
        </div>
        <div class="task-actions">
          <button class="task-btn" onclick="app.deleteTask('${task.id}', event)" title="删除">🗑</button>
        </div>
      </div>
    `).join('');
    
    this.onTaskSelected();
  }
  
  renderPomodoroDots(completed, total) {
    let dots = '';
    for (let i = 0; i < total; i++) {
      dots += `<span class="pomodoro-dot ${i < completed ? 'completed' : ''}"></span>`;
    }
    return dots;
  }
  
  async renderStats() {
    await this.stats.renderDailyChart('dailyChart');
  }
  
  // Task actions (exposed to global for inline onclick)
  selectTask(id) {
    this.tasks.selectTask(id);
  }
  
  toggleTaskComplete(id, event) {
    event?.stopPropagation();
    this.tasks.toggleComplete(id);
  }
  
  deleteTask(id, event) {
    event?.stopPropagation();
    if (confirm('确定要移除这棵小树苗吗？')) {
      this.tasks.deleteTask(id);
    }
  }
  
  // Toast notifications
  showCompletionToast() {
    this.showToast('🌳 树木长成！', '你真棒，又完成了一个专注周期');
  }
  
  showToast(title, message) {
    const toast = this.elements.completionToast;
    const icon = title.split(' ')[0];
    const text = title.split(' ').slice(1).join(' ');
    
    toast.querySelector('.toast-icon').textContent = icon;
    toast.querySelector('.toast-title').textContent = text;
    toast.querySelector('.toast-message').textContent = message;
    
    toast.classList.add('show');
    
    setTimeout(() => {
      toast.classList.remove('show');
    }, 4000);
  }
  
  // Theme
  initTheme() {
    const saved = Storage.get('theme');
    if (saved?.darkMode) {
      this.darkMode = true;
      document.body.classList.add('dark-mode');
    }
  }
  
  toggleTheme() {
    this.darkMode = !this.darkMode;
    document.body.classList.toggle('dark-mode', this.darkMode);
    Storage.set('theme', { darkMode: this.darkMode });
  }
}

// Initialize app
const app = new PomodoroApp();

// Expose to global for inline event handlers
window.app = app;