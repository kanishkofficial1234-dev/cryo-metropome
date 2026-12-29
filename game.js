(() => {
  "use strict";

  // ---------------------------------------------------------------------------
  // Lightweight Web Audio API Sound Effects (zero external dependencies)
  // ---------------------------------------------------------------------------
  let audioCtx = null;
  function playSound(type) {
    try {
      if (!audioCtx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        audioCtx = new AudioCtx();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === "jump") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(240, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 0.11);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.start(now);
        osc.stop(now + 0.12);
      } else if (type === "pulse") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(320, now + 0.14);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
      } else if (type === "valve" || type === "sync") {
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.setValueAtTime(660, now + 0.08);
        osc.frequency.setValueAtTime(880, now + 0.16);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
      } else if (type === "emp") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 0.25);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        osc.start(now);
        osc.stop(now + 0.26);
      } else if (type === "hit") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(90, now + 0.1);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
        osc.start(now);
        osc.stop(now + 0.11);
      } else if (type === "fail") {
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(65, now + 0.38);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
      } else if (type === "win") {
        osc.type = "triangle";
        osc.frequency.setValueAtTime(523.25, now);
        osc.frequency.setValueAtTime(659.25, now + 0.12);
        osc.frequency.setValueAtTime(783.99, now + 0.24);
        osc.frequency.setValueAtTime(1046.5, now + 0.36);
        gain.gain.setValueAtTime(0.1, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
        osc.start(now);
        osc.stop(now + 0.55);
      }
    } catch (_) {
      // Ignore audio errors if blocked by browser policy
    }
  }

  // ---------------------------------------------------------------------------
  // Canvas & Rendering Context
  // ---------------------------------------------------------------------------
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  // UI Elements
  const mainMenu = document.getElementById("mainMenu");
  const pauseMenu = document.getElementById("pauseMenu");
  const levelCompleteMenu = document.getElementById("levelCompleteMenu");
  const gameOverMenu = document.getElementById("gameOverMenu");
  const gameOverStats = document.getElementById("gameOverStats");
  const retryFailBtn = document.getElementById("retryFailBtn");
  const failMenuBtn = document.getElementById("failMenuBtn");
  const hud = document.getElementById("hud");
  const objectiveBanner = document.getElementById("objectiveBanner");
  const objectiveTag = document.getElementById("objectiveTag");
  const objectiveText = document.getElementById("objectiveText");
  const startBtn = document.getElementById("startBtn");
  const pauseBtn = document.getElementById("pauseBtn");
  const menuBtn = document.getElementById("menuBtn");
  const resumeBtn = document.getElementById("resumeBtn");
  const restartBtn = document.getElementById("restartBtn");
  const returnMenuBtn = document.getElementById("returnMenuBtn");
  const nextLevelBtn = document.getElementById("nextLevelBtn");
  const replayLevelBtn = document.getElementById("replayLevelBtn");
  const completeMenuBtn = document.getElementById("completeMenuBtn");
  const completeTitle = document.getElementById("completeTitle");
  const completeStats = document.getElementById("completeStats");
  const levelVal = document.getElementById("levelVal");
  const valvesVal = document.getElementById("valvesVal");
  const scoreVal = document.getElementById("scoreVal");
  const tempVal = document.getElementById("tempVal");
  const bpmVal = document.getElementById("bpmVal");
  const p1StatusVal = document.getElementById("p1StatusVal");
  const p2StatusVal = document.getElementById("p2StatusVal");
  const pauseTemp = document.getElementById("pauseTemp");

  // ---------------------------------------------------------------------------
  // Game State Variables
  // ---------------------------------------------------------------------------
  const GAME_STATES = {
    MENU: "menu",
    PLAYING: "playing",
    PAUSED: "paused",
    COMPLETE: "complete",
    GAMEOVER: "gameover",
  };

  const state = {
    mode: GAME_STATES.MENU,
    level: 1,
    unlockedLevel: 1,
    requiredValves: 1,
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
    // Track boundaries (updated on resize)
    track: {
      left: 120,
      right: 680,
      y: 90,
    },
    // Player character on the floor / platforms
    player: {
      x: 400,
      y: 500,
      vx: 0,
      vy: 0,
      radius: 22,
      height: 54,
      speed: 320,
      jumpVelocity: -490,
      gravity: 1180,
      grounded: true,
      onPlatformId: null,
      facing: 1,
      hitCooldown: 0,
      hitFlash: 0,
      bobPhase: 0,
    },
    // Moving platforms controlled by the metronome mechanism
    platforms: [],
    platformSyncPhase: 0,
    platformSyncActive: false,
    // Independent lane phases & activation status
    lane1Phase: 0,
    lane1Active: false,
    lane1Synced: false,
    lane2Phase: 0,
    lane2Active: false,
    lane2Synced: false,
    // Pendulum assembly on the overhead rail
    pendulum: {
      pivotX: 400,
      pivotY: 90,
      pivotVx: 0,
      length: 230,
      angle: 0.45,
      angularVel: 0,
      maxAngle: 1.25,
      gravity: 920,
      damping: 0.996,
      bobRadius: 24,
      bobX: 400,
      bobY: 320,
      dragging: false,
      draggingPivot: false,
      hoveringBob: false,
      hoveringPivot: false,
      lastDragAngle: 0,
      hitFlash: 0,
    },
    // Second independently controlled pendulum (right vault rail)
    pendulum2: {
      pivotX: 600,
      pivotY: 90,
      pivotVx: 0,
      length: 190,
      angle: -0.4,
      angularVel: 0,
      maxAngle: 1.15,
      gravity: 920,
      damping: 0.996,
      bobRadius: 21,
      bobX: 600,
      bobY: 280,
      dragging: false,
      draggingPivot: false,
      hoveringBob: false,
      hoveringPivot: false,
      lastDragAngle: 0,
      hitFlash: 0,
      trackLeft: 420,
      trackRight: 700,
      targetNotch: 1,
      notches: 3,
      targetX: 560,
      targetAngle: -0.22,
      pivotAligned: false,
      angleAligned: false,
      aligned: false,
    },
    keys: {},
    sparks: [],
    floatingTexts: [],
    shakeTime: 0,
    shakeMagnitude: 0,
    // Smooth level transition fade
    transitionAlpha: 0,
    transitionTargetLevel: null,
    transitionPhase: "idle", // "idle" | "out" | "in"
    // Ambient lightning arc state (Level 2)
    lightningTimer: 2.5,
    lightningFlash: 0,
    lightningX: 0.5,
    // Brittle frost crack zones on the ice floor (visual hazard distinction)
    frostCracks: [],
    // Periodic EMP pulse system (configurable timer, non-blocking)
    emp: {
      interval: 10.0, // seconds between full EMP cycles
      warnDuration: 2.0, // seconds of warning before discharge
      activeDuration: 1.1, // seconds of active electrical discharge
      lockDuration: 3.5, // seconds most recently used switch stays locked
      timer: 0,
      state: "idle", // "idle" | "warning" | "active"
      flash: 0,
      arcs: [],
    },
    lastUsedSwitch: 1, // 1 = Pendulum 1, 2 = Pendulum 2
    lockedSwitch: null, // null | 1 | 2
    lockTimer: 0,
    // Frost-Valve & Metronome Alignment System
    frostValve: {
      notches: 5,
      targetNotch: 2, // 0..4
      targetX: 400,
      targetAngle: 0, // radians
      angleTolerance: 0.24,
      pivotTolerance: 42,
      pivotAligned: false,
      angleAligned: false,
      aligned: false,
      charge: 0, // 0..1
      activationFlash: 0,
      wheelAngle: 0,
      activatedCount: 0,
      cooldown: 0,
    },
    // Exit Door System
    exit: {
      x: 680,
      y: 420,
      width: 56,
      height: 82,
      unlocked: false,
    },
  };

  // Layout ratios derived from viewport dimensions
  function getFloorY() {
    return state.height * 0.78;
  }

  function updateTrackBounds() {
    const ribWidth = Math.max(26, state.width * 0.035);
    state.track.left = ribWidth + 64;
    state.track.right = Math.max(state.track.left + 120, state.width - ribWidth - 64);
    state.track.y = state.height * 0.13;

    const floorY = getFloorY();
    state.player.y = floorY - state.player.height * 0.5 + 4;
    state.player.x = clamp(state.player.x || state.width * 0.5, state.track.left, state.track.right);

    state.pendulum.pivotY = state.track.y;
    state.pendulum.pivotX = clamp(
      state.pendulum.pivotX || state.width * 0.5,
      state.track.left,
      state.track.right
    );
    state.pendulum.length = Math.min(state.height * 0.48, Math.max(150, floorY - state.track.y - 52));
    syncPendulumBob();
    updateFrostValveTargetX();

    // Separate non-overlapping rail bounds for Pendulum 2 (right half of vault)
    const midX = (state.track.left + state.track.right) * 0.5;
    const p2 = state.pendulum2;
    p2.trackLeft = midX + 28;
    p2.trackRight = state.track.right;
    p2.pivotY = state.track.y;
    p2.pivotX = clamp(p2.pivotX || (p2.trackLeft + p2.trackRight) * 0.5, p2.trackLeft, p2.trackRight);
    p2.length = Math.min(state.height * 0.4, Math.max(130, floorY - state.track.y - 84));
    const t2 = p2.notches > 1 ? p2.targetNotch / (p2.notches - 1) : 0.5;
    p2.targetX = p2.trackLeft + t2 * (p2.trackRight - p2.trackLeft);
    syncPendulum2Bob();

    initPlatforms();
    updateExitPosition();
    initFrostCracks();
    // Scale EMP pulse timing per level for a challenging but fair synchronization puzzle
    state.emp.interval =
      levelNum === 1 ? 12.0 : levelNum === 2 ? 9.5 : levelNum === 3 ? 7.8 : levelNum === 4 ? 6.5 : 5.8;
    state.emp.lockDuration =
      levelNum === 1 ? 2.5 : levelNum === 2 ? 3.0 : levelNum === 3 ? 3.4 : levelNum === 4 ? 3.6 : 3.8;
    state.emp.timer = 0;
    state.emp.state = "idle";
    state.emp.flash = 0;
    state.emp.arcs = [];
    state.lastUsedSwitch = 1;
    state.lockedSwitch = null;
    state.lockTimer = 0;
  }

  function initFrostCracks() {
    const span = state.track.right - state.track.left;
    const patterns =
      state.level === 1
        ? [
            { ratio: 0.34, cycleDuration: 6.0, inactiveEnd: 2.8, warnEnd: 4.2, offset: 0.0 },
            { ratio: 0.66, cycleDuration: 7.0, inactiveEnd: 3.4, warnEnd: 4.9, offset: 3.2 },
          ]
        : state.level === 2
          ? [
              { ratio: 0.22, cycleDuration: 5.6, inactiveEnd: 2.4, warnEnd: 3.8, offset: 0.0 },
              { ratio: 0.5, cycleDuration: 6.6, inactiveEnd: 2.8, warnEnd: 4.2, offset: 2.1 },
              { ratio: 0.78, cycleDuration: 5.2, inactiveEnd: 2.2, warnEnd: 3.5, offset: 3.9 },
            ]
        : state.level === 5
          ? [
              { ratio: 0.18, cycleDuration: 4.2, inactiveEnd: 1.5, warnEnd: 2.6, offset: 0.0 },
              { ratio: 0.4, cycleDuration: 4.8, inactiveEnd: 1.8, warnEnd: 2.9, offset: 1.4 },
              { ratio: 0.62, cycleDuration: 4.0, inactiveEnd: 1.4, warnEnd: 2.5, offset: 2.6 },
              { ratio: 0.82, cycleDuration: 4.6, inactiveEnd: 1.7, warnEnd: 2.8, offset: 0.8 },
            ]
          : [
              { ratio: 0.18, cycleDuration: 4.8, inactiveEnd: 2.0, warnEnd: 3.2, offset: 0.0 },
              { ratio: 0.4, cycleDuration: 5.8, inactiveEnd: 2.4, warnEnd: 3.7, offset: 1.8 },
              { ratio: 0.62, cycleDuration: 4.5, inactiveEnd: 1.8, warnEnd: 3.0, offset: 3.1 },
              { ratio: 0.82, cycleDuration: 5.4, inactiveEnd: 2.2, warnEnd: 3.5, offset: 0.9 },
            ];

    state.frostCracks = patterns.map((cfg, idx) => ({
      x: state.track.left + span * cfg.ratio,
      width: Math.min(114, Math.max(70, span * 0.13)),
      seed: idx * 1.7 + 0.4,
      cycleDuration: cfg.cycleDuration,
      inactiveEnd: cfg.inactiveEnd,
      warnEnd: cfg.warnEnd,
      cycleOffset: cfg.offset,
      timer: cfg.offset % cfg.cycleDuration,
      state: "inactive", // "inactive" | "warning" | "active"
      branches: Array.from({ length: 5 }, (_, b) => ({
        angle: -0.9 + (b / 4) * 1.8,
        len: 18 + ((b * 13 + idx * 7) % 24),
        phase: b * 1.1 + idx,
      })),
    }));
  }

  function syncPendulum2Bob() {
    const p2 = state.pendulum2;
    p2.bobX = p2.pivotX + Math.sin(p2.angle) * p2.length;
    p2.bobY = p2.pivotY + Math.cos(p2.angle) * p2.length;
  }

  function updateExitPosition() {
    if (state.level === 2) {
      // Elevated exit perched above the final upper-right ledge
      state.exit.x = state.track.right - 28;
      state.exit.y = getFloorY() - 210 - state.exit.height;
    } else {
      state.exit.x = state.track.right - 22;
      state.exit.y = getFloorY() - state.exit.height;
    }
  }

  function initPlatforms() {
    const floorY = getFloorY();
    const span = state.track.right - state.track.left;
    const platW = Math.min(148, Math.max(96, span * 0.19));
    const platH = 16;

    if (state.level === 5) {
      // Final Cryogenic Chamber: three interconnected platform lanes
      state.platforms = [
        {
          id: "v5-l1-a",
          lane: 1,
          width: platW * 0.9,
          height: platH,
          baseX: state.track.left + span * 0.14,
          baseY: floorY - 72,
          x: state.track.left + span * 0.14,
          y: floorY - 72,
          prevX: state.track.left + span * 0.14,
          prevY: floorY - 72,
          dx: 0,
          dy: 0,
          ampX: Math.min(44, span * 0.06),
          ampY: 0,
          phaseOffset: 0,
        },
        {
          id: "v5-l1-b",
          lane: 1,
          width: platW * 0.88,
          height: platH,
          baseX: state.track.left + span * 0.34,
          baseY: floorY - 126,
          x: state.track.left + span * 0.34,
          y: floorY - 126,
          prevX: state.track.left + span * 0.34,
          prevY: floorY - 126,
          dx: 0,
          dy: 0,
          ampX: 0,
          ampY: 46,
          phaseOffset: Math.PI * 0.4,
        },
        {
          id: "v5-l3-center",
          lane: 3,
          width: platW * 1.15,
          height: platH,
          baseX: state.track.left + span * 0.54,
          baseY: floorY - 164,
          x: state.track.left + span * 0.54,
          y: floorY - 164,
          prevX: state.track.left + span * 0.54,
          prevY: floorY - 164,
          dx: 0,
          dy: 0,
          ampX: Math.min(68, span * 0.09),
          ampY: 20,
          phaseOffset: Math.PI * 0.8,
        },
        {
          id: "v5-l2-bridge",
          lane: 2,
          width: platW * 0.92,
          height: platH,
          baseX: state.track.left + span * 0.74,
          baseY: floorY - 196,
          x: state.track.left + span * 0.74,
          y: floorY - 196,
          prevX: state.track.left + span * 0.74,
          prevY: floorY - 196,
          dx: 0,
          dy: 0,
          ampX: Math.min(48, span * 0.06),
          ampY: 32,
          phaseOffset: Math.PI * 1.2,
        },
        {
          id: "v5-exit-ledge",
          lane: 2,
          width: 112,
          height: platH,
          baseX: state.track.right - 28,
          baseY: floorY - 210,
          x: state.track.right - 28,
          y: floorY - 210,
          prevX: state.track.right - 28,
          prevY: floorY - 210,
          dx: 0,
          dy: 0,
          ampX: 0,
          ampY: 0,
          phaseOffset: 0,
        },
      ];
      return;
    }

    if (state.level === 2) {
      // Second vault: stepped zig-zag ascent to the elevated Exit Gate
      state.platforms = [
        {
          id: "v2-step-1",
          lane: 1,
          width: platW * 0.95,
          height: platH,
          baseX: state.track.left + span * 0.16,
          baseY: floorY - 76,
          x: state.track.left + span * 0.16,
          y: floorY - 76,
          prevX: state.track.left + span * 0.16,
          prevY: floorY - 76,
          dx: 0,
          dy: 0,
          ampX: Math.min(48, span * 0.08),
          ampY: 0,
          phaseOffset: 0,
        },
        {
          id: "v2-lift-2",
          lane: 1,
          width: platW * 0.9,
          height: platH,
          baseX: state.track.left + span * 0.44,
          baseY: floorY - 134,
          x: state.track.left + span * 0.44,
          y: floorY - 134,
          prevX: state.track.left + span * 0.44,
          prevY: floorY - 134,
          dx: 0,
          dy: 0,
          ampX: 0,
          ampY: 54,
          phaseOffset: Math.PI * 0.5,
        },
        {
          id: "v2-bridge-3",
          lane: 2,
          width: platW * 1.05,
          height: platH,
          baseX: state.track.left + span * 0.68,
          baseY: floorY - 178,
          x: state.track.left + span * 0.68,
          y: floorY - 178,
          prevX: state.track.left + span * 0.68,
          prevY: floorY - 178,
          dx: 0,
          dy: 0,
          ampX: Math.min(72, span * 0.1),
          ampY: 18,
          phaseOffset: Math.PI,
        },
        {
          id: "v2-exit-ledge",
          lane: 2,
          width: 112,
          height: platH,
          baseX: state.track.right - 28,
          baseY: floorY - 210,
          x: state.track.right - 28,
          y: floorY - 210,
          prevX: state.track.right - 28,
          prevY: floorY - 210,
          dx: 0,
          dy: 0,
          ampX: 0,
          ampY: 0,
          phaseOffset: 0,
        },
      ];
      return;
    }

    state.platforms = [
      {
        id: "left-lift",
        lane: 1,
        width: platW,
        height: platH,
        baseX: state.track.left + span * 0.22,
        baseY: floorY - 92,
        x: state.track.left + span * 0.22,
        y: floorY - 92,
        prevX: state.track.left + span * 0.22,
        prevY: floorY - 92,
        dx: 0,
        dy: 0,
        ampX: 0,
        ampY: 56,
        phaseOffset: 0,
      },
      {
        id: "center-bridge",
        lane: 1,
        width: platW * 1.15,
        height: platH,
        baseX: state.track.left + span * 0.5,
        baseY: floorY - 148,
        x: state.track.left + span * 0.5,
        y: floorY - 148,
        prevX: state.track.left + span * 0.5,
        prevY: floorY - 148,
        dx: 0,
        dy: 0,
        ampX: Math.min(110, span * 0.16),
        ampY: 0,
        phaseOffset: Math.PI * 0.5,
      },
      {
        id: "right-lift",
        lane: 2,
        width: platW,
        height: platH,
        baseX: state.track.left + span * 0.78,
        baseY: floorY - 92,
        x: state.track.left + span * 0.78,
        y: floorY - 92,
        prevX: state.track.left + span * 0.78,
        prevY: floorY - 92,
        dx: 0,
        dy: 0,
        ampX: 0,
        ampY: 56,
        phaseOffset: Math.PI,
      },
    ];
  }

  function getNotchX(notchIndex) {
    const fv = state.frostValve;
    const t = fv.notches > 1 ? notchIndex / (fv.notches - 1) : 0.5;
    return state.track.left + t * (state.track.right - state.track.left);
  }

  function updateFrostValveTargetX() {
    state.frostValve.targetX = getNotchX(state.frostValve.targetNotch);
  }

  function nextFrostValveTarget() {
    const fv = state.frostValve;
    let nextNotch = Math.floor(Math.random() * fv.notches);
    if (nextNotch === fv.targetNotch) {
      nextNotch = (nextNotch + 1) % fv.notches;
    }
    fv.targetNotch = nextNotch;
    updateFrostValveTargetX();
    // Pick a gentle reachable target angle between -0.55 and +0.55 rad
    const angleChoices = [-0.45, -0.22, 0, 0.22, 0.45];
    fv.targetAngle = angleChoices[Math.floor(Math.random() * angleChoices.length)];
    fv.charge = 0;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function syncPendulumBob() {
    const p = state.pendulum;
    p.bobX = p.pivotX + Math.sin(p.angle) * p.length;
    p.bobY = p.pivotY + Math.cos(p.angle) * p.length;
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
    updateTrackBounds();
  }

  // ---------------------------------------------------------------------------
  // State Transitions & Controls
  // ---------------------------------------------------------------------------
  function setMode(newMode) {
    state.mode = newMode;

    mainMenu.classList.toggle("hidden", newMode !== GAME_STATES.MENU);
    pauseMenu.classList.toggle("hidden", newMode !== GAME_STATES.PAUSED);
    levelCompleteMenu.classList.toggle("hidden", newMode !== GAME_STATES.COMPLETE);
    gameOverMenu.classList.toggle("hidden", newMode !== GAME_STATES.GAMEOVER);
    hud.classList.toggle("hidden", newMode === GAME_STATES.MENU);
    objectiveBanner.classList.toggle("hidden", newMode !== GAME_STATES.PLAYING);

    if (newMode === GAME_STATES.GAMEOVER) {
      gameOverStats.textContent = `Level ${state.level} · Score: ${state.score} · Active frost fracture breach!`;
    }

    if (newMode === GAME_STATES.PAUSED) {
      pauseTemp.textContent = `${state.vaultTemp.toFixed(0)}°C`;
    }
    if (newMode === GAME_STATES.COMPLETE) {
      if (state.level === 1 && state.unlockedLevel < 2) state.unlockedLevel = 2;
      if (state.level === 2 && state.unlockedLevel < 3) state.unlockedLevel = 3;
      if (state.level === 3 && state.unlockedLevel < 4) state.unlockedLevel = 4;
      if (state.level === 4 && state.unlockedLevel < 5) state.unlockedLevel = 5;

      const isFinalVictory = state.level === 5;
      completeTitle.textContent = isFinalVictory
        ? "VICTORY! ALL 5 LEVELS COMPLETE"
        : `LEVEL ${state.level} COMPLETE`;
      const p1Status = state.lane1Synced ? "SYNCED ✓" : "PENDING";
      const p2Status = state.lane2Synced ? "SYNCED ✓" : "PENDING";
      completeStats.textContent = isFinalVictory
        ? `Cryogenic core stabilized across all 5 vaults! · P1: ${p1Status} · P2: ${p2Status} · Final Score: ${state.score}`
        : `P1: ${p1Status} · P2: ${p2Status} · Valves: ${state.frostValve.activatedCount}/${state.requiredValves} · Score: ${state.score}`;

      if (state.level < 5) {
        nextLevelBtn.textContent = `CONTINUE TO LEVEL ${state.level + 1}`;
      } else {
        nextLevelBtn.textContent = "PLAY AGAIN FROM LEVEL 1";
      }
    }
  }

  function startLevel(levelNum = 1) {
    state.level = levelNum;
    state.requiredValves =
      levelNum === 1 ? 1 : levelNum === 2 ? 3 : levelNum === 3 ? 4 : levelNum === 4 ? 5 : 6;
    if (levelNum === 1) {
      state.score = 0;
    }
    state.vaultTemp =
      levelNum === 1 ? -196 : levelNum === 2 ? -202 : levelNum === 3 ? -210 : levelNum === 4 ? -216 : -224;
    state.bpm =
      levelNum === 1 ? 96 : levelNum === 2 ? 118 : levelNum === 3 ? 132 : levelNum === 4 ? 144 : 156;
    state.beatPhase = 0;
    state.pulseFlash = 0;
    state.ripples = [];
    state.sparks = [];
    state.floatingTexts = [];
    state.shakeTime = 0;

    state.player.x = state.track.left + 32;
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.grounded = true;
    state.player.onPlatformId = null;
    state.player.y = getFloorY() - state.player.height * 0.5;
    state.player.hitCooldown = 0;
    state.player.hitFlash = 0;
    state.platformSyncPhase = 0;
    state.platformSyncActive = false;
    state.lane1Phase = 0;
    state.lane2Phase = 0;
    state.lane1Active = false;
    state.lane2Active = false;
    state.lane1Synced = false;
    state.lane2Synced = false;
    initPlatforms();
    updateExitPosition();
    initFrostCracks();
    // Scale EMP pulse timing per level for a challenging but fair synchronization puzzle
    state.emp.interval =
      levelNum === 1 ? 12.0 : levelNum === 2 ? 9.5 : levelNum === 3 ? 7.8 : levelNum === 4 ? 6.5 : 5.8;
    state.emp.lockDuration =
      levelNum === 1 ? 2.5 : levelNum === 2 ? 3.0 : levelNum === 3 ? 3.4 : levelNum === 4 ? 3.6 : 3.8;
    state.emp.timer = 0;
    state.emp.state = "idle";
    state.emp.flash = 0;
    state.emp.arcs = [];
    state.lastUsedSwitch = 1;
    state.lockedSwitch = null;
    state.lockTimer = 0;

    state.pendulum.pivotX = state.width * 0.5;
    state.pendulum.pivotVx = 0;
    state.pendulum.angle = 0.55;
    state.pendulum.angularVel = 0;
    state.pendulum.dragging = false;
    state.pendulum.draggingPivot = false;
    state.pendulum.hitFlash = 0;
    syncPendulumBob();

    const p2 = state.pendulum2;
    p2.pivotX = (p2.trackLeft + p2.trackRight) * 0.5;
    p2.pivotVx = 0;
    p2.angle = -0.4;
    p2.angularVel = 0;
    p2.dragging = false;
    p2.draggingPivot = false;
    p2.hitFlash = 0;
    p2.targetNotch = levelNum === 1 ? 1 : 2;
    const t2 = p2.notches > 1 ? p2.targetNotch / (p2.notches - 1) : 0.5;
    p2.targetX = p2.trackLeft + t2 * (p2.trackRight - p2.trackLeft);
    syncPendulum2Bob();

    state.frostValve.targetNotch = levelNum === 1 ? 2 : 1;
    state.frostValve.targetAngle = 0;
    state.frostValve.charge = 0;
    state.frostValve.activationFlash = 0;
    state.frostValve.activatedCount = 0;
    state.frostValve.cooldown = 0;
    updateFrostValveTargetX();

    state.exit.unlocked = false;

    updateHUD();
    setMode(GAME_STATES.PLAYING);
  }

  function startGame() {
    startLevel(1);
  }

  function spawnSparks(x, y, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 210;
      state.sparks.push({
        x,
        y,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 40,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        size: 2 + Math.random() * 3,
      });
    }
  }

  function spawnFloatingText(x, y, text, color = "#e0f2fe") {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
    });
  }

  function getPointerPos(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  }

  function triggerPulse() {
    if (state.mode !== GAME_STATES.PLAYING) return;
    playSound("pulse");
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
    levelVal.textContent = String(state.level);
    valvesVal.textContent = `${state.frostValve.activatedCount}/${state.requiredValves}`;
    scoreVal.textContent = String(state.score);
    tempVal.textContent = `${state.vaultTemp.toFixed(0)}°C`;
    bpmVal.textContent = String(state.bpm);

    // Live switch availability in HUD
    if (state.lockedSwitch === 1) {
      p1StatusVal.textContent = `LOCK ${state.lockTimer.toFixed(1)}s`;
      p1StatusVal.style.color = "#fde047";
    } else {
      p1StatusVal.textContent = "OK";
      p1StatusVal.style.color = state.lane1Synced ? "#34d399" : "#e8f7ff";
    }
    if (state.lockedSwitch === 2) {
      p2StatusVal.textContent = `LOCK ${state.lockTimer.toFixed(1)}s`;
      p2StatusVal.style.color = "#fde047";
    } else {
      p2StatusVal.textContent = "OK";
      p2StatusVal.style.color = state.lane2Synced ? "#34d399" : "#e8f7ff";
    }

    const s1 = state.lane1Synced;
    const s2 = state.lane2Synced;

    const syncedCount = (state.lane1Synced ? 1 : 0) + (state.lane2Synced ? 1 : 0);

    if (state.exit.unlocked) {
      objectiveTag.textContent = "SYNC 2/2 · OPEN";
      objectiveText.textContent = "ALL TARGETS SYNCED! Cross the platforms (W/↑) and reach the EXIT!";
    } else if (s1 && !s2) {
      objectiveTag.textContent = `SYNC ${syncedCount}/2`;
      objectiveText.textContent = "P1 SYNCED ✓ — now align P2 (J/L or Drag) to complete sequence!";
    } else if (!s1 && s2) {
      objectiveTag.textContent = `SYNC ${syncedCount}/2`;
      objectiveText.textContent = "P2 SYNCED ✓ — now align P1 (Q/E or Drag) to complete sequence!";
    } else if (state.level === 1) {
      objectiveTag.textContent = "SYNC 0/2";
      objectiveText.textContent = "Align P1 (Q/E or Drag) & P2 (J/L or Drag) in sequence to unlock exit.";
    } else {
      objectiveTag.textContent = `LVL ${state.level} · SYNC ${syncedCount}/2`;
      objectiveText.textContent = `Sync P1 (${state.frostValve.activatedCount}/${state.requiredValves}) & P2 to power all lanes and exit.`;
    }
  }

  // Event listeners
  window.addEventListener("resize", resizeCanvas);
  startBtn.addEventListener("click", startGame);
  pauseBtn.addEventListener("click", () => setMode(GAME_STATES.PAUSED));
  resumeBtn.addEventListener("click", () => setMode(GAME_STATES.PLAYING));
  restartBtn.addEventListener("click", () => startLevel(state.level));
  menuBtn.addEventListener("click", () => setMode(GAME_STATES.MENU));
  returnMenuBtn.addEventListener("click", () => setMode(GAME_STATES.MENU));
  function beginLevelTransition(levelNum) {
    if (state.transitionPhase !== "idle") return;
    state.transitionTargetLevel = levelNum;
    state.transitionPhase = "out";
    state.transitionAlpha = 0;
    levelCompleteMenu.classList.add("hidden");
  }

  nextLevelBtn.addEventListener("click", () => {
    const next = state.level < 5 ? state.level + 1 : 1;
    beginLevelTransition(next);
  });
  replayLevelBtn.addEventListener("click", () => startLevel(state.level));
  completeMenuBtn.addEventListener("click", () => setMode(GAME_STATES.MENU));
  retryFailBtn.addEventListener("click", () => startLevel(state.level));
  failMenuBtn.addEventListener("click", () => setMode(GAME_STATES.MENU));

  canvas.addEventListener("pointerdown", (event) => {
    if (state.mode !== GAME_STATES.PLAYING) return;
    const pos = getPointerPos(event);
    const p = state.pendulum;
    const p2 = state.pendulum2;

    const distToBob2 = Math.hypot(pos.x - p2.bobX, pos.y - p2.bobY);
    const distToPivot2 = Math.hypot(pos.x - p2.pivotX, pos.y - p2.pivotY);
    const distToBob = Math.hypot(pos.x - p.bobX, pos.y - p.bobY);
    const distToPivot = Math.hypot(pos.x - p.pivotX, pos.y - p.pivotY);

    if (distToBob2 <= p2.bobRadius + 18 && state.lockedSwitch !== 2) {
      p2.dragging = true;
      p2.lastDragAngle = p2.angle;
      state.lastUsedSwitch = 2;
      canvas.setPointerCapture(event.pointerId);
    } else if (distToPivot2 <= 24 && state.lockedSwitch !== 2) {
      p2.draggingPivot = true;
      state.lastUsedSwitch = 2;
      canvas.setPointerCapture(event.pointerId);
    } else if (distToBob <= p.bobRadius + 18 && state.lockedSwitch !== 1) {
      p.dragging = true;
      p.lastDragAngle = p.angle;
      state.lastUsedSwitch = 1;
      canvas.setPointerCapture(event.pointerId);
    } else if (distToPivot <= 26 && state.lockedSwitch !== 1) {
      p.draggingPivot = true;
      state.lastUsedSwitch = 1;
      canvas.setPointerCapture(event.pointerId);
    } else {
      triggerPulse();
    }
  });

  canvas.addEventListener("pointermove", (event) => {
    if (state.mode !== GAME_STATES.PLAYING) {
      canvas.style.cursor = "default";
      return;
    }
    const pos = getPointerPos(event);
    const p = state.pendulum;
    const p2 = state.pendulum2;

    if (p2.dragging) {
      const dx = pos.x - p2.pivotX;
      const dy = Math.max(24, pos.y - p2.pivotY);
      p2.lastDragAngle = p2.angle;
      p2.angle = clamp(Math.atan2(dx, dy), -p2.maxAngle, p2.maxAngle);
      p2.angularVel = 0;
      syncPendulum2Bob();
      canvas.style.cursor = "grabbing";
      return;
    }

    if (p2.draggingPivot) {
      const targetX = clamp(pos.x, p2.trackLeft, p2.trackRight);
      p2.pivotVx = (targetX - p2.pivotX) * 12;
      p2.pivotX = targetX;
      syncPendulum2Bob();
      canvas.style.cursor = "ew-resize";
      return;
    }

    if (p.dragging) {
      const dx = pos.x - p.pivotX;
      const dy = Math.max(24, pos.y - p.pivotY);
      const rawAngle = Math.atan2(dx, dy);
      p.lastDragAngle = p.angle;
      p.angle = clamp(rawAngle, -p.maxAngle, p.maxAngle);
      p.angularVel = 0;
      syncPendulumBob();
      canvas.style.cursor = "grabbing";
      return;
    }

    if (p.draggingPivot) {
      const targetX = clamp(pos.x, state.track.left, state.track.right);
      p.pivotVx = (targetX - p.pivotX) * 12;
      p.pivotX = targetX;
      syncPendulumBob();
      canvas.style.cursor = "ew-resize";
      return;
    }

    p.hoveringBob = Math.hypot(pos.x - p.bobX, pos.y - p.bobY) <= p.bobRadius + 14;
    p.hoveringPivot = Math.hypot(pos.x - p.pivotX, pos.y - p.pivotY) <= 22;
    p2.hoveringBob = Math.hypot(pos.x - p2.bobX, pos.y - p2.bobY) <= p2.bobRadius + 14;
    p2.hoveringPivot = Math.hypot(pos.x - p2.pivotX, pos.y - p2.pivotY) <= 22;

    if (p.hoveringBob || p2.hoveringBob) {
      canvas.style.cursor = "grab";
    } else if (p.hoveringPivot || p2.hoveringPivot) {
      canvas.style.cursor = "ew-resize";
    } else {
      canvas.style.cursor = "default";
    }
  });

  function releaseDrag(event) {
    const p = state.pendulum;
    const p2 = state.pendulum2;
    if (p.dragging) {
      // Impart release velocity based on recent drag motion
      p.angularVel = clamp((p.angle - p.lastDragAngle) * 28, -5.5, 5.5);
      p.dragging = false;
    }
    if (p.draggingPivot) {
      p.draggingPivot = false;
    }
    if (p2.dragging) {
      p2.angularVel = clamp((p2.angle - p2.lastDragAngle) * 28, -5.5, 5.5);
      p2.dragging = false;
    }
    if (p2.draggingPivot) {
      p2.draggingPivot = false;
    }
    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }
  }

  canvas.addEventListener("pointerup", releaseDrag);
  canvas.addEventListener("pointercancel", releaseDrag);

  window.addEventListener("keydown", (event) => {
    state.keys[event.code] = true;

    if (event.code === "Escape") {
      if (state.mode === GAME_STATES.PLAYING) {
        setMode(GAME_STATES.PAUSED);
      } else if (state.mode === GAME_STATES.PAUSED) {
        setMode(GAME_STATES.PLAYING);
      }
    } else if (event.code === "Space" && state.mode === GAME_STATES.PLAYING) {
      event.preventDefault();
      // Give pendulum a small impulse along its current swing
      const dir = state.pendulum.angularVel >= 0 ? 1 : -1;
      state.pendulum.angularVel = clamp(state.pendulum.angularVel + dir * 0.9, -6, 6);
      triggerPulse();
    }
  });

  window.addEventListener("keyup", (event) => {
    state.keys[event.code] = false;
  });

  // ---------------------------------------------------------------------------
  // Update Step
  // ---------------------------------------------------------------------------
  function update(dt) {
    // Keep the vault background alive even on the main menu
    if (state.transitionPhase === "out") {
      state.transitionAlpha = Math.min(1, state.transitionAlpha + dt * 2.4);
      if (state.transitionAlpha >= 1) {
        startLevel(state.transitionTargetLevel);
        state.transitionPhase = "in";
      }
    } else if (state.transitionPhase === "in") {
      state.transitionAlpha = Math.max(0, state.transitionAlpha - dt * 1.9);
      if (state.transitionAlpha <= 0) {
        state.transitionPhase = "idle";
      }
    }

    if (state.mode !== GAME_STATES.PAUSED) {
      state.time += dt;

      // Ambient cryo-lightning arc in Level 2
      if (state.level === 2) {
        state.lightningFlash = Math.max(0, state.lightningFlash - dt * 3.8);
        state.lightningTimer -= dt;
        if (state.lightningTimer <= 0) {
          state.lightningFlash = 0.85;
          state.lightningX = 0.18 + Math.random() * 0.64;
          state.lightningTimer = 2.6 + Math.random() * 3.2;
        }
      }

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

      // Predictable timed frost-fracture hazard cycles (distinct pattern per zone)
      for (const zone of state.frostCracks) {
        zone.timer = (zone.timer + dt) % zone.cycleDuration;
        if (zone.timer < zone.inactiveEnd) {
          zone.state = "inactive";
        } else if (zone.timer < zone.warnEnd) {
          zone.state = "warning";
        } else {
          zone.state = "active";
        }
      }

      // Periodic EMP pulse timer (non-blocking inside main loop)
      const emp = state.emp;
      emp.timer = (emp.timer + dt) % emp.interval;
      const warnStart = emp.interval - emp.warnDuration - emp.activeDuration;
      const activeStart = emp.interval - emp.activeDuration;

      if (emp.timer >= activeStart) {
        if (emp.state !== "active") {
          emp.state = "active";
          emp.flash = 1;
          playSound("emp");
          // Temporarily lock the most recently used switch
          state.lockedSwitch = state.lastUsedSwitch;
          state.lockTimer = emp.lockDuration;
          if (state.lockedSwitch === 1) {
            state.pendulum.dragging = false;
            state.pendulum.draggingPivot = false;
          } else {
            state.pendulum2.dragging = false;
            state.pendulum2.draggingPivot = false;
          }
          spawnFloatingText(
            state.lockedSwitch === 1 ? state.pendulum.pivotX : state.pendulum2.pivotX,
            state.track.y - 18,
            `P${state.lockedSwitch} LOCKED!`,
            "#fde047"
          );
          // Generate jagged electrical arcs spanning the vault
          emp.arcs = Array.from({ length: 4 }, (_, i) => {
            const y = state.height * (0.2 + i * 0.16);
            return { y, seed: Math.random() * 100 };
          });
        }
        emp.flash = Math.max(0.25, emp.flash - dt * 1.1);
      } else if (emp.timer >= warnStart) {
        emp.state = "warning";
        emp.flash = Math.max(0, emp.flash - dt * 2.5);
      } else {
        emp.state = "idle";
        emp.flash = Math.max(0, emp.flash - dt * 2.5);
      }
    }

    if (state.mode === GAME_STATES.PLAYING) {
      state.pulseFlash = Math.max(0, state.pulseFlash - dt * 2.8);
      state.shakeTime = Math.max(0, state.shakeTime - dt);

      // --- Player horizontal & vertical movement ---
      const pl = state.player;
      const floorY = getFloorY();
      const halfH = pl.height * 0.5;
      const prevBottom = pl.y + halfH;

      let moveInput = 0;
      if (state.keys.KeyA || state.keys.ArrowLeft) moveInput -= 1;
      if (state.keys.KeyD || state.keys.ArrowRight) moveInput += 1;

      if (moveInput !== 0) {
        pl.vx = moveInput * pl.speed;
        pl.facing = moveInput;
        pl.bobPhase += dt * 11;
      } else {
        pl.vx *= Math.pow(0.001, dt);
      }

      // Jump with W or ArrowUp when grounded
      if ((state.keys.KeyW || state.keys.ArrowUp) && pl.grounded) {
        pl.vy = pl.jumpVelocity;
        pl.grounded = false;
        pl.onPlatformId = null;
        playSound("jump");
      }

      // --- Metronome-Synchronized Moving Platform Lanes (Independent + Interconnected Lane 3) ---
      const fv = state.frostValve;
      state.lane1Active = fv.aligned || fv.activationFlash > 0.05;
      state.lane2Active = state.pendulum2.aligned;
      const lane3Active = state.lane1Synced && state.lane2Synced;
      state.platformSyncActive = state.lane1Active || state.lane2Active || lane3Active;

      const baseRate = (state.bpm / 60) * Math.PI;
      state.lane1Phase += dt * baseRate * (state.lane1Active ? 1.0 : 0.28);
      state.lane2Phase += dt * baseRate * 1.25 * (state.lane2Active ? 1.0 : 0.24);

      let ridingPlat = null;
      for (const plat of state.platforms) {
        plat.prevX = plat.x;
        plat.prevY = plat.y;

        const lanePhase =
          plat.lane === 2
            ? state.lane2Phase
            : plat.lane === 3
              ? (state.lane1Phase + state.lane2Phase) * 0.5
              : state.lane1Phase;
        const targetOffset = Math.sin(lanePhase + plat.phaseOffset);
        const smoothX = plat.baseX + targetOffset * plat.ampX;
        const smoothY = plat.baseY + targetOffset * plat.ampY;

        // Smooth interpolation for consistent, jitter-free animation
        const lerpAmt = Math.min(1, dt * 8.5);
        plat.x += (smoothX - plat.x) * lerpAmt;
        plat.y += (smoothY - plat.y) * lerpAmt;
        plat.dx = plat.x - plat.prevX;
        plat.dy = plat.y - plat.prevY;

        if (pl.onPlatformId === plat.id && pl.grounded) {
          ridingPlat = plat;
        }
      }

      // Carry player smoothly with the platform they are standing on
      if (ridingPlat) {
        pl.x += ridingPlat.dx;
        pl.y = ridingPlat.y - halfH;
      }

      // Integrate horizontal position within track boundaries
      pl.x = clamp(pl.x + pl.vx * dt, state.track.left, state.track.right);

      // Integrate vertical motion with gravity
      if (!pl.grounded || !ridingPlat) {
        pl.vy += pl.gravity * dt;
        pl.y += pl.vy * dt;
      }

      const currBottom = pl.y + halfH;
      let landed = false;

      // Swept top-surface collision against moving platforms (prevents falling/passing through)
      if (pl.vy >= 0) {
        for (const plat of state.platforms) {
          const withinX =
            pl.x + pl.radius * 0.65 > plat.x - plat.width * 0.5 &&
            pl.x - pl.radius * 0.65 < plat.x + plat.width * 0.5;
          const platTopPrev = plat.prevY;
          const platTopCurr = plat.y;

          if (withinX && prevBottom <= platTopPrev + 8 && currBottom >= platTopCurr) {
            pl.y = platTopCurr - halfH;
            pl.vy = 0;
            pl.grounded = true;
            pl.onPlatformId = plat.id;
            landed = true;
            break;
          }
        }
      }

      // Floor collision (solid bottom boundary)
      if (!landed && pl.y + halfH >= floorY) {
        pl.y = floorY - halfH;
        pl.vy = 0;
        pl.grounded = true;
        pl.onPlatformId = null;
        landed = true;

        // Check active frost fracture collision ONLY when standing on the floor
        for (const zone of state.frostCracks) {
          if (zone.state !== "active") continue;
          const halfW = zone.width * 0.5;
          if (pl.x + pl.radius * 0.5 > zone.x - halfW && pl.x - pl.radius * 0.5 < zone.x + halfW) {
            pl.hitFlash = 1;
            state.shakeTime = 0.28;
            state.shakeMagnitude = 8;
            spawnSparks(pl.x, floorY - 8, 28);
            spawnFloatingText(pl.x, pl.y - 36, "FRACTURE BREACH!", "#f87171");
            playSound("fail");
            setMode(GAME_STATES.GAMEOVER);
            break;
          }
        }
      }

      // If walking off the edge of a platform, start falling
      if (!landed) {
        pl.grounded = false;
        pl.onPlatformId = null;
      }

      pl.hitCooldown = Math.max(0, pl.hitCooldown - dt);
      pl.hitFlash = Math.max(0, pl.hitFlash - dt * 3.5);

      // --- EMP switch lock countdown ---
      if (state.lockTimer > 0) {
        state.lockTimer = Math.max(0, state.lockTimer - dt);
        if (state.lockTimer === 0) {
          const unlocked = state.lockedSwitch;
          state.lockedSwitch = null;
          if (unlocked) {
            spawnFloatingText(
              unlocked === 1 ? state.pendulum.pivotX : state.pendulum2.pivotX,
              state.track.y - 18,
              `P${unlocked} RESTORED`,
              "#6ee7b7"
            );
          }
        }
        updateHUD();
      }

      // --- Pendulum 1 pivot keyboard controls (Q/E only — independent of Pendulum 2) ---
      const p = state.pendulum;
      p.hitFlash = Math.max(0, p.hitFlash - dt * 3.5);

      let pivotInput = 0;
      if (state.lockedSwitch !== 1) {
        if (state.keys.KeyQ) pivotInput -= 1;
        if (state.keys.KeyE) pivotInput += 1;
        if (pivotInput !== 0) state.lastUsedSwitch = 1;
      }

      let pivotAccel = 0;
      if (!p.draggingPivot) {
        const targetPivotVx = pivotInput * 290;
        const prevVx = p.pivotVx;
        p.pivotVx += (targetPivotVx - p.pivotVx) * Math.min(1, dt * 10);
        pivotAccel = (p.pivotVx - prevVx) / Math.max(dt, 0.001);
        p.pivotX = clamp(p.pivotX + p.pivotVx * dt, state.track.left, state.track.right);
      }

      // --- Pendulum angular physics ---
      if (!p.dragging) {
        const angularAccel =
          -(p.gravity / p.length) * Math.sin(p.angle) -
          (pivotAccel / p.length) * Math.cos(p.angle) * 0.45;
        p.angularVel += angularAccel * dt;
        p.angularVel *= Math.pow(p.damping, dt * 60);
        p.angle += p.angularVel * dt;

        // Restrict swing within angle boundaries with soft bounce
        if (p.angle > p.maxAngle) {
          p.angle = p.maxAngle;
          p.angularVel *= -0.55;
        } else if (p.angle < -p.maxAngle) {
          p.angle = -p.maxAngle;
          p.angularVel *= -0.55;
        }
      }

      syncPendulumBob();

      // --- Pendulum 2 independent controls (J/L) & physics ---
      const p2 = state.pendulum2;
      p2.hitFlash = Math.max(0, p2.hitFlash - dt * 3.5);

      let pivot2Input = 0;
      if (state.lockedSwitch !== 2) {
        if (state.keys.KeyJ) pivot2Input -= 1;
        if (state.keys.KeyL) pivot2Input += 1;
        if (pivot2Input !== 0) state.lastUsedSwitch = 2;
      }

      let pivot2Accel = 0;
      if (!p2.draggingPivot) {
        const targetPivot2Vx = pivot2Input * 290;
        const prevVx2 = p2.pivotVx;
        p2.pivotVx += (targetPivot2Vx - p2.pivotVx) * Math.min(1, dt * 10);
        pivot2Accel = (p2.pivotVx - prevVx2) / Math.max(dt, 0.001);
        p2.pivotX = clamp(p2.pivotX + p2.pivotVx * dt, p2.trackLeft, p2.trackRight);
      }

      if (!p2.dragging) {
        const angularAccel2 =
          -(p2.gravity / p2.length) * Math.sin(p2.angle) -
          (pivot2Accel / p2.length) * Math.cos(p2.angle) * 0.45;
        p2.angularVel += angularAccel2 * dt;
        p2.angularVel *= Math.pow(p2.damping, dt * 60);
        p2.angle += p2.angularVel * dt;

        if (p2.angle > p2.maxAngle) {
          p2.angle = p2.maxAngle;
          p2.angularVel *= -0.55;
        } else if (p2.angle < -p2.maxAngle) {
          p2.angle = -p2.maxAngle;
          p2.angularVel *= -0.55;
        }
      }

      syncPendulum2Bob();
      p2.pivotAligned = Math.abs(p2.pivotX - p2.targetX) <= 38;
      p2.angleAligned = Math.abs(p2.angle - p2.targetAngle) <= 0.28;
      p2.aligned = p2.pivotAligned && p2.angleAligned;

      if (p2.aligned && !state.lane2Synced) {
        state.lane2Synced = true;
        state.score += 100;
        spawnSparks(p2.bobX, p2.bobY, 20);
        spawnFloatingText(
          p2.bobX,
          p2.bobY - 26,
          state.lane1Synced ? "BOTH SYNCED! EXIT OPEN" : "P2 SYNCED! ALIGN P1",
          "#34d399"
        );
        updateHUD();
      }

      // --- Collision detection: Pendulum bob vs Player ---
      const dx = pl.x - p.bobX;
      const dy = pl.y - p.bobY;
      const dist = Math.hypot(dx, dy);
      const minDist = pl.radius + p.bobRadius;

      if (dist < minDist && pl.hitCooldown <= 0) {
        pl.hitCooldown = 0.42;
        pl.hitFlash = 1;
        p.hitFlash = 1;

        const nx = dist > 0.001 ? dx / dist : 1;
        // Knockback player along the floor track
        pl.vx = nx * 260;
        // Bounce pendulum slightly away
        p.angularVel = clamp(p.angularVel - nx * 1.4, -6, 6);

        const impactX = (pl.x + p.bobX) * 0.5;
        const impactY = (pl.y + p.bobY) * 0.5;
        spawnSparks(impactX, impactY, 16);
        spawnFloatingText(impactX, impactY - 26, "+25 CONTACT", "#a5f3fc");
        state.ripples.push({
          radius: 18,
          maxRadius: 96,
          alpha: 0.9,
        });
        state.shakeTime = 0.14;
        state.shakeMagnitude = 5;

        state.score += 25;
        updateHUD();
      }

      // --- Ripples ---
      for (let i = state.ripples.length - 1; i >= 0; i--) {
        const r = state.ripples[i];
        r.radius += dt * 260;
        r.alpha -= dt * 1.1;
        if (r.alpha <= 0 || r.radius >= r.maxRadius) {
          state.ripples.splice(i, 1);
        }
      }

      // --- Sparks ---
      for (let i = state.sparks.length - 1; i >= 0; i--) {
        const s = state.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 320 * dt;
        s.life -= dt;
        if (s.life <= 0) {
          state.sparks.splice(i, 1);
        }
      }

      // --- Floating texts ---
      for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
        const ft = state.floatingTexts[i];
        ft.y -= 42 * dt;
        ft.life -= dt;
        if (ft.life <= 0) {
          state.floatingTexts.splice(i, 1);
        }
      }

      // --- Frost-Valve & Metronome Alignment Check ---
      fv.activationFlash = Math.max(0, fv.activationFlash - dt * 1.4);
      fv.cooldown = Math.max(0, fv.cooldown - dt);

      const pivotDiff = Math.abs(p.pivotX - fv.targetX);
      const angleDiff = Math.abs(p.angle - fv.targetAngle);

      fv.pivotAligned = pivotDiff <= fv.pivotTolerance;
      fv.angleAligned = angleDiff <= fv.angleTolerance;
      fv.aligned = fv.pivotAligned && fv.angleAligned;

      if (fv.aligned && fv.cooldown <= 0) {
        fv.charge = Math.min(1, fv.charge + dt * 1.35);
        fv.wheelAngle += dt * 3.8;

        if (fv.charge >= 1) {
          // Trigger Frost-Valve activation!
          fv.activationFlash = 1;
          fv.activatedCount += 1;
          fv.cooldown = 0.6;
          state.score += 150;
          state.vaultTemp = Math.max(-220, state.vaultTemp - 2);
          state.shakeTime = 0.22;
          state.shakeMagnitude = 6;

          const vx = fv.targetX;
          const vy = state.height * 0.44;
          spawnSparks(vx, vy, 28);
          spawnSparks(p.bobX, p.bobY, 16);
          state.ripples.push({
            radius: 24,
            maxRadius: Math.min(state.width, state.height) * 0.42,
            alpha: 0.95,
          });
          spawnFloatingText(vx, vy - 56, "VALVE ACTIVATED! +150", "#34d399");

          if (fv.activatedCount >= state.requiredValves && !state.lane1Synced) {
            state.lane1Synced = true;
            if (!state.lane2Synced) {
              spawnFloatingText(
                vx,
                vy - 82,
                "P1 SYNCED! ALIGN P2",
                "#fbbf24"
              );
            }
          }

          // Unlock exit ONLY after BOTH pendulum targets are synchronized
          if (state.lane1Synced && state.lane2Synced && !state.exit.unlocked) {
            state.exit.unlocked = true;
            spawnFloatingText(
              state.exit.x,
              state.exit.y - 24,
              "EXIT UNLOCKED!",
              "#6ee7b7"
            );
          }

          updateHUD();
          nextFrostValveTarget();
        }
      } else {
        fv.charge = Math.max(0, fv.charge - dt * 0.7);
        fv.wheelAngle += dt * 0.25;
      }

      // Also allow unlocking exit immediately when P2 finishes syncing after P1
      if (state.lane1Synced && state.lane2Synced && !state.exit.unlocked) {
        state.exit.unlocked = true;
        spawnFloatingText(
          state.exit.x,
          state.exit.y - 24,
          "EXIT UNLOCKED!",
          "#6ee7b7"
        );
        updateHUD();
      }

      // --- Exit Door Reach Check ---
      if (state.exit.unlocked) {
        const ex = state.exit;
        const inExitX = pl.x > ex.x - ex.width * 0.5 && pl.x < ex.x + ex.width * 0.5;
        const inExitY = pl.y + pl.height * 0.5 >= ex.y && pl.y - pl.height * 0.5 <= ex.y + ex.height;
        if (inExitX && inExitY) {
          state.score += 300;
          state.frostValve.activationFlash = 1;
          spawnSparks(ex.x, ex.y + ex.height * 0.5, 36);
          if (state.level === 5) {
            spawnSparks(state.width * 0.5, getFloorY() * 0.52, 42);
            state.ripples.push({
              radius: 28,
              maxRadius: Math.max(state.width, state.height) * 0.65,
              alpha: 1,
            });
          }
          updateHUD();
          playSound("win");
          setMode(GAME_STATES.COMPLETE);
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
    if (state.level === 2) {
      // Deeper glacial-indigo palette for the second vault
      grad.addColorStop(0, "#1c335e");
      grad.addColorStop(0.45, "#0d1b38");
      grad.addColorStop(1, "#040814");
    } else {
      grad.addColorStop(0, "#103a52");
      grad.addColorStop(0.45, "#082032");
      grad.addColorStop(1, "#020b14");
    }

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  function drawFinalEnergyCore(w, h, floorY) {
    const cx = w * 0.5;
    const cy = floorY * 0.52;
    const beat = 1 + Math.pow(1 - state.beatPhase, 3) * 0.16;
    const coreR = Math.min(54, w * 0.065) * beat;

    // Outer chamber energy halo
    const halo = ctx.createRadialGradient(cx, cy, coreR * 0.3, cx, cy, coreR * 3.4);
    halo.addColorStop(0, "rgba(103, 232, 249, 0.42)");
    halo.addColorStop(0.45, "rgba(56, 189, 248, 0.16)");
    halo.addColorStop(1, "rgba(14, 165, 233, 0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, coreR * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Vertical cryo conduit column connecting ceiling to floor
    const colW = Math.max(22, coreR * 0.55);
    ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
    ctx.fillRect(cx - colW * 0.5, h * 0.08, colW, floorY - h * 0.08);
    ctx.strokeStyle = "rgba(165, 243, 252, 0.38)";
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - colW * 0.5, h * 0.08, colW, floorY - h * 0.08);

    // Orbital containment rings
    ctx.save();
    ctx.translate(cx, cy);
    for (let i = 0; i < 2; i++) {
      ctx.save();
      ctx.rotate(state.time * (i === 0 ? 0.9 : -0.7) + i * 0.8);
      ctx.strokeStyle = i === 0 ? "rgba(165, 243, 252, 0.72)" : "rgba(196, 181, 253, 0.58)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, coreR * (1.35 + i * 0.32), coreR * 0.55, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Glowing core sphere
    const coreGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, coreR * 0.85);
    coreGrad.addColorStop(0, "#ffffff");
    coreGrad.addColorStop(0.5, "#67e8f9");
    coreGrad.addColorStop(1, "#0284c7");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, coreR * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawVault2Machinery(w, h, floorY) {
    // Diagonal volumetric spotlight shafts from ceiling vents
    const beamOffsets = [0.22, 0.52, 0.8];
    for (const ratio of beamOffsets) {
      const bx = w * ratio;
      const beamGrad = ctx.createLinearGradient(bx, h * 0.08, bx - 90, floorY);
      beamGrad.addColorStop(0, "rgba(125, 211, 252, 0.12)");
      beamGrad.addColorStop(1, "rgba(125, 211, 252, 0)");
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(bx - 28, h * 0.08);
      ctx.lineTo(bx + 28, h * 0.08);
      ctx.lineTo(bx + 90, floorY);
      ctx.lineTo(bx - 110, floorY);
      ctx.closePath();
      ctx.fill();
    }

    // Two large frozen coolant turbines on the back wall
    const turbinePositions = [0.28, 0.72];
    const turbineR = Math.min(72, w * 0.085);
    const turbineY = floorY * 0.52;

    turbinePositions.forEach((ratio, idx) => {
      const tx = w * ratio;
      ctx.save();
      ctx.translate(tx, turbineY);

      // Outer steel housing
      ctx.fillStyle = "rgba(8, 22, 46, 0.85)";
      ctx.strokeStyle = "rgba(147, 197, 253, 0.3)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, turbineR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Rotating frozen turbine blades
      ctx.save();
      ctx.rotate(state.time * (idx === 0 ? 0.55 : -0.45));
      ctx.fillStyle = "rgba(56, 189, 248, 0.28)";
      for (let b = 0; b < 6; b++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-10, -turbineR + 12);
        ctx.lineTo(14, -turbineR + 18);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Glowing turbine core
      ctx.fillStyle = "#67e8f9";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Overhead cryo pipes
    ctx.fillStyle = "#0b1a33";
    ctx.fillRect(0, h * 0.19, w, 12);
    ctx.fillStyle = "rgba(125, 211, 252, 0.22)";
    ctx.fillRect(0, h * 0.19 + 2, w, 3);

    // Occasional cryo-lightning arc from overhead pipe
    if (state.lightningFlash > 0.05) {
      const lx = w * state.lightningX;
      ctx.save();
      ctx.strokeStyle = `rgba(186, 230, 253, ${state.lightningFlash})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lx, h * 0.08);
      ctx.lineTo(lx - 18, h * 0.22);
      ctx.lineTo(lx + 14, h * 0.36);
      ctx.lineTo(lx - 10, h * 0.5);
      ctx.stroke();

      ctx.fillStyle = `rgba(165, 243, 252, ${state.lightningFlash * 0.12})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }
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

    // Brittle frost crack zones with timed inactive / warning / active states
    for (const zone of state.frostCracks) {
      const halfW = zone.width * 0.5;
      const isWarning = zone.state === "warning";
      const isActive = zone.state === "active";

      if (isActive) {
        const pulse = 0.78 + Math.sin(state.time * 14 + zone.seed) * 0.22;

        // Intense crimson active hazard glow
        const dangerGrad = ctx.createRadialGradient(
          zone.x,
          floorY + 10,
          6,
          zone.x,
          floorY + 16,
          halfW * 1.25
        );
        dangerGrad.addColorStop(0, `rgba(248, 113, 113, ${0.52 * pulse})`);
        dangerGrad.addColorStop(0.55, `rgba(239, 68, 68, ${0.26 * pulse})`);
        dangerGrad.addColorStop(1, "rgba(239, 68, 68, 0)");
        ctx.fillStyle = dangerGrad;
        ctx.fillRect(zone.x - halfW * 1.3, floorY - 18, zone.width * 1.3, 82);

        // Bright active rim & vertical fissure vent shimmer
        ctx.fillStyle = `rgba(254, 202, 202, ${0.95 * pulse})`;
        ctx.fillRect(zone.x - halfW, floorY - 2, zone.width, 4);

        ctx.fillStyle = `rgba(248, 113, 113, ${0.32 * pulse})`;
        ctx.fillRect(zone.x - halfW * 0.85, floorY - 22, zone.width * 0.85, 22);

        ctx.strokeStyle = `rgba(255, 237, 213, ${0.95 * pulse})`;
        ctx.lineWidth = 2.4;
      } else if (isWarning) {
        const blink = 0.5 + 0.5 * Math.sin(state.time * 16 + zone.seed);
        const warnProgress =
          (zone.timer - zone.inactiveEnd) / Math.max(0.1, zone.warnEnd - zone.inactiveEnd);

        // Pulsing amber warning glow
        const warnGrad = ctx.createRadialGradient(
          zone.x,
          floorY + 12,
          6,
          zone.x,
          floorY + 16,
          halfW * 1.15
        );
        warnGrad.addColorStop(0, `rgba(251, 191, 36, ${0.24 + 0.2 * blink})`);
        warnGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.fillStyle = warnGrad;
        ctx.fillRect(zone.x - halfW * 1.2, floorY - 2, zone.width * 1.2, 64);

        // Filling warning countdown bar along the horizon edge
        ctx.fillStyle = "rgba(251, 146, 60, 0.3)";
        ctx.fillRect(zone.x - halfW, floorY - 2, zone.width, 4);
        ctx.fillStyle = `rgba(253, 224, 71, ${0.7 + 0.3 * blink})`;
        ctx.fillRect(zone.x - halfW, floorY - 2, zone.width * warnProgress, 4);

        ctx.strokeStyle = `rgba(253, 224, 71, ${0.55 + 0.4 * blink})`;
        ctx.lineWidth = 1.8;
      } else {
        // Inactive safe state: cool subtle hairline fracture
        ctx.fillStyle = "rgba(125, 211, 252, 0.22)";
        ctx.fillRect(zone.x - halfW, floorY - 1, zone.width, 2);

        ctx.strokeStyle = "rgba(148, 163, 184, 0.38)";
        ctx.lineWidth = 1.2;
      }

      // Draw jagged crack branches
      ctx.save();
      ctx.beginPath();
      for (const br of zone.branches) {
        const stretch = isActive
          ? 1.0 + Math.sin(state.time * 10 + br.phase) * 0.12
          : isWarning
            ? 0.92 + Math.sin(state.time * 8 + br.phase) * 0.08
            : 0.85;
        const bx = zone.x + Math.sin(br.angle) * br.len * 1.45 * stretch;
        const by = floorY + 6 + Math.abs(Math.cos(br.angle)) * br.len * 0.85 * stretch;
        const mx = (zone.x + bx) * 0.5 + Math.sin(br.phase) * 6;
        const my = (floorY + 4 + by) * 0.5;

        ctx.moveTo(zone.x, floorY + 2);
        ctx.lineTo(mx, my);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
      ctx.restore();

      // Overhead warning badge to help players plan safe movement
      if (isActive || isWarning) {
        ctx.save();
        ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = isActive ? "#fca5a5" : "#fde047";
        ctx.fillText(isActive ? "DANGER!" : "WARN ▲", zone.x, floorY - (isActive ? 26 : 12));
        ctx.restore();
      }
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

  function drawPendulumSystem() {
    const { left, right, y } = state.track;
    const p = state.pendulum;

    // Overhead steel rail track
    ctx.fillStyle = "#082032";
    ctx.fillRect(left - 16, y - 6, right - left + 32, 12);
    ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(left - 16, y - 6, right - left + 32, 12);

    // Rail boundary stoppers
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(left - 18, y - 12, 6, 24);
    ctx.fillRect(right + 12, y - 12, 6, 24);

    // Adjustable Frost-Valve rail notch markers
    const fv = state.frostValve;
    for (let i = 0; i < fv.notches; i++) {
      const nx = getNotchX(i);
      const isTarget = i === fv.targetNotch;
      ctx.fillStyle = isTarget
        ? fv.pivotAligned
          ? "#34d399"
          : "#fb923c"
        : "rgba(125, 211, 252, 0.35)";
      ctx.beginPath();
      ctx.arc(nx, y, isTarget ? 7 : 4, 0, Math.PI * 2);
      ctx.fill();

      if (isTarget) {
        ctx.strokeStyle = fv.pivotAligned ? "#6ee7b7" : "#fdba74";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nx, y, 13, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Subtle swing arc boundary guide
    ctx.save();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.14)";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(p.pivotX, p.pivotY, p.length, Math.PI * 0.5 - p.maxAngle, Math.PI * 0.5 + p.maxAngle);
    ctx.stroke();
    ctx.restore();

    // Expanding pulse ripples centered on bob during gameplay
    for (const r of state.ripples) {
      ctx.strokeStyle = `rgba(103, 232, 249, ${r.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.bobX, p.bobY, r.radius, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Steel cable
    ctx.strokeStyle = p.dragging ? "#ffffff" : "rgba(186, 230, 253, 0.78)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.pivotX, p.pivotY);
    ctx.lineTo(p.bobX, p.bobY);
    ctx.stroke();

    // Pivot carriage
    const p1Locked = state.lockedSwitch === 1;
    ctx.fillStyle = p1Locked
      ? "#854d0e"
      : p.hoveringPivot || p.draggingPivot
        ? "#67e8f9"
        : "#164e63";
    ctx.strokeStyle = p1Locked ? "#fde047" : "#a5f3fc";
    ctx.lineWidth = p1Locked ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(p.pivotX - 18, p.pivotY - 12, 36, 24, 6);
    ctx.fill();
    ctx.stroke();

    if (p1Locked) {
      const eGlow = ctx.createRadialGradient(p.pivotX, p.pivotY, 4, p.pivotX, p.pivotY, 38);
      eGlow.addColorStop(0, "rgba(253, 224, 71, 0.65)");
      eGlow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = eGlow;
      ctx.beginPath();
      ctx.arc(p.pivotX, p.pivotY, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`LOCKED ${state.lockTimer.toFixed(1)}s`, p.pivotX, p.pivotY - 18);
    }

    // Bob ambient glow
    const glow = ctx.createRadialGradient(p.bobX, p.bobY, 6, p.bobX, p.bobY, p.bobRadius * 2.2);
    glow.addColorStop(
      0,
      `rgba(103, 232, 249, ${0.32 + p.hitFlash * 0.45 + state.pulseFlash * 0.25})`
    );
    glow.addColorStop(1, "rgba(103, 232, 249, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.bobX, p.bobY, p.bobRadius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Pendulum weight (heavy cryo bob)
    const bobGrad = ctx.createRadialGradient(
      p.bobX - 7,
      p.bobY - 7,
      3,
      p.bobX,
      p.bobY,
      p.bobRadius
    );
    bobGrad.addColorStop(0, p.hitFlash > 0.1 ? "#ffffff" : "#e0f2fe");
    bobGrad.addColorStop(0.55, "#38bdf8");
    bobGrad.addColorStop(1, "#0c4a6e");

    ctx.fillStyle = bobGrad;
    ctx.beginPath();
    ctx.arc(p.bobX, p.bobY, p.bobRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = p.hoveringBob || p.dragging ? "#ffffff" : "rgba(186, 230, 253, 0.85)";
    ctx.lineWidth = p.hoveringBob || p.dragging ? 3 : 2;
    ctx.stroke();
  }

  function drawPlatforms() {
    for (const plat of state.platforms) {
      const isLane2 = plat.lane === 2;
      const laneActive = isLane2 ? state.lane2Active : state.lane1Active;
      const syncColor = laneActive ? "#34d399" : isLane2 ? "#a78bfa" : "#38bdf8";
      const left = plat.x - plat.width * 0.5;
      const top = plat.y;

      // Guide track line for each platform's movement range
      ctx.save();
      ctx.strokeStyle = isLane2
        ? "rgba(167, 139, 250, 0.2)"
        : "rgba(125, 211, 252, 0.16)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(plat.baseX - plat.ampX, plat.baseY - plat.ampY + plat.height * 0.5);
      ctx.lineTo(plat.baseX + plat.ampX, plat.baseY + plat.ampY + plat.height * 0.5);
      ctx.stroke();
      ctx.restore();

      // Platform glow underneath when synced
      const glow = ctx.createRadialGradient(
        plat.x,
        top + plat.height,
        6,
        plat.x,
        top + plat.height,
        plat.width * 0.65
      );
      glow.addColorStop(
        0,
        laneActive
          ? "rgba(52, 211, 153, 0.3)"
          : isLane2
            ? "rgba(167, 139, 250, 0.18)"
            : "rgba(56, 189, 248, 0.16)"
      );
      glow.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(left - 24, top, plat.width + 48, 44);

      // Platform steel/ice body
      ctx.fillStyle = isLane2 ? "#1b1e3b" : "#0a2a40";
      ctx.strokeStyle = syncColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(left, top, plat.width, plat.height, 6);
      ctx.fill();
      ctx.stroke();

      // Top frosted grip strip
      ctx.fillStyle = laneActive ? "#6ee7b7" : isLane2 ? "#ddd6fe" : "#bae6fd";
      ctx.fillRect(left + 8, top + 2, plat.width - 16, 4);

      // Center metronome sync beacon
      ctx.fillStyle = syncColor;
      ctx.beginPath();
      ctx.arc(plat.x, top + plat.height * 0.5 + 2, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Visual activation status indicators for Lane 1 and Lane 2
    const floorY = getFloorY();
    const l1X = state.track.left + (state.track.right - state.track.left) * 0.25;
    const l2X = state.track.left + (state.track.right - state.track.left) * 0.75;
    ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";

    ctx.fillStyle = state.lane1Synced ? "#34d399" : state.lane1Active ? "#6ee7b7" : "#7dd3fc";
    ctx.fillText(
      `LANE 1 (P1): ${state.lane1Synced ? "SYNCED ✓" : state.lane1Active ? "ALIGNING…" : "PENDING"}`,
      l1X,
      floorY + 22
    );

    ctx.fillStyle = state.lane2Synced ? "#34d399" : state.lane2Active ? "#6ee7b7" : "#c4b5fd";
    ctx.fillText(
      `LANE 2 (P2): ${state.lane2Synced ? "SYNCED ✓" : state.lane2Active ? "ALIGNING…" : "PENDING"}`,
      l2X,
      floorY + 22
    );
  }

  function drawExitGate() {
    const ex = state.exit;
    const left = ex.x - ex.width * 0.5;
    const top = ex.y;
    const openColor = ex.unlocked ? "#34d399" : "#f87171";

    // Ambient beacon glow
    const glow = ctx.createRadialGradient(
      ex.x,
      top + ex.height * 0.5,
      10,
      ex.x,
      top + ex.height * 0.5,
      ex.width * 1.6
    );
    glow.addColorStop(
      0,
      ex.unlocked ? "rgba(52, 211, 153, 0.38)" : "rgba(248, 113, 113, 0.16)"
    );
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(left - 50, top - 40, ex.width + 100, ex.height + 60);

    // Outer steel doorframe
    ctx.fillStyle = "#061b2a";
    ctx.strokeStyle = openColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(left, top, ex.width, ex.height, [12, 12, 2, 2]);
    ctx.fill();
    ctx.stroke();

    // Inner doorway
    if (ex.unlocked) {
      const innerGrad = ctx.createLinearGradient(left, top, left, top + ex.height);
      innerGrad.addColorStop(0, "rgba(110, 231, 183, 0.8)");
      innerGrad.addColorStop(1, "rgba(14, 165, 233, 0.45)");
      ctx.fillStyle = innerGrad;
      ctx.fillRect(left + 7, top + 8, ex.width - 14, ex.height - 10);
    } else {
      // Locked horizontal bars
      ctx.strokeStyle = "rgba(248, 113, 113, 0.6)";
      ctx.lineWidth = 3;
      for (let i = 1; i <= 3; i++) {
        const by = top + (ex.height / 4) * i;
        ctx.beginPath();
        ctx.moveTo(left + 6, by);
        ctx.lineTo(left + ex.width - 6, by);
        ctx.stroke();
      }
    }

    // Label above door
    ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = openColor;
    ctx.fillText(
      ex.unlocked ? "EXIT ►" : `LOCKED ${state.frostValve.activatedCount}/${state.requiredValves}`,
      ex.x,
      top - 10
    );
  }

  function drawPlayer() {
    const pl = state.player;
    const floorY = getFloorY();
    const stride = Math.sin(pl.bobPhase) * (Math.abs(pl.vx) > 10 ? 3 : 0);

    // Floor contact shadow
    ctx.fillStyle = "rgba(2, 10, 18, 0.55)";
    ctx.beginPath();
    ctx.ellipse(pl.x, floorY + 2, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Player track indicator bar under feet
    ctx.fillStyle = "rgba(103, 232, 249, 0.25)";
    ctx.fillRect(state.track.left - 12, floorY - 2, state.track.right - state.track.left + 24, 4);

    ctx.save();
    ctx.translate(pl.x, pl.y + stride);

    // Hit flash halo
    if (pl.hitFlash > 0.05) {
      const flash = ctx.createRadialGradient(0, 0, 6, 0, 0, 44);
      flash.addColorStop(0, `rgba(255, 255, 255, ${pl.hitFlash * 0.6})`);
      flash.addColorStop(1, "rgba(103, 232, 249, 0)");
      ctx.fillStyle = flash;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cryo backpack tank
    ctx.fillStyle = "#0c4a6e";
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pl.facing > 0 ? -19 : 7, -14, 12, 26, 4);
    ctx.fill();
    ctx.stroke();

    // Body suit
    ctx.fillStyle = pl.hitFlash > 0.2 ? "#ffffff" : "#e0f2fe";
    ctx.beginPath();
    ctx.roundRect(-13, -10, 26, 30, 8);
    ctx.fill();
    ctx.strokeStyle = "#0ea5e9";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Helmet
    ctx.fillStyle = pl.hitFlash > 0.2 ? "#ffffff" : "#f0f9ff";
    ctx.beginPath();
    ctx.arc(0, -20, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing visor
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.roundRect(pl.facing > 0 ? 1 : -11, -24, 10, 7, 3);
    ctx.fill();

    // Boots
    ctx.fillStyle = "#082f49";
    ctx.fillRect(-11, 18, 8, 8);
    ctx.fillRect(3, 18, 8, 8);

    ctx.restore();
  }

  function drawEffects() {
    // Sparks
    for (const s of state.sparks) {
      const alpha = clamp(s.life / s.maxLife, 0, 1);
      ctx.fillStyle = `rgba(165, 243, 252, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Floating feedback text
    ctx.textAlign = "center";
    ctx.font = "bold 14px system-ui, -apple-system, sans-serif";
    for (const ft of state.floatingTexts) {
      const alpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = `rgba(224, 242, 254, ${alpha})`;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
  }

  function drawFrostValve() {
    const fv = state.frostValve;
    const p = state.pendulum;
    const cx = fv.targetX;
    const cy = state.height * 0.44;
    const radius = Math.min(54, state.width * 0.065);

    // Full-screen subtle frost activation pulse
    if (fv.activationFlash > 0.02) {
      const screenGlow = ctx.createRadialGradient(
        cx,
        cy,
        radius * 0.5,
        cx,
        cy,
        Math.max(state.width, state.height) * 0.65
      );
      screenGlow.addColorStop(0, `rgba(52, 211, 153, ${fv.activationFlash * 0.32})`);
      screenGlow.addColorStop(0.5, `rgba(103, 232, 249, ${fv.activationFlash * 0.16})`);
      screenGlow.addColorStop(1, "rgba(103, 232, 249, 0)");
      ctx.fillStyle = screenGlow;
      ctx.fillRect(0, 0, state.width, state.height);
    }

    ctx.save();
    ctx.translate(cx, cy);

    // Outer backing ring
    ctx.fillStyle = "rgba(4, 18, 30, 0.78)";
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    // Target sweet-spot arc (bottom-centered around targetAngle)
    const arcBase = Math.PI * 0.5 - fv.targetAngle;
    ctx.strokeStyle = fv.angleAligned ? "#34d399" : "#fb923c";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(0, 0, radius - 5, arcBase - fv.angleTolerance, arcBase + fv.angleTolerance);
    ctx.stroke();

    // Outer border
    ctx.strokeStyle = fv.aligned
      ? "#34d399"
      : fv.pivotAligned || fv.angleAligned
        ? "#fbbf24"
        : "#f87171";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Rotating valve spokes
    ctx.save();
    ctx.rotate(fv.wheelAngle);
    ctx.strokeStyle = fv.aligned ? "rgba(110, 231, 183, 0.65)" : "rgba(125, 211, 252, 0.25)";
    ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.lineTo(Math.cos(a) * (radius - 14), Math.sin(a) * (radius - 14));
      ctx.stroke();
    }
    ctx.restore();

    // Live pendulum angle needle
    const needleAngle = Math.PI * 0.5 - p.angle;
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleAngle) * (radius - 8), Math.sin(needleAngle) * (radius - 8));
    ctx.stroke();

    // Activation charge progress ring
    if (fv.charge > 0.01) {
      ctx.strokeStyle = "#6ee7b7";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, radius + 8, -Math.PI / 2, -Math.PI / 2 + fv.charge * Math.PI * 2);
      ctx.stroke();
    }

    // Center cap
    ctx.fillStyle = fv.aligned ? "#34d399" : "#f87171";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();

    // Alignment status badge below valve
    let label = "OFF-TARGET";
    let labelColor = "#f87171";
    if (fv.aligned) {
      label = "ALIGNED";
      labelColor = "#34d399";
    } else if (!fv.pivotAligned) {
      label = p.pivotX < fv.targetX ? "SHIFT ►" : "◄ SHIFT";
      labelColor = "#fb923c";
    } else if (!fv.angleAligned) {
      label = "SYNC SWING";
      labelColor = "#fbbf24";
    }

    ctx.font = "bold 11px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = labelColor;
    ctx.fillText(label, 0, radius + 24);

    ctx.restore();
  }

  function drawPendulum2System() {
    const p2 = state.pendulum2;
    const y = p2.pivotY;

    // Separate right rail track
    ctx.fillStyle = "#161b33";
    ctx.fillRect(p2.trackLeft - 10, y - 5, p2.trackRight - p2.trackLeft + 20, 10);
    ctx.strokeStyle = p2.aligned ? "#34d399" : "rgba(167, 139, 250, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(p2.trackLeft - 10, y - 5, p2.trackRight - p2.trackLeft + 20, 10);

    // Alignment notch marker on Pendulum 2's rail
    ctx.fillStyle = p2.pivotAligned ? "#34d399" : "#a78bfa";
    ctx.beginPath();
    ctx.arc(p2.targetX, y, 6, 0, Math.PI * 2);
    ctx.fill();

    // Dashed swing arc
    ctx.save();
    ctx.strokeStyle = p2.aligned ? "rgba(52, 211, 153, 0.28)" : "rgba(167, 139, 250, 0.16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.arc(p2.pivotX, p2.pivotY, p2.length, Math.PI * 0.5 - p2.maxAngle, Math.PI * 0.5 + p2.maxAngle);
    ctx.stroke();
    ctx.restore();

    // Cable
    ctx.strokeStyle = p2.dragging ? "#ffffff" : "rgba(196, 181, 253, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(p2.pivotX, p2.pivotY);
    ctx.lineTo(p2.bobX, p2.bobY);
    ctx.stroke();

    // Pivot carriage
    const p2Locked = state.lockedSwitch === 2;
    ctx.fillStyle = p2Locked
      ? "#854d0e"
      : p2.hoveringPivot || p2.draggingPivot
        ? "#c4b5fd"
        : "#312e81";
    ctx.strokeStyle = p2Locked ? "#fde047" : p2.aligned ? "#34d399" : "#a78bfa";
    ctx.lineWidth = p2Locked ? 3 : 2;
    ctx.beginPath();
    ctx.roundRect(p2.pivotX - 15, p2.pivotY - 10, 30, 20, 5);
    ctx.fill();
    ctx.stroke();

    if (p2Locked) {
      const eGlow2 = ctx.createRadialGradient(p2.pivotX, p2.pivotY, 4, p2.pivotX, p2.pivotY, 36);
      eGlow2.addColorStop(0, "rgba(253, 224, 71, 0.65)");
      eGlow2.addColorStop(1, "rgba(167, 139, 250, 0)");
      ctx.fillStyle = eGlow2;
      ctx.beginPath();
      ctx.arc(p2.pivotX, p2.pivotY, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`LOCKED ${state.lockTimer.toFixed(1)}s`, p2.pivotX, p2.pivotY - 16);
    }

    // Bob weight (violet-ice cryo core)
    const grad = ctx.createRadialGradient(p2.bobX - 6, p2.bobY - 6, 3, p2.bobX, p2.bobY, p2.bobRadius);
    grad.addColorStop(0, p2.aligned ? "#d1fae5" : "#ede9fe");
    grad.addColorStop(0.55, p2.aligned ? "#34d399" : "#8b5cf6");
    grad.addColorStop(1, "#1e1b4b");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p2.bobX, p2.bobY, p2.bobRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p2.hoveringBob || p2.dragging ? "#ffffff" : "#c4b5fd";
    ctx.lineWidth = p2.hoveringBob || p2.dragging ? 3 : 2;
    ctx.stroke();

    // Alignment label under bob
    ctx.font = "bold 10px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = p2.aligned ? "#34d399" : "#c4b5fd";
    ctx.fillText(p2.aligned ? "P2 ALIGNED" : "P2 (J/L)", p2.bobX, p2.bobY + p2.bobRadius + 14);
  }

  function drawEmpEffect(w, h) {
    const emp = state.emp;
    if (emp.state === "idle") return;

    if (emp.state === "warning") {
      const blink = 0.5 + 0.5 * Math.sin(state.time * 18);
      ctx.save();
      ctx.strokeStyle = `rgba(250, 204, 21, ${0.28 + 0.42 * blink})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = `rgba(253, 224, 71, ${0.7 + 0.3 * blink})`;
      ctx.fillText("⚡ EMP PULSE INCOMING", w * 0.5, state.track.y - 26);
      ctx.restore();
      return;
    }

    // Active EMP electrical discharge across the vault
    ctx.save();
    ctx.fillStyle = `rgba(56, 189, 248, ${emp.flash * 0.16})`;
    ctx.fillRect(0, 0, w, h);

    for (const arc of emp.arcs) {
      ctx.strokeStyle = `rgba(186, 230, 253, ${0.55 + emp.flash * 0.45})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const segs = 12;
      for (let s = 0; s <= segs; s++) {
        const ax = (s / segs) * w;
        const jitter =
          s === 0 || s === segs
            ? 0
            : Math.sin(state.time * 42 + arc.seed + s * 3.1) * 18;
        if (s === 0) ctx.moveTo(ax, arc.y + jitter);
        else ctx.lineTo(ax, arc.y + jitter);
      }
      ctx.stroke();
    }

    ctx.font = "bold 12px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#e0f2fe";
    ctx.fillText("⚡ EMP ACTIVE", w * 0.5, state.track.y - 26);
    ctx.restore();
  }

  function render() {
    const { width: w, height: h } = state;
    const floorY = getFloorY();

    ctx.save();
    if (state.shakeTime > 0) {
      const dx = (Math.random() - 0.5) * 2 * state.shakeMagnitude;
      const dy = (Math.random() - 0.5) * 2 * state.shakeMagnitude;
      ctx.translate(dx, dy);
    }

    drawBackgroundGradient(w, h);
    drawVaultArchitecture(w, h, floorY);
    if (state.level >= 2) {
      drawVault2Machinery(w, h, floorY);
    } else {
      drawCryoPods(w, h, floorY);
    }
    if (state.level === 5) {
      drawFinalEnergyCore(w, h, floorY);
    }
    drawIceFloor(w, h, floorY);
    drawIcicles(h);

    if (state.mode !== GAME_STATES.MENU) {
      drawFrostValve();
      drawExitGate();
      drawPlatforms();
      drawPendulumSystem();
      drawPendulum2System();
      drawPlayer();
      drawEffects();
    }

    drawMistAndSnow();
    if (state.mode !== GAME_STATES.MENU) {
      drawEmpEffect(w, h);
    }

    // Frosted transition overlay between Level 1 and Level 2
    if (state.transitionAlpha > 0.01) {
      ctx.fillStyle = `rgba(165, 243, 252, ${state.transitionAlpha * 0.92})`;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.restore();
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
