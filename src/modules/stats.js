import { Storage } from '../utils/storage.js';
import { EventEmitter } from '../utils/helpers.js';

/**
 * Stats Module - Handles statistics and Chart.js visualization
 * Lazy loads Chart.js only when needed
 */
export class Stats extends EventEmitter {
  constructor() {
    super();
    this.dailyStats = {};
    this.weeklyStats = [];
    this.chartInstance = null;
    this.chartLoaded = false;
    this.loadState();
  }
  
  /**
   * Lazy load Chart.js
   */
  async loadChartJS() {
    if (this.chartLoaded) return true;
    
    return new Promise((resolve, reject) => {
      if (window.Chart) {
        this.chartLoaded = true;
        resolve(true);
        return;
      }
      
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js';
      script.onload = () => {
        this.chartLoaded = true;
        resolve(true);
      };
      script.onerror = () => reject(new Error('Failed to load Chart.js'));
      document.head.appendChild(script);
    });
  }
  
  /**
   * Record a completed pomodoro
   */
  recordPomodoro(duration = 25) {
    const today = this.getTodayKey();
    
    if (!this.dailyStats[today]) {
      this.dailyStats[today] = {
        count: 0,
        minutes: 0,
        tasks: []
      };
    }
    
    this.dailyStats[today].count++;
    this.dailyStats[today].minutes += duration;
    
    this.saveState();
    this.emit('statsUpdated', this.getTodayStats());
    
    return this.dailyStats[today];
  }
  
  /**
   * Get today's stats
   */
  getTodayStats() {
    const today = this.getTodayKey();
    return this.dailyStats[today] || { count: 0, minutes: 0, tasks: [] };
  }
  
  /**
   * Get stats for a specific date
   */
  getDateStats(date) {
    const key = this.formatDateKey(date);
    return this.dailyStats[key] || { count: 0, minutes: 0, tasks: [] };
  }
  
  /**
   * Get last 7 days stats
   */
  getWeeklyStats() {
    const stats = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const key = this.formatDateKey(date);
      const dayStats = this.dailyStats[key] || { count: 0, minutes: 0 };
      
      stats.push({
        date: date,
        dayName: this.getDayName(date),
        count: dayStats.count,
        minutes: dayStats.minutes
      });
    }
    
    return stats;
  }
  
  /**
   * Get total stats
   */
  getTotalStats() {
    let totalPomodoros = 0;
    let totalMinutes = 0;
    
    Object.values(this.dailyStats).forEach(day => {
      totalPomodoros += day.count;
      totalMinutes += day.minutes;
    });
    
    return {
      totalPomodoros,
      totalMinutes,
      totalHours: Math.round(totalMinutes / 60 * 10) / 10
    };
  }
  
  /**
   * Render daily chart
   */
  async renderDailyChart(canvasId) {
    await this.loadChartJS();
    
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const weeklyStats = this.getWeeklyStats();
    
    if (this.chartInstance) {
      this.chartInstance.destroy();
    }
    
    this.chartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: weeklyStats.map(s => s.dayName),
        datasets: [{
          label: '专注次数',
          data: weeklyStats.map(s => s.count),
          backgroundColor: 'rgba(74, 124, 89, 0.8)',
          borderColor: '#4a7c59',
          borderWidth: 2,
          borderRadius: 8,
          borderSkipped: false
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(26, 61, 28, 0.9)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: (context) => {
                const stat = weeklyStats[context.dataIndex];
                return `${stat.count} 次专注 (${stat.minutes} 分钟)`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              stepSize: 1,
              color: '#5a7a5a'
            },
            grid: {
              color: 'rgba(125, 168, 123, 0.2)'
            }
          },
          x: {
            ticks: {
              color: '#5a7a5a'
            },
            grid: {
              display: false
            }
          }
        },
        animation: {
          duration: 800,
          easing: 'easeOutQuart'
        }
      }
    });
  }
  
  /**
   * Render weekly hours chart
   */
  async renderHoursChart(canvasId) {
    await this.loadChartJS();
    
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const weeklyStats = this.getWeeklyStats();
    
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(82, 183, 136, 0.6)');
    gradient.addColorStop(1, 'rgba(82, 183, 136, 0.1)');
    
    if (this.chartInstance) {
      this.chartInstance.destroy();
    }
    
    this.chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: weeklyStats.map(s => s.dayName),
        datasets: [{
          label: '专注时长 (分钟)',
          data: weeklyStats.map(s => s.minutes),
          borderColor: '#52b788',
          backgroundColor: gradient,
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: '#fff',
          pointBorderColor: '#52b788',
          pointBorderWidth: 2,
          pointRadius: 5,
          pointHoverRadius: 7
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: 'rgba(26, 61, 28, 0.9)',
            padding: 12,
            cornerRadius: 8,
            callbacks: {
              label: (context) => {
                const stat = weeklyStats[context.dataIndex];
                const hours = Math.floor(stat.minutes / 60);
                const mins = stat.minutes % 60;
                return `${hours}小时${mins}分钟 (${stat.count}次)`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            ticks: {
              color: '#5a7a5a',
              callback: (value) => `${value}分`
            },
            grid: {
              color: 'rgba(125, 168, 123, 0.2)'
            }
          },
          x: {
            ticks: {
              color: '#5a7a5a'
            },
            grid: {
              display: false
            }
          }
        },
        animation: {
          duration: 1000,
          easing: 'easeOutQuart'
        }
      }
    });
  }
  
  /**
   * Get today's key for storage
   */
  getTodayKey() {
    return this.formatDateKey(new Date());
  }
  
  /**
   * Format date as YYYY-MM-DD
   */
  formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  
  /**
   * Get short day name
   */
  getDayName(date) {
    const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return days[date.getDay()];
  }
  
  saveState() {
    Storage.set('stats', {
      dailyStats: this.dailyStats
    });
  }
  
  loadState() {
    const saved = Storage.get('stats');
    if (saved && saved.dailyStats) {
      this.dailyStats = saved.dailyStats;
    }
  }
  
  /**
   * Clean up old stats (keep last 90 days)
   */
  cleanupOldStats() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 90);
    const cutoffKey = this.formatDateKey(cutoff);
    
    Object.keys(this.dailyStats).forEach(key => {
      if (key < cutoffKey) {
        delete this.dailyStats[key];
      }
    });
    
    this.saveState();
  }
}