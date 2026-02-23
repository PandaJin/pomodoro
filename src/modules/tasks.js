import { Storage } from '../utils/storage.js';
import { EventEmitter } from '../utils/helpers.js';

/**
 * Tasks Module - Manages task/seedling system
 */
export class Tasks extends EventEmitter {
  constructor() {
    super();
    this.tasks = [];
    this.currentTaskId = null;
    this.loadState();
  }
  
  addTask(name, estimatedPomodoros = 1) {
    const task = {
      id: Date.now().toString(),
      name: name.trim(),
      estimatedPomodoros,
      completedPomodoros: 0,
      createdAt: new Date().toISOString(),
      completed: false
    };
    
    this.tasks.push(task);
    this.saveState();
    this.emit('taskAdded', task);
    return task;
  }
  
  deleteTask(id) {
    const index = this.tasks.findIndex(t => t.id === id);
    if (index === -1) return false;
    
    this.tasks.splice(index, 1);
    
    if (this.currentTaskId === id) {
      this.currentTaskId = null;
    }
    
    this.saveState();
    this.emit('taskDeleted', { id });
    return true;
  }
  
  toggleComplete(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return null;
    
    task.completed = !task.completed;
    this.saveState();
    this.emit('taskToggled', task);
    return task;
  }
  
  selectTask(id) {
    const task = this.tasks.find(t => t.id === id);
    if (task) {
      this.currentTaskId = id;
      this.saveState();
      this.emit('taskSelected', task);
      return task;
    }
    return null;
  }
  
  incrementPomodoro(id) {
    const task = this.tasks.find(t => t.id === id);
    if (!task) return null;
    
    task.completedPomodoros = (task.completedPomodoros || 0) + 1;
    
    // Auto-complete if reached estimate
    if (task.completedPomodoros >= task.estimatedPomodoros) {
      task.completed = true;
    }
    
    this.saveState();
    this.emit('pomodoroCompleted', task);
    return task;
  }
  
  getCurrentTask() {
    return this.tasks.find(t => t.id === this.currentTaskId) || null;
  }
  
  getAllTasks() {
    return [...this.tasks];
  }
  
  getCompletedCount() {
    return this.tasks.filter(t => t.completed).length;
  }
  
  getTotalPomodoros() {
    return this.tasks.reduce((sum, t) => sum + (t.completedPomodoros || 0), 0);
  }
  
  saveState() {
    Storage.set('tasks', {
      tasks: this.tasks,
      currentTaskId: this.currentTaskId
    });
  }
  
  loadState() {
    const saved = Storage.get('tasks');
    if (saved) {
      this.tasks = saved.tasks || [];
      this.currentTaskId = saved.currentTaskId || null;
    }
  }
}