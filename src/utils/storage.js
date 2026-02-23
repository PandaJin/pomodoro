/**
 * Storage Utility - Handles localStorage operations
 */
export const Storage = {
  prefix: 'forest_pomodoro_',
  
  /**
   * Get item from storage
   */
  get(key) {
    try {
      const item = localStorage.getItem(this.prefix + key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.error('Storage get error:', e);
      return null;
    }
  },
  
  /**
   * Set item in storage
   */
  set(key, value) {
    try {
      localStorage.setItem(this.prefix + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.error('Storage set error:', e);
      return false;
    }
  },
  
  /**
   * Remove item from storage
   */
  remove(key) {
    try {
      localStorage.removeItem(this.prefix + key);
      return true;
    } catch (e) {
      console.error('Storage remove error:', e);
      return false;
    }
  },
  
  /**
   * Clear all app storage
   */
  clear() {
    try {
      Object.keys(localStorage)
        .filter(key => key.startsWith(this.prefix))
        .forEach(key => localStorage.removeItem(key));
      return true;
    } catch (e) {
      console.error('Storage clear error:', e);
      return false;
    }
  },
  
  /**
   * Get all storage keys
   */
  keys() {
    return Object.keys(localStorage)
      .filter(key => key.startsWith(this.prefix))
      .map(key => key.slice(this.prefix.length));
  },
  
  /**
   * Get storage size in bytes
   */
  size() {
    return this.keys().reduce((total, key) => {
      const item = localStorage.getItem(this.prefix + key);
      return total + (item ? item.length * 2 : 0);
    }, 0);
  }
};