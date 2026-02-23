import { Storage } from '../utils/storage.js';
import { EventEmitter } from '../utils/helpers.js';

/**
 * Timer Module - Handles all timer logic with Web Worker support
 */
export class Timer extends EventEmitter {
  constructor() {
    super();
    
    this.timeLeft = 25 * 60;
    this.totalTime = 25 * 60;
    this.isRunning = false;
    this.mode = 'pomodoro';
    
    this.worker = null;
    this.initWorker();
    
    this.loadState();
  }
  
  initWorker() {
    if (typeof Worker !== 'undefined') {
      try {
        this.worker = new Worker('./src/modules/timer.worker.js', { type: 'module' });
        this.worker.onmessage = (e) => this.handleWorkerMessage(e.data);
      } catch (e) {
        console.warn('Web Worker not supported, falling back to main thread');
        this.useFallback = true;
      }
    } else {
      this.useFallback = true;
    }
  }
  
  handleWorkerMessage(data) {
    switch (data.type) {
      case 'TICK':
        this.timeLeft = data.timeLeft;
        this.emit('tick', { timeLeft: this.timeLeft });
        break;
      case 'COMPLETE':
        this.isRunning = false;
        this.emit('complete');
        break;
      case 'PAUSED':
        this.timeLeft = data.timeLeft;
        this.emit('paused', { timeLeft: this.timeLeft });
        break;
      case 'SYNC':
        this.timeLeft = data.timeLeft;
        this.isRunning = data.isRunning;
        this.emit('sync', { timeLeft: this.timeLeft, isRunning: this.isRunning });
        break;
    }
  }
  
  start() {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.emit('start');
    
    if (this.worker && !this.useFallback) {
      this.worker.postMessage({ type: 'START', payload: { timeLeft: this.timeLeft } });
    } else {
      this.startFallback();
    }
    
    this.saveState();
  }
  
  pause() {
    if (!this.isRunning) return;
    
    this.isRunning = false;
    this.emit('pause');
    
    if (this.worker && !this.useFallback) {
      this.worker.postMessage({ type: 'PAUSE' });
    } else {
      this.pauseFallback();
    }
    
    this.saveState();
  }
  
  reset() {
    this.isRunning = false;
    const config = this.getModeConfig(this.mode);
    this.timeLeft = config.time * 60;
    this.totalTime = config.time * 60;
    
    if (this.worker && !this.useFallback) {
      this.worker.postMessage({ type: 'RESET' });
    } else {
      this.resetFallback();
    }
    
    this.emit('reset', { timeLeft: this.timeLeft, totalTime: this.totalTime });
    this.saveState();
  }
  
  setTime(minutes) {
    if (this.isRunning) {
      this.pause();
    }
    
    this.timeLeft = minutes * 60;
    this.totalTime = minutes * 60;
    this.emit('timeChanged', { timeLeft: this.timeLeft, totalTime: this.totalTime });
    this.saveState();
  }
  
  setMode(mode) {
    this.pause();
    this.mode = mode;
    
    const config = this.getModeConfig(mode);
    this.timeLeft = config.time * 60;
    this.totalTime = config.time * 60;
    
    this.emit('modeChanged', { mode, timeLeft: this.timeLeft, totalTime: this.totalTime });
    this.saveState();
  }
  
  getModeConfig(mode) {
    const configs = {
      pomodoro: { 
        time: 25, 
        color: '#4a7c59', 
        label: '专注',
        status: '培育中...',
        ready: '准备种下一棵树'
      },
      shortBreak: { 
        time: 5, 
        color: '#52b788', 
        label: '小憩',
        status: '休息片刻...',
        ready: '准备休息'
      },
      longBreak: { 
        time: 15, 
        color: '#9b59b6', 
        label: '长休',
        status: '深度放松...',
        ready: '准备休息'
      }
    };
    return configs[mode] || configs.pomodoro;
  }
  
  getProgress() {
    return (this.totalTime - this.timeLeft) / this.totalTime;
  }
  
  formatTime() {
    const minutes = Math.floor(this.timeLeft / 60);
    const seconds = this.timeLeft % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  
  // Fallback timer for browsers without Worker support
  startFallback() {
    this.fallbackInterval = setInterval(() => {
      if (this.timeLeft > 0) {
        this.timeLeft--;
        this.emit('tick', { timeLeft: this.timeLeft });
      } else {
        this.pauseFallback();
        this.isRunning = false;
        this.emit('complete');
      }
    }, 1000);
  }
  
  pauseFallback() {
    if (this.fallbackInterval) {
      clearInterval(this.fallbackInterval);
      this.fallbackInterval = null;
    }
  }
  
  resetFallback() {
    this.pauseFallback();
  }
  
  saveState() {
    Storage.set('timer', {
      timeLeft: this.timeLeft,
      totalTime: this.totalTime,
      mode: this.mode,
      isRunning: false // Never save as running
    });
  }
  
  loadState() {
    const saved = Storage.get('timer');
    if (saved) {
      this.mode = saved.mode || 'pomodoro';
      this.timeLeft = saved.timeLeft || 25 * 60;
      this.totalTime = saved.totalTime || 25 * 60;
    }
  }
  
  destroy() {
    this.pause();
    if (this.worker) {
      this.worker.terminate();
    }
  }
}