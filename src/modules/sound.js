import { EventEmitter } from '../utils/helpers.js';

/**
 * Sound Module - Handles ambient sounds and notifications
 * Uses Web Audio API for synthesized sounds (no external files needed)
 */
export class Sound extends EventEmitter {
  constructor() {
    super();
    this.audioContext = null;
    this.currentSource = null;
    this.gainNode = null;
    this.isPlaying = false;
    this.currentType = null;
    this.volume = 0.3;
    
    // Sound types
    this.soundTypes = {
      rain: { name: '森林雨声', emoji: '🌧️' },
      birds: { name: '鸟鸣', emoji: '🐦' },
      forest: { name: '森林氛围', emoji: '🌲' },
      none: { name: '静音', emoji: '🔇' }
    };
  }
  
  /**
   * Initialize audio context
   */
  initAudioContext() {
    if (!this.audioContext) {
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    return this.audioContext;
  }
  
  /**
   * Play ambient sound
   */
  async play(type = 'rain') {
    if (type === 'none') {
      this.stop();
      return;
    }
    
    if (this.isPlaying && this.currentType === type) {
      return; // Already playing this sound
    }
    
    this.stop();
    this.initAudioContext();
    
    // Resume context if suspended
    if (this.audioContext.state === 'suspended') {
      await this.audioContext.resume();
    }
    
    this.currentType = type;
    this.isPlaying = true;
    
    switch (type) {
      case 'rain':
        this.playRainSound();
        break;
      case 'birds':
        this.playBirdsSound();
        break;
      case 'forest':
        this.playForestSound();
        break;
    }
    
    this.emit('play', { type });
  }
  
  /**
   * Stop current sound
   */
  stop() {
    if (this.gainNode) {
      // Fade out
      const now = this.audioContext?.currentTime || 0;
      this.gainNode.gain.setValueAtTime(this.volume, now);
      this.gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      setTimeout(() => {
        if (this.currentSource) {
          try {
            this.currentSource.stop();
          } catch (e) {}
          this.currentSource = null;
        }
      }, 500);
    }
    
    this.isPlaying = false;
    this.currentType = null;
    this.emit('stop');
  }
  
  /**
   * Set volume (0-1)
   */
  setVolume(value) {
    this.volume = Math.max(0, Math.min(1, value));
    if (this.gainNode) {
      this.gainNode.gain.setValueAtTime(this.volume, this.audioContext.currentTime);
    }
  }
  
  /**
   * Play synthesized rain sound
   */
  playRainSound() {
    const bufferSize = 2 * this.audioContext.sampleRate;
    const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    
    // Generate pink noise for rain
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      data[i] *= 0.11;
      b6 = white * 0.115926;
    }
    
    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);
    this.gainNode.gain.linearRampToValueAtTime(this.volume * 0.5, this.audioContext.currentTime + 1);
    
    this.currentSource = this.audioContext.createBufferSource();
    this.currentSource.buffer = buffer;
    this.currentSource.loop = true;
    this.currentSource.connect(this.gainNode);
    this.gainNode.connect(this.audioContext.destination);
    this.currentSource.start();
  }
  
  /**
   * Play synthesized bird sounds
   */
  playBirdsSound() {
    this.gainNode = this.audioContext.createGain();
    this.gainNode.gain.setValueAtTime(this.volume * 0.3, this.audioContext.currentTime);
    this.gainNode.connect(this.audioContext.destination);
    
    // Schedule random bird chirps
    this.scheduleBirdChirp();
  }
  
  scheduleBirdChirp() {
    if (!this.isPlaying || this.currentType !== 'birds') return;
    
    const delay = 2000 + Math.random() * 4000; // 2-6 seconds between chirps
    
    setTimeout(() => {
      if (this.isPlaying && this.currentType === 'birds') {
        this.playChirp();
        this.scheduleBirdChirp();
      }
    }, delay);
  }
  
  playChirp() {
    if (!this.audioContext) return;
    
    const osc = this.audioContext.createOscillator();
    const gain = this.audioContext.createGain();
    
    osc.connect(gain);
    gain.connect(this.gainNode);
    
    // Random pitch for variety
    const baseFreq = 2000 + Math.random() * 1500;
    osc.frequency.setValueAtTime(baseFreq, this.audioContext.currentTime);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, this.audioContext.currentTime + 0.1);
    
    gain.gain.setValueAtTime(0, this.audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(0.1, this.audioContext.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + 0.15);
    
    osc.start(this.audioContext.currentTime);
    osc.stop(this.audioContext.currentTime + 0.15);
    
    // Sometimes play a second chirp
    if (Math.random() > 0.5) {
      setTimeout(() => this.playChirp(), 150);
    }
  }
  
  /**
   * Play forest ambience (combination)
   */
  playForestSound() {
    // Mix of rain and occasional birds
    this.playRainSound();
    
    // Add occasional birds
    const birdInterval = setInterval(() => {
      if (!this.isPlaying || this.currentType !== 'forest') {
        clearInterval(birdInterval);
        return;
      }
      if (Math.random() > 0.7) {
        this.playChirp();
      }
    }, 5000);
  }
  
  /**
   * Play notification sound
   */
  playNotification() {
    this.initAudioContext();
    
    const now = this.audioContext.currentTime;
    
    // Forest-style three-tone chime
    const frequencies = [880, 1108.73, 1318.51];
    
    frequencies.forEach((freq, i) => {
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      
      osc.connect(gain);
      gain.connect(this.audioContext.destination);
      
      osc.frequency.setValueAtTime(freq, now + i * 0.1);
      
      gain.gain.setValueAtTime(0.2, now + i * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, now + i * 0.1 + 0.4);
      
      osc.start(now + i * 0.1);
      osc.stop(now + i * 0.1 + 0.4);
    });
  }
  
  /**
   * Play completion sound
   */
  playCompletion() {
    this.initAudioContext();
    
    const now = this.audioContext.currentTime;
    
    // Triumphant chord
    const frequencies = [523.25, 659.25, 783.99, 1046.50]; // C major chord
    
    frequencies.forEach((freq, i) => {
      const osc = this.audioContext.createOscillator();
      const gain = this.audioContext.createGain();
      
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.connect(gain);
      gain.connect(this.audioContext.destination);
      
      osc.frequency.setValueAtTime(freq, now);
      
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.15, now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
      
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }
  
  /**
   * Get available sound types
   */
  getSoundTypes() {
    return this.soundTypes;
  }
  
  /**
   * Check if audio is currently playing
   */
  isSoundPlaying() {
    return this.isPlaying;
  }
  
  /**
   * Get current sound type
   */
  getCurrentType() {
    return this.currentType;
  }
}