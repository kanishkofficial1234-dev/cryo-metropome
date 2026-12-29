(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Canvas & Rendering Context
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const mainMenu = document.getElementById("mainMenu");
  const pauseMenu = document.getElementById("pauseMenu");
  const hud = document.getElementById("hud");
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const menuBtn = document.getElementById("menuBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const returnMenuBtn = document.getElementById("returnMenuBtn");
  const scoreVal = document.getElementById("scoreVal");
  const tempVal = document.getElementById("tempVal");
  const bpmVal = document.getElementById("bpmVal");
  const pauseTemp = document.getElementById("pauseTemp");

  // ---------------------------------------------------------------------------
  // Game State Variables
  // ---------------------------------------------------------------------------
  const GAME_STATES = {
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
  };

  const state = {
    mode: GAME_STATES.MENU,
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    time: 0,
    lastFrameTime: 0,
    score: 0,
    vaultTemp: -196,
    bpm: 96,
    beatPhase: 0, // 0..1 within current beat
    pulseFlash: 0,
    snowflakes: [],
    mistPlumes: [],
    icicles: [],
    podBubbles: [],
    ripples: [],
  };

  // Layout ratios derived from viewport dimensions
  function getFloorY() {
    return state.height * 0.78;
  }

  // ---------------------------------------------------------------------------
  // Procedural Environment Setup
  // ---------------------------------------------------------------------------
  function initEnvironment() {
    state.snowflakes = Array.from({ length: 65 }, () => ({
      x: Math.random() * state.width,
      y: Math.random() * state.height,
      r: 0.8 + Math.random() * 2.4,
      speedY: 14 + Math.random() * 28,
      driftX: -10 + Math.random() * 20,
      alpha: 0.2 + Math.random() * 0.55,
      twinkle: Math.random() * Math.PI * 2,
    }));

    state.mistPlumes = Array.from({ length: 10 }, (_, i) => ({
      x: (i / 10) * state.width + (Math.random() - 0.5) * 80,
      y: getFloorY() - 10 + Math.random() * 40,
      rx: 120 + Math.random() * 140,
      ry: 28 + Math.random() * 32,
      speed: 8 + Math.random() * 14,
      alpha: 0.06 + Math.random() * 0.07,
    }));

    const icicleCount = Math.max(12, Math.floor(state.width / 55));
    state.icicles = Array.from({ length: icicleCount }, (_, i) => ({
      x: (i / icicleCount) * state.width + Math.random() * 28,
      width: 6 + Math.random() * 12,
      length: 18 + Math.random() * 52,
    }));

    state.podBubbles = Array.from({ length: 24 }, (_, i) => ({
      podIndex: i % 4,
      relX: 0.2 + Math.random() * 0.6,
      relY: Math.random(),
      r: 1.5 + Math.random() * 3,
      speed: 0.1 + Math.random() * 0.18,
    }));
  }

  function resizeCanvas() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(state.width * state.dpr);
    canvas.height = Math.floor(state.height * state.dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);
    initEnvironment();
  }

  // ---------------------------------------------------------------------------
  // State Transitions & Controls
  // ---------------------------------------------------------------------------
  function setMode(newMode) {
    state.mode = newMode;

    mainMenu.classList.toggle("hidden", newMode !== GAME_STATES.MENU);
    pauseMenu.classList.toggle("hidden", newMode !== GAME_STATES.PAUSED);
    hud.classList.toggle("hidden", newMode === GAME_STATES.MENU);

    if (newMode === GAME_STATES.PAUSED) {
      pauseTemp.textContent = `${state.vaultTemp.toFixed(0)}°C`;
    }
  }

  function startGame() {
    state.score = 0;
    state.vaultTemp = -196;
    state.bpm = 96;
    state.beatPhase = 0;
    state.pulseFlash = 0;
    state.ripples = [];
    updateHUD();
    setMode(GAME_STATES.PLAYING);
  }

  function triggerPulse() {
    if (state.mode !== GAME_STATES.PLAYING) return;
    state.pulseFlash = 1;
    state.score += 10;
    state.ripples.push({
      radius: 36,
      maxRadius: Math.min(state.width, state.height) * 0.36,
      alpha: 0.85,
    });
    updateHUD();
  }

  function updateHUD() {
    scoreVal.textContent = String(state.score);
    tempVal.textContent = `${state.vaultTemp.toFixed(0)}°C`;
    bpmVal.textContent = String(state.bpm);
  }

  // Event listeners
  window.addEventListener("resize", resizeCanvas);
  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", () => setMode(GAME_STATES.PAUSED));
  resumeBtn.addEventListener("click", () => setMode(GAME_STATES.PLAYING));
  restartBtn.addEventListener("click", startGame);
  menuBtn.addEventListener("click", () => setMode(GAME_STATES.MENU));
  returnMenuBtn.addEventListener("click", () => setMode(GAME_STATES.MENU));

  canvas.addEventListener("pointerdown", () => {
    if (state.mode === GAME_STATES.PLAYING) {
      triggerPulse();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.code === "Escape") {
      if (state.mode === GAME_STATES.PLAYING) {
        setMode(GAME_STATES.PAUSED);
      } else if (state.mode === GAME_STATES.PAUSED) {
        setMode(GAME_STATES.PLAYING);
      }
    } else if (event.code === "Space" && state.mode === GAME_STATES.PLAYING) {
      event.preventDefault();
      triggerPulse();
    }
  });

  // ---------------------------------------------------------------------------
  // Update Step
  // ---------------------------------------------------------------------------
  function update(dt) {
    // Keep the vault background alive even on the main menu
    if (state.mode !== GAME_STATES.PAUSED) {
      state.time += dt;

      const beatsPerSecond = state.bpm / 60;
      state.beatPhase = (state.beatPhase + dt * beatsPerSecond) % 1;

      // Ambient snowflakes
      for (const flake of state.snowflakes) {
        flake.y += flake.speedY * dt;
        flake.x += (flake.driftX + Math.sin(state.time * 0.9 + flake.twinkle) * 8) * dt;

        if (flake.y > state.height + 6) {
          flake.y = -6;
          flake.x = Math.random() * state.width;
        }
        if (flake.x < -10) flake.x = state.width + 10;
        if (flake.x > state.width + 10) flake.x = -10;
      }

      // Drifting cryo mist along the floor
      for (const plume of state.mistPlumes) {
        plume.x += plume.speed * dt;
        if (plume.x - plume.rx > state.width) {
          plume.x = -plume.rx;
        }
      }

      // Rising bubbles inside cryo pods
      for (const bubble of state.podBubbles) {
        bubble.relY -= bubble.speed * dt;
        if (bubble.relY < 0.05) {
          bubble.relY = 0.95;
          bubble.relX = 0.2 + Math.random() * 0.6;
        }
      }
    }

    if (state.mode === GAME_STATES.PLAYING) {
      state.pulseFlash = Math.max(0, state.pulseFlash - dt * 2.8);

      for (let i = state.ripples.length - 1; i >= 0; i--) {
        const r = state.ripples[i];
        r.radius += dt * 260;
        r.alpha -= dt * 1.1;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          state.ripples.splice(i, 1);
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Rendering: Frozen Cryogenic Vault Background
  // ---------------------------------------------------------------------------
  function drawBackgroundGradient(w, h) {
    const grad = ctx.createRadialGradient(
      w * 0.5,
      h * 0.38,
      Math.min(w, h) * 0.08,
      w * 0.5,
      h * 0.5,
      Math.max(w, h) * 0.85
    );
    grad.addColorStop(0, "#103a52");
    grad.addColorStop(0.45, "#082032");
    grad.addColorStop(1, "#020b14");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function drawVaultArchitecture(w, h, floorY) {
    // Recessed wall panels
    const panelCount = 6;
    const panelW = w / panelCount;
    ctx.strokeStyle = "rgba(125, 211, 252, 0.1)";
    ctx.lineWidth = 2;

    for (let i = 0; i <= panelCount; i++) {
      const x = i * panelW;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }

    // Horizontal steel beam & pipes near ceiling
    ctx.fillStyle = "#061724";
    ctx.fillRect(0, 0, w, h * 0.08);
    ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
    ctx.fillRect(0, h * 0.08 - 2, w, 2);

    // Side structural ribs
    const ribWidth = Math.max(26, w * 0.035);
    ctx.fillStyle = "#04121d";
    ctx.fillRect(0, 0, ribWidth, floorY);
    ctx.fillRect(w - ribWidth, 0, ribWidth, floorY);

    ctx.strokeStyle = "rgba(103, 232, 249, 0.18)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(ribWidth, 0);
    ctx.lineTo(ribWidth, floorY);
    ctx.moveTo(w - ribWidth, 0);
    ctx.lineTo(w - ribWidth, floorY);
    ctx.stroke();

    // Subtle overhead warning/status beacons
    const beaconPositions = [0.22, 0.5, 0.78];
    const pulse = 0.55 + Math.sin(state.time * 2.4) * 0.35;
    for (const ratio of beaconPositions) {
      const bx = w * ratio;
      const by = h * 0.065;
      const glow = ctx.createRadialGradient(bx, by, 2, bx, by, 44);
      glow.addColorStop(0, `rgba(103, 232, 249, ${0.42 * pulse})`);
      glow.addColorStop(1, "rgba(103, 232, 249, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(bx, by, 44, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#a5f3fc";
      ctx.fillRect(bx - 16, by - 3, 32, 6);
    }
  }

  function drawCryoPods(w, h, floorY) {
    const podPositions = [0.16, 0.34, 0.66, 0.84];
    const podW = Math.min(92, w * 0.095);
    const podH = Math.min(260, floorY * 0.62);
    const podTop = floorY - podH;

    podPositions.forEach((ratio, idx) => {
      const x = w * ratio - podW / 2;

      // Pod ambient glow on back wall
      const glow = ctx.createRadialGradient(
        x + podW / 2,
        podTop + podH * 0.5,
        8,
        x + podW / 2,
        podTop + podH * 0.5,
        podW * 1.45
      );
      glow.addColorStop(0, "rgba(56, 189, 248, 0.22)");
      glow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - podW, podTop - 40, podW * 3, podH + 80);

      // Outer metallic frame
      ctx.fillStyle = "#0a2233";
      ctx.strokeStyle = "rgba(125, 211, 252, 0.32)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, podTop, podW, podH, 14);
      ctx.fill();
      ctx.stroke();

      // Inner frozen chamber glass
      const innerPad = 10;
      const gx = x + innerPad;
      const gy = podTop + 26;
      const gw = podW - innerPad * 2;
      const gh = podH - 52;

      const tubeGrad = ctx.createLinearGradient(gx, gy, gx + gw, gy + gh);
      tubeGrad.addColorStop(0, "rgba(12, 74, 110, 0.72)");
      tubeGrad.addColorStop(0.5, "rgba(56, 189, 248, 0.28)");
      tubeGrad.addColorStop(1, "rgba(8, 47, 73, 0.8)");
      ctx.fillStyle = tubeGrad;
      ctx.beginPath();
      ctx.roundRect(gx, gy, gw, gh, 8);
      ctx.fill();

      // Rising cryo bubbles
      ctx.fillStyle = "rgba(224, 242, 254, 0.45)";
      for (const b of state.podBubbles) {
        if (b.podIndex !== idx) continue;
        ctx.beginPath();
        ctx.arc(gx + b.relX * gw, gy + b.relY * gh, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Frosted specular streak
      ctx.fillStyle = "rgba(255, 255, 255, 0.12)";
      ctx.fillRect(gx + 6, gy + 6, Math.max(4, gw * 0.14), gh - 12);

      // Top & bottom caps
      ctx.fillStyle = "#12344d";
      ctx.fillRect(x + 4, podTop + 4, podW - 8, 16);
      ctx.fillRect(x + 4, floorY - 20, podW - 8, 16);
    });
  }

  function drawIcicles(h) {
    const baseY = h * 0.08;
    for (const ic of state.icicles) {
      const grad = ctx.createLinearGradient(ic.x, baseY, ic.x, baseY + ic.length);
      grad.addColorStop(0, "rgba(186, 230, 253, 0.78)");
      grad.addColorStop(1, "rgba(125, 211, 252, 0.18)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(ic.x - ic.width / 2, baseY);
      ctx.lineTo(ic.x + ic.width / 2, baseY);
      ctx.lineTo(ic.x, baseY + ic.length);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawIceFloor(w, h, floorY) {
    const floorGrad = ctx.createLinearGradient(0, floorY, 0, h);
    floorGrad.addColorStop(0, "#0e354d");
    floorGrad.addColorStop(0.28, "#072133");
    floorGrad.addColorStop(1, "#030d16");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, floorY, w, h - floorY);

    // Horizon frosted edge
    ctx.strokeStyle = "rgba(165, 243, 252, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(w, floorY);
    ctx.stroke();

    // Perspective ice grid lines
    const vanishX = w * 0.5;
    ctx.strokeStyle = "rgba(125, 211, 252, 0.12)";
    ctx.lineWidth = 1;
    for (let i = -8; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(vanishX + i * (w * 0.06), floorY);
      ctx.lineTo(vanishX + i * (w * 0.18), h);
      ctx.stroke();
    }
  }

  function drawMistAndSnow() {
    // Rising floor mist
    for (const plume of state.mistPlumes) {
      const grad = ctx.createRadialGradient(
        plume.x,
        plume.y,
        4,
        plume.x,
        plume.y,
        plume.rx
      );
      grad.addColorStop(0, `rgba(186, 230, 253, ${plume.alpha})`);
      grad.addColorStop(1, "rgba(186, 230, 253, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(plume.x, plume.y, plume.rx, plume.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Falling ice crystals / snow
    for (const flake of state.snowflakes) {
      ctx.fillStyle = `rgba(224, 242, 254, ${flake.alpha})`;
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawCryoCore(w, h) {
    const cx = w * 0.5;
    const cy = h * 0.45;
    const beatScale = 1 + Math.pow(1 - state.beatPhase, 3) * 0.14;
    const baseRadius = Math.min(w, h) * 0.11 * beatScale;

    // Expanding pulse ripples (playing mode)
    for (const r of state.ripples) {
      ctx.strokeStyle = `rgba(103, 232, 249, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Outer halo
    const halo = ctx.createRadialGradient(cx, cy, baseRadius * 0.3, cx, cy, baseRadius * 2.1);
    halo.addColorStop(0, `rgba(103, 232, 249, ${0.28 + state.pulseFlash * 0.25})`);
    halo.addColorStop(1, "rgba(103, 232, 249, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    // Metronome outer ring
    ctx.strokeStyle = `rgba(165, 243, 252, ${0.55 + state.pulseFlash * 0.4})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius, 0, Math.PI * 2);
    ctx.stroke();

    // Sweeping metronome pendulum arc
    const angle = Math.sin(state.time * (state.bpm / 60) * Math.PI) * 0.95 - Math.PI / 2;
    const px = cx + Math.cos(angle) * baseRadius;
    const py = cy + Math.sin(angle) * baseRadius;

    ctx.strokeStyle = "rgba(224, 242, 254, 0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(px, py);
    ctx.stroke();

    ctx.fillStyle = "#e0f2fe";
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI * 2);
    ctx.fill();

    // Center crystal diamond
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    const size = Math.min(w, h) * 0.022;
    ctx.fillStyle = state.pulseFlash > 0.1 ? "#ffffff" : "#67e8f9";
    ctx.fillRect(-size, -size, size * 2, size * 2);
    ctx.restore();
  }

  function render() {
    const { width: w, height: h } = state;
    const floorY = getFloorY();

    drawBackgroundGradient(w, h);
    drawVaultArchitecture(w, h, floorY);
    drawCryoPods(w, h, floorY);
    drawIceFloor(w, h, floorY);
    drawIcicles(h);

    if (state.mode !== GAME_STATES.MENU) {
      drawCryoCore(w, h);
    }

    drawMistAndSnow();
  }

  // ---------------------------------------------------------------------------
  // Main Game Loop
  // ---------------------------------------------------------------------------
  function gameLoop(timestamp) {
    if (!state.lastFrameTime) {
      state.lastFrameTime = timestamp;
    }
    const rawDt = (timestamp - state.lastFrameTime) / 1000;
    const dt = Math.min(rawDt, 0.05); // Clamp to prevent huge jumps after tab switch
    state.lastFrameTime = timestamp;

    update(dt);
    render();

    window.requestAnimationFrame(gameLoop);
  }

  // ---------------------------------------------------------------------------
  // Initialize
  // ---------------------------------------------------------------------------
  resizeCanvas();
  setMode(GAME_STATES.MENU);
  window.requestAnimationFrame(gameLoop);
})();
