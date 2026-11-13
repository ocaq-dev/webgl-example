import * as THREE from 'three';
import { PlayerShip } from './ship.js';
import { WorldManager } from './world.js';
import { soundFX } from './audio.js';

class GameApp {
  constructor() {
    this.container = document.getElementById('canvas-container');
    this.state = 'START'; // 'START' | 'PLAYING' | 'GAMEOVER'

    this.score = 0;
    this.highScore = 0;
    this.multiplier = 1;
    this.crystalCombo = 0;
    this.speed = 40;
    this.baseSpeed = 40;
    this.maxSpeed = 85;

    // Turbo boost mechanics
    this.boost = 100;
    this.isBoosting = false;

    // Input state
    this.input = { x: 0, y: 0 };
    this.keys = {};

    this.initThree();
    this.initUI();
    this.initInput();
    this.loadHighScore();

    this.clock = new THREE.Clock();
    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  initThree() {
    // 1. Scene & Fog
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030712, 0.012);

    // 2. Camera
    this.camera = new THREE.PerspectiveCamera(
      65,
      window.innerWidth / window.innerHeight,
      0.1,
      300
    );
    this.camera.position.set(0, 2.8, 6.2);
    this.camera.lookAt(0, 0, -10);

    // 3. WebGL Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    this.container.appendChild(this.renderer.domElement);

    // 4. Lights
    const ambientLight = new THREE.AmbientLight(0x1e293b, 1.2);
    this.scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.8);
    dirLight.position.set(10, 20, 10);
    this.scene.add(dirLight);

    const backGlow = new THREE.DirectionalLight(0xec4899, 1.0);
    backGlow.position.set(-10, -10, -20);
    this.scene.add(backGlow);

    // 5. Game entities
    this.ship = new PlayerShip(this.scene);
    this.world = new WorldManager(this.scene);

    // Resize listener
    window.addEventListener('resize', () => this.onWindowResize());
  }

  initUI() {
    this.scoreEl = document.getElementById('val-score');
    this.highScoreEl = document.getElementById('val-high');
    this.speedEl = document.getElementById('val-speed');
    this.multEl = document.getElementById('val-mult');

    this.shieldFillEl = document.getElementById('shield-fill');
    this.boostFillEl = document.getElementById('boost-fill');
    this.bannerEl = document.getElementById('banner');

    this.startScreen = document.getElementById('start-screen');
    this.gameOverScreen = document.getElementById('game-over-screen');
    this.finalScoreEl = document.getElementById('final-score');
    this.summaryBestEl = document.getElementById('summary-best');

    this.startBtn = document.getElementById('start-btn');
    this.restartBtn = document.getElementById('restart-btn');
    this.muteBtn = document.getElementById('mute-btn');
    this.audioTextEl = document.getElementById('audio-text');

    this.startBtn.addEventListener('click', () => this.startGame());
    this.restartBtn.addEventListener('click', () => this.startGame());

    const updateAudioButton = (isMuted) => {
      if (this.audioTextEl) {
        this.audioTextEl.textContent = isMuted ? 'Muted' : 'Audio';
      }
      this.muteBtn.style.opacity = isMuted ? '0.6' : '1';
    };

    this.muteBtn.addEventListener('click', () => {
      const isMuted = soundFX.toggleMute();
      updateAudioButton(isMuted);
    });

    if (soundFX.muted) {
      updateAudioButton(true);
    }
  }

  initInput() {
    // Keyboard
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.isBoosting = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'Space') {
        this.isBoosting = false;
      }
    });

    // Touch / Pointer controls for mobile
    const btnLeft = document.getElementById('m-left');
    const btnRight = document.getElementById('m-right');
    const btnUp = document.getElementById('m-up');
    const btnDown = document.getElementById('m-down');
    const btnBoost = document.getElementById('m-boost');

    const bindTouch = (el, onStart, onEnd) => {
      if (!el) return;
      el.addEventListener('touchstart', (e) => { e.preventDefault(); onStart(); });
      el.addEventListener('touchend', (e) => { e.preventDefault(); onEnd(); });
      el.addEventListener('mousedown', (e) => { e.preventDefault(); onStart(); });
      el.addEventListener('mouseup', (e) => { e.preventDefault(); onEnd(); });
    };

    bindTouch(btnLeft, () => { this.keys['ArrowLeft'] = true; }, () => { this.keys['ArrowLeft'] = false; });
    bindTouch(btnRight, () => { this.keys['ArrowRight'] = true; }, () => { this.keys['ArrowRight'] = false; });
    bindTouch(btnUp, () => { this.keys['ArrowUp'] = true; }, () => { this.keys['ArrowUp'] = false; });
    bindTouch(btnDown, () => { this.keys['ArrowDown'] = true; }, () => { this.keys['ArrowDown'] = false; });
    bindTouch(btnBoost, () => { this.isBoosting = true; }, () => { this.isBoosting = false; });
  }

  startGame() {
    soundFX.init();
    soundFX.resume();

    this.score = 0;
    this.multiplier = 1;
    this.crystalCombo = 0;
    this.speed = this.baseSpeed;
    this.boost = 100;
    this.isBoosting = false;

    this.ship.reset();
    this.world.reset();

    this.startScreen.classList.add('hidden');
    this.gameOverScreen.classList.add('hidden');
    this.state = 'PLAYING';

    this.showBanner('Hyperdrive Engaged');
  }

  endGame() {
    this.state = 'GAMEOVER';
    soundFX.playGameOver();

    if (this.score > this.highScore) {
      this.highScore = this.score;
      this.saveHighScore();
      this.highScoreEl.textContent = this.highScore;
    }

    this.finalScoreEl.textContent = this.score;
    if (this.summaryBestEl) {
      this.summaryBestEl.textContent = this.highScore;
    }
    this.gameOverScreen.classList.remove('hidden');
  }

  updateInput() {
    let ix = 0;
    let iy = 0;

    if (this.keys['ArrowLeft'] || this.keys['KeyA']) ix -= 1;
    if (this.keys['ArrowRight'] || this.keys['KeyD']) ix += 1;
    if (this.keys['ArrowUp'] || this.keys['KeyW']) iy += 1;
    if (this.keys['ArrowDown'] || this.keys['KeyS']) iy -= 1;

    this.input.x = ix;
    this.input.y = iy;
  }

  showBanner(text) {
    this.bannerEl.textContent = text;
    this.bannerEl.classList.add('show');
    clearTimeout(this.bannerTimer);
    this.bannerTimer = setTimeout(() => {
      this.bannerEl.classList.remove('show');
    }, 1800);
  }

  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  loadHighScore() {
    try {
      const saved = localStorage.getItem('ocaq_webgl_high_score');
      if (saved) {
        this.highScore = parseInt(saved, 10) || 0;
        this.highScoreEl.textContent = this.highScore;
      }
    } catch {}
  }

  saveHighScore() {
    try {
      localStorage.setItem('ocaq_webgl_high_score', this.highScore.toString());
    } catch {}
  }

  animate() {
    requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);

    if (this.state === 'PLAYING') {
      this.updateInput();

      // Turbo boost mechanics
      if (this.isBoosting && this.boost > 5) {
        this.boost -= delta * 35;
        this.speed = Math.min(this.speed + delta * 30, this.maxSpeed + 25);
        if (Math.random() < 0.05) soundFX.playBoost();
      } else {
        this.isBoosting = false;
        this.boost = Math.min(100, this.boost + delta * 15);
        const naturalTargetSpeed = Math.min(this.baseSpeed + (this.score / 250), this.maxSpeed);
        this.speed += (naturalTargetSpeed - this.speed) * delta * 2;
      }

      soundFX.setEngineSpeed(this.speed / this.maxSpeed);

      // Ship & World updates
      this.ship.update(delta, this.input, this.isBoosting);
      this.world.update(delta, this.speed);

      // Collision handling
      this.world.checkCollisions(
        this.ship,
        (obs) => {
          const damaged = this.ship.takeDamage(34);
          if (damaged) {
            soundFX.playHit();
            this.crystalCombo = 0;
            this.multiplier = 1;
            this.cameraShake = 0.45;
            this.showBanner('Hull Impact');
            if (this.ship.shield <= 0) {
              this.endGame();
            }
          }
        },
        (crystal) => {
          soundFX.playCrystal();
          this.crystalCombo++;
          this.multiplier = Math.min(5, 1 + Math.floor(this.crystalCombo / 4));
          const earned = 50 * this.multiplier;
          this.score += earned;
          this.ship.heal(8);
          if (this.crystalCombo % 4 === 0) {
            this.showBanner(`Combo x${this.multiplier} · +${earned}`);
          }
        }
      );

      // Passive score accumulation from distance
      this.score += Math.floor(this.speed * delta * 0.4 * this.multiplier);

      // Update UI elements
      this.scoreEl.textContent = this.score;
      this.speedEl.textContent = Math.round(this.speed * 12);
      this.multEl.textContent = `x${this.multiplier}`;

      this.shieldFillEl.style.width = `${this.ship.shield}%`;
      if (this.ship.shield < 35) {
        this.shieldFillEl.classList.add('low');
      } else {
        this.shieldFillEl.classList.remove('low');
      }

      this.boostFillEl.style.width = `${Math.max(0, this.boost)}%`;

      // Smooth camera trailing with dynamic shake
      const targetCamX = this.ship.mesh.position.x * 0.45;
      const targetCamY = 2.4 + this.ship.mesh.position.y * 0.35;
      this.camera.position.x += (targetCamX - this.camera.position.x) * (delta * 6);
      this.camera.position.y += (targetCamY - this.camera.position.y) * (delta * 6);

      if (this.cameraShake > 0) {
        this.camera.position.x += (Math.random() - 0.5) * this.cameraShake;
        this.camera.position.y += (Math.random() - 0.5) * this.cameraShake;
        this.cameraShake -= delta * 1.5;
      }
    } else {
      // Idle rotation in start / gameover screen
      this.world.update(delta, 12);
      this.ship.mesh.rotation.y += delta * 0.5;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

// Bootstrap application on DOM ready
window.addEventListener('DOMContentLoaded', () => {
  new GameApp();
});

