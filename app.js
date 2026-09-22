/* ==========================================================================
   BIONODE '26 — HACKATHON COUNTDOWN & CUSTOM AUDIO ENGINE
   Bannari Amman Institute of Technology — Bioinformatics & Data Analytics Community
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // Default Countdown Config: 6 Hours (21,600,000 ms)
  const INITIAL_DURATION_MS = 6 * 60 * 60 * 1000;
  
  let targetTotalMs = INITIAL_DURATION_MS;
  let remainingMs = INITIAL_DURATION_MS;
  let isRunning = false;
  let lastTimestamp = null;
  let soundEnabled = true;
  let showMs = false;
  let lastPlayedSec = -1;
  let hasPlayed10sAudio = false;

  // Custom 11-Second Audio Track (countdown10s.mp3)
  const custom10sAudio = new Audio('assets/audio/countdown10s.mp3');
  custom10sAudio.preload = 'auto';

  // Unlock audio playback on first user gesture
  function unlockAudio() {
    custom10sAudio.play().then(() => {
      custom10sAudio.pause();
      custom10sAudio.currentTime = 0;
    }).catch(() => {});
    window.removeEventListener('click', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
  }
  window.addEventListener('click', unlockAudio);
  window.addEventListener('keydown', unlockAudio);

  // Play Custom Audio Trigger (starts at 11 seconds remaining)
  function playLast10sBeep(secRemaining) {
    if (!soundEnabled) return;

    if (secRemaining <= 11 && secRemaining >= 1 && !hasPlayed10sAudio) {
      hasPlayed10sAudio = true;
      custom10sAudio.currentTime = 0;
      custom10sAudio.play().catch(err => console.log('Audio playback allowed after gesture:', err));
    }
  }

  // Fallback Web Audio Synthesizer
  let audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function playStartSound() {
    if (!soundEnabled) return;
    initAudio();
    const now = audioCtx.currentTime;
    const freqs = [261.63, 329.63, 392.00, 523.25];

    freqs.forEach((freq, idx) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.12 / (idx + 1), now + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + 1.2);
    });
  }

  function playEndSound() {
    if (!soundEnabled) return;
    initAudio();
    const now = audioCtx.currentTime;
    const fanfareNotes = [523.25, 659.25, 783.99, 1046.50];

    fanfareNotes.forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now);
      osc.stop(now + 2.5);
    });
  }

  // DOM Elements
  const hoursEl = document.getElementById('hours');
  const minutesEl = document.getElementById('minutes');
  const secondsEl = document.getElementById('seconds');
  const msEl = document.getElementById('milliseconds');
  const ringProgress = document.getElementById('ring-progress');
  const statusPulse = document.getElementById('status-pulse');
  const statusText = document.getElementById('status-text');

  const btnToggle = document.getElementById('btn-toggle');
  const btnToggleLabel = document.getElementById('btn-toggle-label');
  const iconPlay = btnToggle.querySelector('.icon-play');
  const iconPause = btnToggle.querySelector('.icon-pause');

  const btnReset = document.getElementById('btn-reset');
  const btnAdd15 = document.getElementById('btn-add15');
  const btnSub15 = document.getElementById('btn-sub15');
  const btnCustom = document.getElementById('btn-custom');
  const btnSound = document.getElementById('btn-sound');
  const btnMs = document.getElementById('btn-ms');
  const btnFullscreen = document.getElementById('btn-fullscreen');

  const iconSoundOn = btnSound.querySelector('.icon-sound-on');
  const iconSoundOff = btnSound.querySelector('.icon-sound-off');

  const timeModal = document.getElementById('time-modal');
  const inputHours = document.getElementById('input-hours');
  const inputMinutes = document.getElementById('input-minutes');
  const inputSeconds = document.getElementById('input-seconds');
  const modalCancel = document.getElementById('modal-cancel');
  const modalApply = document.getElementById('modal-apply');

  function updateDisplay() {
    const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
    const hours = Math.floor(totalSec / 3600);
    const minutes = Math.floor((totalSec % 3600) / 60);
    const seconds = totalSec % 60;
    const ms = Math.floor((remainingMs % 1000) / 10);

    hoursEl.textContent = String(hours).padStart(2, '0');
    minutesEl.textContent = String(minutes).padStart(2, '0');
    secondsEl.textContent = String(seconds).padStart(2, '0');
    msEl.textContent = String(ms).padStart(2, '0');

    // Update SVG Progress Ring
    const circleLength = 1130;
    const progressFrac = Math.max(0, remainingMs / targetTotalMs);
    const dashOffset = circleLength * (1 - progressFrac);
    ringProgress.style.strokeDashoffset = dashOffset;

    // Check Final 11 Seconds Threshold
    if (totalSec <= 11 && totalSec > 0 && isRunning) {
      hoursEl.classList.add('final-10s');
      minutesEl.classList.add('final-10s');
      secondsEl.classList.add('final-10s');
    } else {
      hoursEl.classList.remove('final-10s');
      minutesEl.classList.remove('final-10s');
      secondsEl.classList.remove('final-10s');
    }
  }

  function tick(timestamp) {
    if (!isRunning) return;

    if (!lastTimestamp) lastTimestamp = timestamp;
    const delta = timestamp - lastTimestamp;
    lastTimestamp = timestamp;

    remainingMs -= delta;
    const currentSec = Math.max(0, Math.floor(remainingMs / 1000));

    if (currentSec <= 11 && currentSec >= 1 && currentSec !== lastPlayedSec) {
      lastPlayedSec = currentSec;
      playLast10sBeep(currentSec);
    }

    if (remainingMs <= 0) {
      remainingMs = 0;
      pauseTimer();
      playEndSound();
      statusText.textContent = "TIME'S UP! HACKATHON CONCLUDED!";
      statusPulse.style.backgroundColor = "#ef4444";
      statusPulse.style.boxShadow = "0 0 15px #ef4444";
    }

    updateDisplay();

    if (isRunning) {
      requestAnimationFrame(tick);
    }
  }

  function startTimer() {
    if (isRunning) return;
    if (remainingMs <= 0) remainingMs = targetTotalMs;

    isRunning = true;
    lastTimestamp = null;
    lastPlayedSec = -1;
    playStartSound();

    iconPlay.classList.add('hidden');
    iconPause.classList.remove('hidden');
    btnToggleLabel.textContent = 'PAUSE TIMER';

    statusText.textContent = 'HACKATHON IN PROGRESS';
    statusPulse.style.backgroundColor = '#22c55e';
    statusPulse.style.boxShadow = '0 0 12px #22c55e';

    requestAnimationFrame(tick);
  }

  function pauseTimer() {
    isRunning = false;
    iconPlay.classList.remove('hidden');
    iconPause.classList.add('hidden');
    btnToggleLabel.textContent = 'RESUME COUNTDOWN';

    if (remainingMs > 0) {
      statusText.textContent = 'COUNTDOWN PAUSED';
      statusPulse.style.backgroundColor = '#f59e0b';
      statusPulse.style.boxShadow = '0 0 12px #f59e0b';
    }
  }

  function toggleTimer() {
    if (isRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  function resetTimer() {
    pauseTimer();
    targetTotalMs = INITIAL_DURATION_MS;
    remainingMs = INITIAL_DURATION_MS;
    hasPlayed10sAudio = false;
    btnToggleLabel.textContent = 'START COUNTDOWN';
    statusText.textContent = 'READY TO START (6 HOURS)';
    statusPulse.style.backgroundColor = '#00f0ff';
    statusPulse.style.boxShadow = '0 0 12px #00f0ff';
    updateDisplay();
  }

  function addMinutes(mins) {
    const addMs = mins * 60 * 1000;
    remainingMs = Math.max(0, remainingMs + addMs);
    targetTotalMs = Math.max(targetTotalMs, remainingMs);
    hasPlayed10sAudio = false;
    updateDisplay();
  }

  // Event Listeners
  btnToggle.addEventListener('click', toggleTimer);
  btnReset.addEventListener('click', resetTimer);
  btnAdd15.addEventListener('click', () => addMinutes(15));
  btnSub15.addEventListener('click', () => addMinutes(-15));

  // Sound Toggle
  btnSound.addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (soundEnabled) {
      iconSoundOn.classList.remove('hidden');
      iconSoundOff.classList.add('hidden');
    } else {
      iconSoundOn.classList.add('hidden');
      iconSoundOff.classList.remove('hidden');
    }
  });

  // MS Toggle
  btnMs.addEventListener('click', () => {
    showMs = !showMs;
    document.getElementById('countdown-card').classList.toggle('show-ms', showMs);
  });

  // Fullscreen Stage Toggle
  btnFullscreen.addEventListener('click', toggleFullscreen);

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => console.log(err));
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  }

  document.addEventListener('fullscreenchange', () => {
    if (document.fullscreenElement) {
      document.body.classList.add('stage-mode');
    } else {
      document.body.classList.remove('stage-mode');
    }
  });

  // Custom Time Modal
  btnCustom.addEventListener('click', () => {
    pauseTimer();
    const totalSec = Math.floor(remainingMs / 1000);
    inputHours.value = Math.floor(totalSec / 3600);
    inputMinutes.value = Math.floor((totalSec % 3600) / 60);
    inputSeconds.value = totalSec % 60;
    timeModal.classList.remove('hidden');
  });

  modalCancel.addEventListener('click', () => {
    timeModal.classList.add('hidden');
  });

  modalApply.addEventListener('click', () => {
    const h = parseInt(inputHours.value) || 0;
    const m = parseInt(inputMinutes.value) || 0;
    const s = parseInt(inputSeconds.value) || 0;

    const newMs = (h * 3600 + m * 60 + s) * 1000;
    if (newMs > 0) {
      targetTotalMs = newMs;
      remainingMs = newMs;
      hasPlayed10sAudio = false;
      updateDisplay();
    }
    timeModal.classList.add('hidden');
  });

  // Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      toggleTimer();
    } else if (e.code === 'KeyR') {
      resetTimer();
    } else if (e.code === 'KeyF') {
      toggleFullscreen();
    } else if (e.code === 'KeyM') {
      btnSound.click();
    }
  });

  updateDisplay();

  // Canvas 2D Background Particles
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');

  let width = (canvas.width = window.innerWidth);
  let height = (canvas.height = window.innerHeight);

  window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  });

  class Particle {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * width;
      this.y = Math.random() * height;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.radius = Math.random() * 2.2 + 1;
      this.alpha = Math.random() * 0.5 + 0.2;
      this.color = Math.random() > 0.4 ? '#00f0ff' : '#ffd700';
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;

      if (this.x < 0 || this.x > width) this.vx *= -1;
      if (this.y < 0 || this.y > height) this.vy *= -1;
    }

    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fillStyle = this.color;
      ctx.globalAlpha = this.alpha;
      ctx.shadowBlur = 8;
      ctx.shadowColor = this.color;
      ctx.fill();
    }
  }

  const particles = Array.from({ length: 60 }, () => new Particle());

  function renderCanvas() {
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();

      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < 120) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = '#00f0ff';
          ctx.globalAlpha = (1 - dist / 120) * 0.2;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(renderCanvas);
  }

  renderCanvas();
});
