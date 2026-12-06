(() => {
  "use strict";

  const STORAGE_KEY = "letter_day_aman_sweetie_v1";
  const DEFAULT_CONFIG = deepClone(window.LETTER_CONFIG || {});
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* =========================================================
     DOM REFERENCES
     ========================================================= */
  const els = {
    canvas: document.getElementById("ambientCanvas"),
    topBadgeText: document.getElementById("topBadgeText"),
    musicToggle: document.getElementById("musicToggle"),
    musicLabel: document.getElementById("musicLabel"),
    customizeBtn: document.getElementById("customizeBtn"),

    envelopeStage: document.getElementById("envelopeStage"),
    envelopeWrapper: document.getElementById("envelopeWrapper"),
    envelopeBox: document.getElementById("envelopeBox"),
    envelopeSubtitle: document.getElementById("envelopeSubtitle"),
    envelopeHerName: document.getElementById("envelopeHerName"),
    envelopeTitle: document.getElementById("envelopeTitle"),
    envelopePromptText: document.getElementById("envelopePromptText"),

    letterStage: document.getElementById("letterStage"),
    heroBadgeText: document.getElementById("heroBadgeText"),
    heroDateText: document.getElementById("heroDateText"),
    heroHerName: document.getElementById("heroHerName"),
    heroCoupleLine: document.getElementById("heroCoupleLine"),
    metDateText: document.getElementById("metDateText"),
    heroYourName: document.getElementById("heroYourName"),
    heroHerChip: document.getElementById("heroHerChip"),
    replayEnvelopeBtn: document.getElementById("replayEnvelopeBtn"),

    letterGreeting: document.getElementById("letterGreeting"),
    skipTypingBtn: document.getElementById("skipTypingBtn"),
    letterBody: document.getElementById("letterBody"),
    letterClosing: document.getElementById("letterClosing"),
    letterSignature: document.getElementById("letterSignature"),

    polaroidGrid: document.getElementById("polaroidGrid"),
    photoLightbox: document.getElementById("photoLightbox"),
    closeLightboxBtn: document.getElementById("closeLightboxBtn"),
    lightboxImg: document.getElementById("lightboxImg"),
    lightboxCaption: document.getElementById("lightboxCaption"),

    miniNotesGrid: document.getElementById("miniNotesGrid"),

    gameScore: document.getElementById("gameScore"),
    gameProgressFill: document.getElementById("gameProgressFill"),
    gameStartBtn: document.getElementById("gameStartBtn"),
    loveGameCanvas: document.getElementById("loveGameCanvas"),
    gameOverlayPrompt: document.getElementById("gameOverlayPrompt"),
    gameWinBanner: document.getElementById("gameWinBanner"),
    gameWinTitle: document.getElementById("gameWinTitle"),
    gameWinMessage: document.getElementById("gameWinMessage"),

    jarButton: document.getElementById("jarButton"),
    jarNoteDisplay: document.getElementById("jarNoteDisplay"),
    jarReasonCounter: document.getElementById("jarReasonCounter"),
    jarReasonText: document.getElementById("jarReasonText"),
    nextReasonBtn: document.getElementById("nextReasonBtn"),

    questionBox: document.getElementById("questionBox"),
    finaleQuestion: document.getElementById("finaleQuestion"),
    finaleSubtext: document.getElementById("finaleSubtext"),
    teaseMessage: document.getElementById("teaseMessage"),
    proposalArena: document.getElementById("proposalArena"),
    yesBtn: document.getElementById("yesBtn"),
    noBtn: document.getElementById("noBtn"),
    celebrationBox: document.getElementById("celebrationBox"),
    celebrationTitle: document.getElementById("celebrationTitle"),
    celebrationMessage: document.getElementById("celebrationMessage"),
    couponHerName: document.getElementById("couponHerName"),
    couponYourName: document.getElementById("couponYourName"),
    couponCode: document.getElementById("couponCode"),
    moreHeartsBtn: document.getElementById("moreHeartsBtn"),

    customizeModal: document.getElementById("customizeModal"),
    closeModalBtn: document.getElementById("closeModalBtn"),
    customizeForm: document.getElementById("customizeForm"),
    inputHerName: document.getElementById("inputHerName"),
    inputYourName: document.getElementById("inputYourName"),
    inputMetDate: document.getElementById("inputMetDate"),
    inputBadgeText: document.getElementById("inputBadgeText"),
    inputGreeting: document.getElementById("inputGreeting"),
    inputClosing: document.getElementById("inputClosing"),
    inputParagraphs: document.getElementById("inputParagraphs"),
    inputReasons: document.getElementById("inputReasons"),
    inputFinaleQuestion: document.getElementById("inputFinaleQuestion"),
    inputFinaleSubtext: document.getElementById("inputFinaleSubtext"),
    resetDefaultBtn: document.getElementById("resetDefaultBtn"),
    copyGiftLinkBtn: document.getElementById("copyGiftLinkBtn"),
    modalStatusMsg: document.getElementById("modalStatusMsg")
  };

  let activeConfig = loadInitialConfig();
  let typingTimer = null;
  let typingActive = false;
  let currentReasonIndex = 0;
  let noAttempts = 0;
  let noAutoMoveTimer = null;
  let lastDodgeAt = 0;

  const TEASE_LINES = [
    "Arre Sweetie, No button toh bhaag gaya! 🙈",
    "Pakad ke dikhao... nahi pakad paogi! 😜",
    "14 October se dil tumhara hai, Yes dabao na! 💖",
    "Error 404: Sweetie ke liye 'No' option disabled hai ✨",
    "Aman sirf tumhara hai, jaldi se Yes bolo! 💍💕"
  ];

  /* =========================================================
     UTILITIES & CONFIG LOADING
     ========================================================= */
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function encodeUnicodeBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 1) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function decodeUnicodeBase64(base64Url) {
    let base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    while (base64.length % 4 !== 0) {
      base64 += "=";
    }
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function mergeConfig(base, override) {
    const merged = deepClone(base);
    if (!override || typeof override !== "object") return merged;

    const stringKeys = [
      "herName", "yourName", "metDate", "badgeText", "dateText",
      "envelopeTitle", "envelopeSubtitle", "envelopePrompt",
      "letterGreeting", "letterClosing", "gameWinTitle", "gameWinMessage",
      "finaleQuestion", "finaleSubtext", "yesButtonText", "noButtonText",
      "celebrationTitle", "celebrationMessage", "couponCode"
    ];

    stringKeys.forEach((key) => {
      if (typeof override[key] === "string" && override[key].trim()) {
        merged[key] = override[key].trim();
      }
    });

    if (Array.isArray(override.letterParagraphs) && override.letterParagraphs.length > 0) {
      merged.letterParagraphs = override.letterParagraphs.filter((p) => typeof p === "string" && p.trim());
    }
    if (Array.isArray(override.jarReasons) && override.jarReasons.length > 0) {
      merged.jarReasons = override.jarReasons.filter((r) => typeof r === "string" && r.trim());
    }
    if (Array.isArray(override.miniNotes) && override.miniNotes.length > 0) {
      merged.miniNotes = override.miniNotes;
    }
    if (Array.isArray(override.photos) && override.photos.length > 0) {
      merged.photos = override.photos;
    }
    return merged;
  }

  function loadInitialConfig() {
    const hash = window.location.hash || "";
    if (hash.startsWith("#gift=")) {
      try {
        const json = decodeUnicodeBase64(hash.slice(6));
        const parsed = JSON.parse(json);
        if (!window.location.search.includes("edit=1") && els.customizeBtn) {
          els.customizeBtn.classList.add("hidden");
        }
        return mergeConfig(DEFAULT_CONFIG, parsed);
      } catch (err) {
        console.warn("Could not parse gift link payload, falling back to default.", err);
      }
    }

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return mergeConfig(DEFAULT_CONFIG, JSON.parse(saved));
      }
    } catch (err) {
      console.warn("Could not read saved config from localStorage.", err);
    }

    return deepClone(DEFAULT_CONFIG);
  }

  /* =========================================================
     WEB AUDIO MUSIC BOX & CHIMES (ZERO EXTERNAL FILES)
     ========================================================= */
  class RomanticMusicBox {
    constructor() {
      this.ctx = null;
      this.isPlaying = false;
      this.loopTimer = null;
      this.step = 0;
      this.melody = [
        523.25, 659.25, 783.99, 1046.50, 783.99, 659.25,
        440.00, 523.25, 659.25, 880.00, 659.25, 523.25,
        349.23, 440.00, 523.25, 698.46, 523.25, 440.00,
        392.00, 493.88, 587.33, 783.99, 587.33, 493.88
      ];
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return this.ctx;
    }

    playBellNote(freq, duration = 0.75, volume = 0.055, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const overtoneGain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, start);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

      overtoneGain.gain.setValueAtTime(0.0001, start);
      overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.22, start + 0.012);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.45);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ctx.destination);

      osc.start(start);
      overtone.start(start);
      osc.stop(start + duration + 0.04);
      overtone.stop(start + duration + 0.04);
    }

    playSfx(kind) {
      try {
        if (kind === "open") {
          [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
            this.playBellNote(freq, 0.85, 0.06, i * 0.09);
          });
        } else if (kind === "pop") {
          this.playBellNote(783.99, 0.35, 0.045, 0);
          this.playBellNote(1046.5, 0.4, 0.04, 0.06);
        } else if (kind === "catch") {
          this.playBellNote(880.0, 0.25, 0.04, 0);
          this.playBellNote(1174.66, 0.32, 0.035, 0.04);
        } else if (kind === "oops") {
          this.playBellNote(329.63, 0.25, 0.035, 0);
        } else if (kind === "celebrate") {
          [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5].forEach((freq, i) => {
            this.playBellNote(freq, 1.0, 0.065, i * 0.085);
          });
        }
      } catch (err) {
        // Ignore audio restrictions silently
      }
    }

    toggle() {
      if (this.isPlaying) {
        this.stop();
        return false;
      }
      this.start();
      return true;
    }

    start() {
      this.ensureContext();
      if (this.isPlaying) return;
      this.isPlaying = true;
      const tick = () => {
        if (!this.isPlaying) return;
        const freq = this.melody[this.step % this.melody.length];
        this.playBellNote(freq, 0.9, 0.045, 0);
        this.step += 1;
        this.loopTimer = window.setTimeout(tick, 340);
      };
      tick();
    }

    stop() {
      this.isPlaying = false;
      if (this.loopTimer) {
        clearTimeout(this.loopTimer);
        this.loopTimer = null;
      }
    }
  }

  const musicBox = new RomanticMusicBox();

  /* =========================================================
     AMBIENT PETALS, HEARTS & SPARKLE BURST CANVAS
     ========================================================= */
  class PinkParticleCanvas {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.ambient = [];
      this.bursts = [];
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.resize();
      this.seedAmbient();
      window.addEventListener("resize", () => this.resize());
      this.loop();
    }

    resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = this.width * dpr;
      this.canvas.height = this.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    seedAmbient() {
      const count = REDUCED_MOTION ? 12 : Math.min(34, Math.max(18, Math.floor(this.width / 42)));
      const colors = ["#ff9dc3", "#ff7eb0", "#ffc2da", "#f9a8d4", "#ffb3d1"];
      this.ambient = [];
      for (let i = 0; i < count; i += 1) {
        this.ambient.push({
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          size: 6 + Math.random() * 9,
          speedY: 0.35 + Math.random() * 0.65,
          speedX: (Math.random() - 0.5) * 0.45,
          wobble: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.02,
          alpha: 0.25 + Math.random() * 0.45,
          type: Math.random() > 0.48 ? "heart" : "petal",
          color: colors[i % colors.length]
        });
      }
    }

    burst(x, y, count = 20) {
      if (REDUCED_MOTION) return;
      const colors = ["#ec4885", "#ff7eb0", "#ffb3d1", "#ff5c97", "#ffd6e7"];
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.2 + Math.random() * 5.2;
        this.bursts.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.8,
          size: 5 + Math.random() * 7,
          life: 1,
          decay: 0.014 + Math.random() * 0.012,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.14,
          color: colors[i % colors.length],
          type: Math.random() > 0.25 ? "heart" : "sparkle"
        });
      }
    }

    drawHeart(x, y, size, rot, color, alpha) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      const s = size * 0.55;
      ctx.moveTo(0, s * 0.45);
      ctx.bezierCurveTo(-s, -s * 0.45, -s * 1.4, s * 0.75, 0, s * 1.45);
      ctx.bezierCurveTo(s * 1.4, s * 0.75, s, -s * 0.45, 0, s * 0.45);
      ctx.fill();
      ctx.restore();
    }

    drawPetal(x, y, size, rot, color, alpha) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.7, size * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawSparkle(x, y, size, rot, color, alpha) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = color;
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * (size * 0.3), Math.sin(a + Math.PI / 4) * (size * 0.3));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    loop() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (const p of this.ambient) {
        if (!REDUCED_MOTION) {
          p.wobble += 0.018;
          p.y += p.speedY;
          p.x += p.speedX + Math.sin(p.wobble) * 0.35;
          p.rot += p.rotSpeed;

          if (p.y > this.height + 24) {
            p.y = -20;
            p.x = Math.random() * this.width;
          }
          if (p.x > this.width + 24) p.x = -20;
          if (p.x < -24) p.x = this.width + 20;
        }

        if (p.type === "heart") {
          this.drawHeart(p.x, p.y, p.size, p.rot, p.color, p.alpha);
        } else {
          this.drawPetal(p.x, p.y, p.size, p.rot, p.color, p.alpha);
        }
      }

      for (let i = this.bursts.length - 1; i >= 0; i -= 1) {
        const b = this.bursts[i];
        b.x += b.vx;
        b.y += b.vy;
        b.vy += 0.08;
        b.vx *= 0.985;
        b.rot += b.rotSpeed;
        b.life -= b.decay;

        if (b.life <= 0) {
          this.bursts.splice(i, 1);
          continue;
        }

        if (b.type === "heart") {
          this.drawHeart(b.x, b.y, b.size, b.rot, b.color, b.life);
        } else {
          this.drawSparkle(b.x, b.y, b.size * 0.9, b.rot, b.color, b.life);
        }
      }

      requestAnimationFrame(() => this.loop());
    }
  }

  const particleCanvas = new PinkParticleCanvas(els.canvas);

  function burstFromElement(el, count = 22) {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    particleCanvas.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, count);
  }

  /* =========================================================
     CUTIE HEART CATCHER MINI-GAME
     ========================================================= */
  class HeartCatcherGame {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.logicalW = 680;
      this.logicalH = 310;
      this.running = false;
      this.won = false;
      this.score = 0;
      this.targetScore = 100;
      this.playerX = this.logicalW / 2;
      this.playerW = 78;
      this.keys = { left: false, right: false };
      this.items = [];
      this.popups = [];
      this.spawnTimer = 0;
      this.rafId = null;

      this.bindControls();
      this.resizeCanvas();
      this.drawIdleFrame();
      window.addEventListener("resize", () => this.resizeCanvas());
    }

    resizeCanvas() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = rect.width || 680;
      const h = rect.height || 310;
      this.logicalW = w;
      this.logicalH = h;
      this.canvas.width = w * dpr;
      this.canvas.height = h * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.playerX = Math.max(this.playerW / 2, Math.min(this.logicalW - this.playerW / 2, this.playerX));
      if (!this.running) this.drawIdleFrame();
    }

    bindControls() {
      const movePointer = (clientX) => {
        if (!this.running) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = clientX - rect.left;
        const half = this.playerW / 2 + 8;
        this.playerX = Math.max(half, Math.min(this.logicalW - half, x));
      };

      this.canvas.addEventListener("pointermove", (e) => movePointer(e.clientX));
      this.canvas.addEventListener("pointerdown", (e) => movePointer(e.clientX));
      this.canvas.addEventListener("touchmove", (e) => {
        if (e.touches[0]) movePointer(e.touches[0].clientX);
      }, { passive: true });

      window.addEventListener("keydown", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = true;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = true;
      });
      window.addEventListener("keyup", (e) => {
        if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") this.keys.left = false;
        if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") this.keys.right = false;
      });
    }

    start() {
      this.resizeCanvas();
      this.running = true;
      this.won = false;
      this.score = 0;
      this.items = [];
      this.popups = [];
      this.spawnTimer = 0;
      this.playerX = this.logicalW / 2;

      els.gameOverlayPrompt.classList.add("hidden");
      els.gameWinBanner.classList.add("hidden");
      els.gameStartBtn.textContent = "Restart Game ↻";
      this.updateHud();

      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.loop();
    }

    updateHud() {
      els.gameScore.textContent = String(this.score);
      const pct = Math.min(100, Math.round((this.score / this.targetScore) * 100));
      els.gameProgressFill.style.width = `${pct}%`;
    }

    spawnItem() {
      const roll = Math.random();
      let kind = "heart";
      let points = 10;
      let speed = 2.1 + Math.random() * 1.4;

      if (roll > 0.86) {
        kind = "cloud";
        points = -5;
        speed = 2.5 + Math.random() * 1.0;
      } else if (roll > 0.72) {
        kind = "crown";
        points = 25;
        speed = 2.7 + Math.random() * 1.1;
      } else if (roll > 0.5) {
        kind = "letter";
        points = 15;
        speed = 2.3 + Math.random() * 1.2;
      }

      const pad = 28;
      this.items.push({
        x: pad + Math.random() * Math.max(40, this.logicalW - pad * 2),
        y: -22,
        kind,
        points,
        speed,
        sway: Math.random() * Math.PI * 2
      });
    }

    drawBasket(x, y) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(x, y);

      // Soft shadow
      ctx.fillStyle = "rgba(236, 72, 133, 0.18)";
      ctx.beginPath();
      ctx.ellipse(0, 22, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Cute pink cup / basket
      const grad = ctx.createLinearGradient(0, -14, 0, 20);
      grad.addColorStop(0, "#ff9ec4");
      grad.addColorStop(1, "#ec4885");
      ctx.fillStyle = grad;
      ctx.strokeStyle = "#fffdf9";
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(-36, -12);
      ctx.lineTo(36, -12);
      ctx.quadraticCurveTo(32, 20, 0, 20);
      ctx.quadraticCurveTo(-32, 20, -36, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Cute kawaii eyes + smile on basket
      ctx.fillStyle = "#4a1c2f";
      ctx.beginPath();
      ctx.arc(-11, 2, 2.5, 0, Math.PI * 2);
      ctx.arc(11, 2, 2.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#ffd6e7";
      ctx.beginPath();
      ctx.ellipse(-18, 6, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.ellipse(18, 6, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = "#4a1c2f";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 5, 4.5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();

      ctx.restore();
    }

    drawFallingItem(item) {
      const ctx = this.ctx;
      ctx.save();
      ctx.translate(item.x, item.y);
      ctx.font = "26px 'Segoe UI Emoji', 'Apple Color Emoji', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      if (item.kind === "heart") {
        ctx.fillStyle = "#ec4885";
        ctx.beginPath();
        const s = 10;
        ctx.moveTo(0, s * 0.45);
        ctx.bezierCurveTo(-s, -s * 0.45, -s * 1.4, s * 0.75, 0, s * 1.45);
        ctx.bezierCurveTo(s * 1.4, s * 0.75, s, -s * 0.45, 0, s * 0.45);
        ctx.fill();
      } else if (item.kind === "letter") {
        ctx.fillText("💌", 0, 0);
      } else if (item.kind === "crown") {
        ctx.fillText("💍", 0, 0);
      } else {
        ctx.fillText("🌧️", 0, 0);
      }
      ctx.restore();
    }

    drawIdleFrame() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.logicalW, this.logicalH);
      this.drawBasket(this.logicalW / 2, this.logicalH - 36);
    }

    loop() {
      if (!this.running) return;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.logicalW, this.logicalH);

      const moveSpeed = 6.5;
      const half = this.playerW / 2 + 8;
      if (this.keys.left) this.playerX = Math.max(half, this.playerX - moveSpeed);
      if (this.keys.right) this.playerX = Math.min(this.logicalW - half, this.playerX + moveSpeed);

      this.spawnTimer += 1;
      if (this.spawnTimer >= 26) {
        this.spawnTimer = 0;
        this.spawnItem();
      }

      const catchY = this.logicalH - 38;

      for (let i = this.items.length - 1; i >= 0; i -= 1) {
        const it = this.items[i];
        it.y += it.speed;
        it.sway += 0.04;
        it.x += Math.sin(it.sway) * 0.55;

        this.drawFallingItem(it);

        const hitX = Math.abs(it.x - this.playerX) < 42;
        const hitY = Math.abs(it.y - catchY) < 24;

        if (hitX && hitY) {
          this.score = Math.max(0, this.score + it.points);
          this.updateHud();

          if (it.points > 0) {
            musicBox.playSfx("catch");
            this.popups.push({ x: it.x, y: catchY - 22, text: `+${it.points} ♥`, color: "#d6336c", life: 1 });
          } else {
            musicBox.playSfx("oops");
            this.popups.push({ x: it.x, y: catchY - 22, text: "Oopsie -5", color: "#885066", life: 1 });
          }

          this.items.splice(i, 1);

          if (!this.won && this.score >= this.targetScore) {
            this.won = true;
            els.gameWinBanner.classList.remove("hidden");
            musicBox.playSfx("celebrate");
            burstFromElement(els.gameWinBanner, 32);
          }
          continue;
        }

        if (it.y > this.logicalH + 26) {
          this.items.splice(i, 1);
        }
      }

      this.drawBasket(this.playerX, catchY);

      for (let i = this.popups.length - 1; i >= 0; i -= 1) {
        const p = this.popups[i];
        p.y -= 1.2;
        p.life -= 0.03;
        if (p.life <= 0) {
          this.popups.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        ctx.font = "700 15px Quicksand, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      this.rafId = requestAnimationFrame(() => this.loop());
    }
  }

  const miniGame = new HeartCatcherGame(els.loveGameCanvas);

  /* =========================================================
     RENDERING CONFIG INTO UI
     ========================================================= */
  function applyConfigToDOM(config) {
    els.topBadgeText.textContent = config.badgeText;
    els.envelopeSubtitle.textContent = config.envelopeSubtitle;
    els.envelopeHerName.textContent = config.herName;
    els.envelopeTitle.textContent = config.envelopeTitle;
    els.envelopePromptText.textContent = config.envelopePrompt;

    els.heroBadgeText.textContent = config.badgeText;
    els.heroDateText.textContent = config.dateText;
    els.heroHerName.textContent = config.herName;
    els.heroCoupleLine.textContent = `${config.yourName} ♥ ${config.herName}`;
    els.metDateText.textContent = config.metDate || "14 October";
    els.heroYourName.textContent = config.yourName;
    els.heroHerChip.textContent = config.herName;

    els.letterGreeting.textContent = config.letterGreeting;
    els.letterClosing.textContent = config.letterClosing;
    els.letterSignature.textContent = config.yourName;

    els.gameWinTitle.textContent = config.gameWinTitle;
    els.gameWinMessage.textContent = config.gameWinMessage;

    els.finaleQuestion.textContent = config.finaleQuestion;
    els.finaleSubtext.textContent = config.finaleSubtext;
    els.yesBtn.textContent = config.yesButtonText;
    els.noBtn.textContent = config.noButtonText;

    els.celebrationTitle.textContent = config.celebrationTitle;
    els.celebrationMessage.textContent = config.celebrationMessage;
    els.couponHerName.textContent = config.herName;
    els.couponYourName.textContent = config.yourName;
    els.couponCode.textContent = config.couponCode;

    document.title = `${config.badgeText} — ${config.yourName} ♥ ${config.herName}`;

    renderPolaroids(config.photos || []);
    renderMiniNotes(config.miniNotes || []);
    currentReasonIndex = 0;
    renderJarReason(false);

    noAttempts = 0;
    els.yesBtn.style.transform = "";
    els.teaseMessage.textContent = "";
    placeNoButtonInitial();
  }

  function renderPolaroids(photos) {
    els.polaroidGrid.innerHTML = "";
    photos.forEach((photo) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "polaroid-card";
      card.setAttribute("aria-label", `View photo: ${photo.caption}`);

      const tape = document.createElement("div");
      tape.className = "polaroid-tape";
      tape.setAttribute("aria-hidden", "true");

      const wrap = document.createElement("div");
      wrap.className = "polaroid-photo-wrap";

      const img = document.createElement("img");
      img.className = "polaroid-img";
      img.src = photo.src;
      img.alt = `${activeConfig.herName} — ${photo.tag || "Memory"}`;
      img.loading = "lazy";

      const tag = document.createElement("span");
      tag.className = "polaroid-tag";
      tag.textContent = photo.tag || "Sweetie ♥";

      wrap.appendChild(img);
      wrap.appendChild(tag);

      const caption = document.createElement("p");
      caption.className = "polaroid-caption";
      caption.textContent = photo.caption;

      card.appendChild(tape);
      card.appendChild(wrap);
      card.appendChild(caption);

      card.addEventListener("click", () => {
        els.lightboxImg.src = photo.src;
        els.lightboxCaption.textContent = photo.caption;
        els.photoLightbox.classList.remove("hidden");
        musicBox.playSfx("pop");
        burstFromElement(card, 16);
      });

      els.polaroidGrid.appendChild(card);
    });
  }

  function renderMiniNotes(notes) {
    els.miniNotesGrid.innerHTML = "";
    notes.forEach((note) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mini-note-card";
      btn.setAttribute("aria-expanded", "false");

      const top = document.createElement("div");
      top.className = "mini-note-top";

      const tag = document.createElement("span");
      tag.className = "mini-note-tag";
      tag.textContent = note.tag || "Note";

      const icon = document.createElement("span");
      icon.className = "mini-note-icon";
      icon.textContent = "♥";

      top.appendChild(tag);
      top.appendChild(icon);

      const label = document.createElement("h3");
      label.className = "mini-note-label";
      label.textContent = note.label;

      const hint = document.createElement("p");
      hint.className = "mini-note-hint";
      hint.textContent = "Tap to unfold 💌";

      const msg = document.createElement("p");
      msg.className = "mini-note-message hidden";
      msg.textContent = note.message;

      btn.appendChild(top);
      btn.appendChild(label);
      btn.appendChild(hint);
      btn.appendChild(msg);

      btn.addEventListener("click", () => {
        const opening = !btn.classList.contains("is-open");
        btn.classList.toggle("is-open", opening);
        btn.setAttribute("aria-expanded", String(opening));
        hint.classList.toggle("hidden", opening);
        msg.classList.toggle("hidden", !opening);

        if (opening) {
          musicBox.playSfx("pop");
          burstFromElement(btn, 18);
        }
      });

      els.miniNotesGrid.appendChild(btn);
    });
  }

  function renderJarReason(animate = true) {
    const reasons = activeConfig.jarReasons || [];
    if (!reasons.length) return;
    const total = reasons.length;
    const idx = ((currentReasonIndex % total) + total) % total;

    els.jarReasonCounter.textContent = `Reason ${idx + 1} of ${total}`;
    els.jarReasonText.textContent = reasons[idx];

    if (animate) {
      els.jarNoteDisplay.classList.remove("is-pop");
      void els.jarNoteDisplay.offsetWidth;
      els.jarNoteDisplay.classList.add("is-pop");
    }
  }

  /* =========================================================
     LETTER TYPEWRITER REVEAL
     ========================================================= */
  function stopTyping() {
    if (typingTimer) {
      clearTimeout(typingTimer);
      typingTimer = null;
    }
    typingActive = false;
  }

  function renderFullLetterInstant() {
    stopTyping();
    els.skipTypingBtn.classList.add("hidden");
    els.letterBody.innerHTML = "";
    activeConfig.letterParagraphs.forEach((text) => {
      const p = document.createElement("p");
      p.className = "letter-paragraph";
      p.textContent = text;
      els.letterBody.appendChild(p);
    });
  }

  function startLetterTyping() {
    stopTyping();
    if (REDUCED_MOTION) {
      renderFullLetterInstant();
      return;
    }

    const paragraphs = activeConfig.letterParagraphs || [];
    if (!paragraphs.length) return;

    els.letterBody.innerHTML = "";
    els.skipTypingBtn.classList.remove("hidden");
    typingActive = true;

    let pIndex = 0;
    let cIndex = 0;
    let currentP = document.createElement("p");
    currentP.className = "letter-paragraph";
    const textNode = document.createTextNode("");
    const cursor = document.createElement("span");
    cursor.className = "typing-cursor";
    currentP.appendChild(textNode);
    currentP.appendChild(cursor);
    els.letterBody.appendChild(currentP);

    let activeTextNode = textNode;

    const step = () => {
      if (!typingActive) return;

      const target = paragraphs[pIndex];
      if (cIndex < target.length) {
        activeTextNode.nodeValue += target[cIndex];
        cIndex += 1;
        const ch = target[cIndex - 1];
        const delay = ch === "." || ch === "," || ch === "—" ? 36 : 13;
        typingTimer = window.setTimeout(step, delay);
      } else {
        pIndex += 1;
        if (pIndex < paragraphs.length) {
          cIndex = 0;
          currentP = document.createElement("p");
          currentP.className = "letter-paragraph";
          activeTextNode = document.createTextNode("");
          currentP.appendChild(activeTextNode);
          currentP.appendChild(cursor);
          els.letterBody.appendChild(currentP);
          typingTimer = window.setTimeout(step, 200);
        } else {
          cursor.remove();
          els.skipTypingBtn.classList.add("hidden");
          typingActive = false;
        }
      }
    };

    typingTimer = window.setTimeout(step, 260);
  }

  /* =========================================================
     RUNAWAY UNCLICKABLE "NO" BUTTON FOR MARRY ME FINALE
     ========================================================= */
  function placeNoButtonInitial() {
    const arena = els.proposalArena;
    const noBtn = els.noBtn;
    if (!arena || !noBtn) return;

    const arenaW = arena.clientWidth || 560;
    const arenaH = arena.clientHeight || 205;
    const noW = noBtn.offsetWidth || 100;
    const noH = noBtn.offsetHeight || 46;

    const startLeft = Math.max(16, Math.min(arenaW - noW - 24, arenaW * 0.68));
    const startTop = Math.max(16, Math.min(arenaH - noH - 20, arenaH * 0.52));

    noBtn.style.left = `${startLeft.toFixed(0)}px`;
    noBtn.style.top = `${startTop.toFixed(0)}px`;
  }

  function moveNoButtonAway(pointerClientX = null, pointerClientY = null, showTease = true) {
    if (els.questionBox.classList.contains("hidden") || els.letterStage.classList.contains("hidden")) {
      return;
    }

    const now = Date.now();
    if (showTease && now - lastDodgeAt < 110) return;
    lastDodgeAt = now;

    const arenaRect = els.proposalArena.getBoundingClientRect();
    const yesRect = els.yesBtn.getBoundingClientRect();
    const noRect = els.noBtn.getBoundingClientRect();

    if (arenaRect.width < 120 || arenaRect.height < 80) return;

    const pad = 14;
    const maxX = Math.max(pad, arenaRect.width - noRect.width - pad);
    const maxY = Math.max(pad, arenaRect.height - noRect.height - pad);

    // Local bounding box of Yes button inside arena (with extra padding so No never blocks Yes)
    const yesLocal = {
      left: yesRect.left - arenaRect.left - 18,
      right: yesRect.right - arenaRect.left + 18,
      top: yesRect.top - arenaRect.top - 18,
      bottom: yesRect.bottom - arenaRect.top + 18
    };

    let bestX = maxX;
    let bestY = maxY;
    let bestScore = -Infinity;

    for (let i = 0; i < 28; i += 1) {
      const cx = pad + Math.random() * Math.max(10, maxX - pad);
      const cy = pad + Math.random() * Math.max(10, maxY - pad);

      const overlapsYes =
        cx < yesLocal.right &&
        cx + noRect.width > yesLocal.left &&
        cy < yesLocal.bottom &&
        cy + noRect.height > yesLocal.top;

      if (overlapsYes) continue;

      let score = Math.random() * 40;
      if (pointerClientX !== null && pointerClientY !== null) {
        const px = pointerClientX - arenaRect.left;
        const py = pointerClientY - arenaRect.top;
        const btnCenterX = cx + noRect.width / 2;
        const btnCenterY = cy + noRect.height / 2;
        const dist = Math.hypot(btnCenterX - px, btnCenterY - py);
        score += dist;
      }

      if (score > bestScore) {
        bestScore = score;
        bestX = cx;
        bestY = cy;
      }
    }

    els.noBtn.style.left = `${bestX.toFixed(0)}px`;
    els.noBtn.style.top = `${bestY.toFixed(0)}px`;

    if (showTease) {
      noAttempts += 1;
      els.teaseMessage.textContent = TEASE_LINES[(noAttempts - 1) % TEASE_LINES.length];
      const growYes = Math.min(1.26, 1 + noAttempts * 0.035);
      els.yesBtn.style.transform = `scale(${growYes})`;
    }
  }

  function startNoAutoDrift() {
    stopNoAutoDrift();
    if (REDUCED_MOTION) return;
    noAutoMoveTimer = window.setInterval(() => {
      if (!els.questionBox.classList.contains("hidden") && !els.letterStage.classList.contains("hidden")) {
        moveNoButtonAway(null, null, false);
      }
    }, 1250);
  }

  function stopNoAutoDrift() {
    if (noAutoMoveTimer) {
      clearInterval(noAutoMoveTimer);
      noAutoMoveTimer = null;
    }
  }

  /* =========================================================
     STAGE TRANSITIONS (ENVELOPE <-> LETTER)
     ========================================================= */
  let isOpeningEnvelope = false;

  function openEnvelope() {
    if (isOpeningEnvelope) return;
    isOpeningEnvelope = true;

    musicBox.playSfx("open");
    els.envelopeWrapper.classList.add("is-opening");
    els.envelopeBox.classList.add("is-opening");
    burstFromElement(document.getElementById("waxSeal"), 34);

    window.setTimeout(() => {
      els.envelopeStage.classList.add("stage-exit");
      window.setTimeout(() => {
        els.envelopeStage.classList.add("hidden");
        els.letterStage.classList.remove("hidden");
        els.letterStage.setAttribute("aria-hidden", "false");
        window.scrollTo(0, 0);

        requestAnimationFrame(() => {
          els.letterStage.classList.add("stage-visible");
          miniGame.resizeCanvas();
          placeNoButtonInitial();
          startNoAutoDrift();
          startLetterTyping();
        });
      }, 480);
    }, 1050);
  }

  function replayEnvelope() {
    stopTyping();
    stopNoAutoDrift();
    isOpeningEnvelope = false;
    els.letterStage.classList.remove("stage-visible");
    els.letterStage.classList.add("hidden");
    els.letterStage.setAttribute("aria-hidden", "true");

    els.envelopeWrapper.classList.remove("is-opening");
    els.envelopeBox.classList.remove("is-opening");
    els.envelopeStage.classList.remove("hidden", "stage-exit");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* =========================================================
     INTERACTIONS & EVENT LISTENERS
     ========================================================= */
  els.envelopeBox.addEventListener("click", openEnvelope);
  els.replayEnvelopeBtn.addEventListener("click", replayEnvelope);
  els.skipTypingBtn.addEventListener("click", renderFullLetterInstant);

  els.musicToggle.addEventListener("click", () => {
    const playing = musicBox.toggle();
    els.musicToggle.classList.toggle("is-playing", playing);
    els.musicToggle.setAttribute("aria-pressed", String(playing));
    els.musicLabel.textContent = playing ? "Music On" : "Music Off";
  });

  // Mini-game start button
  els.gameStartBtn.addEventListener("click", () => {
    musicBox.playSfx("pop");
    miniGame.start();
  });

  // Lightbox close
  function closeLightbox() {
    els.photoLightbox.classList.add("hidden");
  }
  els.closeLightboxBtn.addEventListener("click", closeLightbox);
  els.photoLightbox.addEventListener("click", (e) => {
    if (e.target === els.photoLightbox) closeLightbox();
  });

  // Jar of Reasons
  function pullNextReason() {
    currentReasonIndex += 1;
    renderJarReason(true);
    musicBox.playSfx("pop");

    els.jarButton.classList.remove("is-shaking");
    void els.jarButton.offsetWidth;
    els.jarButton.classList.add("is-shaking");
    burstFromElement(els.jarButton, 20);
  }

  els.jarButton.addEventListener("click", pullNextReason);
  els.nextReasonBtn.addEventListener("click", pullNextReason);

  // Runaway No button guards — impossible to click on desktop or touch!
  els.proposalArena.addEventListener("pointermove", (e) => {
    const rect = els.noBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
    if (dist < 95) {
      moveNoButtonAway(e.clientX, e.clientY, true);
    }
  });

  ["pointerenter", "mouseenter"].forEach((evt) => {
    els.noBtn.addEventListener(evt, (e) => {
      moveNoButtonAway(e.clientX, e.clientY, true);
    });
  });

  ["pointerdown", "touchstart", "click"].forEach((evt) => {
    els.noBtn.addEventListener(evt, (e) => {
      e.preventDefault();
      e.stopPropagation();
      const pt = e.touches && e.touches[0] ? e.touches[0] : e;
      moveNoButtonAway(pt.clientX || null, pt.clientY || null, true);
    });
  });

  window.addEventListener("resize", () => {
    if (!els.letterStage.classList.contains("hidden") && !els.questionBox.classList.contains("hidden")) {
      placeNoButtonInitial();
    }
  });

  function launchCelebrationFireworks() {
    musicBox.playSfx("celebrate");
    const points = [
      [window.innerWidth * 0.2, window.innerHeight * 0.35],
      [window.innerWidth * 0.5, window.innerHeight * 0.25],
      [window.innerWidth * 0.8, window.innerHeight * 0.35]
    ];
    points.forEach(([x, y], i) => {
      window.setTimeout(() => particleCanvas.burst(x, y, 34), i * 170);
    });
  }

  els.yesBtn.addEventListener("click", () => {
    stopNoAutoDrift();
    els.questionBox.classList.add("hidden");
    els.celebrationBox.classList.remove("hidden");
    els.celebrationBox.setAttribute("aria-hidden", "false");
    launchCelebrationFireworks();
  });

  els.moreHeartsBtn.addEventListener("click", () => {
    burstFromElement(els.moreHeartsBtn, 36);
    launchCelebrationFireworks();
  });

  // Subtle sparkle on tapping empty background
  document.addEventListener("click", (e) => {
    if (e.target.closest("button, input, textarea, canvas, .modal-card, .lightbox-card")) return;
    particleCanvas.burst(e.clientX, e.clientY, 10);
  });

  /* =========================================================
     CUSTOMIZE MODAL & SHAREABLE GIFT LINK
     ========================================================= */
  function openModal() {
    els.inputHerName.value = activeConfig.herName;
    els.inputYourName.value = activeConfig.yourName;
    els.inputMetDate.value = activeConfig.metDate || "14 October";
    els.inputBadgeText.value = activeConfig.badgeText;
    els.inputGreeting.value = activeConfig.letterGreeting;
    els.inputClosing.value = activeConfig.letterClosing;
    els.inputParagraphs.value = (activeConfig.letterParagraphs || []).join("\n\n");
    els.inputReasons.value = (activeConfig.jarReasons || []).join("\n");
    els.inputFinaleQuestion.value = activeConfig.finaleQuestion;
    els.inputFinaleSubtext.value = activeConfig.finaleSubtext || "";
    els.modalStatusMsg.textContent = "";

    els.customizeModal.classList.remove("hidden");
  }

  function closeModal() {
    els.customizeModal.classList.add("hidden");
  }

  function readFormIntoConfig() {
    const paragraphs = els.inputParagraphs.value
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    const reasons = els.inputReasons.value
      .split(/\n/)
      .map((r) => r.trim())
      .filter(Boolean);

    return mergeConfig(activeConfig, {
      herName: els.inputHerName.value,
      yourName: els.inputYourName.value,
      metDate: els.inputMetDate.value,
      badgeText: els.inputBadgeText.value,
      letterGreeting: els.inputGreeting.value,
      letterClosing: els.inputClosing.value,
      letterParagraphs: paragraphs.length ? paragraphs : DEFAULT_CONFIG.letterParagraphs,
      jarReasons: reasons.length ? reasons : DEFAULT_CONFIG.jarReasons,
      finaleQuestion: els.inputFinaleQuestion.value,
      finaleSubtext: els.inputFinaleSubtext.value
    });
  }

  els.customizeBtn.addEventListener("click", openModal);
  els.closeModalBtn.addEventListener("click", closeModal);
  els.customizeModal.addEventListener("click", (e) => {
    if (e.target === els.customizeModal) closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!els.photoLightbox.classList.contains("hidden")) closeLightbox();
      if (!els.customizeModal.classList.contains("hidden")) closeModal();
    }
  });

  els.customizeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    activeConfig = readFormIntoConfig();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeConfig));
    } catch (err) {
      // Ignore storage quota errors
    }
    applyConfigToDOM(activeConfig);
    if (!els.letterStage.classList.contains("hidden")) {
      renderFullLetterInstant();
    }
    closeModal();
    burstFromElement(els.customizeBtn, 16);
  });

  els.resetDefaultBtn.addEventListener("click", () => {
    activeConfig = deepClone(DEFAULT_CONFIG);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // Ignore
    }
    applyConfigToDOM(activeConfig);
    if (!els.letterStage.classList.contains("hidden")) {
      renderFullLetterInstant();
    }
    openModal();
    els.modalStatusMsg.textContent = "Restored Aman ♥ Sweetie template!";
  });

  async function copyTextSafe(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (err) {
        // Fallback below
      }
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (err) {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  els.copyGiftLinkBtn.addEventListener("click", async () => {
    activeConfig = readFormIntoConfig();
    applyConfigToDOM(activeConfig);

    const payload = encodeUnicodeBase64(JSON.stringify(activeConfig));
    const baseUrl = window.location.href.split("#")[0];
    const giftUrl = `${baseUrl}#gift=${payload}`;

    const copied = await copyTextSafe(giftUrl);
    if (window.location.protocol === "file:") {
      els.modalStatusMsg.textContent = copied
        ? "Gift link copied! Note: To share online with Sweetie, host this folder (or zip & send the entire LATTER DAY folder with the photos)."
        : "Saved! Zip & send the LATTER DAY folder (including the photos folder) to Sweetie.";
    } else {
      els.modalStatusMsg.textContent = copied
        ? "Shareable Gift Link copied! Send it to Sweetie for a pure surprise 💖"
        : "Could not auto-copy — please save & share from the browser address bar.";
    }
  });

  /* =========================================================
     INIT
     ========================================================= */
  applyConfigToDOM(activeConfig);
})();
