// 4 Hand-Crafted, Kindergartener-Friendly Christmas Chapters (~4-5 minutes total!)
(function () {
  function starArc(cx, cy, count, rx, ry, startAngle = Math.PI, endAngle = 0) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const a = startAngle + (endAngle - startAngle) * t;
      out.push({ x: Math.round(cx + Math.cos(a) * rx), y: Math.round(cy - Math.sin(a) * ry) });
    }
    return out;
  }

  function starRow(x, y, count, spacing = 48) {
    const out = [];
    for (let i = 0; i < count; i++) {
      out.push({ x: x + i * spacing, y });
    }
    return out;
  }

  window.GAME_LEVELS = [
    // =========================================================================
    // CHAPTER 1: Elf's Starry Trail (Elf on the Shelf + Arctic Fox!)
    // =========================================================================
    {
      id: 0,
      title: "Chapter 1: Johnny's Starry Trail",
      subtitle: "Follow Johnny the Elf & Arctic Fox!",
      theme: 'starry',
      width: 3000,
      spawn: { x: 110, y: 500 },
      goalX: 2820,
      hasIntroFlyby: true,
      platforms: [
        // Safe wide snowy ground segments (short forgiving gaps!)
        { x: 0, y: 600, w: 960, h: 140, kind: 'ground' },
        { x: 1090, y: 600, w: 660, h: 140, kind: 'ground' },
        { x: 1890, y: 600, w: 1110, h: 140, kind: 'ground' },

        // Gentle starter snowy ledges
        { x: 460, y: 495, w: 170, h: 28, kind: 'snow' },
        { x: 690, y: 420, w: 170, h: 28, kind: 'snow' },

        // Arctic Fox's Magic Bouncy Cloud Bridge across gap 1
        { x: 965, y: 515, w: 120, h: 28, kind: 'cloud', bouncy: true, foxCloud: true },

        // Mid-level twinkling platforms
        { x: 1260, y: 485, w: 180, h: 28, kind: 'snow' },
        { x: 1500, y: 410, w: 180, h: 28, kind: 'candy' },

        // Second Arctic Fox Magic Cloud over gap 2
        { x: 1765, y: 505, w: 125, h: 28, kind: 'cloud', bouncy: true, foxCloud: true },

        // Fun high superhero platform path near the end
        { x: 2040, y: 485, w: 180, h: 28, kind: 'snow' },
        { x: 2280, y: 395, w: 190, h: 28, kind: 'candy' },
        { x: 2530, y: 475, w: 160, h: 28, kind: 'snow' }
      ],
      springs: [
        { x: 600, y: 572, power: -840 },
        { x: 1980, y: 572, power: -860 }
      ],
      stars: [
        ...starRow(260, 545, 3, 50),
        ...starRow(490, 445, 3, 48),
        ...starArc(775, 395, 4, 70, 55),
        ...starArc(1025, 430, 5, 95, 70),
        ...starRow(1290, 435, 3, 50),
        ...starRow(1530, 355, 3, 50),
        ...starArc(1825, 415, 5, 95, 70),
        ...starRow(2070, 430, 3, 50),
        ...starArc(2375, 355, 5, 85, 55),
        ...starRow(2600, 545, 4, 48)
      ],
      presents: [
        { x: 775, y: 360, color: 0 },
        { x: 1025, y: 375, color: 1 },
        { x: 1585, y: 350, color: 2 },
        { x: 2375, y: 335, color: 0 },
        { x: 2610, y: 415, color: 1 }
      ],
      enemies: [
        { x: 1240, y: 552, minX: 1120, maxX: 1450, speed: 68, kind: 'snowbot' },
        { x: 2150, y: 552, minX: 1960, maxX: 2420, speed: 75, kind: 'snowbot' },
        { x: 2540, y: 552, minX: 2420, maxX: 2700, speed: 70, kind: 'snowbot' }
      ],
      helpers: [
        {
          id: 'elf',
          name: 'Johnny the Elf',
          sprite: 'elf',
          x: 270,
          y: 515,
          w: 78,
          h: 106,
          floating: true,
          triggered: false,
          role: 'elf_guide',
          line: "Hi Sebby & AJ! It's Johnny! Silly George took the presents! Let's save Christmas!",
          voicePitch: 1.38
        },
        {
          id: 'fox',
          name: 'Arctic Fox',
          sprite: 'fox',
          x: 890,
          y: 525,
          w: 96,
          h: 84,
          triggered: false,
          role: 'fox_clouds',
          line: "Yip yip! Jump on my bouncy magic snow clouds, superheroes!",
          voicePitch: 1.45
        }
      ],
      decor: [
        { type: 'tree', x: 160, y: 600, scale: 1.1 },
        { type: 'lamp', x: 420, y: 600 },
        { type: 'tree', x: 860, y: 600, scale: 0.9 },
        { type: 'lamp', x: 1210, y: 600 },
        { type: 'tree', x: 1640, y: 600, scale: 1.15 },
        { type: 'lamp', x: 2020, y: 600 },
        { type: 'tree', x: 2490, y: 600, scale: 1.05 },
        { type: 'lamp', x: 2720, y: 600 }
      ]
    },

    // =========================================================================
    // CHAPTER 2: Candy Cane Woods with Ollie!
    // =========================================================================
    {
      id: 1,
      title: "Chapter 2: Candy Cane Woods",
      subtitle: "Team up with Ollie the Goldendoodle!",
      theme: 'candy',
      width: 3300,
      spawn: { x: 110, y: 500 },
      goalX: 3120,
      platforms: [
        { x: 0, y: 600, w: 1200, h: 140, kind: 'ground' },
        { x: 1330, y: 600, w: 840, h: 140, kind: 'ground' },
        { x: 2300, y: 600, w: 1000, h: 140, kind: 'ground' },

        // Candy Cane Bridges & High Super-Bounce Platforms!
        { x: 430, y: 470, w: 185, h: 28, kind: 'candy' },
        { x: 680, y: 360, w: 195, h: 28, kind: 'candy' },
        { x: 960, y: 455, w: 180, h: 28, kind: 'snow' },

        // Bouncy cloud over Candy Gap 1
        { x: 1205, y: 510, w: 120, h: 28, kind: 'cloud', bouncy: true },

        // Mid Candy Forest treetops
        { x: 1440, y: 465, w: 190, h: 28, kind: 'candy' },
        { x: 1700, y: 355, w: 200, h: 28, kind: 'candy' },
        { x: 1970, y: 450, w: 175, h: 28, kind: 'snow' },

        // Bouncy cloud over Candy Gap 2
        { x: 2175, y: 500, w: 120, h: 28, kind: 'cloud', bouncy: true },

        // Grand Candy Staircase to Village Gate
        { x: 2420, y: 480, w: 185, h: 28, kind: 'candy' },
        { x: 2660, y: 380, w: 200, h: 28, kind: 'candy' },
        { x: 2910, y: 470, w: 160, h: 28, kind: 'snow' }
      ],
      springs: [
        { x: 355, y: 572, power: -890 },
        { x: 1385, y: 572, power: -890 },
        { x: 2365, y: 572, power: -900 }
      ],
      stars: [
        ...starRow(460, 415, 3, 50),
        ...starArc(775, 325, 5, 85, 55),
        ...starRow(990, 400, 3, 50),
        ...starArc(1265, 420, 5, 95, 70),
        ...starRow(1470, 410, 3, 50),
        ...starArc(1800, 315, 5, 90, 58),
        ...starArc(2235, 410, 5, 95, 70),
        ...starRow(2450, 425, 3, 50),
        ...starArc(2760, 335, 5, 90, 58),
        ...starRow(2920, 545, 3, 50)
      ],
      presents: [
        { x: 775, y: 300, color: 1 },
        { x: 1045, y: 395, color: 2 },
        { x: 1800, y: 295, color: 0 },
        { x: 2050, y: 390, color: 1 },
        { x: 2760, y: 315, color: 2 },
        { x: 2985, y: 410, color: 0 }
      ],
      enemies: [
        { x: 820, y: 552, minX: 620, maxX: 1080, speed: 78, kind: 'snowbot' },
        { x: 1680, y: 552, minX: 1460, maxX: 1960, speed: 84, kind: 'snowbot' },
        { x: 2560, y: 552, minX: 2420, maxX: 2880, speed: 82, kind: 'snowbot' },
        { x: 2850, y: 552, minX: 2680, maxX: 3020, speed: 78, kind: 'snowbot' }
      ],
      helpers: [
        {
          id: 'ollie',
          name: 'Ollie',
          sprite: 'ollie',
          x: 290,
          y: 500,
          w: 118,
          h: 104,
          triggered: false,
          role: 'ollie_companion',
          line: "WOOF WOOF! Bounce on my fluffy golden back & I'll bark at the snow-bots!",
          voicePitch: 0.92
        }
      ],
      decor: [
        { type: 'candy_cane', x: 210, y: 600 },
        { type: 'tree', x: 540, y: 600, scale: 1.15 },
        { type: 'candy_cane', x: 910, y: 600 },
        { type: 'lamp', x: 1120, y: 600 },
        { type: 'tree', x: 1550, y: 600, scale: 1.0 },
        { type: 'candy_cane', x: 1920, y: 600 },
        { type: 'tree', x: 2510, y: 600, scale: 1.2 },
        { type: 'candy_cane', x: 2990, y: 600 }
      ]
    },

    // =========================================================================
    // CHAPTER 3: Grammy & Pop Pop Wilk's Cocoa Village + Aristotle!
    // =========================================================================
    {
      id: 2,
      title: "Chapter 3: Cocoa Village & Aristotle",
      subtitle: "Grammy's Cocoa, Pop Pop's Spring & Aristotle's Trail!",
      theme: 'village',
      width: 3500,
      spawn: { x: 110, y: 500 },
      goalX: 3320,
      platforms: [
        { x: 0, y: 600, w: 1460, h: 140, kind: 'ground' },
        { x: 1590, y: 600, w: 940, h: 140, kind: 'ground' },
        // Snow moat before Fort — Aristotle lowers a glowing candy-cane drawbridge at x:2530..2740!
        { x: 2740, y: 600, w: 760, h: 140, kind: 'ground' },

        // Cozy Village Rooftop Platforms!
        { x: 560, y: 470, w: 195, h: 28, kind: 'wood' },
        { x: 820, y: 385, w: 205, h: 28, kind: 'wood' },
        { x: 1080, y: 470, w: 170, h: 28, kind: 'snow' },

        // High Rooftop Express from Pop Pop Wilk's Giant Launch!
        { x: 1455, y: 350, w: 210, h: 28, kind: 'candy' },
        { x: 1720, y: 295, w: 210, h: 28, kind: 'candy' },
        { x: 1990, y: 385, w: 190, h: 28, kind: 'wood' },
        // Lower gentle cloud over gap 1 too so nobody gets stuck
        { x: 1465, y: 515, w: 120, h: 28, kind: 'cloud', bouncy: true },

        // Aristotle's Candy-Cane Drawbridge (starts glowing/active as soon as Aristotle reaches it; also gently bouncy cloud below just in case!)
        { x: 2530, y: 585, w: 210, h: 28, kind: 'candy', drawbridge: true },

        // Final fort approach steps
        { x: 2860, y: 480, w: 185, h: 28, kind: 'snow' },
        { x: 3090, y: 405, w: 175, h: 28, kind: 'candy' }
      ],
      springs: [
        { x: 500, y: 572, power: -860 },
        { x: 1365, y: 572, power: -1020, giant: true, label: "POP POP LAUNCH!" },
        { x: 2810, y: 572, power: -860 }
      ],
      stars: [
        ...starRow(590, 415, 3, 50),
        ...starArc(920, 340, 5, 85, 52),
        ...starArc(1425, 290, 5, 95, 75),
        ...starRow(1755, 240, 4, 48),
        ...starRow(2015, 330, 3, 50),
        ...starRow(2555, 520, 4, 48),
        ...starRow(2890, 425, 3, 50),
        ...starArc(3175, 360, 4, 70, 50)
      ],
      presents: [
        { x: 920, y: 325, color: 0 },
        { x: 1555, y: 290, color: 2 },
        { x: 1825, y: 230, color: 1 },
        { x: 2635, y: 495, color: 0 },
        { x: 3175, y: 345, color: 2 }
      ],
      enemies: [
        { x: 780, y: 552, minX: 600, maxX: 1120, speed: 80, kind: 'snowbot' },
        { x: 1820, y: 552, minX: 1640, maxX: 2100, speed: 86, kind: 'snowbot' },
        { x: 2950, y: 552, minX: 2790, maxX: 3200, speed: 82, kind: 'snowbot' }
      ],
      helpers: [
        {
          id: 'grammy',
          name: 'Grammy',
          sprite: 'grammy',
          x: 340,
          y: 472,
          w: 88,
          h: 132,
          triggered: false,
          role: 'grammy_cocoa',
          line: "Hi sweethearts! Drink my Magic Hot Cocoa for RAINBOW SUPER-SPEED!",
          voicePitch: 1.25
        },
        {
          id: 'poppop',
          name: 'Pop Pop Wilk',
          sprite: 'poppop',
          x: 1235,
          y: 470,
          w: 96,
          h: 134,
          triggered: false,
          role: 'poppop_launch',
          line: "Way to go, boys! Hop on my Candy-Cane Super Spring for LIFTOFF!",
          voicePitch: 0.85
        },
        {
          id: 'aristotle',
          name: 'Aristotle',
          sprite: 'aristotle',
          x: 2220,
          y: 506,
          w: 116,
          h: 98,
          triggered: false,
          role: 'aristotle_scout',
          line: "ARF ARF! I sniffed out bonus presents and opened the bridge to George's Fort!",
          voicePitch: 1.08
        }
      ],
      decor: [
        { type: 'cottage', x: 250, y: 600 },
        { type: 'lamp', x: 460, y: 600 },
        { type: 'tree', x: 740, y: 600, scale: 1.1 },
        { type: 'cottage', x: 1120, y: 600 },
        { type: 'lamp', x: 1690, y: 600 },
        { type: 'tree', x: 2040, y: 600, scale: 1.15 },
        { type: 'lamp', x: 2460, y: 600 },
        { type: 'tree', x: 3010, y: 600, scale: 1.05 }
      ]
    },

    // =========================================================================
    // CHAPTER 4: George's Silly Snow Fort — Boss Arena!
    // =========================================================================
    {
      id: 3,
      title: "Chapter 4: Stop Silly George!",
      subtitle: "Bounce up & bonk George's Present-Snatcher 5 times!",
      theme: 'fort',
      width: 1280,
      isBoss: true,
      spawn: { x: 190, y: 500 },
      goalX: 99999,
      platforms: [
        { x: 0, y: 600, w: 1280, h: 140, kind: 'ground' },
        // Left Cozy Balcony (Grammy & Pop Pop cheer from here!)
        { x: 14, y: 445, w: 180, h: 28, kind: 'wood' },
        // Right Magic Balcony (Elf & Arctic Fox toss Magic Star-Snowballs from here!)
        { x: 1086, y: 445, w: 180, h: 28, kind: 'snow' },
        // Mid-air bouncy battle clouds for easy aerial bonks!
        { x: 320, y: 430, w: 170, h: 28, kind: 'cloud', bouncy: true },
        { x: 790, y: 430, w: 170, h: 28, kind: 'cloud', bouncy: true },
        { x: 555, y: 350, w: 170, h: 28, kind: 'candy' }
      ],
      springs: [
        { x: 240, y: 572, power: -930 },
        { x: 640, y: 572, power: -960, giant: true },
        { x: 1040, y: 572, power: -930 }
      ],
      stars: [
        ...starRow(340, 375, 3, 52),
        ...starRow(580, 295, 3, 52),
        ...starRow(810, 375, 3, 52)
      ],
      presents: [],
      enemies: [],
      helpers: [
        { id: 'grammy_boss', name: 'Grammy', sprite: 'grammy', x: 52, y: 332, w: 72, h: 112, role: 'cheer' },
        { id: 'poppop_boss', name: 'Pop Pop Wilk', sprite: 'poppop', x: 126, y: 330, w: 78, h: 114, role: 'cheer' },
        { id: 'elf_boss', name: 'Johnny the Elf', sprite: 'elf', x: 1122, y: 352, w: 66, h: 92, floating: true, role: 'boss_snowball' },
        { id: 'fox_boss', name: 'Arctic Fox', sprite: 'fox', x: 1192, y: 374, w: 78, h: 70, role: 'cheer' },
        { id: 'ollie_boss', name: 'Ollie', sprite: 'ollie', x: 360, y: 515, w: 100, h: 88, role: 'boss_dog_left' },
        { id: 'aristotle_boss', name: 'Aristotle', sprite: 'aristotle', x: 900, y: 518, w: 100, h: 84, role: 'boss_dog_right' }
      ],
      decor: [
        { type: 'tree', x: 120, y: 600, scale: 0.9 },
        { type: 'lamp', x: 480, y: 600 },
        { type: 'lamp', x: 800, y: 600 },
        { type: 'tree', x: 1160, y: 600, scale: 0.9 }
      ]
    }
  ];
})();
