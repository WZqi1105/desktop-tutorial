/**
 * 万物皆可圣诞树 · 3D 透视渲染与物理互动引擎
 * - 黄金螺旋圆锥堆叠（底部大、顶部小）
 * - 中心发光立柱 + 树顶白色四角星芒 + 同心圆发光底座 + 多层飘雪粒子
 * - 3D 质感圆球与八面体菱形晶体挂饰
 * - 6 套主题配色切换（换色）+ 旋转 / 摇晃 / 波动 / 散开 模式
 * - 精准个体交互：戳戳 Q 弹涟漪、拖拽弹性回弹、长按中央放大特写
 */
(function (global) {
  const THEMES = [
    {
      name: '梦幻紫',
      dot: '#a855f7',
      bgTop: '#0d0924',
      bgBottom: '#040510',
      pillarCore: '#f5ebff',
      pillarGlow: 'rgba(168, 85, 247, 0.72)',
      ringColor: [186, 118, 255],
      orbPalette: [
        ['#f5d0fe', '#a855f7', '#581c87'],
        ['#e0e7ff', '#818cf8', '#312e81'],
        ['#fbcfe8', '#ec4899', '#831843']
      ],
      crystalPalette: ['#e9d5ff', '#c084fc', '#9333ea', '#6b21a8'],
      sparkColor: '#d8b4fe'
    },
    {
      name: '冰晶蓝',
      dot: '#38bdf8',
      bgTop: '#06182c',
      bgBottom: '#030814',
      pillarCore: '#eef9ff',
      pillarGlow: 'rgba(56, 189, 248, 0.78)',
      ringColor: [86, 204, 255],
      orbPalette: [
        ['#e0f2fe', '#38bdf8', '#0369a1'],
        ['#cffafe', '#22d3ee', '#155e75'],
        ['#dbeafe', '#60a5fa', '#1e40af']
      ],
      crystalPalette: ['#f0f9ff', '#7dd3fc', '#0284c7', '#0c4a6e'],
      sparkColor: '#7dd3fc'
    },
    {
      name: '香槟金',
      dot: '#fbbf24',
      bgTop: '#1a1207',
      bgBottom: '#080604',
      pillarCore: '#fffbeb',
      pillarGlow: 'rgba(251, 191, 36, 0.72)',
      ringColor: [251, 198, 72],
      orbPalette: [
        ['#fef3c7', '#fbbf24', '#92400e'],
        ['#ffedd5', '#fb923c', '#9a3412'],
        ['#fef9c3', '#eab308', '#713f12']
      ],
      crystalPalette: ['#fffbeb', '#fde68a', '#d97706', '#78350f'],
      sparkColor: '#fde68a'
    },
    {
      name: '圣诞红绿',
      dot: '#ef4444',
      bgTop: '#081b14',
      bgBottom: '#040a08',
      pillarCore: '#fff5f5',
      pillarGlow: 'rgba(239, 68, 68, 0.65)',
      ringColor: [74, 222, 128],
      orbPalette: [
        ['#fecaca', '#ef4444', '#7f1d1d'],
        ['#bbf7d0', '#22c55e', '#14532d'],
        ['#fef08a', '#eab308', '#854d0e']
      ],
      crystalPalette: ['#fee2e2', '#f87171', '#dc2626', '#7f1d1d'],
      sparkColor: '#fca5a5'
    },
    {
      name: '樱花粉',
      dot: '#f472b6',
      bgTop: '#1d0b1e',
      bgBottom: '#09040c',
      pillarCore: '#fff1f7',
      pillarGlow: 'rgba(244, 114, 182, 0.72)',
      ringColor: [251, 146, 198],
      orbPalette: [
        ['#fce7f3', '#f472b6', '#9d174d'],
        ['#ffe4e6', '#fb7185', '#9f1239'],
        ['#f3e8ff', '#c084fc', '#6b21a8']
      ],
      crystalPalette: ['#fdf2f8', '#f9a8d4', '#db2777', '#831843'],
      sparkColor: '#fbcfe8'
    },
    {
      name: '极光翠',
      dot: '#34d399',
      bgTop: '#051d1e',
      bgBottom: '#030a0c',
      pillarCore: '#ecfdf5',
      pillarGlow: 'rgba(52, 211, 153, 0.72)',
      ringColor: [52, 211, 153],
      orbPalette: [
        ['#d1fae5', '#34d399', '#065f46'],
        ['#cffafe', '#22d3ee', '#155e75'],
        ['#e0e7ff', '#818cf8', '#3730a3']
      ],
      crystalPalette: ['#ecfdf5', '#6ee7b7', '#059669', '#064e3b'],
      sparkColor: '#6ee7b7'
    }
  ];

  const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // 黄金角螺旋

  class ChristmasTreeEngine {
    constructor(canvas, callbacks = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.callbacks = callbacks;

      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;

      this.themeIndex = 0;
      this.modes = {
        rotate: true,
        shake: false,
        wave: false,
        scatter: false
      };

      // 相机与视角参数
      this.rotationY = 0;
      this.rotVelocity = 0;
      this.cameraPitch = 0.13; // 略微俯视，更好展现同心圆底座与立体层次
      this.targetPitch = 0.13;
      this.time = 0;
      this.scatterProgress = 0; // 0 = 树形，1 = 星空散开

      // 挂载的“万物”贴纸列表（Canvas 列表）
      this.subjectTextures = [];
      this.items = [];      // 树上所有 3D 元素（主体 + 彩球 + 晶体）
      this.snowflakes = []; // 飘雪粒子
      this.bgStars = [];    // 背景微光星尘
      this.sparks = [];     // 交互迸发的星光火花

      // 指针与交互状态
      this.pointer = {
        active: false,
        id: null,
        startX: 0,
        startY: 0,
        lastX: 0,
        lastY: 0,
        downTime: 0,
        moved: false,
        hitItem: null,
        draggingItem: null,
        orbiting: false,
        longPressTimer: null
      };
      this.zoomedItem = null; // 当前长按放大聚焦的挂件
      this.zoomAnim = 0;      // 0 -> 1 聚焦过渡动画

      this.initAtmosphere();
      this.resize();
      this.bindEvents();

      this.lastFrameTime = performance.now();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    getTheme() {
      return THEMES[this.themeIndex];
    }

    nextTheme() {
      this.themeIndex = (this.themeIndex + 1) % THEMES.length;
      const theme = this.getTheme();
      // 切换配色时在树身释放一圈星光庆祝
      this.spawnRingBurst(this.width * 0.5, this.height * 0.48, 26, theme.sparkColor);
      return theme;
    }

    setMode(mode, value) {
      if (!(mode in this.modes)) return;
      this.modes[mode] = value;
      if (mode === 'scatter' && value) {
        this.spawnRingBurst(this.width * 0.5, this.height * 0.5, 32, this.getTheme().sparkColor);
      }
    }

    toggleMode(mode) {
      this.setMode(mode, !this.modes[mode]);
      return this.modes[mode];
    }

    setTextures(textures, keepMotion = false) {
      this.subjectTextures = textures.slice();
      this.buildTreeItems(keepMotion);
    }

    initAtmosphere() {
      this.bgStars = [];
      for (let i = 0; i < 65; i++) {
        this.bgStars.push({
          x: Math.random(),
          y: Math.random() * 0.85,
          r: 0.7 + Math.random() * 1.6,
          phase: Math.random() * Math.PI * 2,
          speed: 0.8 + Math.random() * 2.2
        });
      }

      this.snowflakes = [];
      for (let i = 0; i < 115; i++) {
        const depth = Math.random(); // 0=远景, 1=近景
        this.snowflakes.push({
          x: Math.random(),
          y: Math.random(),
          depth,
          r: 1.0 + depth * 3.4,
          vy: 0.015 + depth * 0.055,
          vx: (Math.random() - 0.5) * 0.012,
          swayAmp: 0.006 + depth * 0.018,
          swayFreq: 0.6 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.25 + depth * 0.62
        });
      }
    }

    buildTreeItems(keepMotion) {
      const prevMap = new Map();
      if (keepMotion) {
        this.items.forEach((it) => prevMap.set(it.id, it));
      }

      const items = [];
      const texCount = Math.max(1, this.subjectTextures.length);

      // 1. 生成 52 个用户“万物”主体挂件，按黄金角螺旋从底到顶排布
      const subjectCount = 52;
      for (let i = 0; i < subjectCount; i++) {
        // 使用略微偏向底部的幂次分布，让底部更丰满、越往上越精致紧凑
        const u = i / (subjectCount - 1);
        const hNorm = Math.pow(u, 0.86); // 0(底) -> 1(顶)
        const baseY = -0.84 + hNorm * 1.72; // -0.84 ~ +0.88
        const coneRadius = (1 - hNorm * 0.84) * 0.62 + 0.05;
        const angle = i * GOLDEN_ANGLE + (Math.sin(i * 1.7) * 0.12);

        const baseX = Math.cos(angle) * coneRadius;
        const baseZ = Math.sin(angle) * coneRadius;
        const baseSize = (1.18 - hNorm * 0.68) * (0.92 + (i % 5) * 0.04);

        // 散开模式下的 3D 星空随机目标位置
        const sTheta = Math.random() * Math.PI * 2;
        const sPhi = Math.acos(2 * Math.random() - 1);
        const sDist = 0.85 + Math.random() * 0.95;

        const id = `sub-${i}`;
        const old = prevMap.get(id);

        items.push({
          id,
          kind: 'subject',
          textureIndex: i % texCount,
          hNorm,
          angle,
          baseX,
          baseY,
          baseZ,
          baseSize,
          tilt: (Math.random() - 0.5) * 0.22,
          phase: Math.random() * Math.PI * 2,
          scatterX: Math.sin(sPhi) * Math.cos(sTheta) * sDist,
          scatterY: Math.cos(sPhi) * sDist * 0.78,
          scatterZ: Math.sin(sPhi) * Math.sin(sTheta) * sDist,
          // 物理弹簧偏移（戳戳、拖拽、涟漪）
          offX: old ? old.offX : 0,
          offY: old ? old.offY : 0,
          offZ: old ? old.offZ : 0,
          velX: old ? old.velX : 0,
          velY: old ? old.velY : 0,
          velZ: old ? old.velZ : 0,
          pokeScale: old ? old.pokeScale : 1,
          pokeVel: old ? old.pokeVel : 0,
          pokeSpin: 0,
          pokeSpinVel: 0,
          // 屏幕投影缓存
          sx: 0,
          sy: 0,
          sScale: 1,
          sRadius: 20,
          camZ: 0
        });
      }

      // 2. 生成 26 个 3D 金属/玻璃质感圆球挂饰，穿插在主体之间
      const orbCount = 26;
      for (let i = 0; i < orbCount; i++) {
        const hNorm = (i + 0.4) / orbCount;
        const baseY = -0.86 + hNorm * 1.78;
        const coneRadius = (1 - hNorm * 0.85) * 0.67 + 0.06;
        const angle = i * GOLDEN_ANGLE * 1.37 + 1.1;

        const sTheta = Math.random() * Math.PI * 2;
        const sPhi = Math.acos(2 * Math.random() - 1);
        const sDist = 0.75 + Math.random() * 1.1;

        items.push({
          id: `orb-${i}`,
          kind: 'orb',
          paletteIdx: i % 3,
          hNorm,
          angle,
          baseX: Math.cos(angle) * coneRadius,
          baseY,
          baseZ: Math.sin(angle) * coneRadius,
          baseSize: (0.42 - hNorm * 0.16) * (0.85 + (i % 3) * 0.16),
          phase: Math.random() * Math.PI * 2,
          scatterX: Math.sin(sPhi) * Math.cos(sTheta) * sDist,
          scatterY: Math.cos(sPhi) * sDist * 0.82,
          scatterZ: Math.sin(sPhi) * Math.sin(sTheta) * sDist,
          offX: 0, offY: 0, offZ: 0,
          velX: 0, velY: 0, velZ: 0,
          pokeScale: 1, pokeVel: 0,
          pokeSpin: 0, pokeSpinVel: 0,
          sx: 0, sy: 0, sScale: 1, sRadius: 12, camZ: 0
        });
      }

      // 3. 生成 20 个 3D 菱形水晶挂饰，增添冰晶/星辰质感
      const crystalCount = 20;
      for (let i = 0; i < crystalCount; i++) {
        const hNorm = (i + 0.2) / crystalCount;
        const baseY = -0.8 + hNorm * 1.74;
        const coneRadius = (1 - hNorm * 0.85) * 0.71 + 0.05;
        const angle = i * GOLDEN_ANGLE * 1.85 + 2.4;

        const sTheta = Math.random() * Math.PI * 2;
        const sPhi = Math.acos(2 * Math.random() - 1);
        const sDist = 0.9 + Math.random() * 1.05;

        items.push({
          id: `cry-${i}`,
          kind: 'crystal',
          hNorm,
          angle,
          baseX: Math.cos(angle) * coneRadius,
          baseY,
          baseZ: Math.sin(angle) * coneRadius,
          baseSize: (0.44 - hNorm * 0.17) * (0.85 + (i % 3) * 0.15),
          phase: Math.random() * Math.PI * 2,
          scatterX: Math.sin(sPhi) * Math.cos(sTheta) * sDist,
          scatterY: Math.cos(sPhi) * sDist * 0.82,
          scatterZ: Math.sin(sPhi) * Math.sin(sTheta) * sDist,
          offX: 0, offY: 0, offZ: 0,
          velX: 0, velY: 0, velZ: 0,
          pokeScale: 1, pokeVel: 0,
          pokeSpin: 0, pokeSpinVel: 0,
          sx: 0, sy: 0, sScale: 1, sRadius: 12, camZ: 0
        });
      }

      this.items = items;
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.round(this.width * this.dpr);
      this.canvas.height = Math.round(this.height * this.dpr);
      this.canvas.style.width = `${this.width}px`;
      this.canvas.style.height = `${this.height}px`;
    }

    // 3D 坐标 -> 2D 屏幕透视投影
    projectPoint(wx, wy, wz) {
      const cosY = Math.cos(this.rotationY);
      const sinY = Math.sin(this.rotationY);
      const rx = wx * cosY - wz * sinY;
      const rz1 = wx * sinY + wz * cosY;

      const cosP = Math.cos(this.cameraPitch);
      const sinP = Math.sin(this.cameraPitch);
      const ry = wy * cosP - rz1 * sinP;
      const rz = wy * sinP + rz1 * cosP;

      const camDist = 3.25;
      const zFromCam = camDist - rz;
      const fovScale = Math.min(this.width * 0.92, this.height * 0.72) * 1.18;
      const persp = fovScale / Math.max(0.65, zFromCam);

      const centerX = this.width * 0.5;
      const centerY = this.height * 0.525;

      return {
        x: centerX + rx * persp,
        y: centerY - ry * persp,
        scale: persp / 420,
        depth: rz,
        persp
      };
    }

    // 将屏幕位移反投影为世界空间偏移（用于 3D 拖拽挂件）
    screenDeltaToWorld(dx, dy, itemPersp) {
      const invPersp = 1 / Math.max(80, itemPersp);
      const vx = dx * invPersp;
      const vy = -dy * invPersp;

      // 逆 pitch 再逆 Y 旋转
      const cosP = Math.cos(-this.cameraPitch);
      const sinP = Math.sin(-this.cameraPitch);
      const ry = vy * cosP;
      const rz1 = vy * sinP;

      const cosY = Math.cos(-this.rotationY);
      const sinY = Math.sin(-this.rotationY);
      return {
        x: vx * cosY - rz1 * sinY,
        y: ry,
        z: vx * sinY + rz1 * cosY
      };
    }

    hitTest(x, y) {
      // 从前景到后景（camZ 越大越靠前）查找最先命中的挂件
      const sorted = this.items.slice().sort((a, b) => b.camZ - a.camZ);
      for (const item of sorted) {
        const dx = x - item.sx;
        const dy = y - item.sy;
        const hitR = Math.max(20, item.sRadius * 1.05);
        if (dx * dx + dy * dy <= hitR * hitR) {
          return item;
        }
      }
      return null;
    }

    pokeItem(item) {
      // 自身 Q 弹挤压与旋转抖动（增强弹跳滞留与愉悦手感）
      item.pokeVel += 7.2;
      item.pokeSpinVel += (Math.random() > 0.5 ? 1 : -1) * (6.8 + Math.random() * 3.8);
      item.velY += 0.42;

      // 给周围邻居传递轻微冲击波涟漪
      for (const other of this.items) {
        if (other === item) continue;
        const d = Math.hypot(
          other.baseX - item.baseX,
          other.baseY - item.baseY,
          other.baseZ - item.baseZ
        );
        if (d < 0.52) {
          const strength = (1 - d / 0.52) * 0.28;
          const nx = (other.baseX - item.baseX) / (d + 0.01);
          const ny = (other.baseY - item.baseY) / (d + 0.01);
          const nz = (other.baseZ - item.baseZ) / (d + 0.01);
          other.velX += nx * strength;
          other.velY += ny * strength;
          other.velZ += nz * strength;
          other.pokeVel += strength * 8.5;
        }
      }

      this.spawnRingBurst(item.sx, item.sy, 20, this.getTheme().sparkColor);
      global.ChristmasSound && global.ChristmasSound.playPoke();
    }

    spawnRingBurst(x, y, count, color) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
        const speed = 70 + Math.random() * 175;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed - 25,
          r: 2.6 + Math.random() * 3.6,
          life: 1,
          decay: 0.72 + Math.random() * 0.58,
          color: i % 3 === 0 ? '#ffffff' : color
        });
      }
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      const clearLongPress = () => {
        if (this.pointer.longPressTimer) {
          clearTimeout(this.pointer.longPressTimer);
          this.pointer.longPressTimer = null;
        }
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        // 如果当前正处于放大特写状态，点击任意处放回圣诞树
        if (this.zoomedItem) {
          this.zoomedItem = null;
          return;
        }

        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        this.canvas.setPointerCapture(e.pointerId);
        const hit = this.hitTest(x, y);

        this.pointer.active = true;
        this.pointer.id = e.pointerId;
        this.pointer.startX = x;
        this.pointer.startY = y;
        this.pointer.lastX = x;
        this.pointer.lastY = y;
        this.pointer.downTime = performance.now();
        this.pointer.moved = false;
        this.pointer.hitItem = hit;
        this.pointer.draggingItem = null;
        this.pointer.orbiting = !hit;

        clearLongPress();
        if (hit) {
          this.canvas.classList.add('is-dragging');
          // 长按 360ms 触发放大特写
          this.pointer.longPressTimer = setTimeout(() => {
            if (this.pointer.active && !this.pointer.moved && this.pointer.hitItem === hit) {
              this.zoomedItem = hit;
              this.pointer.draggingItem = null;
              this.spawnRingBurst(hit.sx, hit.sy, 18, '#ffffff');
              global.ChristmasSound && global.ChristmasSound.playZoom();
            }
          }, 360);
        } else {
          this.canvas.classList.add('is-dragging');
        }
      });

      this.canvas.addEventListener('pointermove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        if (!this.pointer.active) {
          const hover = this.hitTest(x, y);
          this.canvas.classList.toggle('is-hovering', Boolean(hover));
          return;
        }

        const dx = x - this.pointer.lastX;
        const dy = y - this.pointer.lastY;
        const totalDist = Math.hypot(x - this.pointer.startX, y - this.pointer.startY);

        if (totalDist > 7 && !this.zoomedItem) {
          this.pointer.moved = true;
          clearLongPress();
          if (this.pointer.hitItem && !this.pointer.draggingItem) {
            this.pointer.draggingItem = this.pointer.hitItem;
          }
        }

        if (this.zoomedItem) {
          // 放大查看时轻微拖动不打断
          this.pointer.lastX = x;
          this.pointer.lastY = y;
          return;
        }

        if (this.pointer.draggingItem) {
          const item = this.pointer.draggingItem;
          const worldDelta = this.screenDeltaToWorld(dx, dy, item.persp || 320);
          if (this.modes.scatter) {
            // 散开模式下直接自由拖动改变漂浮位置
            item.scatterX += worldDelta.x;
            item.scatterY += worldDelta.y;
            item.scatterZ += worldDelta.z;
            item.velX = worldDelta.x * 16;
            item.velY = worldDelta.y * 16;
            item.velZ = worldDelta.z * 16;
          } else {
            // 树形状态下弹性拉出
            item.offX += worldDelta.x;
            item.offY += worldDelta.y;
            item.offZ += worldDelta.z;
            item.velX = 0;
            item.velY = 0;
            item.velZ = 0;
          }
        } else if (this.pointer.orbiting) {
          this.rotationY += dx * 0.0085;
          this.rotVelocity = dx * 0.006;
          this.targetPitch = Math.max(-0.22, Math.min(0.42, this.targetPitch + dy * 0.0035));
        }

        this.pointer.lastX = x;
        this.pointer.lastY = y;
      });

      const endPointer = (e) => {
        if (!this.pointer.active) return;
        clearLongPress();

        if (e.pointerId !== undefined) {
          try { this.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        }

        const wasZooming = Boolean(this.zoomedItem);
        const elapsed = performance.now() - this.pointer.downTime;

        if (wasZooming) {
          // 长按松手后自动优雅放回圣诞树
          this.zoomedItem = null;
        } else if (this.pointer.hitItem && !this.pointer.moved && elapsed < 360) {
          // 短按：戳戳！
          this.pokeItem(this.pointer.hitItem);
        } else if (this.pointer.draggingItem) {
          // 松开拖拽：赋予回弹星光
          const item = this.pointer.draggingItem;
          item.pokeVel += 3.2;
          this.spawnRingBurst(item.sx, item.sy, 8, this.getTheme().sparkColor);
          global.ChristmasSound && global.ChristmasSound.playPoke();
        }

        this.pointer.active = false;
        this.pointer.hitItem = null;
        this.pointer.draggingItem = null;
        this.pointer.orbiting = false;
        this.canvas.classList.remove('is-dragging');
      };

      this.canvas.addEventListener('pointerup', endPointer);
      this.canvas.addEventListener('pointercancel', endPointer);
    }

    update(dt) {
      this.time += dt;

      // 视角与自转更新
      if (this.modes.rotate && !this.pointer.orbiting && !this.zoomedItem) {
        this.rotationY += dt * 0.42;
      } else if (!this.pointer.orbiting) {
        this.rotationY += this.rotVelocity;
        this.rotVelocity *= Math.pow(0.08, dt);
      }
      this.cameraPitch += (this.targetPitch - this.cameraPitch) * Math.min(1, dt * 6);

      // 散开进度平滑插值
      const scatterTarget = this.modes.scatter ? 1 : 0;
      this.scatterProgress += (scatterTarget - this.scatterProgress) * Math.min(1, dt * 4.5);

      // 长按放大聚焦过渡
      const zoomTarget = this.zoomedItem ? 1 : 0;
      this.zoomAnim += (zoomTarget - this.zoomAnim) * Math.min(1, dt * 9);

      // 飘雪更新
      for (const f of this.snowflakes) {
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(this.time * f.swayFreq + f.phase) * f.swayAmp) * dt;
        if (f.y > 1.04) {
          f.y = -0.04;
          f.x = Math.random();
        }
        if (f.x < -0.04) f.x = 1.04;
        if (f.x > 1.04) f.x = -0.04;
      }

      // 火花粒子更新
      for (let i = this.sparks.length - 1; i >= 0; i--) {
        const s = this.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt;
        s.vx *= Math.pow(0.25, dt);
        s.life -= s.decay * dt;
        if (s.life <= 0) this.sparks.splice(i, 1);
      }

      // 更新每个挂件的弹簧物理与 3D 位置
      const shakeAngle = this.modes.shake ? Math.sin(this.time * 5.2) * 0.16 : 0;
      const shakeCos = Math.cos(shakeAngle);
      const shakeSin = Math.sin(shakeAngle);

      for (const item of this.items) {
        const isDragged = this.pointer.draggingItem === item;

        // 1. 弹性回位弹簧（非拖拽时弹回）
        if (!isDragged) {
          const springK = this.modes.scatter ? 2.5 : 38;
          const damping = this.modes.scatter ? 3.2 : 6.4;

          item.velX += (-item.offX * springK - item.velX * damping) * dt;
          item.velY += (-item.offY * springK - item.velY * damping) * dt;
          item.velZ += (-item.offZ * springK - item.velZ * damping) * dt;

          item.offX += item.velX * dt;
          item.offY += item.velY * dt;
          item.offZ += item.velZ * dt;
        }

        // 2. Q 弹缩放与旋转弹簧
        item.pokeVel += ((1 - item.pokeScale) * 95 - item.pokeVel * 8.5) * dt;
        item.pokeScale = Math.max(0.55, Math.min(1.8, item.pokeScale + item.pokeVel * dt));

        item.pokeSpinVel += (-item.pokeSpin * 62 - item.pokeSpinVel * 7.2) * dt;
        item.pokeSpin += item.pokeSpinVel * dt;

        // 3. 计算树形目标位置（含摇晃、波动、自然呼吸）
        let tx = item.baseX;
        let ty = item.baseY;
        let tz = item.baseZ;
        let extraScale = 1;

        // 轻微自然呼吸漂浮
        ty += Math.sin(this.time * 1.8 + item.phase) * 0.012;

        // 波动模式：螺旋光波自下而上涌动
        if (this.modes.wave) {
          const waveVal = Math.sin(this.time * 4.4 - item.hNorm * 6.8 + item.angle * 0.5);
          const radialBoost = 1 + waveVal * 0.15;
          tx *= radialBoost;
          tz *= radialBoost;
          ty += waveVal * 0.045;
          extraScale *= 1 + Math.max(0, waveVal) * 0.2;
        }

        // 摇晃模式：以底座 y=-1 为支点左右弹跳摇摆
        if (this.modes.shake) {
          const pivotY = -1.0;
          const dy = ty - pivotY;
          // 越高摇晃幅度越大
          const lag = Math.sin(this.time * 5.2 - item.hNorm * 0.9) * 0.14 * item.hNorm;
          const rx = tx * shakeCos - dy * shakeSin + lag;
          const ry = pivotY + tx * shakeSin + dy * shakeCos;
          tx = rx;
          ty = ry;
        }

        // 4. 计算散开目标位置（失重缓慢漂浮）
        const sx = item.scatterX + Math.sin(this.time * 0.7 + item.phase) * 0.08;
        const sy = item.scatterY + Math.cos(this.time * 0.85 + item.phase) * 0.08;
        const sz = item.scatterZ + Math.sin(this.time * 0.6 + item.phase * 1.5) * 0.08;

        // 混合树形与散开
        const sp = this.scatterProgress;
        const wx = tx + (sx - tx) * sp + item.offX;
        const wy = ty + (sy - ty) * sp + item.offY;
        const wz = tz + (sz - tz) * sp + item.offZ;

        const proj = this.projectPoint(wx, wy, wz);
        item.sx = proj.x;
        item.sy = proj.y;
        item.sScale = proj.scale * item.baseSize * item.pokeScale * extraScale;
        item.camZ = proj.depth;
        item.persp = proj.persp;
        item.sRadius = (item.kind === 'subject' ? 38 : 16) * item.sScale;

        // 记录不带拖拽偏移的原位屏幕坐标（用于画弹性引力丝线）
        if (isDragged && !this.modes.scatter) {
          const anchorProj = this.projectPoint(wx - item.offX, wy - item.offY, wz - item.offZ);
          item.anchorSx = anchorProj.x;
          item.anchorSy = anchorProj.y;
        }
      }
    }

    drawBackground(ctx, theme) {
      const grad = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.42, 20,
        this.width * 0.5, this.height * 0.5, Math.max(this.width, this.height) * 0.82
      );
      grad.addColorStop(0, theme.bgTop);
      grad.addColorStop(1, theme.bgBottom);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      // 树身背后的柔和大光晕
      const [rr, rg, rb] = theme.ringColor;
      const halo = ctx.createRadialGradient(
        this.width * 0.5, this.height * 0.48, 10,
        this.width * 0.5, this.height * 0.48, Math.min(this.width, this.height) * 0.42
      );
      halo.addColorStop(0, `rgba(${rr}, ${rg}, ${rb}, 0.16)`);
      halo.addColorStop(0.55, `rgba(${rr}, ${rg}, ${rb}, 0.05)`);
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, this.width, this.height);

      // 背景闪烁星点
      for (const st of this.bgStars) {
        const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(this.time * st.speed + st.phase));
        ctx.fillStyle = `rgba(240, 246, 255, ${twinkle * 0.65})`;
        ctx.beginPath();
        ctx.arc(st.x * this.width, st.y * this.height, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 同心圆发光底座光环
    drawBaseRings(ctx, theme) {
      const fade = 1 - this.scatterProgress * 0.75;
      if (fade <= 0.02) return;

      const baseY = -1.03;
      const center = this.projectPoint(0, baseY, 0);
      const [r, g, b] = theme.ringColor;

      // 底部环境漫反射光斑
      const glowR = Math.min(this.width, this.height) * 0.34 * center.scale;
      const floorGlow = ctx.createRadialGradient(
        center.x, center.y, 4,
        center.x, center.y, Math.max(40, glowR * 1.45)
      );
      floorGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.34 * fade})`);
      floorGlow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.1 * fade})`);
      floorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.scale(1, 0.32 + Math.max(0, this.cameraPitch) * 0.55);
      ctx.fillStyle = floorGlow;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(40, glowR * 1.45), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4 圈 3D 透视同心圆发光环
      const ringRadii = [0.24, 0.44, 0.66, 0.88];
      ringRadii.forEach((rad, idx) => {
        const pulse = 1 + Math.sin(this.time * 2.2 - idx * 0.9) * 0.025;
        const R = rad * pulse;
        ctx.save();
        ctx.beginPath();
        const segs = 64;
        for (let i = 0; i <= segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          const p = this.projectPoint(Math.cos(a) * R, baseY, Math.sin(a) * R);
          if (i === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        const alpha = (0.72 - idx * 0.14) * fade;
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.lineWidth = idx === 1 ? 2.4 : 1.5;
        ctx.shadowColor = `rgba(${r}, ${g}, ${b}, ${0.9 * fade})`;
        ctx.shadowBlur = 12;
        ctx.stroke();
        ctx.restore();
      });

      // 沿外环缓慢游走的发光能量点
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + this.time * 0.45;
        const R = k % 2 === 0 ? 0.66 : 0.44;
        const p = this.projectPoint(Math.cos(a) * R, baseY, Math.sin(a) * R);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * fade})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2 * p.scale, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 竖直发光中心立柱（树干）
    drawCenterPillar(ctx, theme) {
      const fade = 1 - this.scatterProgress * 0.85;
      if (fade <= 0.02) return;

      const shakeOffset = this.modes.shake ? Math.sin(this.time * 5.2) * 0.24 : 0;
      const bottom = this.projectPoint(0, -1.03, 0);
      const top = this.projectPoint(shakeOffset, 1.08, 0);

      ctx.save();
      ctx.globalAlpha = fade;
      ctx.lineCap = 'round';

      // 外层柔光柱
      const outerGrad = ctx.createLinearGradient(bottom.x, bottom.y, top.x, top.y);
      outerGrad.addColorStop(0, theme.pillarGlow);
      outerGrad.addColorStop(0.55, theme.pillarGlow);
      outerGrad.addColorStop(1, 'rgba(255, 255, 255, 0.85)');

      ctx.strokeStyle = outerGrad;
      ctx.lineWidth = 18 * bottom.scale;
      ctx.shadowColor = theme.pillarGlow;
      ctx.shadowBlur = 24;
      ctx.beginPath();
      ctx.moveTo(bottom.x, bottom.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();

      // 内层高亮白芯立柱
      const coreGrad = ctx.createLinearGradient(bottom.x, bottom.y, top.x, top.y);
      coreGrad.addColorStop(0, 'rgba(255,255,255,0.65)');
      coreGrad.addColorStop(0.5, theme.pillarCore);
      coreGrad.addColorStop(1, '#ffffff');

      ctx.shadowBlur = 8;
      ctx.strokeStyle = coreGrad;
      ctx.lineWidth = 5.5 * bottom.scale;
      ctx.beginPath();
      ctx.moveTo(bottom.x, bottom.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();
      ctx.restore();
    }

    // 树顶白色发光四角星芒
    drawTopStar(ctx, theme) {
      const fade = 1 - this.scatterProgress * 0.5;
      const shakeOffset = this.modes.shake ? Math.sin(this.time * 5.2) * 0.26 : 0;
      const p = this.projectPoint(shakeOffset, 1.12, 0);
      const pulse = 1 + Math.sin(this.time * 3.4) * 0.1;
      const size = 44 * p.scale * pulse;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = fade;

      // 外层梦境光环
      const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, size * 1.9);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      halo.addColorStop(0.28, theme.pillarGlow);
      halo.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, size * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // 斜向细星芒
      ctx.save();
      ctx.rotate(Math.PI / 4 + Math.sin(this.time * 1.4) * 0.08);
      this.drawFourPointStar(ctx, size * 0.56, size * 0.08, 'rgba(255, 255, 255, 0.78)');
      ctx.restore();

      // 主白色四角星芒
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 18;
      this.drawFourPointStar(ctx, size * 1.15, size * 0.18, '#ffffff');
      ctx.restore();
    }

    drawFourPointStar(ctx, outerR, innerR, fill) {
      ctx.fillStyle = fill;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i * Math.PI) / 4;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }

    // 绘制单个 3D 质感圆球挂饰
    drawOrb(ctx, item, theme) {
      const r = Math.max(4, 24 * item.sScale);
      const colors = theme.orbPalette[item.paletteIdx % theme.orbPalette.length];

      ctx.save();
      ctx.translate(item.sx, item.sy);

      // 微光晕
      ctx.shadowColor = colors[1];
      ctx.shadowBlur = 14 * item.sScale;

      const grad = ctx.createRadialGradient(-r * 0.34, -r * 0.34, r * 0.08, 0, 0, r);
      grad.addColorStop(0, colors[0]);
      grad.addColorStop(0.45, colors[1]);
      grad.addColorStop(1, colors[2]);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();

      // 镜面高光点
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.beginPath();
      ctx.ellipse(-r * 0.32, -r * 0.35, r * 0.24, r * 0.14, -0.5, 0, Math.PI * 2);
      ctx.fill();

      // 底部环境反光弧
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.lineWidth = Math.max(1, r * 0.08);
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.78, 0.25 * Math.PI, 0.75 * Math.PI);
      ctx.stroke();

      ctx.restore();
    }

    // 绘制单个 3D 多面菱形晶体挂饰
    drawCrystal(ctx, item, theme) {
      const h = Math.max(8, 34 * item.sScale);
      const w = h * 0.62;
      const spin = this.time * 1.4 + item.phase + item.pokeSpin;
      const facetOffset = Math.sin(spin) * w * 0.42;
      const pal = theme.crystalPalette;

      ctx.save();
      ctx.translate(item.sx, item.sy);
      ctx.rotate(Math.sin(this.time + item.phase) * 0.08 + item.pokeSpin * 0.2);

      ctx.shadowColor = pal[1];
      ctx.shadowBlur = 16 * item.sScale;

      // 左上切面
      ctx.fillStyle = pal[0];
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(-w, 0);
      ctx.lineTo(facetOffset, 0);
      ctx.closePath();
      ctx.fill();

      // 右上切面
      ctx.fillStyle = pal[1];
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(facetOffset, 0);
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();

      // 左下切面
      ctx.fillStyle = pal[2];
      ctx.beginPath();
      ctx.moveTo(-w, 0);
      ctx.lineTo(0, h);
      ctx.lineTo(facetOffset, 0);
      ctx.closePath();
      ctx.fill();

      // 右下切面
      ctx.fillStyle = pal[3];
      ctx.beginPath();
      ctx.moveTo(facetOffset, 0);
      ctx.lineTo(0, h);
      ctx.lineTo(w, 0);
      ctx.closePath();
      ctx.fill();

      // 棱线晶莹高光
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = Math.max(0.8, 1.3 * item.sScale);
      ctx.beginPath();
      ctx.moveTo(0, -h);
      ctx.lineTo(facetOffset, 0);
      ctx.lineTo(0, h);
      ctx.moveTo(-w, 0);
      ctx.lineTo(w, 0);
      ctx.stroke();

      ctx.restore();
    }

    // 绘制单个用户“万物”贴纸主体
    drawSubject(ctx, item, overrideX, overrideY, overrideSize) {
      const tex = this.subjectTextures[item.textureIndex % this.subjectTextures.length];
      if (!tex) return;

      const x = overrideX !== undefined ? overrideX : item.sx;
      const y = overrideY !== undefined ? overrideY : item.sy;
      const basePx = overrideSize !== undefined ? overrideSize : 86 * item.sScale;

      const aspect = tex.width / Math.max(1, tex.height);
      let drawW = basePx;
      let drawH = basePx;
      if (aspect >= 1) {
        drawH = basePx / aspect;
      } else {
        drawW = basePx * aspect;
      }

      // 远景轻微压暗营造前后纵深感（特写时不压暗）
      const depthAlpha = overrideSize !== undefined
        ? 1
        : Math.max(0.58, Math.min(1, 0.85 + item.camZ * 0.24));

      ctx.save();
      ctx.translate(x, y);
      const rot = overrideSize !== undefined
        ? Math.sin(this.time * 2.2) * 0.04
        : item.tilt + Math.sin(this.time * 1.6 + item.phase) * 0.05 + item.pokeSpin;
      ctx.rotate(rot);
      ctx.globalAlpha = depthAlpha;

      // 拖拽中给它加上高亮光晕
      if (this.pointer.draggingItem === item) {
        ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
        ctx.shadowBlur = 22;
      } else if (overrideSize !== undefined) {
        ctx.shadowColor = this.getTheme().pillarGlow;
        ctx.shadowBlur = 30;
      }

      ctx.drawImage(tex, -drawW * 0.5, -drawH * 0.5, drawW, drawH);
      ctx.restore();
    }

    drawSnow(ctx, foreground) {
      for (const f of this.snowflakes) {
        const isFg = f.depth >= 0.55;
        if (isFg !== foreground) continue;

        const x = f.x * this.width;
        const y = f.y * this.height;
        const g = ctx.createRadialGradient(x, y, 0, x, y, f.r * 1.8);
        g.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
        g.addColorStop(0.5, `rgba(220, 238, 255, ${f.alpha * 0.45})`);
        g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, f.r * 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawSparks(ctx) {
      for (const s of this.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.shadowColor = s.color;
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // 长按放大聚焦特写层
    drawZoomOverlay(ctx, theme) {
      if (this.zoomAnim <= 0.01) return;
      const item = this.zoomedItem || this.lastZoomedItem;
      if (!item) return;
      if (this.zoomedItem) this.lastZoomedItem = this.zoomedItem;

      const t = this.zoomAnim;
      const cx = this.width * 0.5;
      const cy = this.height * 0.5;

      // 背景柔和暗化
      ctx.save();
      ctx.fillStyle = `rgba(4, 7, 20, ${0.68 * t})`;
      ctx.fillRect(0, 0, this.width, this.height);

      // 旋转魔法光环
      const ringR = Math.min(this.width, this.height) * 0.24 * t;
      const [r, g, b] = theme.ringColor;
      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, ringR * 1.5);
      glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.42 * t})`);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, ringR * 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.55 * t})`;
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, this.time * 0.7, this.time * 0.7 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // 插值从挂件位置飞到屏幕正中央放大
      const drawX = item.sx + (cx - item.sx) * t;
      const drawY = item.sy + (cy - item.sy) * t;
      const targetSize = Math.min(this.width, this.height) * 0.44;
      const startSize = item.kind === 'subject' ? 86 * item.sScale : 54 * item.sScale;
      const curSize = startSize + (targetSize - startSize) * t;

      if (item.kind === 'subject') {
        this.drawSubject(ctx, item, drawX, drawY, curSize);
      } else {
        const fakeItem = {
          ...item,
          sx: drawX,
          sy: drawY,
          sScale: curSize / 64
        };
        if (item.kind === 'orb') this.drawOrb(ctx, fakeItem, theme);
        else this.drawCrystal(ctx, fakeItem, theme);
      }

      // 特写底部小字提示
      if (t > 0.65) {
        ctx.globalAlpha = (t - 0.65) / 0.35;
        ctx.fillStyle = 'rgba(241, 245, 255, 0.88)';
        ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('松开手指放回圣诞树', cx, cy + ringR + 36);
      }
      ctx.restore();
    }

    render() {
      const ctx = this.ctx;
      const theme = this.getTheme();

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      // 1. 深空背景 & 远景雪花
      this.drawBackground(ctx, theme);
      this.drawSnow(ctx, false);

      // 2. 同心圆发光底座
      this.drawBaseRings(ctx, theme);

      // 3. 深度排序：后半部分挂件 -> 中心发光立柱 -> 前半部分挂件
      const sorted = this.items.slice().sort((a, b) => a.camZ - b.camZ);
      let pillarDrawn = false;

      for (const item of sorted) {
        if (!pillarDrawn && item.camZ >= 0) {
          this.drawCenterPillar(ctx, theme);
          pillarDrawn = true;
        }

        // 若该挂件正被特写放大，暂不在原位重复画
        if (this.zoomedItem === item && this.zoomAnim > 0.2) continue;

        // 拖拽时的弹性引力丝线
        if (this.pointer.draggingItem === item && !this.modes.scatter && item.anchorSx !== undefined) {
          ctx.save();
          ctx.strokeStyle = theme.pillarGlow;
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 6]);
          ctx.beginPath();
          ctx.moveTo(item.anchorSx, item.anchorSy);
          ctx.lineTo(item.sx, item.sy);
          ctx.stroke();
          ctx.restore();
        }

        if (item.kind === 'subject') {
          this.drawSubject(ctx, item);
        } else if (item.kind === 'orb') {
          this.drawOrb(ctx, item, theme);
        } else {
          this.drawCrystal(ctx, item, theme);
        }
      }

      if (!pillarDrawn) {
        this.drawCenterPillar(ctx, theme);
      }

      // 4. 树顶发光四角星芒
      this.drawTopStar(ctx, theme);

      // 5. 前景雪花与交互火花
      this.drawSnow(ctx, true);
      this.drawSparks(ctx);

      // 6. 长按放大特写层
      this.drawZoomOverlay(ctx, theme);

      ctx.restore();
    }

    loop(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame((t) => this.loop(t));
    }

    // 导出当前高清圣诞树快照（附带底部 WzqNB 署名落款）
    captureSnapshot() {
      const out = document.createElement('canvas');
      out.width = this.canvas.width;
      out.height = this.canvas.height;
      const ctx = out.getContext('2d');
      ctx.drawImage(this.canvas, 0, 0);

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.font = '600 14px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(236, 242, 255, 0.78)';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
      ctx.shadowBlur = 8;
      ctx.fillText('WzqNB', this.width * 0.5, this.height - 22);
      ctx.restore();
      return out.toDataURL('image/png');
    }
  }

  global.ChristmasTreeEngine = ChristmasTreeEngine;
})(window);
