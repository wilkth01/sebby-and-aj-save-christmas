// Sebby & AJ Save Christmas! — Full Storybook Platformer Engine
(function () {
  const W = 1280;
  const H = 720;
  const GRAVITY = 1440;
  const MAX_FALL = 880;

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // UI elements
  const hudEl = document.getElementById('hud');
  const hudChapter = document.getElementById('hud-chapter');
  const hudPresents = document.getElementById('hud-presents');
  const hudStars = document.getElementById('hud-stars');
  const bossBarWrap = document.getElementById('boss-bar-wrap');
  const bossBarFill = document.getElementById('boss-bar-fill');
  const btnSwapHero = document.getElementById('btn-swap-hero');
  const swapHeroLabel = document.getElementById('swap-hero-label');
  const btnTouchToggle = document.getElementById('btn-touch-toggle');
  const btnVoiceToggle = document.getElementById('btn-voice-toggle');
  const btnMusicToggle = document.getElementById('btn-music-toggle');
  const btnHome = document.getElementById('btn-home');
  const storyBanner = document.getElementById('story-banner');
  const storyAvatar = document.getElementById('story-avatar');
  const storySpeaker = document.getElementById('story-speaker');
  const storyLine = document.getElementById('story-line');
  const titleScreen = document.getElementById('title-screen');
  const victoryScreen = document.getElementById('victory-screen');
  const victoryPresents = document.getElementById('victory-presents');
  const victoryStars = document.getElementById('victory-stars');
  const touchControls = document.getElementById('touch-controls');

  // ==================== ASSET LOADER ====================
  const SPRITES = {};
  const SPRITE_FILES = {
    sebby: 'assets/sprites/sebby.png',
    aj: 'assets/sprites/aj.png',
    ollie: 'assets/sprites/ollie.png',
    aristotle: 'assets/sprites/aristotle.png',
    grammy: 'assets/sprites/grammy.png',
    poppop: 'assets/sprites/poppop.png',
    elf: 'assets/sprites/elf.png',
    fox: 'assets/sprites/fox.png',
    george: 'assets/sprites/george.png',
    bg: 'assets/sprites/bg_wonderland.jpg'
  };

  Object.entries(SPRITE_FILES).forEach(([key, src]) => {
    const img = new Image();
    img.src = src;
    SPRITES[key] = img;
  });

  // ==================== INPUT STATE ====================
  const keys = {};
  const justPressed = {};
  const touchState = { left: false, right: false, jump: false, power: false };
  let touchJustJump = false;
  let touchJustPower = false;

  const BLOCKED_SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space']);

  window.addEventListener('keydown', (e) => {
    if (BLOCKED_SCROLL_KEYS.has(e.code)) e.preventDefault();
    if (!keys[e.code]) {
      justPressed[e.code] = true;
    }
    keys[e.code] = true;

    // Quick swap hero in 1P mode
    if (state.mode === 'play' && !state.twoPlayer && (e.code === 'KeyC' || e.code === 'Tab')) {
      e.preventDefault();
      swapLeadHero();
    }
    // Space launches fireworks on victory screen!
    if (state.mode === 'victory' && e.code === 'Space') {
      spawnFirework(200 + Math.random() * 880, 100 + Math.random() * 240);
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // Touch button bindings
  document.querySelectorAll('.touch-btn').forEach((btn) => {
    const action = btn.dataset.key;
    const press = (ev) => {
      ev.preventDefault();
      btn.classList.add('pressed');
      if (action === 'jump' && !touchState.jump) touchJustJump = true;
      if (action === 'power' && !touchState.power) touchJustPower = true;
      touchState[action] = true;
    };
    const release = (ev) => {
      ev.preventDefault();
      btn.classList.remove('pressed');
      touchState[action] = false;
    };
    btn.addEventListener('pointerdown', press);
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointerleave', release);
    btn.addEventListener('pointercancel', release);
  });

  // ==================== GAME STATE ====================
  const state = {
    mode: 'title', // 'title', 'play', 'transition', 'victory'
    twoPlayer: false,
    leadHero: 0, // 0 = Sebby, 1 = AJ
    levelIdx: 0,
    level: null,
    cameraX: 0,
    time: 0,
    presents: 0,
    stars: 0,
    players: [],
    starsList: [],
    presentsList: [],
    enemies: [],
    helpers: [],
    springs: [],
    platforms: [],
    particles: [],
    popups: [],
    snowflakes: [],
    soundwaves: [],
    magicSnowballs: [],
    boss: null,
    introFlyby: null,
    cocoaBoostTimer: 0,
    bannerTimer: 0,
    transitionTimer: 0,
    shakeTimer: 0,
    victoryTimer: 0,
    touchVisible: 'ontouchstart' in window || navigator.maxTouchPoints > 0
  };

  // Pre-seed drifting snowflakes (3 parallax depth layers)
  for (let i = 0; i < 110; i++) {
    state.snowflakes.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 1.5 + Math.random() * 3.8,
      speedY: 22 + Math.random() * 58,
      drift: (Math.random() - 0.5) * 32,
      phase: Math.random() * Math.PI * 2,
      depth: 0.3 + Math.random() * 0.9
    });
  }

  // ==================== PLAYER FACTORY ====================
  function createHero(id, x, y) {
    const isSebby = id === 'sebby';
    return {
      id,
      name: isSebby ? 'Sebby' : 'AJ',
      sprite: id,
      x,
      y,
      w: isSebby ? 64 : 58,
      h: isSebby ? 84 : 78,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBuffer: 0,
      jumpsLeft: 2,
      squashX: 1,
      squashY: 1,
      runPhase: 0,
      powerTimer: 0,
      powerCooldown: 0,
      invulnTimer: 0,
      bubbleTimer: 0,
      bubbleStartX: x,
      bubbleStartY: y,
      bubbleTargetX: x,
      bubbleTargetY: y,
      safeX: x,
      safeY: y,
      color: isSebby ? '#3db8ff' : '#ff6b2b',
      accent: isSebby ? '#ffd94a' : '#ffbe3b'
    };
  }

  // ==================== STORY BANNER ====================
  function showBanner(speaker, spriteKey, line, duration = 4.4, voicePitch = 1.15) {
    storySpeaker.textContent = speaker;
    storyLine.textContent = line;
    if (SPRITE_FILES[spriteKey]) {
      storyAvatar.src = SPRITE_FILES[spriteKey];
      storyAvatar.alt = speaker;
    }
    storyBanner.classList.remove('hidden');
    state.bannerTimer = duration;
    window.ChristmasAudio.speak(line, voicePitch, 1.03);
  }

  function swapLeadHero() {
    state.leadHero = state.leadHero === 0 ? 1 : 0;
    const p = state.players[state.leadHero];
    updateSwapButton();
    if (p) {
      spawnSparkleBurst(p.x + p.w / 2, p.y + p.h / 2, p.accent, 14);
      addPopup(p.x + p.w / 2, p.y - 10, `${p.name.toUpperCase()} GO!`, p.accent);
      window.ChristmasAudio.sfxStar();
    }
  }

  function updateSwapButton() {
    if (state.twoPlayer) {
      btnSwapHero.classList.add('hidden');
      return;
    }
    btnSwapHero.classList.remove('hidden');
    if (state.leadHero === 0) {
      swapHeroLabel.textContent = '⚡ Sebby Leading';
      btnSwapHero.classList.remove('aj-active');
    } else {
      swapHeroLabel.textContent = '⭐ AJ Leading';
      btnSwapHero.classList.add('aj-active');
    }
  }

  // ==================== PARTICLES & POPUPS ====================
  function spawnSparkleBurst(x, y, color = '#ffe066', count = 16, speed = 220) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 45,
        r: 3 + Math.random() * 5,
        color,
        life: 0.55 + Math.random() * 0.45,
        maxLife: 1.0,
        gravity: 340,
        star: Math.random() > 0.35
      });
    }
  }

  function spawnConfetti(x, y, count = 28) {
    const colors = ['#ff4d6d', '#ffd447', '#3db8ff', '#4ce088', '#ff8c42', '#d27bff', '#ffffff'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 290;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 130,
        r: 4 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 0.9 + Math.random() * 0.7,
        maxLife: 1.6,
        gravity: 380,
        star: i % 3 === 0
      });
    }
  }

  function spawnFirework(x, y) {
    const palettes = [
      ['#ffd447', '#ff595e', '#fff6cc'],
      ['#54c6ff', '#72efdd', '#ffffff'],
      ['#ff70a6', '#ffd670', '#c77dff'],
      ['#52b788', '#ff4d6d', '#ffe169']
    ];
    const pal = palettes[Math.floor(Math.random() * palettes.length)];
    for (let i = 0; i < 42; i++) {
      const a = (Math.PI * 2 * i) / 42 + (Math.random() - 0.5) * 0.15;
      const spd = 90 + Math.random() * 240;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3.5 + Math.random() * 4.5,
        color: pal[i % pal.length],
        life: 0.9 + Math.random() * 0.6,
        maxLife: 1.5,
        gravity: 160,
        star: true
      });
    }
    window.ChristmasAudio.sfxFirework();
  }

  function addPopup(x, y, text, color = '#ffe566') {
    state.popups.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
  }

  // ==================== LEVEL LOADER ====================
  function loadLevel(idx) {
    state.levelIdx = idx;
    const def = window.GAME_LEVELS[idx];
    state.level = def;
    state.cameraX = 0;
    state.cocoaBoostTimer = 0;
    state.particles = [];
    state.popups = [];
    state.soundwaves = [];
    state.magicSnowballs = [];
    state.boss = null;
    state.introFlyby = null;

    // Deep clone mutable arrays
    state.platforms = def.platforms.map((p) => ({ ...p, bounceAnim: 0 }));
    state.springs = def.springs.map((s) => ({ ...s, anim: 0 }));
    state.starsList = def.stars.map((st, i) => ({ ...st, collected: false, phase: i * 0.5 }));
    state.presentsList = def.presents.map((pr, i) => ({ ...pr, collected: false, phase: i * 0.9, vy: 0, falling: false }));
    state.enemies = def.enemies.map((e) => ({
      ...e,
      w: 58,
      h: 64,
      dir: 1,
      alive: true,
      phase: Math.random() * 6
    }));
    state.helpers = def.helpers.map((h) => ({
      ...h,
      baseY: h.y,
      phase: Math.random() * 6,
      facing: 1,
      vx: 0,
      barkCooldown: 0,
      tossCooldown: 2.2,
      sniffsDone: false
    }));

    // Spawn Sebby & AJ
    const sx = def.spawn.x;
    const sy = def.spawn.y;
    state.players = [
      createHero('sebby', sx, sy),
      createHero('aj', sx - 58, sy + 6)
    ];

    hudChapter.textContent = def.title;
    updateHudCounts();
    updateSwapButton();

    if (def.hasIntroFlyby) {
      state.introFlyby = { x: 1340, y: 155, active: true };
      showBanner('Silly George', 'george', "Hehehe! ALL the Christmas presents are MINE!", 4.2, 0.82);
    } else if (def.isBoss) {
      bossBarWrap.classList.remove('hidden');
      initBoss();
      window.ChristmasAudio.startMusic('boss');
      showBanner('Silly George', 'george', "Aha! You'll NEVER catch my Present-Snatcher 3000!", 4.4, 0.82);
    } else {
      bossBarWrap.classList.add('hidden');
      showBanner('Sebby & AJ', state.leadHero === 0 ? 'sebby' : 'aj', def.subtitle, 3.6, 1.25);
    }
  }

  function initBoss() {
    state.boss = {
      x: 640,
      y: 165,
      w: 215,
      h: 195,
      hp: 5,
      maxHp: 5,
      vx: 165,
      targetY: 165,
      dizzyTimer: 0,
      invulnTimer: 0,
      dropTimer: 1.9,
      swoopTimer: 5.5,
      swooping: false,
      facing: -1,
      snowballs: [],
      defeated: false
    };
    updateBossBar();
  }

  function updateBossBar() {
    if (!state.boss) return;
    const pct = Math.max(0, (state.boss.hp / state.boss.maxHp) * 100);
    bossBarFill.style.width = `${pct}%`;
  }

  function updateHudCounts() {
    hudPresents.textContent = String(state.presents);
    hudStars.textContent = String(state.stars);
  }

  // ==================== START / RESET ====================
  function startGame(twoPlayer) {
    window.ChristmasAudio.init();
    state.twoPlayer = twoPlayer;
    state.leadHero = 0;
    state.presents = 0;
    state.stars = 0;
    state.mode = 'play';
    titleScreen.classList.add('hidden');
    victoryScreen.classList.add('hidden');
    hudEl.classList.remove('hidden');
    bossBarWrap.classList.add('hidden');
    if (state.touchVisible) {
      touchControls.classList.remove('hidden');
    }
    window.ChristmasAudio.startMusic('adventure');
    loadLevel(0);
  }

  function goHome() {
    state.mode = 'title';
    hudEl.classList.add('hidden');
    storyBanner.classList.add('hidden');
    victoryScreen.classList.add('hidden');
    touchControls.classList.add('hidden');
    titleScreen.classList.remove('hidden');
    window.ChristmasAudio.stopMusic();
  }

  // Button wiring
  document.getElementById('btn-start-1p').addEventListener('click', () => startGame(false));
  document.getElementById('btn-start-2p').addEventListener('click', () => startGame(true));
  document.getElementById('btn-play-again').addEventListener('click', () => startGame(state.twoPlayer));
  document.getElementById('btn-firework').addEventListener('click', () => {
    spawnFirework(180 + Math.random() * 920, 90 + Math.random() * 240);
  });
  btnSwapHero.addEventListener('click', swapLeadHero);
  btnHome.addEventListener('click', goHome);
  btnTouchToggle.addEventListener('click', () => {
    state.touchVisible = !state.touchVisible;
    touchControls.classList.toggle('hidden', !state.touchVisible || state.mode !== 'play');
  });
  btnMusicToggle.addEventListener('click', () => {
    const on = window.ChristmasAudio.toggleMusic();
    btnMusicToggle.textContent = on ? '🔊' : '🔇';
  });
  btnVoiceToggle.addEventListener('click', () => {
    const on = window.ChristmasAudio.toggleVoice();
    btnVoiceToggle.textContent = on ? '🗣️' : '🤫';
  });

  // Clicking canvas on victory screen fires fireworks right where they click!
  canvas.addEventListener('pointerdown', (e) => {
    if (state.mode === 'victory') {
      const rect = canvas.getBoundingClientRect();
      const cx = ((e.clientX - rect.left) / rect.width) * W;
      const cy = ((e.clientY - rect.top) / rect.height) * H;
      spawnFirework(cx, Math.min(cy, 440));
    }
  });

  // ==================== COLLISION HELPERS ====================
  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // ==================== SUPERHERO POWER ACTIVATION ====================
  function triggerHeroPower(p) {
    if (p.powerCooldown > 0 || p.bubbleTimer > 0) return;
    p.powerCooldown = 1.45;
    p.powerTimer = 0.42;
    p.invulnTimer = Math.max(p.invulnTimer, 0.55);

    if (p.id === 'sebby') {
      // Electric Lightning Dash!
      p.vx = p.facing * 690;
      p.vy = Math.min(p.vy, -120);
      p.squashX = 1.32;
      p.squashY = 0.78;
      window.ChristmasAudio.sfxDash();
      spawnSparkleBurst(p.x + p.w / 2, p.y + p.h / 2, '#ffe14d', 18, 240);
      addPopup(p.x + p.w / 2, p.y - 12, '⚡ LIGHTNING DASH!', '#ffe14d');
    } else {
      // AJ's Rainbow Star-Bounce Shield!
      p.vy = -780;
      p.jumpsLeft = 1;
      p.squashX = 0.78;
      p.squashY = 1.32;
      window.ChristmasAudio.sfxStarBounce();
      spawnSparkleBurst(p.x + p.w / 2, p.y + p.h / 2, '#ff8844', 22, 260);
      addPopup(p.x + p.w / 2, p.y - 12, '⭐ STAR BOUNCE!', '#ffbe3b');
      // Pop nearby snowbots!
      state.enemies.forEach((en) => {
        if (!en.alive) return;
        const dx = (en.x + en.w / 2) - (p.x + p.w / 2);
        const dy = (en.y + en.h / 2) - (p.y + p.h / 2);
        if (Math.hypot(dx, dy) < 175) {
          popEnemy(en);
        }
      });
    }
  }

  function popEnemy(en) {
    if (!en.alive) return;
    en.alive = false;
    window.ChristmasAudio.sfxPopEnemy();
    spawnConfetti(en.x + en.w / 2, en.y + en.h / 2, 26);
    addPopup(en.x + en.w / 2, en.y - 10, 'POOF! +🎁', '#7ef9ff');
    // Pop out a shiny rescued present!
    state.presentsList.push({
      x: en.x + en.w / 2,
      y: en.y + 8,
      color: Math.floor(Math.random() * 3),
      collected: false,
      phase: 0,
      vy: -260,
      falling: true
    });
  }

  // ==================== UPDATE PLAYER ====================
  function getPlayerControls(playerIdx) {
    if (state.twoPlayer) {
      if (playerIdx === 0) {
        // Sebby (P1): Arrow keys + Space + Shift/Enter
        return {
          left: !!keys['ArrowLeft'],
          right: !!keys['ArrowRight'],
          jumpDown: !!(keys['ArrowUp'] || keys['Space']),
          jumpPressed: !!(justPressed['ArrowUp'] || justPressed['Space']),
          powerPressed: !!(justPressed['ShiftRight'] || justPressed['ShiftLeft'] || justPressed['Enter'])
        };
      } else {
        // AJ (P2): WASD + E/Q
        return {
          left: !!keys['KeyA'],
          right: !!keys['KeyD'],
          jumpDown: !!keys['KeyW'],
          jumpPressed: !!justPressed['KeyW'],
          powerPressed: !!(justPressed['KeyE'] || justPressed['KeyQ'])
        };
      }
    } else {
      // 1-Player: Active lead hero gets Arrows OR WASD + Space + Touch!
      if (playerIdx === state.leadHero) {
        return {
          left: !!(keys['ArrowLeft'] || keys['KeyA'] || touchState.left),
          right: !!(keys['ArrowRight'] || keys['KeyD'] || touchState.right),
          jumpDown: !!(keys['ArrowUp'] || keys['KeyW'] || keys['Space'] || touchState.jump),
          jumpPressed: !!(justPressed['ArrowUp'] || justPressed['KeyW'] || justPressed['Space'] || touchJustJump),
          powerPressed: !!(justPressed['ShiftLeft'] || justPressed['ShiftRight'] || justPressed['Enter'] || justPressed['KeyE'] || justPressed['KeyQ'] || touchJustPower)
        };
      }
      return null; // AI Companion brother!
    }
  }

  function updatePlayer(p, idx, dt) {
    // Bubble rescue float-back (ZERO frustration for kindergarteners!)
    if (p.bubbleTimer > 0) {
      p.bubbleTimer -= dt;
      const t = 1 - Math.max(0, p.bubbleTimer / 0.95);
      const ease = 1 - Math.pow(1 - t, 3);
      p.x = p.bubbleStartX + (p.bubbleTargetX - p.bubbleStartX) * ease;
      p.y = p.bubbleStartY + (p.bubbleTargetY - p.bubbleStartY) * ease - Math.sin(t * Math.PI) * 70;
      p.vx = 0;
      p.vy = 0;
      if (p.bubbleTimer <= 0) {
        p.invulnTimer = 1.6;
        p.jumpsLeft = 2;
        spawnSparkleBurst(p.x + p.w / 2, p.y + p.h / 2, '#99e6ff', 14);
      }
      return;
    }

    if (p.powerTimer > 0) p.powerTimer -= dt;
    if (p.powerCooldown > 0) p.powerCooldown -= dt;
    if (p.invulnTimer > 0) p.invulnTimer -= dt;

    const ctrl = getPlayerControls(idx);
    const boostMult = state.cocoaBoostTimer > 0 ? 1.28 : 1.0;
    const moveSpeed = 335 * boostMult;
    const jumpVel = state.cocoaBoostTimer > 0 ? -700 : -645;

    let moveDir = 0;
    let wantJump = false;

    if (ctrl) {
      if (ctrl.left) moveDir -= 1;
      if (ctrl.right) moveDir += 1;
      if (ctrl.jumpPressed) p.jumpBuffer = 0.17;
      if (ctrl.powerPressed) triggerHeroPower(p);
      wantJump = p.jumpBuffer > 0;
    } else {
      // Joyful AI Companion Brother in 1P mode!
      const leader = state.players[state.leadHero];
      const desiredX = leader.x - leader.facing * 68;
      const dx = desiredX - p.x;
      if (Math.abs(dx) > 22) {
        moveDir = dx > 0 ? 1 : -1;
      }
      // Jump if leader is higher or over a gap
      if ((leader.y < p.y - 55 && p.onGround) || (!leader.onGround && p.onGround && Math.abs(dx) < 120)) {
        p.jumpBuffer = 0.12;
        wantJump = true;
      }
      // If companion somehow gets far away, swoosh right to brother in a magic star-bubble!
      if (Math.hypot(leader.x - p.x, leader.y - p.y) > 440) {
        startBubbleRescue(p, leader.x - leader.facing * 50, leader.y - 30);
        return;
      }
    }

    if (p.jumpBuffer > 0) p.jumpBuffer -= dt;
    if (p.onGround) {
      p.coyoteTimer = 0.18;
      p.jumpsLeft = 2;
    } else if (p.coyoteTimer > 0) {
      p.coyoteTimer -= dt;
    }

    // Horizontal movement (unless Sebby is mid-dash)
    if (!(p.id === 'sebby' && p.powerTimer > 0.15)) {
      const targetVx = moveDir * moveSpeed;
      const accel = p.onGround ? 2400 : 1650;
      if (p.vx < targetVx) p.vx = Math.min(targetVx, p.vx + accel * dt);
      if (p.vx > targetVx) p.vx = Math.max(targetVx, p.vx - accel * dt);
    } else {
      // Sparkle trail during Sebby's Lightning Dash
      if (Math.random() < 0.7) {
        state.particles.push({
          x: p.x + p.w / 2,
          y: p.y + p.h * 0.55 + (Math.random() - 0.5) * 24,
          vx: -p.vx * 0.15,
          vy: (Math.random() - 0.5) * 50,
          r: 4 + Math.random() * 4,
          color: '#ffe45e',
          life: 0.35,
          maxLife: 0.35,
          gravity: 0,
          star: true
        });
      }
    }

    if (moveDir !== 0) {
      p.facing = moveDir;
      p.runPhase += dt * (p.onGround ? 14 : 6);
    }

    // Rainbow cocoa boost sparkles!
    if (state.cocoaBoostTimer > 0 && Math.random() < 0.5) {
      const rColors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#c77dff'];
      state.particles.push({
        x: p.x + p.w / 2,
        y: p.y + p.h * 0.6,
        vx: -p.vx * 0.15 + (Math.random() - 0.5) * 30,
        vy: -20 - Math.random() * 30,
        r: 4,
        color: rColors[Math.floor(Math.random() * rColors.length)],
        life: 0.45,
        maxLife: 0.45,
        gravity: 40,
        star: true
      });
    }

    // Jumping (Coyote + Double Jump!)
    if (wantJump) {
      if (p.coyoteTimer > 0) {
        p.vy = jumpVel;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBuffer = 0;
        p.jumpsLeft = 1;
        p.squashX = 0.82;
        p.squashY = 1.24;
        window.ChristmasAudio.sfxJump(false);
        spawnSparkleBurst(p.x + p.w / 2, p.y + p.h, '#ffffff', 6, 90);
      } else if (p.jumpsLeft > 0) {
        p.vy = jumpVel * 0.92;
        p.jumpBuffer = 0;
        p.jumpsLeft = 0;
        p.squashX = 0.8;
        p.squashY = 1.26;
        window.ChristmasAudio.sfxJump(true);
        spawnSparkleBurst(p.x + p.w / 2, p.y + p.h, p.accent, 12, 140);
      }
    }

    // Gravity
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

    // Move X & clamp to level bounds
    p.x += p.vx * dt;
    const minX = state.level.isBoss ? 12 : Math.max(8, state.cameraX - 40);
    const maxX = state.level.width - p.w - 12;
    if (p.x < minX) { p.x = minX; p.vx = 0; }
    if (p.x > maxX) { p.x = maxX; p.vx = 0; }

    // Move Y & Platform Collisions (one-way floating ledges, solid ground!)
    const prevBottom = p.y + p.h;
    p.y += p.vy * dt;
    const wasOnGround = p.onGround;
    p.onGround = false;

    for (const plat of state.platforms) {
      if (p.x + p.w - 10 > plat.x && p.x + 10 < plat.x + plat.w) {
        if (p.vy >= 0 && prevBottom <= plat.y + 18 && p.y + p.h >= plat.y) {
          p.y = plat.y - p.h;
          if (plat.bouncy) {
            // Arctic Fox Magic Cloud bounce!
            p.vy = -780;
            p.jumpsLeft = 1;
            p.squashX = 0.78;
            p.squashY = 1.28;
            plat.bounceAnim = 1.0;
            window.ChristmasAudio.sfxSpring();
            spawnSparkleBurst(p.x + p.w / 2, plat.y, '#9beeff', 14, 150);
          } else {
            p.vy = 0;
            p.onGround = true;
            if (!wasOnGround) {
              p.squashX = 1.22;
              p.squashY = 0.82;
            }
            if (plat.kind === 'ground') {
              p.safeX = Math.max(plat.x + 24, Math.min(plat.x + plat.w - p.w - 24, p.x));
              p.safeY = plat.y - p.h - 4;
            }
          }
        }
      }
    }

    // Spring pads!
    for (const sp of state.springs) {
      const box = { x: sp.x - 30, y: sp.y - 10, w: 60, h: 38 };
      if (rectsOverlap(p, box) && p.vy >= -80) {
        p.vy = sp.power;
        p.onGround = false;
        p.jumpsLeft = 1;
        p.squashX = 0.75;
        p.squashY = 1.35;
        sp.anim = 1.0;
        window.ChristmasAudio.sfxSpring();
        spawnSparkleBurst(sp.x, sp.y, '#ff6b6b', 16, 190);
        if (sp.label) {
          addPopup(sp.x, sp.y - 30, '🚀 ' + sp.label, '#ffe14d');
        }
      }
    }

    // Fell into snowdrift -> friendly Magic Star-Bubble rescue!
    if (p.y > H + 40) {
      const partner = state.players[idx === 0 ? 1 : 0];
      const tx = (partner && partner.bubbleTimer <= 0 && partner.y < H - 80) ? partner.x : p.safeX;
      const ty = (partner && partner.bubbleTimer <= 0 && partner.y < H - 80) ? partner.y - 25 : p.safeY;
      startBubbleRescue(p, tx, ty);
    }

    // Smoothly relax squash & stretch
    p.squashX += (1 - p.squashX) * Math.min(1, dt * 12);
    p.squashY += (1 - p.squashY) * Math.min(1, dt * 12);
  }

  function startBubbleRescue(p, targetX, targetY) {
    p.bubbleTimer = 0.95;
    p.bubbleStartX = p.x;
    p.bubbleStartY = Math.min(H - 20, p.y);
    p.bubbleTargetX = targetX;
    p.bubbleTargetY = targetY;
    window.ChristmasAudio.sfxBubbleRescue();
    addPopup(targetX + p.w / 2, targetY - 24, '✨ STAR BUBBLE!', '#a8efff');
  }

  // ==================== UPDATE HELPERS ====================
  function updateHelpers(dt) {
    const leader = state.players[state.leadHero];

    for (const h of state.helpers) {
      h.phase += dt * 3.2;

      if (h.floating) {
        h.y = h.baseY + Math.sin(h.phase) * 10;
      }

      // Check greeting trigger
      if (!h.triggered && h.line) {
        for (const p of state.players) {
          if (Math.hypot((p.x + p.w / 2) - (h.x + h.w / 2), (p.y + p.h / 2) - (h.y + h.h / 2)) < 175) {
            h.triggered = true;
            showBanner(h.name, h.sprite, h.line, 4.6, h.voicePitch || 1.15);
            spawnSparkleBurst(h.x + h.w / 2, h.y + h.h / 2, '#ffe466', 20, 180);

            if (h.role === 'grammy_cocoa') {
              state.cocoaBoostTimer = 14.0;
              window.ChristmasAudio.sfxCocoaBoost();
              addPopup(h.x + h.w / 2, h.y - 20, '☕ RAINBOW COCOA BOOST!', '#ff99cc');
            } else if (h.role === 'poppop_launch') {
              window.ChristmasAudio.sfxCocoaBoost();
              addPopup(h.x + h.w / 2, h.y - 20, '🍬 CANDY LAUNCH READY!', '#ff6b6b');
            } else if (h.role === 'ollie_companion') {
              window.ChristmasAudio.sfxBark(true);
              addPopup(h.x + h.w / 2, h.y - 20, '🐶 WOOF! SUPER BOUNCE!', '#ffd447');
            } else if (h.role === 'aristotle_scout') {
              window.ChristmasAudio.sfxBark(false);
              addPopup(h.x + h.w / 2, h.y - 20, '🐾 BONUS PRESENTS!', '#ffd447');
              // Aristotle sniffs out 3 surprise presents!
              for (let k = 0; k < 3; k++) {
                state.presentsList.push({
                  x: h.x + 110 + k * 75,
                  y: 520,
                  color: k % 3,
                  collected: false,
                  phase: k,
                  vy: -320 - k * 45,
                  falling: true
                });
              }
            } else if (h.role === 'fox_clouds') {
              window.ChristmasAudio.sfxCocoaBoost();
              addPopup(h.x + h.w / 2, h.y - 20, '🦊 MAGIC CLOUDS!', '#9beeff');
            }
          }
        }
      }

      // Ollie follows along on Chapter 2 ground, bounces players high, and barks at snow-bots!
      if (h.role === 'ollie_companion' && h.triggered) {
        const targetX = Math.max(200, Math.min(state.level.width - 220, leader.x + 70));
        // Keep Ollie on ground segments cleanly
        const dx = targetX - h.x;
        if (Math.abs(dx) > 26) {
          h.facing = dx > 0 ? 1 : -1;
          h.x += h.facing * Math.min(Math.abs(dx), 260 * dt);
        }
        // Gentle hop over gaps
        const onGap = (h.x > 1160 && h.x < 1320) || (h.x > 2130 && h.x < 2290);
        h.y = onGap ? h.baseY - 45 - Math.abs(Math.sin(h.phase * 2.5)) * 28 : h.baseY - Math.abs(Math.sin(h.phase * 2.2)) * 8;

        // Ollie's super-fluffy back bounce!
        for (const p of state.players) {
          if (p.vy > 0 && rectsOverlap(p, { x: h.x + 10, y: h.y, w: h.w - 20, h: 42 })) {
            p.vy = -900;
            p.jumpsLeft = 1;
            p.squashX = 0.78;
            p.squashY = 1.3;
            window.ChristmasAudio.sfxBark(true);
            window.ChristmasAudio.sfxSpring();
            spawnSparkleBurst(h.x + h.w / 2, h.y + 10, '#ffd447', 16, 190);
            addPopup(h.x + h.w / 2, h.y - 16, '🐶 OLLIE BOUNCE!', '#ffd447');
          }
        }

        // Ollie barks at nearby snowbots!
        if (h.barkCooldown > 0) h.barkCooldown -= dt;
        if (h.barkCooldown <= 0) {
          for (const en of state.enemies) {
            if (en.alive && Math.abs(en.x - h.x) < 170) {
              h.barkCooldown = 1.6;
              window.ChristmasAudio.sfxBark(true);
              state.soundwaves.push({ x: h.x + h.w / 2, y: h.y + 30, r: 12, maxR: 160, life: 0.45, color: '#ffd447' });
              addPopup(h.x + h.w / 2, h.y - 25, 'WOOF!!', '#ffe066');
              popEnemy(en);
              break;
            }
          }
        }
      }

      // Aristotle bounds ahead toward the fort in Chapter 3!
      if (h.role === 'aristotle_scout' && h.triggered) {
        if (h.x < 2920) {
          h.x += 235 * dt;
          h.facing = 1;
          h.y = h.baseY - Math.abs(Math.sin(h.phase * 3)) * 12;
        }
      }

      // Boss Arena Helpers!
      if (state.level.isBoss && state.boss && !state.boss.defeated) {
        if (h.role === 'boss_snowball') {
          h.tossCooldown -= dt;
          if (h.tossCooldown <= 0 && state.magicSnowballs.length < 2) {
            h.tossCooldown = 4.6;
            const targetX = 300 + Math.random() * 680;
            state.magicSnowballs.push({
              x: h.x,
              y: h.y + 24,
              vx: (targetX - h.x) * 0.8,
              vy: -360,
              r: 22,
              homing: false,
              life: 9.0
            });
            addPopup(h.x, h.y - 16, '✨ MAGIC SNOWBALL!', '#99f0ff');
            window.ChristmasAudio.sfxStar();
          }
        } else if (h.role === 'boss_dog_left' || h.role === 'boss_dog_right') {
          const minX = h.role === 'boss_dog_left' ? 210 : 720;
          const maxX = h.role === 'boss_dog_left' ? 540 : 1010;
          h.x += h.facing * 75 * dt;
          if (h.x < minX) { h.x = minX; h.facing = 1; }
          if (h.x > maxX) { h.x = maxX; h.facing = -1; }
          h.y = h.baseY - Math.abs(Math.sin(h.phase * 2.5)) * 7;

          // Ollie & Aristotle bounce players up in the boss arena too!
          for (const p of state.players) {
            if (p.vy > 0 && rectsOverlap(p, { x: h.x + 8, y: h.y, w: h.w - 16, h: 38 })) {
              p.vy = -880;
              p.jumpsLeft = 1;
              window.ChristmasAudio.sfxBark(h.role === 'boss_dog_left');
              window.ChristmasAudio.sfxSpring();
              addPopup(h.x + h.w / 2, h.y - 14, h.role === 'boss_dog_left' ? '🐶 WOOF!' : '🐾 ARF!', '#ffd447');
            }
          }
        }
      }
    }
  }

  // ==================== UPDATE BOSS (SILLY GEORGE!) ====================
  function updateBoss(dt) {
    const b = state.boss;
    if (!b || b.defeated) return;

    if (b.dizzyTimer > 0) b.dizzyTimer -= dt;
    if (b.invulnTimer > 0) b.invulnTimer -= dt;

    // Playful hover & periodic low swoop (when Ollie/Aristotle bark!)
    b.swoopTimer -= dt;
    if (b.swoopTimer <= 0) {
      b.swooping = !b.swooping;
      b.swoopTimer = b.swooping ? 3.2 : 4.2;
      if (b.swooping) {
        window.ChristmasAudio.sfxBark(true);
        addPopup(b.x + b.w / 2, b.y - 14, 'WHOA! LOW SWOOP!', '#ff9cf0');
      }
    }

    const desiredY = b.swooping ? 305 : 145 + Math.sin(state.time * 2.6) * 28;
    b.y += (desiredY - b.y) * Math.min(1, dt * 3.5);

    const speedBoost = 1 + (b.maxHp - b.hp) * 0.12;
    if (b.dizzyTimer <= 0) {
      b.x += b.vx * speedBoost * dt;
      if (b.x < 170) { b.x = 170; b.vx = Math.abs(b.vx); b.facing = 1; }
      if (b.x > W - b.w - 170) { b.x = W - b.w - 170; b.vx = -Math.abs(b.vx); b.facing = -1; }
    }

    // George drops goofy bouncy snowballs!
    b.dropTimer -= dt;
    if (b.dropTimer <= 0 && b.dizzyTimer <= 0) {
      b.dropTimer = 2.3;
      b.snowballs.push({
        x: b.x + b.w / 2,
        y: b.y + b.h - 20,
        vx: (Math.random() - 0.5) * 160,
        vy: 80,
        r: 18,
        bounces: 0
      });
    }

    // Update George's silly snowballs
    for (let i = b.snowballs.length - 1; i >= 0; i--) {
      const sb = b.snowballs[i];
      sb.vy += 650 * dt;
      sb.x += sb.vx * dt;
      sb.y += sb.vy * dt;
      if (sb.y + sb.r >= 600) {
        sb.y = 600 - sb.r;
        sb.vy = -340;
        sb.bounces++;
      }
      // Touching one gives a silly tickle bounce (no damage/death!)
      for (const p of state.players) {
        if (p.invulnTimer <= 0 && p.bubbleTimer <= 0) {
          const dist = Math.hypot((p.x + p.w / 2) - sb.x, (p.y + p.h / 2) - sb.y);
          if (dist < sb.r + 28) {
            if (p.powerTimer > 0) {
              // Hero power pops the snowball!
              spawnSparkleBurst(sb.x, sb.y, '#a8efff', 10);
              b.snowballs.splice(i, 1);
              break;
            } else {
              p.vy = -420;
              p.vx = (p.x + p.w / 2 < sb.x ? -240 : 240);
              p.invulnTimer = 1.4;
              window.ChristmasAudio.sfxJump(false);
              addPopup(p.x + p.w / 2, p.y - 12, 'BOING!', '#a8efff');
              spawnSparkleBurst(sb.x, sb.y, '#ffffff', 8);
              b.snowballs.splice(i, 1);
              break;
            }
          }
        }
      }
      if (sb && (sb.bounces > 2 || sb.x < -30 || sb.x > W + 30)) {
        b.snowballs.splice(i, 1);
      }
    }

    // Update Magic Star-Snowballs (tossed by Elf & Arctic Fox — kids touch them to auto-bonk George!)
    for (let i = state.magicSnowballs.length - 1; i >= 0; i--) {
      const ms = state.magicSnowballs[i];
      ms.life -= dt;
      if (ms.homing) {
        const tx = b.x + b.w / 2;
        const ty = b.y + b.h / 2;
        const dx = tx - ms.x;
        const dy = ty - ms.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        ms.vx = (dx / dist) * 760;
        ms.vy = (dy / dist) * 760;
        ms.x += ms.vx * dt;
        ms.y += ms.vy * dt;
        if (Math.random() < 0.8) {
          state.particles.push({
            x: ms.x, y: ms.y, vx: 0, vy: 0, r: 5,
            color: '#ffe14d', life: 0.3, maxLife: 0.3, gravity: 0, star: true
          });
        }
        if (dist < 75) {
          bonkGeorge();
          state.magicSnowballs.splice(i, 1);
          continue;
        }
      } else {
        ms.vy += 680 * dt;
        ms.x += ms.vx * dt;
        ms.y += ms.vy * dt;
        if (ms.y + ms.r >= 600) {
          ms.y = 600 - ms.r;
          ms.vy = -210;
          ms.vx *= 0.72;
        }
        if (ms.x < 120) { ms.x = 120; ms.vx = Math.abs(ms.vx); }
        if (ms.x > W - 120) { ms.x = W - 120; ms.vx = -Math.abs(ms.vx); }

        // Hero touches Magic Star-Snowball -> launches it straight at George!
        for (const p of state.players) {
          if (p.bubbleTimer <= 0 && Math.hypot((p.x + p.w / 2) - ms.x, (p.y + p.h / 2) - ms.y) < ms.r + 42) {
            ms.homing = true;
            window.ChristmasAudio.sfxDash();
            addPopup(ms.x, ms.y - 20, '⭐ SUPER THROW!', '#ffe14d');
            break;
          }
        }
      }
      if (ms.life <= 0) {
        state.magicSnowballs.splice(i, 1);
      }
    }

    // Direct superhero bonk on George!
    if (b.invulnTimer <= 0) {
      const hitBox = { x: b.x + 22, y: b.y + 18, w: b.w - 44, h: b.h - 32 };
      for (const p of state.players) {
        if (p.bubbleTimer <= 0 && rectsOverlap(p, hitBox)) {
          p.vy = -660;
          p.jumpsLeft = 1;
          bonkGeorge();
          break;
        }
      }
    }
  }

  const GEORGE_QUIPS = [
    "HEY! Watch the mustache!!",
    "WHOA! That tickles!!",
    "OOPS! My presents are falling!",
    "WOOAAAH! Dizzy top hat!!",
    "OKAY, OKAY! MERRY CHRISTMAS!!"
  ];

  function bonkGeorge() {
    const b = state.boss;
    if (!b || b.invulnTimer > 0 || b.defeated) return;

    const hitIndex = b.maxHp - b.hp;
    b.hp = Math.max(0, b.hp - 1);
    b.invulnTimer = 1.35;
    b.dizzyTimer = 1.25;
    state.shakeTimer = 0.3;
    updateBossBar();
    window.ChristmasAudio.sfxBossBonk();
    spawnConfetti(b.x + b.w / 2, b.y + b.h / 2, 34);
    addPopup(b.x + b.w / 2, b.y - 10, '💥 BONK!!', '#ffe14d');

    const quip = GEORGE_QUIPS[Math.min(GEORGE_QUIPS.length - 1, hitIndex)];
    showBanner('Silly George', 'george', quip, 3.6, 0.88);

    // Shower rescued presents!
    for (let k = 0; k < 3; k++) {
      state.presentsList.push({
        x: Math.max(180, Math.min(W - 180, b.x + b.w / 2 + (k - 1) * 85)),
        y: b.y + b.h * 0.6,
        color: k % 3,
        collected: false,
        phase: k,
        vy: -260 - k * 40,
        falling: true
      });
    }

    if (b.hp <= 0) {
      b.defeated = true;
      b.snowballs = [];
      state.magicSnowballs = [];
      triggerVictory();
    }
  }

  function triggerVictory() {
    state.mode = 'victory';
    state.victoryTimer = 0;
    bossBarWrap.classList.add('hidden');
    touchControls.classList.add('hidden');
    storyBanner.classList.add('hidden');
    window.ChristmasAudio.startMusic('victory');

    // Bonus rescue presents!
    state.presents += 10;
    updateHudCounts();
    victoryPresents.textContent = String(state.presents);
    victoryStars.textContent = String(state.stars);

    setTimeout(() => {
      if (state.mode === 'victory') {
        victoryScreen.classList.remove('hidden');
        window.ChristmasAudio.speak('Merry Christmas, Sebby and AJ! You saved Christmas!', 1.2, 1.0);
      }
    }, 900);

    // Initial celebration fireworks!
    spawnFirework(300, 170);
    setTimeout(() => state.mode === 'victory' && spawnFirework(960, 150), 380);
    setTimeout(() => state.mode === 'victory' && spawnFirework(640, 120), 760);
  }

  // ==================== MAIN UPDATE LOOP ====================
  function update(dt) {
    state.time += dt;

    // Update drifting snow everywhere (title, gameplay, victory!)
    for (const sf of state.snowflakes) {
      sf.y += sf.speedY * dt;
      sf.x += (sf.drift + Math.sin(state.time * 1.3 + sf.phase) * 18) * dt;
      if (sf.y > H + 10) { sf.y = -10; sf.x = Math.random() * W; }
      if (sf.x < -10) sf.x = W + 10;
      if (sf.x > W + 10) sf.x = -10;
    }

    // Update particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    // Update popups
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pp = state.popups[i];
      pp.life -= dt;
      pp.y -= 52 * dt;
      if (pp.life <= 0) state.popups.splice(i, 1);
    }

    // Update soundwave rings (Ollie's bark!)
    for (let i = state.soundwaves.length - 1; i >= 0; i--) {
      const sw = state.soundwaves[i];
      sw.life -= dt;
      sw.r += 340 * dt;
      if (sw.life <= 0) state.soundwaves.splice(i, 1);
    }

    // Victory screen continuous gentle fireworks
    if (state.mode === 'victory') {
      state.victoryTimer += dt;
      if (Math.random() < dt * 0.95) {
        spawnFirework(160 + Math.random() * 960, 80 + Math.random() * 230);
      }
      clearJustPressed();
      return;
    }

    if (state.mode === 'transition') {
      state.transitionTimer -= dt;
      if (state.transitionTimer <= 0) {
        state.mode = 'play';
        loadLevel(state.levelIdx + 1);
      }
      clearJustPressed();
      return;
    }

    if (state.mode !== 'play') {
      clearJustPressed();
      return;
    }

    // Story banner countdown
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) {
        storyBanner.classList.add('hidden');
      }
    }
    if (state.cocoaBoostTimer > 0) state.cocoaBoostTimer -= dt;
    if (state.shakeTimer > 0) state.shakeTimer -= dt;

    // Intro flyby of George in Chapter 1
    if (state.introFlyby && state.introFlyby.active) {
      state.introFlyby.x -= 360 * dt;
      state.introFlyby.y = 145 + Math.sin(state.time * 5) * 18;
      if (Math.random() < 0.35) {
        state.particles.push({
          x: state.introFlyby.x + 150,
          y: state.introFlyby.y + 80,
          vx: 30, vy: 40, r: 4, color: '#d27bff', life: 0.45, maxLife: 0.45, gravity: 40, star: true
        });
      }
      if (state.introFlyby.x < -280) state.introFlyby.active = false;
    }

    // Relax platform/spring bounce animations
    state.platforms.forEach((pl) => { if (pl.bounceAnim > 0) pl.bounceAnim = Math.max(0, pl.bounceAnim - dt * 4); });
    state.springs.forEach((sp) => { if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt * 4.5); });

    // Update players
    state.players.forEach((p, idx) => updatePlayer(p, idx, dt));

    // In 2P mode, keep both brothers cheerfully on screen!
    if (state.twoPlayer && !state.level.isBoss) {
      const p0 = state.players[0];
      const p1 = state.players[1];
      const frontX = Math.max(p0.x, p1.x);
      const targetCam = Math.max(0, Math.min(state.level.width - W, frontX - W * 0.46));
      state.cameraX += (targetCam - state.cameraX) * Math.min(1, dt * 6);
      // If trailing brother falls off left edge, star-bubble zoom to brother!
      for (let i = 0; i < 2; i++) {
        const me = state.players[i];
        const bro = state.players[1 - i];
        if (me.bubbleTimer <= 0 && me.x < state.cameraX - 25 && bro.bubbleTimer <= 0) {
          startBubbleRescue(me, bro.x - 45, bro.y - 24);
        }
      }
    } else if (!state.level.isBoss) {
      const lead = state.players[state.leadHero];
      const targetCam = Math.max(0, Math.min(state.level.width - W, lead.x - W * 0.38));
      state.cameraX += (targetCam - state.cameraX) * Math.min(1, dt * 6.5);
    }

    // Collect Gold Stars
    for (const st of state.starsList) {
      if (st.collected) continue;
      for (const p of state.players) {
        if (p.bubbleTimer <= 0 && Math.hypot((p.x + p.w / 2) - st.x, (p.y + p.h / 2) - st.y) < 46) {
          st.collected = true;
          state.stars++;
          updateHudCounts();
          window.ChristmasAudio.sfxStar();
          spawnSparkleBurst(st.x, st.y, '#ffe45e', 10, 150);
          break;
        }
      }
    }

    // Collect Wrapped Presents
    for (const pr of state.presentsList) {
      if (pr.collected) continue;
      if (pr.falling) {
        pr.vy += 880 * dt;
        pr.y += pr.vy * dt;
        if (pr.y >= 565) {
          pr.y = 565;
          pr.vy = 0;
          pr.falling = false;
        }
      }
      for (const p of state.players) {
        if (p.bubbleTimer <= 0 && Math.hypot((p.x + p.w / 2) - pr.x, (p.y + p.h / 2) - pr.y) < 54) {
          pr.collected = true;
          state.presents++;
          updateHudCounts();
          window.ChristmasAudio.sfxPresent();
          spawnConfetti(pr.x, pr.y, 18);
          addPopup(pr.x, pr.y - 16, '🎁 +1 PRESENT!', '#ffe45e');
          break;
        }
      }
    }

    // Update goofy Wind-Up Snow-Bots
    for (const en of state.enemies) {
      if (!en.alive) continue;
      en.phase += dt * 5;
      en.x += en.dir * en.speed * dt;
      if (en.x < en.minX) { en.x = en.minX; en.dir = 1; }
      if (en.x > en.maxX) { en.x = en.maxX; en.dir = -1; }

      for (const p of state.players) {
        if (p.bubbleTimer > 0) continue;
        if (rectsOverlap(p, en)) {
          const stomping = p.vy > 40 && (p.y + p.h) < (en.y + en.h * 0.65);
          const powered = p.powerTimer > 0 || state.cocoaBoostTimer > 0;
          if (stomping || powered) {
            popEnemy(en);
            if (stomping) {
              p.vy = -520;
              p.jumpsLeft = 1;
            }
          } else if (p.invulnTimer <= 0) {
            // Kid-friendly gentle bounce! Never hurts or kills!
            p.vy = -440;
            p.vx = (p.x < en.x ? -260 : 260);
            p.invulnTimer = 1.6;
            window.ChristmasAudio.sfxJump(false);
            addPopup(p.x + p.w / 2, p.y - 14, 'BOING!', '#99e6ff');
          }
        }
      }
    }

    // Update Helpers & Boss
    updateHelpers(dt);
    if (state.level.isBoss) {
      updateBoss(dt);
    }

    // Check Chapter Goal Portal!
    if (!state.level.isBoss) {
      for (const p of state.players) {
        if (p.x + p.w / 2 >= state.level.goalX) {
          state.mode = 'transition';
          state.transitionTimer = 2.0;
          window.ChristmasAudio.sfxChapterClear();
          spawnConfetti(state.level.goalX, 470, 50);
          addPopup(state.level.goalX, 420, '🎄 CHAPTER CLEAR!', '#ffe45e');
          showBanner('Sebby & AJ', 'sebby', 'AWESOME JOB! On to the next Christmas adventure!', 2.2, 1.25);
          break;
        }
      }
    }

    clearJustPressed();
  }

  function clearJustPressed() {
    for (const k in justPressed) delete justPressed[k];
    touchJustJump = false;
    touchJustPower = false;
  }

  // ==================== RENDERING ====================
  function drawBackground() {
    const theme = state.level ? state.level.theme : 'starry';

    // Base rich winter sky image with subtle parallax!
    const bgImg = SPRITES.bg;
    if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
      const parallaxShift = (state.cameraX * 0.14) % W;
      ctx.drawImage(bgImg, -parallaxShift, 0, W, H);
      ctx.drawImage(bgImg, W - parallaxShift, 0, W, H);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, '#0a1638');
      grad.addColorStop(1, '#1c3b73');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }

    // Subtle atmospheric theme glaze per chapter
    const tints = {
      starry: 'rgba(10, 24, 58, 0.22)',
      candy: 'rgba(12, 46, 62, 0.24)',
      village: 'rgba(46, 28, 12, 0.20)',
      fort: 'rgba(38, 14, 62, 0.34)'
    };
    ctx.fillStyle = tints[theme] || tints.starry;
    ctx.fillRect(0, 0, W, H);

    // Animated shimmering Northern Lights ribbon!
    ctx.save();
    ctx.globalAlpha = 0.22;
    const auroraGrad = ctx.createLinearGradient(0, 40, W, 220);
    if (theme === 'fort') {
      auroraGrad.addColorStop(0, '#b565ff');
      auroraGrad.addColorStop(0.5, '#ff75c3');
      auroraGrad.addColorStop(1, '#ffd447');
    } else {
      auroraGrad.addColorStop(0, '#38f9d7');
      auroraGrad.addColorStop(0.5, '#52ffb8');
      auroraGrad.addColorStop(1, '#ffd447');
    }
    ctx.fillStyle = auroraGrad;
    ctx.beginPath();
    ctx.moveTo(0, 120);
    for (let x = 0; x <= W; x += 64) {
      const y = 105 + Math.sin(x * 0.006 + state.time * 0.9) * 34 + Math.cos(x * 0.011 - state.time * 0.6) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, 210);
    for (let x = W; x >= 0; x -= 64) {
      const y = 185 + Math.sin(x * 0.006 + state.time * 0.9 + 1) * 28;
      ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawDecor() {
    if (!state.level || !state.level.decor) return;
    for (const d of state.level.decor) {
      const sx = d.x - state.cameraX;
      if (sx < -220 || sx > W + 220) continue;

      if (d.type === 'tree') {
        drawChristmasTree(sx, d.y, d.scale || 1);
      } else if (d.type === 'lamp') {
        drawCandyLamp(sx, d.y);
      } else if (d.type === 'candy_cane') {
        drawGiantCandyCane(sx, d.y);
      } else if (d.type === 'cottage') {
        drawCozyCottage(sx, d.y);
      }
    }
  }

  function drawChristmasTree(x, baseY, scale = 1) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);

    // Trunk
    ctx.fillStyle = '#5c3820';
    ctx.fillRect(-12, -26, 24, 28);

    // 3 snowy evergreen tiers
    const tiers = [
      { y: -22, w: 62, h: 66 },
      { y: -62, w: 50, h: 58 },
      { y: -100, w: 36, h: 50 }
    ];
    tiers.forEach((t) => {
      ctx.fillStyle = '#156b46';
      ctx.strokeStyle = '#0d422b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, t.y - t.h);
      ctx.lineTo(-t.w, t.y);
      ctx.lineTo(t.w, t.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Snowy tips
      ctx.fillStyle = '#f2f9ff';
      ctx.beginPath();
      ctx.moveTo(0, t.y - t.h);
      ctx.lineTo(-t.w * 0.36, t.y - t.h * 0.62);
      ctx.quadraticCurveTo(0, t.y - t.h * 0.52, t.w * 0.36, t.y - t.h * 0.62);
      ctx.closePath();
      ctx.fill();
    });

    // Blinking colorful Christmas lights!
    const bulbs = [
      [-26, -36, '#ff4d6d'], [18, -42, '#ffd447'], [-8, -68, '#4cc9f0'],
      [22, -74, '#ff8c42'], [-16, -98, '#ffd447'], [10, -108, '#ff4d6d']
    ];
    bulbs.forEach(([bx, by, col], i) => {
      const pulse = 0.65 + 0.35 * Math.sin(state.time * 4 + i * 1.4);
      ctx.fillStyle = col;
      ctx.globalAlpha = pulse;
      ctx.beginPath();
      ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Glowing Star topper
    drawStarShape(0, -155, 5, 14, 6, '#ffe45e', '#c97a00');
    ctx.restore();
  }

  function drawCandyLamp(x, baseY) {
    ctx.save();
    ctx.translate(x, baseY);
    // Warm glow halo
    const glow = ctx.createRadialGradient(0, -138, 6, 0, -138, 72);
    glow.addColorStop(0, 'rgba(255, 232, 130, 0.55)');
    glow.addColorStop(1, 'rgba(255, 232, 130, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, -138, 72, 0, Math.PI * 2);
    ctx.fill();

    // Striped pole
    ctx.fillStyle = '#fff5f5';
    ctx.fillRect(-5, -132, 10, 132);
    ctx.fillStyle = '#e63946';
    for (let y = -124; y < -4; y += 20) {
      ctx.fillRect(-5, y, 10, 9);
    }
    // Lantern
    ctx.fillStyle = '#2d1f16';
    ctx.fillRect(-13, -156, 26, 26);
    ctx.fillStyle = '#ffe985';
    ctx.fillRect(-9, -152, 18, 18);
    ctx.restore();
  }

  function drawGiantCandyCane(x, baseY) {
    ctx.save();
    ctx.translate(x, baseY);
    ctx.lineCap = 'round';
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -110);
    ctx.arc(24, -110, 24, Math.PI, 0, false);
    ctx.stroke();

    ctx.lineWidth = 14;
    ctx.setLineDash([14, 14]);
    ctx.strokeStyle = '#e63946';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -110);
    ctx.arc(24, -110, 24, Math.PI, 0, false);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  function drawCozyCottage(x, baseY) {
    ctx.save();
    ctx.translate(x, baseY);
    // Warm timber cabin
    ctx.fillStyle = '#7a492c';
    ctx.strokeStyle = '#3b2012';
    ctx.lineWidth = 4;
    ctx.fillRect(-85, -135, 170, 135);
    ctx.strokeRect(-85, -135, 170, 135);

    // Glowing golden windows
    const drawWin = (wx, wy) => {
      ctx.fillStyle = '#ffe169';
      ctx.fillRect(wx, wy, 38, 36);
      ctx.strokeStyle = '#4a2815';
      ctx.lineWidth = 3;
      ctx.strokeRect(wx, wy, 38, 36);
      ctx.beginPath();
      ctx.moveTo(wx + 19, wy); ctx.lineTo(wx + 19, wy + 36);
      ctx.moveTo(wx, wy + 18); ctx.lineTo(wx + 38, wy + 18);
      ctx.stroke();
    };
    drawWin(-65, -96);
    drawWin(27, -96);

    // Festive red door
    ctx.fillStyle = '#c82333';
    ctx.fillRect(-18, -66, 36, 66);
    ctx.strokeStyle = '#3b2012';
    ctx.strokeRect(-18, -66, 36, 66);

    // Snowy pitched roof
    ctx.fillStyle = '#f3f9ff';
    ctx.strokeStyle = '#89b4d9';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-104, -130);
    ctx.lineTo(0, -210);
    ctx.lineTo(104, -130);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawPlatforms() {
    for (const pl of state.platforms) {
      const sx = pl.x - state.cameraX;
      if (sx + pl.w < -40 || sx > W + 40) continue;
      const bounceOff = pl.bounceAnim ? Math.sin(pl.bounceAnim * Math.PI) * 10 : 0;
      const sy = pl.y + bounceOff;

      ctx.save();
      if (pl.kind === 'ground') {
        // Rich winter earth + deep fluffy snow cap!
        const g = ctx.createLinearGradient(0, sy, 0, sy + pl.h);
        g.addColorStop(0, '#405f94');
        g.addColorStop(1, '#1a2d54');
        ctx.fillStyle = g;
        ctx.fillRect(sx, sy + 14, pl.w, pl.h);

        // Fluffy scalloped snow top
        ctx.fillStyle = '#f5fbff';
        ctx.fillRect(sx, sy, pl.w, 24);
        ctx.fillStyle = '#d6ecff';
        for (let bx = sx + 18; bx < sx + pl.w - 10; bx += 38) {
          ctx.beginPath();
          ctx.arc(bx, sy + 24, 15, 0, Math.PI);
          ctx.fill();
        }
        ctx.strokeStyle = '#9ec7eb';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(sx, sy + 2);
        ctx.lineTo(sx + pl.w, sy + 2);
        ctx.stroke();
      } else if (pl.kind === 'cloud') {
        // Arctic Fox's Magical Bouncy Glow Cloud!
        ctx.shadowColor = '#7cf0ff';
        ctx.shadowBlur = 16;
        ctx.fillStyle = '#e8fbff';
        ctx.strokeStyle = '#6ad4f5';
        ctx.lineWidth = 3;
        roundRect(ctx, sx, sy, pl.w, pl.h, 16);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Cute sparkle icon in center
        drawStarShape(sx + pl.w / 2, sy + pl.h / 2, 4, 8, 3.5, '#59d4ff', '#ffffff');
      } else if (pl.kind === 'candy') {
        // Festive Peppermint Candy-Cane Platform!
        roundRect(ctx, sx, sy, pl.w, pl.h, 12);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.fillStyle = '#e63946';
        for (let stripe = -20; stripe < pl.w + 30; stripe += 28) {
          ctx.beginPath();
          ctx.moveTo(sx + stripe, sy);
          ctx.lineTo(sx + stripe + 14, sy);
          ctx.lineTo(sx + stripe + 2, sy + pl.h);
          ctx.lineTo(sx + stripe - 12, sy + pl.h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
        ctx.strokeStyle = '#9e1925';
        ctx.lineWidth = 3;
        roundRect(ctx, sx, sy, pl.w, pl.h, 12);
        ctx.stroke();
      } else if (pl.kind === 'wood') {
        // Cozy timber roof ledge with snow frosting
        roundRect(ctx, sx, sy + 6, pl.w, pl.h - 4, 10);
        ctx.fillStyle = '#8b5432';
        ctx.fill();
        ctx.strokeStyle = '#472714';
        ctx.lineWidth = 3;
        ctx.stroke();

        roundRect(ctx, sx - 2, sy, pl.w + 4, 14, 8);
        ctx.fillStyle = '#f5fbff';
        ctx.fill();
      } else {
        // Frosted Snow Ledge with cute icicles
        roundRect(ctx, sx, sy, pl.w, pl.h, 12);
        ctx.fillStyle = '#73b3e8';
        ctx.fill();
        ctx.strokeStyle = '#366799';
        ctx.lineWidth = 3;
        ctx.stroke();

        roundRect(ctx, sx, sy, pl.w, 15, 10);
        ctx.fillStyle = '#f7fcff';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawSprings() {
    for (const sp of state.springs) {
      const sx = sp.x - state.cameraX;
      if (sx < -80 || sx > W + 80) continue;
      const stretch = sp.anim ? Math.sin(sp.anim * Math.PI) * 18 : 0;
      const w = sp.giant ? 76 : 56;

      ctx.save();
      // Coiled spring
      ctx.strokeStyle = '#ffd447';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(sx - 14, sp.y + 28);
      ctx.lineTo(sx + 14, sp.y + 18 - stretch * 0.4);
      ctx.lineTo(sx - 14, sp.y + 8 - stretch * 0.8);
      ctx.stroke();

      // Peppermint bounce pad top!
      roundRect(ctx, sx - w / 2, sp.y - 6 - stretch, w, 18, 9);
      ctx.fillStyle = sp.giant ? '#ff9f1c' : '#e63946';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Upward bounce arrow
      ctx.fillStyle = '#fff9d6';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('▲', sx, sp.y + 8 - stretch);
      ctx.restore();
    }
  }

  function drawCollectibles() {
    // Twinkling Gold Stars
    for (const st of state.starsList) {
      if (st.collected) continue;
      const sx = st.x - state.cameraX;
      if (sx < -40 || sx > W + 40) continue;
      const bob = Math.sin(state.time * 3.8 + st.phase) * 6;
      const scale = 0.92 + Math.sin(state.time * 5 + st.phase) * 0.1;

      ctx.save();
      ctx.translate(sx, st.y + bob);
      ctx.scale(scale, scale);
      ctx.shadowColor = '#ffe052';
      ctx.shadowBlur = 14;
      drawStarShape(0, 0, 5, 17, 8, '#ffe259', '#d48200');
      ctx.restore();
    }

    // Wrapped Christmas Presents!
    const boxColors = [
      { box: '#e63946', ribbon: '#ffd447' },
      { box: '#2a9d8f', ribbon: '#ff595e' },
      { box: '#457b9d', ribbon: '#ffe169' }
    ];
    for (const pr of state.presentsList) {
      if (pr.collected) continue;
      const sx = pr.x - state.cameraX;
      if (sx < -50 || sx > W + 50) continue;
      const bob = pr.falling ? 0 : Math.sin(state.time * 3.2 + pr.phase) * 5;
      const pal = boxColors[pr.color % boxColors.length];

      ctx.save();
      ctx.translate(sx, pr.y + bob);
      ctx.shadowColor = '#ffe488';
      ctx.shadowBlur = 12;
      // Box
      roundRect(ctx, -18, -18, 36, 36, 6);
      ctx.fillStyle = pal.box;
      ctx.fill();
      ctx.strokeStyle = '#2b1a10';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Ribbons
      ctx.fillStyle = pal.ribbon;
      ctx.fillRect(-5, -18, 10, 36);
      ctx.fillRect(-18, -5, 36, 10);
      // Bow
      ctx.beginPath();
      ctx.ellipse(-8, -21, 8, 5, -0.35, 0, Math.PI * 2);
      ctx.ellipse(8, -21, 8, 5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawEnemies() {
    for (const en of state.enemies) {
      if (!en.alive) continue;
      const sx = en.x - state.cameraX + en.w / 2;
      if (sx < -80 || sx > W + 80) continue;
      const sy = en.y + en.h;
      const wobble = Math.sin(en.phase) * 0.1;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(wobble);

      // Cute Goofy Wind-Up Snow-Bot!
      // Wind-up key on top
      ctx.strokeStyle = '#ffd447';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -62);
      ctx.lineTo(0, -76);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-7, -76, 6, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(7, -76, 6, 4, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Snowball body
      ctx.fillStyle = '#eef7ff';
      ctx.strokeStyle = '#472a66';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -20, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Head
      ctx.beginPath();
      ctx.arc(0, -48, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Purple scarf (George's silly henchman!)
      ctx.fillStyle = '#8e44ad';
      roundRect(ctx, -18, -36, 36, 9, 4);
      ctx.fill();

      // Goofy eyes + carrot nose
      ctx.fillStyle = '#2b1a10';
      ctx.beginPath();
      ctx.arc(-6 + en.dir * 2, -51, 3, 0, Math.PI * 2);
      ctx.arc(6 + en.dir * 2, -51, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff7b29';
      ctx.beginPath();
      ctx.moveTo(en.dir * 4, -46);
      ctx.lineTo(en.dir * 18, -44);
      ctx.lineTo(en.dir * 4, -41);
      ctx.closePath();
      ctx.fill();

      ctx.restore();
    }
  }

  function drawGoalArch() {
    if (!state.level || state.level.isBoss) return;
    const gx = state.level.goalX - state.cameraX;
    if (gx < -140 || gx > W + 140) return;

    ctx.save();
    ctx.translate(gx, 600);
    // Shimmering portal glow
    const grad = ctx.createRadialGradient(0, -90, 12, 0, -90, 115);
    grad.addColorStop(0, 'rgba(255, 232, 120, 0.72)');
    grad.addColorStop(1, 'rgba(255, 232, 120, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, -90, 115, 0, Math.PI * 2);
    ctx.fill();

    // Giant Candy-Cane Archway
    ctx.lineWidth = 22;
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-64, 0);
    ctx.lineTo(-64, -120);
    ctx.arc(0, -120, 64, Math.PI, 0, false);
    ctx.lineTo(64, 0);
    ctx.stroke();

    ctx.lineWidth = 14;
    ctx.setLineDash([16, 16]);
    ctx.strokeStyle = '#e63946';
    ctx.stroke();
    ctx.setLineDash([]);

    // Signboard
    drawStarShape(0, -196, 5, 24, 10, '#ffe45e', '#c97a00');
    ctx.fillStyle = '#fff9d6';
    ctx.font = '900 18px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEXT!', 0, -112);
    ctx.restore();
  }

  function drawSpriteEntity(img, x, y, w, h, facing = 1, rot = 0, sx = 1, sy = 1) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const aspect = img.naturalWidth / img.naturalHeight;
    const drawH = h;
    const drawW = drawH * aspect;
    ctx.save();
    ctx.translate(x + w / 2, y + h);
    ctx.rotate(rot);
    ctx.scale(facing * sx, sy);
    ctx.drawImage(img, -drawW / 2, -drawH, drawW, drawH);
    ctx.restore();
  }

  function drawHelpers() {
    for (const h of state.helpers) {
      const sx = h.x - state.cameraX;
      if (sx + h.w < -80 || sx > W + 80) continue;

      // Subtle warm glow behind helpers so kindergarteners spot them right away!
      ctx.save();
      const cx = sx + h.w / 2;
      const cy = h.y + h.h / 2;
      const glow = ctx.createRadialGradient(cx, cy, 8, cx, cy, h.w * 0.8);
      glow.addColorStop(0, 'rgba(255, 236, 148, 0.42)');
      glow.addColorStop(1, 'rgba(255, 236, 148, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, h.w * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const bobRot = Math.sin(h.phase) * 0.04;
      drawSpriteEntity(SPRITES[h.sprite], sx, h.y, h.w, h.h, h.facing || 1, bobRot, 1, 1);

      // Cute floating name badge above helpers
      ctx.save();
      ctx.font = '900 14px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      const label = h.name;
      const tw = ctx.measureText(label).width + 16;
      roundRect(ctx, cx - tw / 2, h.y - 24, tw, 20, 10);
      ctx.fillStyle = 'rgba(15, 28, 62, 0.78)';
      ctx.fill();
      ctx.strokeStyle = '#ffd85c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#fff9d6';
      ctx.fillText(label, cx, h.y - 9);
      ctx.restore();
    }
  }

  function drawPlayers() {
    for (let i = 0; i < state.players.length; i++) {
      const p = state.players[i];
      const sx = p.x - state.cameraX;
      const drawW = p.w * 1.38;
      const drawH = p.h * 1.24;
      const drawX = sx - (drawW - p.w) / 2;
      const drawY = p.y - (drawH - p.h) + 4;

      // Ground contact shadow
      if (p.onGround && p.bubbleTimer <= 0) {
        ctx.fillStyle = 'rgba(10, 20, 45, 0.28)';
        ctx.beginPath();
        ctx.ellipse(sx + p.w / 2, p.y + p.h, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Rainbow Cocoa Aura OR Power Shield Aura!
      if (state.cocoaBoostTimer > 0 || p.powerTimer > 0) {
        ctx.save();
        const cx = sx + p.w / 2;
        const cy = p.y + p.h / 2;
        const hue = (state.time * 260) % 360;
        const auraColor = state.cocoaBoostTimer > 0 ? `hsla(${hue}, 95%, 65%, 0.45)` : (p.id === 'sebby' ? 'rgba(255, 224, 71, 0.5)' : 'rgba(255, 118, 48, 0.5)');
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.arc(cx, cy, 52 + Math.sin(state.time * 16) * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Blink gently when invulnerable
      const alpha = (p.invulnTimer > 0 && Math.floor(state.time * 16) % 2 === 0) ? 0.6 : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      const tilt = p.onGround ? Math.sin(p.runPhase) * (Math.abs(p.vx) > 25 ? 0.08 : 0) : (p.vy < 0 ? -0.09 : 0.07) * p.facing;
      const bounceY = (p.onGround && Math.abs(p.vx) > 25) ? -Math.abs(Math.sin(p.runPhase)) * 6 : 0;
      drawSpriteEntity(SPRITES[p.sprite], drawX, drawY + bounceY, drawW, drawH, p.facing, tilt, p.squashX, p.squashY);
      ctx.restore();

      // Magic Star-Bubble wrapper during rescue!
      if (p.bubbleTimer > 0) {
        ctx.save();
        const cx = sx + p.w / 2;
        const cy = p.y + p.h / 2;
        ctx.fillStyle = 'rgba(130, 235, 255, 0.34)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Cute Hero Name Tag above head (helps both brothers see who is who!)
      ctx.save();
      const tagX = sx + p.w / 2;
      const tagY = drawY - 8;
      ctx.font = '900 13px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      const label = state.twoPlayer ? (i === 0 ? '⚡ Sebby (P1)' : '⭐ AJ (P2)') : (i === state.leadHero ? `★ ${p.name}` : p.name);
      const tw = ctx.measureText(label).width + 14;
      roundRect(ctx, tagX - tw / 2, tagY - 15, tw, 19, 9);
      ctx.fillStyle = p.id === 'sebby' ? 'rgba(26, 108, 224, 0.88)' : 'rgba(224, 72, 36, 0.88)';
      ctx.fill();
      ctx.strokeStyle = '#ffe588';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, tagX, tagY - 1);
      ctx.restore();
    }
  }

  function drawBossAndFlyby() {
    // Chapter 1 Intro Flyby
    if (state.introFlyby && state.introFlyby.active) {
      drawSpriteEntity(SPRITES.george, state.introFlyby.x, state.introFlyby.y, 210, 195, 1, Math.sin(state.time * 7) * 0.06, 1, 1);
    }

    // Chapter 4 Boss George
    const b = state.boss;
    if (!b || b.defeated) return;

    ctx.save();
    const rot = b.dizzyTimer > 0 ? Math.sin(state.time * 28) * 0.28 : Math.sin(state.time * 4) * 0.05;
    // George's sprite naturally faces LEFT, so flip when moving RIGHT!
    const flip = b.facing > 0 ? -1 : 1;
    drawSpriteEntity(SPRITES.george, b.x, b.y, b.w, b.h, flip, rot, 1, 1);

    // Spinning cartoon dizzy stars when bonked!
    if (b.dizzyTimer > 0) {
      for (let i = 0; i < 4; i++) {
        const a = state.time * 9 + (i * Math.PI) / 2;
        const sx = b.x + b.w / 2 + Math.cos(a) * 52;
        const sy = b.y + 18 + Math.sin(a) * 14;
        drawStarShape(sx, sy, 5, 11, 5, '#ffe45e', '#d48200');
      }
    }

    // George's goofy snowballs
    for (const sb of b.snowballs) {
      ctx.fillStyle = '#e8f6ff';
      ctx.strokeStyle = '#8052b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Magic Star-Snowballs tossed by Elf & Arctic Fox!
    for (const ms of state.magicSnowballs) {
      ctx.save();
      ctx.shadowColor = '#ffe45e';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#fff9d6';
      ctx.strokeStyle = '#ffb703';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(ms.x, ms.y, ms.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawStarShape(ms.x, ms.y, 5, 13, 6, '#ffb703', '#e85d04');
      ctx.restore();
    }
    ctx.restore();
  }

  function drawVictoryScene() {
    drawBackground();

    // Snowy festive hilltop plaza positioned cleanly above the celebration card!
    ctx.fillStyle = '#f4fbff';
    ctx.beginPath();
    ctx.moveTo(0, 445);
    ctx.quadraticCurveTo(640, 395, W, 445);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Giant twinkling Christmas Tree right in the center!
    drawChristmasTree(640, 422, 1.95);

    // Whole family bouncing & cheering joyfully in full unobstructed view!
    const bounce = (offset, amp = 14) => Math.abs(Math.sin(state.time * 4.5 + offset)) * amp;

    // George peeking hilariously out of a snowdrift on far right!
    ctx.save();
    drawSpriteEntity(SPRITES.george, 1055, 295, 145, 138, 1, 0.22, 1, 1);
    ctx.fillStyle = '#f5fbff';
    ctx.beginPath();
    ctx.ellipse(1135, 435, 95, 32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Grammy, Pop Pop, Ollie, Sebby, AJ, Aristotle, Elf & Arctic Fox!
    drawSpriteEntity(SPRITES.grammy, 125, 290 - bounce(0.2, 8), 80, 140, 1);
    drawSpriteEntity(SPRITES.poppop, 225, 288 - bounce(0.6, 8), 96, 142, 1);
    drawSpriteEntity(SPRITES.ollie, 340, 322 - bounce(1.1, 12), 116, 104, 1);
    drawSpriteEntity(SPRITES.sebby, 475, 304 - bounce(0.0, 22), 112, 114, 1);
    drawSpriteEntity(SPRITES.aj, 705, 314 - bounce(0.5, 22), 92, 106, -1);
    drawSpriteEntity(SPRITES.aristotle, 805, 328 - bounce(1.4, 12), 112, 96, -1);
    drawSpriteEntity(SPRITES.elf, 922, 305 - bounce(0.9, 16), 66, 106, -1);
    drawSpriteEntity(SPRITES.fox, 985, 344 - bounce(1.7, 12), 88, 78, -1);

    drawParticlesAndSnow();
  }

  function drawParticlesAndSnow() {
    // Soundwave rings (Ollie's woof!)
    for (const sw of state.soundwaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, sw.life / 0.45);
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(sw.x - state.cameraX, sw.y, sw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Sparkles & Confetti
    for (const pt of state.particles) {
      const sx = state.mode === 'victory' ? pt.x : pt.x - state.cameraX;
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      if (pt.star) {
        drawStarShape(sx, pt.y, 4, pt.r * 1.4, pt.r * 0.55, pt.color, pt.color);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(sx, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Comic Floating Popups
    for (const pp of state.popups) {
      const sx = pp.x - state.cameraX;
      ctx.save();
      ctx.globalAlpha = Math.min(1, pp.life / 0.4);
      ctx.font = '900 22px Fredoka, Nunito, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#231438';
      ctx.strokeText(pp.text, sx, pp.y);
      ctx.fillStyle = pp.color;
      ctx.fillText(pp.text, sx, pp.y);
      ctx.restore();
    }

    // Gentle Snowfall
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (const sf of state.snowflakes) {
      ctx.beginPath();
      ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function render() {
    ctx.clearRect(0, 0, W, H);

    if (state.mode === 'title') {
      drawBackground();
      drawParticlesAndSnow();
      return;
    }

    if (state.mode === 'victory') {
      drawVictoryScene();
      return;
    }

    ctx.save();
    if (state.shakeTimer > 0) {
      const mag = state.shakeTimer * 22;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    drawBackground();
    drawDecor();
    drawGoalArch();
    drawPlatforms();
    drawSprings();
    drawCollectibles();
    drawHelpers();
    drawEnemies();
    drawBossAndFlyby();
    drawPlayers();
    drawParticlesAndSnow();

    // Subtle Cocoa Super-Boost rainbow border shimmer!
    if (state.cocoaBoostTimer > 0) {
      ctx.strokeStyle = `hsla(${(state.time * 240) % 360}, 95%, 65%, 0.75)`;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, W - 10, H - 10);
    }

    ctx.restore();
  }

  // ==================== SHAPE UTILITIES ====================
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawStarShape(cx, cy, spikes, outerR, innerR, fill, stroke) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  // ==================== MAIN RAF LOOP ====================
  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min(0.04, (now - lastTime) / 1000);
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
