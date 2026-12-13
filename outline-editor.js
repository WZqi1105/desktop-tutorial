/**
 * 「勾画轮廓 把Ta挂满圣诞树！」交互式抠图工作台
 * - 背景自动去色变灰，勾画区域实时恢复鲜亮原色
 * - 发光冰蓝色高亮闭合描边
 * - 支持「挂整张图」「重画」「画好了」（带可选贴纸白边）
 */
(function (global) {
  class OutlineEditor {
    constructor(options) {
      this.canvas = options.canvas;
      this.ctx = this.canvas.getContext('2d');
      this.stageEl = options.stageEl;
      this.guideEl = options.guideEl;
      this.subtitleEl = options.subtitleEl;
      this.confirmBtn = options.confirmBtn;
      this.stickerCheckbox = options.stickerCheckbox;

      this.sourceImage = null; // HTMLImageElement or HTMLCanvasElement
      this.grayCanvas = null;  // 预处理的灰阶底图，保证绘制过程 60fps 丝滑
      this.points = [];        // 画布逻辑坐标点 [{x, y}]
      this.isDrawing = false;
      this.isClosed = false;
      this.displayWidth = 0;
      this.displayHeight = 0;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.bindEvents();
    }

    bindEvents() {
      const getPos = (e) => {
        const rect = this.canvas.getBoundingClientRect();
        return {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top
        };
      };

      this.canvas.addEventListener('pointerdown', (e) => {
        if (!this.sourceImage) return;
        e.preventDefault();
        this.canvas.setPointerCapture(e.pointerId);
        this.isDrawing = true;
        this.isClosed = false;
        const p = getPos(e);
        this.points = [p];
        this.guideEl.classList.add('is-hidden');
        this.confirmBtn.disabled = true;
        this.subtitleEl.textContent = '继续沿主体边缘勾画，松手后自动闭合...';
        this.render();
      });

      this.canvas.addEventListener('pointermove', (e) => {
        if (!this.isDrawing) return;
        e.preventDefault();
        const p = getPos(e);
        const last = this.points[this.points.length - 1];
        const dist = Math.hypot(p.x - last.x, p.y - last.y);
        if (dist >= 4) {
          this.points.push(p);
          this.render();
        }
      });

      const finishStroke = (e) => {
        if (!this.isDrawing) return;
        this.isDrawing = false;
        if (e.pointerId !== undefined) {
          try { this.canvas.releasePointerCapture(e.pointerId); } catch (_) {}
        }

        if (this.hasValidSelection()) {
          this.isClosed = true;
          this.confirmBtn.disabled = false;
          this.subtitleEl.textContent = '轮廓已自动闭合！满意就点「画好了」，或直接重新描一圈';
          global.ChristmasSound && global.ChristmasSound.playPoke();
        } else {
          this.points = [];
          this.isClosed = false;
          this.confirmBtn.disabled = true;
          this.guideEl.classList.remove('is-hidden');
          this.subtitleEl.textContent = '范围太小啦，请沿着主体边缘完整画一圈哦';
        }
        this.render();
      };

      this.canvas.addEventListener('pointerup', finishStroke);
      this.canvas.addEventListener('pointercancel', finishStroke);

      window.addEventListener('resize', () => {
        if (this.sourceImage && this.canvas.offsetParent !== null) {
          this.fitCanvasToStage();
          this.render();
        }
      });
    }

    loadSource(imgOrCanvas) {
      this.sourceImage = imgOrCanvas;
      this.points = [];
      this.isDrawing = false;
      this.isClosed = false;
      this.confirmBtn.disabled = true;
      this.guideEl.classList.remove('is-hidden');
      this.subtitleEl.textContent = '用手指或鼠标沿主体边缘画一圈，松手自动闭合';

      this.buildGrayscaleCache();
      this.fitCanvasToStage();
      this.render();
    }

    buildGrayscaleCache() {
      const src = this.sourceImage;
      const w = src.naturalWidth || src.width;
      const h = src.naturalHeight || src.height;
      const maxDim = 960;
      const scale = Math.min(1, maxDim / Math.max(w, h));
      const gw = Math.max(1, Math.round(w * scale));
      const gh = Math.max(1, Math.round(h * scale));

      const c = document.createElement('canvas');
      c.width = gw;
      c.height = gh;
      const gctx = c.getContext('2d');
      gctx.drawImage(src, 0, 0, gw, gh);

      const imgData = gctx.getImageData(0, 0, gw, gh);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        // 亮度加权去色并轻微压暗，突出高亮区域
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) * 0.62;
        d[i] = lum * 0.94;
        d[i + 1] = lum * 0.97;
        d[i + 2] = lum * 1.06;
      }
      gctx.putImageData(imgData, 0, 0);
      this.grayCanvas = c;
    }

    fitCanvasToStage() {
      const src = this.sourceImage;
      if (!src) return;
      const sw = src.naturalWidth || src.width;
      const sh = src.naturalHeight || src.height;

      const rect = this.stageEl.getBoundingClientRect();
      const availW = Math.max(240, rect.width - 28);
      const availH = Math.max(240, rect.height - 20);
      const scale = Math.min(availW / sw, availH / sh);

      const newW = Math.round(sw * scale);
      const newH = Math.round(sh * scale);

      // 若窗口尺寸改变且已有选区，等比缩放路径点
      if (this.displayWidth > 0 && this.points.length > 0) {
        const rx = newW / this.displayWidth;
        const ry = newH / this.displayHeight;
        this.points.forEach((pt) => {
          pt.x *= rx;
          pt.y *= ry;
        });
      }

      this.displayWidth = newW;
      this.displayHeight = newH;
      this.canvas.style.width = `${newW}px`;
      this.canvas.style.height = `${newH}px`;
      this.canvas.width = Math.round(newW * this.dpr);
      this.canvas.height = Math.round(newH * this.dpr);
    }

    reset() {
      this.points = [];
      this.isDrawing = false;
      this.isClosed = false;
      this.confirmBtn.disabled = true;
      this.guideEl.classList.remove('is-hidden');
      this.subtitleEl.textContent = '已清除轮廓，请重新沿主体边缘画一圈';
      this.render();
    }

    hasValidSelection() {
      if (this.points.length < 8) return false;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const p of this.points) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      return (maxX - minX) >= 24 && (maxY - minY) >= 24;
    }

    traceSmoothPath(ctx, pts, close) {
      if (pts.length < 2) return;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) * 0.5;
        const yc = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      if (close) ctx.closePath();
    }

    render() {
      if (!this.sourceImage) return;
      const ctx = this.ctx;
      const w = this.displayWidth;
      const h = this.displayHeight;

      ctx.save();
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // 1. 底层绘制自动去色变灰的照片背景
      if (this.grayCanvas) {
        ctx.drawImage(this.grayCanvas, 0, 0, w, h);
      } else {
        ctx.drawImage(this.sourceImage, 0, 0, w, h);
      }

      // 2. 勾画选区内部恢复鲜艳原色
      if (this.points.length >= 3) {
        ctx.save();
        this.traceSmoothPath(ctx, this.points, true);
        ctx.clip();
        ctx.drawImage(this.sourceImage, 0, 0, w, h);
        ctx.restore();

        // 3. 标志性冰蓝色发光高亮轮廓线
        ctx.save();
        this.traceSmoothPath(ctx, this.points, this.isClosed);
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 外层霓虹蓝光晕
        ctx.shadowColor = 'rgba(56, 189, 248, 0.95)';
        ctx.shadowBlur = 16;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 5;
        ctx.stroke();

        // 内层锐利高亮白芯
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 起点高亮光点（方便用户看到闭合位置）
        if (!this.isClosed) {
          const start = this.points[0];
          ctx.fillStyle = '#ffffff';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(start.x, start.y, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    }

    // 导出按轮廓抠出的主体（自动紧贴裁切透明边缘）
    extractCutout() {
      if (!this.sourceImage || !this.hasValidSelection()) return null;

      const src = this.sourceImage;
      const sw = src.naturalWidth || src.width;
      const sh = src.naturalHeight || src.height;
      const scaleX = sw / this.displayWidth;
      const scaleY = sh / this.displayHeight;

      const origPts = this.points.map((p) => ({
        x: p.x * scaleX,
        y: p.y * scaleY
      }));

      // 计算选区包围盒
      let minX = sw, minY = sh, maxX = 0, maxY = 0;
      for (const p of origPts) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      minX = Math.max(0, Math.floor(minX - 4));
      minY = Math.max(0, Math.floor(minY - 4));
      maxX = Math.min(sw, Math.ceil(maxX + 4));
      maxY = Math.min(sh, Math.ceil(maxY + 4));

      const cropW = Math.max(1, maxX - minX);
      const cropH = Math.max(1, maxY - minY);

      // 归一化到高清贴纸尺寸（最长边 360px）
      const targetMax = 340;
      const fitScale = Math.min(1, targetMax / Math.max(cropW, cropH));
      const outW = Math.max(48, Math.round(cropW * fitScale));
      const outH = Math.max(48, Math.round(cropH * fitScale));

      const cutCanvas = document.createElement('canvas');
      cutCanvas.width = outW;
      cutCanvas.height = outH;
      const cctx = cutCanvas.getContext('2d');

      const mappedPts = origPts.map((p) => ({
        x: (p.x - minX) * fitScale,
        y: (p.y - minY) * fitScale
      }));

      cctx.save();
      this.traceSmoothPath(cctx, mappedPts, true);
      cctx.clip();
      cctx.drawImage(src, minX, minY, cropW, cropH, 0, 0, outW, outH);
      cctx.restore();

      const useBorder = this.stickerCheckbox ? this.stickerCheckbox.checked : true;
      if (useBorder && global.ChristmasPresets && global.ChristmasPresets.applyStickerOutline) {
        return global.ChristmasPresets.applyStickerOutline(cutCanvas, 7);
      }
      return cutCanvas;
    }

    // 导出整张图（带圆角与精致微光边框，直接挂满圣诞树）
    extractWholeImage() {
      if (!this.sourceImage) return null;
      const src = this.sourceImage;
      const sw = src.naturalWidth || src.width;
      const sh = src.naturalHeight || src.height;

      const targetMax = 320;
      const scale = Math.min(1, targetMax / Math.max(sw, sh));
      const w = Math.max(64, Math.round(sw * scale));
      const h = Math.max(64, Math.round(sh * scale));

      const pad = 10;
      const out = document.createElement('canvas');
      out.width = w + pad * 2;
      out.height = h + pad * 2;
      const ctx = out.getContext('2d');
      const r = Math.min(w, h) * 0.14;

      ctx.save();
      ctx.shadowColor = 'rgba(180, 225, 255, 0.5)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.roundRect(pad - 4, pad - 4, w + 8, h + 8, r + 4);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(pad, pad, w, h, r);
      ctx.clip();
      ctx.drawImage(src, pad, pad, w, h);
      ctx.restore();

      return out;
    }
  }

  global.OutlineEditor = OutlineEditor;
})(window);
