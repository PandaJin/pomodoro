import { EventEmitter } from '../utils/helpers.js';

/**
 * Notification Module - Handles browser notifications
 */
export class Notifications extends EventEmitter {
  constructor() {
    super();
    this.permission = 'default';
    this.enabled = false;
    this.checkPermission();
  }
  
  /**
   * Check notification permission
   */
  async checkPermission() {
    if (!('Notification' in window)) {
      this.permission = 'unsupported';
      return 'unsupported';
    }
    
    this.permission = Notification.permission;
    this.enabled = this.permission === 'granted';
    return this.permission;
  }
  
  /**
   * Request notification permission
   */
  async requestPermission() {
    if (!('Notification' in window)) {
      return 'unsupported';
    }
    
    try {
      const result = await Notification.requestPermission();
      this.permission = result;
      this.enabled = result === 'granted';
      this.emit('permissionChanged', { permission: result });
      return result;
    } catch (e) {
      console.error('Failed to request notification permission:', e);
      return 'denied';
    }
  }
  
  /**
   * Send a notification
   */
  notify(title, options = {}) {
    if (!this.enabled || this.permission !== 'granted') {
      return null;
    }
    
    const defaultOptions = {
      icon: '/assets/icons/icon-192x192.png',
      badge: '/assets/icons/icon-72x72.png',
      tag: 'forest-pomodoro',
      requireInteraction: false,
      silent: false
    };
    
    const notification = new Notification(title, {
      ...defaultOptions,
      ...options
    });
    
    notification.onclick = () => {
      window.focus();
      notification.close();
      this.emit('notificationClicked', { title, options });
    };
    
    this.emit('notificationShown', { title, options });
    return notification;
  }
  
  /**
   * Notify timer completion
   */
  notifyTimerComplete(mode = 'pomodoro') {
    const messages = {
      pomodoro: {
        title: '🌳 树木长成！',
        body: '恭喜！你完成了一个专注周期，树苗已长成大树。'
      },
      shortBreak: {
        title: '🌿 休息结束',
        body: '小憩时间结束，准备好种下一棵树了吗？'
      },
      longBreak: {
        title: '🌴 休息结束',
        body: '长休息结束，精神焕发地开始新的专注吧！'
      }
    };
    
    const message = messages[mode] || messages.pomodoro;
    
    return this.notify(message.title, {
      body: message.body,
      tag: `timer-complete-${mode}`,
      requireInteraction: true,
      actions: [
        { action: 'start', title: '开始新专注' },
        { action: 'dismiss', title: '关闭' }
      ]
    });
  }
  
  /**
   * Notify task completion
   */
  notifyTaskComplete(taskName) {
    return this.notify('🎉 任务完成！', {
      body: `"${taskName}" 的所有专注周期已完成！`,
      tag: 'task-complete',
      requireInteraction: false
    });
  }
  
  /**
   * Send test notification
   */
  sendTest() {
    return this.notify('🌲 Forest 番茄时钟', {
      body: '通知功能正常工作！',
      tag: 'test'
    });
  }
  
  /**
   * Check if notifications are enabled
   */
  isEnabled() {
    return this.enabled;
  }
  
  /**
   * Get current permission status
   */
  getPermission() {
    return this.permission;
  }
  
  /**
   * Toggle notifications on/off
   */
  async toggle() {
    if (this.enabled) {
      this.enabled = false;
      this.emit('toggled', { enabled: false });
      return false;
    } else {
      const permission = await this.requestPermission();
      this.enabled = permission === 'granted';
      this.emit('toggled', { enabled: this.enabled });
      return this.enabled;
    }
  }
}