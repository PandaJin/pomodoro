import { EventEmitter } from '../utils/helpers.js';

/**
 * Tree Module - Visual tree growth system with SVG animations
 * Stages: seed → sprout → small tree → big tree
 */
export class Tree extends EventEmitter {
  constructor(containerId) {
    super();
    this.container = document.getElementById(containerId);
    this.stage = 'seed'; // seed, sprout, small, big
    this.progress = 0;
    this.animationFrame = null;
  }
  
  /**
   * Get SVG for current growth stage
   */
  render(stage = this.stage) {
    const svgs = {
      seed: this.getSeedSVG(),
      sprout: this.getSproutSVG(),
      small: this.getSmallTreeSVG(),
      big: this.getBigTreeSVG()
    };
    
    if (this.container) {
      this.container.innerHTML = svgs[stage] || svgs.seed;
      this.animateEntry();
    }
    
    return svgs[stage] || svgs.seed;
  }
  
  /**
   * Update tree based on timer progress (0-1)
   */
  updateProgress(progress) {
    this.progress = Math.max(0, Math.min(1, progress));
    
    // Determine stage based on progress
    let newStage = 'seed';
    if (this.progress >= 1) {
      newStage = 'big';
    } else if (this.progress >= 0.6) {
      newStage = 'small';
    } else if (this.progress >= 0.2) {
      newStage = 'sprout';
    }
    
    if (newStage !== this.stage) {
      this.stage = newStage;
      this.render();
      this.emit('stageChanged', { stage: this.stage, progress: this.progress });
    }
    
    // Update growth animation
    this.updateGrowthAnimation();
  }
  
  /**
   * Reset tree to seed stage
   */
  reset() {
    this.stage = 'seed';
    this.progress = 0;
    this.render();
    this.emit('reset');
  }
  
  /**
   * Complete growth animation
   */
  complete() {
    this.stage = 'big';
    this.progress = 1;
    this.render();
    this.celebrate();
    this.emit('completed');
  }
  
  /**
   * Seed stage SVG
   */
  getSeedSVG() {
    return `
      <svg viewBox="0 0 200 200" class="tree-svg tree-seed">
        <defs>
          <radialGradient id="seedGrad" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#8B6914"/>
            <stop offset="100%" stop-color="#5C4A0D"/>
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="140" rx="15" ry="8" fill="rgba(0,0,0,0.1)"/>
        <ellipse cx="100" cy="135" rx="12" ry="16" fill="url(#seedGrad)" class="tree-seed-oval">
          <animateTransform attributeName="transform" type="rotate" values="-3 100 135;3 100 135;-3 100 135" dur="4s" repeatCount="indefinite"/>
        </ellipse>
        <path d="M100 125 Q95 120 98 115" stroke="#5C4A0D" stroke-width="2" fill="none" opacity="0.5"/>
      </svg>
    `;
  }
  
  /**
   * Sprout stage SVG
   */
  getSproutSVG() {
    return `
      <svg viewBox="0 0 200 200" class="tree-svg tree-sprout">
        <defs>
          <linearGradient id="sproutStem" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#7DA87B"/>
            <stop offset="100%" stop-color="#4A7C59"/>
          </linearGradient>
          <linearGradient id="leafGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#95D5A5"/>
            <stop offset="100%" stop-color="#52B788"/>
          </linearGradient>
        </defs>
        <ellipse cx="100" cy="170" rx="20" ry="8" fill="rgba(0,0,0,0.1)"/>
        <path d="M100 170 Q100 150 100 130" stroke="url(#sproutStem)" stroke-width="4" fill="none" stroke-linecap="round">
          <animate attributeName="d" values="M100 170 Q100 150 100 130;M100 170 Q102 150 100 130;M100 170 Q98 150 100 130;M100 170 Q100 150 100 130" dur="3s" repeatCount="indefinite"/>
        </path>
        <ellipse cx="90" cy="125" rx="12" ry="8" fill="url(#leafGrad)" transform="rotate(-30 90 125)">
          <animateTransform attributeName="transform" type="rotate" values="-30 90 125;-25 90 125;-30 90 125" dur="2s" repeatCount="indefinite"/>
        </ellipse>
        <ellipse cx="110" cy="128" rx="10" ry="6" fill="url(#leafGrad)" transform="rotate(25 110 128)">
          <animateTransform attributeName="transform" type="rotate" values="25 110 128;30 110 128;25 110 128" dur="2.5s" repeatCount="indefinite"/>
        </ellipse>
        <ellipse cx="100" cy="115" rx="8" ry="12" fill="url(#leafGrad)">
          <animateTransform attributeName="transform" type="scale" values="1;1.05;1" dur="2s" repeatCount="indefinite"/>
        </ellipse>
      </svg>
    `;
  }
  
  /**
   * Small tree stage SVG
   */
  getSmallTreeSVG() {
    return `
      <svg viewBox="0 0 200 200" class="tree-svg tree-small">
        <defs>
          <linearGradient id="trunkGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#8B6914"/>
            <stop offset="50%" stop-color="#A67C3B"/>
            <stop offset="100%" stop-color="#6B4E0A"/>
          </linearGradient>
          <radialGradient id="foliageGrad1" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#B8E6B8"/>
            <stop offset="50%" stop-color="#7DA87B"/>
            <stop offset="100%" stop-color="#4A7C59"/>
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="180" rx="35" ry="10" fill="rgba(0,0,0,0.1)"/>
        <path d="M100 180 L100 140" stroke="url(#trunkGrad)" stroke-width="8" stroke-linecap="round">
          <animate attributeName="d" values="M100 180 L100 140;M100 180 L102 140;M100 180 L98 140;M100 180 L100 140" dur="4s" repeatCount="indefinite"/>
        </path>
        <g class="foliage">
          <circle cx="100" cy="110" r="35" fill="url(#foliageGrad1)">
            <animateTransform attributeName="transform" type="scale" values="1;1.02;1" dur="3s" repeatCount="indefinite"/>
          </circle>
          <circle cx="75" cy="125" r="25" fill="url(#foliageGrad1)" opacity="0.9">
            <animateTransform attributeName="transform" type="translate" values="0 0;1 0;0 0" dur="2.5s" repeatCount="indefinite"/>
          </circle>
          <circle cx="125" cy="125" r="25" fill="url(#foliageGrad1)" opacity="0.9">
            <animateTransform attributeName="transform" type="translate" values="0 0;-1 0;0 0" dur="2.8s" repeatCount="indefinite"/>
          </circle>
          <circle cx="100" cy="85" r="28" fill="url(#foliageGrad1)" opacity="0.95">
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -1;0 0" dur="3.2s" repeatCount="indefinite"/>
          </circle>
        </g>
      </svg>
    `;
  }
  
  /**
   * Big tree stage SVG (mature tree)
   */
  getBigTreeSVG() {
    return `
      <svg viewBox="0 0 200 200" class="tree-svg tree-big">
        <defs>
          <linearGradient id="trunkGradBig" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#7A5A10"/>
            <stop offset="40%" stop-color="#9B7B3A"/>
            <stop offset="60%" stop-color="#9B7B3A"/>
            <stop offset="100%" stop-color="#5C4A0D"/>
          </linearGradient>
          <radialGradient id="foliageBig1" cx="25%" cy="25%" r="75%">
            <stop offset="0%" stop-color="#C8E8C8"/>
            <stop offset="40%" stop-color="#7DA87B"/>
            <stop offset="100%" stop-color="#2D5A27"/>
          </radialGradient>
          <radialGradient id="foliageBig2" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stop-color="#A8D8A8"/>
            <stop offset="50%" stop-color="#5A8A5A"/>
            <stop offset="100%" stop-color="#3A6A3A"/>
          </radialGradient>
        </defs>
        <ellipse cx="100" cy="185" rx="50" ry="12" fill="rgba(0,0,0,0.12)"/>
        <path d="M85 185 L90 130 Q95 120 100 120 Q105 120 110 130 L115 185" fill="url(#trunkGradBig)">
          <animate attributeName="d" values="M85 185 L90 130 Q95 120 100 120 Q105 120 110 130 L115 185;M85 185 L88 130 Q95 120 100 120 Q105 120 112 130 L115 185;M85 185 L90 130 Q95 120 100 120 Q105 120 110 130 L115 185" dur="5s" repeatCount="indefinite"/>
        </path>
        <g class="foliage-big">
          <circle cx="100" cy="85" r="45" fill="url(#foliageBig1)">
            <animateTransform attributeName="transform" type="scale" values="1;1.03;1" dur="4s" repeatCount="indefinite"/>
          </circle>
          <circle cx="65" cy="105" r="35" fill="url(#foliageBig2)" opacity="0.95">
            <animateTransform attributeName="transform" type="translate" values="0 0;2 0;0 0" dur="3s" repeatCount="indefinite"/>
          </circle>
          <circle cx="135" cy="105" r="35" fill="url(#foliageBig2)" opacity="0.95">
            <animateTransform attributeName="transform" type="translate" values="0 0;-2 0;0 0" dur="3.5s" repeatCount="indefinite"/>
          </circle>
          <circle cx="100" cy="55" r="38" fill="url(#foliageBig1)" opacity="0.9">
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -2;0 0" dur="4.5s" repeatCount="indefinite"/>
          </circle>
          <circle cx="80" cy="75" r="28" fill="url(#foliageBig2)" opacity="0.85">
            <animateTransform attributeName="transform" type="translate" values="0 0;1 1;0 0" dur="3.2s" repeatCount="indefinite"/>
          </circle>
          <circle cx="120" cy="75" r="28" fill="url(#foliageBig2)" opacity="0.85">
            <animateTransform attributeName="transform" type="translate" values="0 0;-1 1;0 0" dur="3.8s" repeatCount="indefinite"/>
          </circle>
        </g>
        <g class="sparkles" opacity="0">
          <circle cx="70" cy="60" r="3" fill="#FFD700">
            <animate attributeName="opacity" values="0;1;0" dur="2s" repeatCount="indefinite"/>
          </circle>
          <circle cx="130" cy="50" r="2" fill="#FFD700">
            <animate attributeName="opacity" values="0;1;0" dur="2.5s" repeatCount="indefinite"/>
          </circle>
          <circle cx="100" cy="40" r="2.5" fill="#FFD700">
            <animate attributeName="opacity" values="0;1;0" dur="1.8s" repeatCount="indefinite"/>
          </circle>
        </g>
      </svg>
    `;
  }
  
  /**
   * Entry animation
   */
  animateEntry() {
    const svg = this.container?.querySelector('.tree-svg');
    if (!svg) return;
    
    svg.style.opacity = '0';
    svg.style.transform = 'scale(0.8) translateY(20px)';
    svg.style.transition = 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)';
    
    requestAnimationFrame(() => {
      svg.style.opacity = '1';
      svg.style.transform = 'scale(1) translateY(0)';
    });
  }
  
  /**
   * Update growth animation
   */
  updateGrowthAnimation() {
    const svg = this.container?.querySelector('.tree-svg');
    if (!svg) return;
    
    // Subtle scale based on progress
    const scale = 0.9 + (this.progress * 0.1);
    svg.style.transform = `scale(${scale})`;
  }
  
  /**
   * Celebration animation when tree completes
   */
  celebrate() {
    const svg = this.container?.querySelector('.tree-svg');
    if (!svg) return;
    
    // Add celebration class
    svg.classList.add('celebrating');
    
    // Show sparkles
    const sparkles = svg.querySelector('.sparkles');
    if (sparkles) {
      sparkles.style.opacity = '1';
    }
    
    // Bounce animation
    svg.animate([
      { transform: 'scale(1)' },
      { transform: 'scale(1.1)' },
      { transform: 'scale(1)' },
      { transform: 'scale(1.05)' },
      { transform: 'scale(1)' }
    ], {
      duration: 600,
      easing: 'ease-out'
    });
  }
}