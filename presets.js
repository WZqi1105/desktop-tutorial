/**
 * 内置高清示例素材生成器
 * 每个素材都提供：
 * 1. createCutout(): 直接可用的透明背景贴纸（带柔和白色贴纸描边，方便零门槛直接挂满圣诞树）
 * 2. createPhoto(): 带柔和生活背景的“照片版”，方便用户在「勾画轮廓」工作台里亲自体验描边抠图
 */
(function (global) {
  function createCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // 绘制柔和贴纸白边：利用离屏轮廓膨胀
  function applyStickerOutline(sourceCanvas, strokeWidth = 10) {
    const pad = strokeWidth + 8;
    const out = createCanvas(sourceCanvas.width + pad * 2, sourceCanvas.height + pad * 2);
    const ctx = out.getContext('2d');

    const mask = createCanvas(sourceCanvas.width, sourceCanvas.height);
    const mctx = mask.getContext('2d');
    mctx.drawImage(sourceCanvas, 0, 0);
    mctx.globalCompositeOperation = 'source-in';
    mctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    mctx.fillRect(0, 0, mask.width, mask.height);

    ctx.save();
    ctx.shadowColor = 'rgba(180, 225, 255, 0.55)';
    ctx.shadowBlur = 12;
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(mask, pad + Math.cos(a) * strokeWidth, pad + Math.sin(a) * strokeWidth);
    }
    ctx.restore();
    ctx.drawImage(sourceCanvas, pad, pad);
    return out;
  }

  // 把透明主体合成到摄影背景中，生成可供“勾画轮廓”的模拟照片
  function wrapAsPhoto(subjectCanvas, bgColors) {
    const photo = createCanvas(640, 760);
    const ctx = photo.getContext('2d');
    const grad = ctx.createLinearGradient(0, 0, 640, 760);
    grad.addColorStop(0, bgColors[0]);
    grad.addColorStop(0.55, bgColors[1]);
    grad.addColorStop(1, bgColors[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 760);

    // 柔和虚化光斑背景（模拟室内实拍景深）
    for (let i = 0; i < 14; i++) {
      const x = ((i * 137) % 600) + 20;
      const y = ((i * 223) % 700) + 30;
      const r = 35 + (i % 4) * 26;
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, 'rgba(255,255,255,0.22)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 地面桌面投影
    const floor = ctx.createRadialGradient(320, 595, 10, 320, 595, 190);
    floor.addColorStop(0, 'rgba(0,0,0,0.34)');
    floor.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.ellipse(320, 595, 195, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // 主体居中绘制
    const scale = Math.min(460 / subjectCanvas.width, 500 / subjectCanvas.height);
    const dw = subjectCanvas.width * scale;
    const dh = subjectCanvas.height * scale;
    ctx.drawImage(subjectCanvas, (640 - dw) / 2, (760 - dh) / 2 + 12, dw, dh);
    return photo;
  }

  // 1. 视频同款：灰白虎斑小猫咪
  function drawTabbyCat() {
    const c = createCanvas(360, 400);
    const ctx = c.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 尾巴
    ctx.save();
    ctx.strokeStyle = '#7e838e';
    ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(245, 322);
    ctx.bezierCurveTo(320, 315, 336, 250, 300, 224);
    ctx.stroke();
    ctx.strokeStyle = '#525763';
    ctx.lineWidth = 10;
    ctx.setLineDash([8, 12]);
    ctx.stroke();
    ctx.restore();

    // 身体（坐姿圆润虎斑猫）
    const bodyGrad = ctx.createRadialGradient(170, 255, 25, 180, 275, 130);
    bodyGrad.addColorStop(0, '#c6cbd4');
    bodyGrad.addColorStop(0.55, '#8f96a3');
    bodyGrad.addColorStop(1, '#5e6472');
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(180, 286, 86, 88, 0, 0, Math.PI * 2);
    ctx.fill();

    // 白色肚肚与胸毛
    const chestGrad = ctx.createRadialGradient(180, 282, 8, 180, 290, 68);
    chestGrad.addColorStop(0, '#ffffff');
    chestGrad.addColorStop(0.85, '#eef1f6');
    chestGrad.addColorStop(1, '#d5dbe5');
    ctx.fillStyle = chestGrad;
    ctx.beginPath();
    ctx.ellipse(180, 295, 50, 66, 0, 0, Math.PI * 2);
    ctx.fill();

    // 两只白色小前爪
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(144, 355, 26, 18, -0.1, 0, Math.PI * 2);
    ctx.ellipse(216, 355, 26, 18, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(138, 352); ctx.lineTo(138, 368);
    ctx.moveTo(150, 353); ctx.lineTo(150, 368);
    ctx.moveTo(210, 353); ctx.lineTo(210, 368);
    ctx.moveTo(222, 352); ctx.lineTo(222, 368);
    ctx.stroke();

    // 猫耳朵
    function drawEar(flip) {
      ctx.save();
      ctx.translate(180, 146);
      ctx.scale(flip, 1);
      ctx.fillStyle = '#737987';
      ctx.beginPath();
      ctx.moveTo(-82, -26);
      ctx.quadraticCurveTo(-96, -98, -68, -112);
      ctx.quadraticCurveTo(-24, -100, -14, -54);
      ctx.closePath();
      ctx.fill();
      // 粉嫩内耳
      ctx.fillStyle = '#f3b7c2';
      ctx.beginPath();
      ctx.moveTo(-72, -38);
      ctx.quadraticCurveTo(-78, -82, -62, -92);
      ctx.quadraticCurveTo(-36, -82, -30, -54);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    drawEar(1);
    drawEar(-1);

    // 脑袋
    const headGrad = ctx.createRadialGradient(170, 126, 18, 180, 146, 102);
    headGrad.addColorStop(0, '#cfd4dd');
    headGrad.addColorStop(0.6, '#9097a5');
    headGrad.addColorStop(1, '#626877');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.ellipse(180, 146, 94, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    // 白色嘴套倒V
    ctx.fillStyle = '#f7f9fc';
    ctx.beginPath();
    ctx.moveTo(180, 134);
    ctx.bezierCurveTo(148, 152, 114, 178, 132, 212);
    ctx.quadraticCurveTo(180, 232, 228, 212);
    ctx.bezierCurveTo(246, 178, 212, 152, 180, 134);
    ctx.fill();

    // 虎斑额头 M 花纹 + 脸颊条纹
    ctx.strokeStyle = '#474d59';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(154, 84); ctx.lineTo(164, 114);
    ctx.moveTo(180, 78); ctx.lineTo(180, 112);
    ctx.moveTo(206, 84); ctx.lineTo(196, 114);
    ctx.stroke();

    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(96, 148); ctx.lineTo(122, 154);
    ctx.moveTo(98, 168); ctx.lineTo(124, 170);
    ctx.moveTo(264, 148); ctx.lineTo(238, 154);
    ctx.moveTo(262, 168); ctx.lineTo(236, 170);
    ctx.stroke();

    // 闪亮琥珀大眼睛
    function drawEye(cx) {
      ctx.fillStyle = '#242220';
      ctx.beginPath();
      ctx.ellipse(cx, 150, 20, 22, 0, 0, Math.PI * 2);
      ctx.fill();

      const iris = ctx.createRadialGradient(cx, 154, 3, cx, 150, 18);
      iris.addColorStop(0, '#f5c04e');
      iris.addColorStop(0.75, '#c48a22');
      iris.addColorStop(1, '#573a0a');
      ctx.fillStyle = iris;
      ctx.beginPath();
      ctx.ellipse(cx, 151, 17, 19, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#111116';
      ctx.beginPath();
      ctx.ellipse(cx, 151, 10, 14, 0, 0, Math.PI * 2);
      ctx.fill();

      // 眼神高光
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 5, 143, 5.5, 0, Math.PI * 2);
      ctx.arc(cx + 6, 157, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    drawEye(142);
    drawEye(218);

    // 粉色小鼻子与微笑嘴巴
    ctx.fillStyle = '#f28ca0';
    ctx.beginPath();
    ctx.moveTo(171, 174);
    ctx.lineTo(189, 174);
    ctx.quadraticCurveTo(180, 186, 171, 174);
    ctx.fill();

    ctx.strokeStyle = '#524b50';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(180, 182);
    ctx.quadraticCurveTo(173, 196, 161, 190);
    ctx.moveTo(180, 182);
    ctx.quadraticCurveTo(187, 196, 199, 190);
    ctx.stroke();

    // 腮红
    ctx.fillStyle = 'rgba(255, 142, 168, 0.34)';
    ctx.beginPath();
    ctx.ellipse(122, 180, 14, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(238, 180, 14, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    // 红色圣诞小围巾
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.roundRect(122, 212, 116, 26, 13);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(198, 224, 24, 52, 10);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(180, 232, 9, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  // 2. 呆萌微笑柴犬
  function drawShiba() {
    const c = createCanvas(360, 390);
    const ctx = c.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 身体
    const bodyG = ctx.createRadialGradient(170, 265, 20, 180, 285, 118);
    bodyG.addColorStop(0, '#f3b263');
    bodyG.addColorStop(0.75, '#d98836');
    bodyG.addColorStop(1, '#b5651d');
    ctx.fillStyle = bodyG;
    ctx.beginPath();
    ctx.ellipse(180, 286, 82, 82, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fff8ee';
    ctx.beginPath();
    ctx.ellipse(180, 298, 48, 60, 0, 0, Math.PI * 2);
    ctx.fill();

    // 尖尖三角耳
    function ear(flip) {
      ctx.save();
      ctx.translate(180, 145);
      ctx.scale(flip, 1);
      ctx.fillStyle = '#d48232';
      ctx.beginPath();
      ctx.moveTo(-84, -22);
      ctx.lineTo(-76, -108);
      ctx.lineTo(-16, -58);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffdfb8';
      ctx.beginPath();
      ctx.moveTo(-72, -34);
      ctx.lineTo(-68, -86);
      ctx.lineTo(-30, -54);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ear(1); ear(-1);

    // 胖嘟嘟大脸
    const headG = ctx.createRadialGradient(175, 128, 22, 180, 152, 108);
    headG.addColorStop(0, '#f7bc70');
    headG.addColorStop(0.68, '#dc8d3a');
    headG.addColorStop(1, '#b86a22');
    ctx.fillStyle = headG;
    ctx.beginPath();
    ctx.ellipse(180, 154, 104, 86, 0, 0, Math.PI * 2);
    ctx.fill();

    // 柴犬标志性白色脸颊与眉豆
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.ellipse(180, 184, 78, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(144, 118, 12, 8, -0.25, 0, Math.PI * 2);
    ctx.ellipse(216, 118, 12, 8, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // 豆豆眼
    [142, 218].forEach((x) => {
      ctx.fillStyle = '#1f1815';
      ctx.beginPath();
      ctx.arc(x, 148, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 4, 144, 4, 0, Math.PI * 2);
      ctx.fill();
    });

    // 黑鼻子与吐舌微笑
    ctx.fillStyle = '#231b18';
    ctx.beginPath();
    ctx.ellipse(180, 170, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(180, 198, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3b2820';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(180, 178);
    ctx.quadraticCurveTo(168, 196, 150, 186);
    ctx.moveTo(180, 178);
    ctx.quadraticCurveTo(192, 196, 210, 186);
    ctx.stroke();

    // 绿格纹小领结
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.moveTo(180, 232); ctx.lineTo(148, 216); ctx.lineTo(148, 248); ctx.closePath();
    ctx.moveTo(180, 232); ctx.lineTo(212, 216); ctx.lineTo(212, 248); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(180, 232, 9, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  // 3. 芝士波霸奶茶
  function drawBobaTea() {
    const c = createCanvas(340, 410);
    const ctx = c.getContext('2d');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 粗吸管
    ctx.save();
    ctx.translate(184, 96);
    ctx.rotate(0.14);
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.roundRect(-14, -76, 28, 130, 8);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(-8, -72, 6, 118);
    ctx.restore();

    // 杯身（奶茶渐变）
    const cupG = ctx.createLinearGradient(85, 130, 255, 375);
    cupG.addColorStop(0, '#f8dfc2');
    cupG.addColorStop(0.5, '#e2b27d');
    cupG.addColorStop(1, '#c58950');
    ctx.fillStyle = cupG;
    ctx.beginPath();
    ctx.moveTo(86, 134);
    ctx.lineTo(254, 134);
    ctx.lineTo(230, 366);
    ctx.quadraticCurveTo(170, 386, 110, 366);
    ctx.closePath();
    ctx.fill();

    // 奶盖
    ctx.fillStyle = '#fff9f0';
    ctx.beginPath();
    ctx.moveTo(84, 134);
    ctx.lineTo(256, 134);
    ctx.lineTo(251, 184);
    ctx.bezierCurveTo(228, 206, 206, 174, 182, 194);
    ctx.bezierCurveTo(156, 214, 134, 178, 108, 198);
    ctx.quadraticCurveTo(92, 204, 88, 182);
    ctx.closePath();
    ctx.fill();

    // 底部波霸珍珠
    const pearls = [
      [126, 344], [150, 354], [174, 348], [198, 354], [218, 342],
      [138, 326], [164, 330], [188, 328], [210, 322], [154, 308], [182, 310]
    ];
    pearls.forEach(([px, py]) => {
      const pg = ctx.createRadialGradient(px - 4, py - 4, 2, px, py, 13);
      pg.addColorStop(0, '#5a3a29');
      pg.addColorStop(0.7, '#28160e');
      pg.addColorStop(1, '#120805');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.arc(px, py, 12.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(px - 4, py - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    });

    // 杯盖穹顶
    ctx.fillStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(170, 134, 86, Math.PI, 0);
    ctx.fill();
    ctx.stroke();

    // 杯沿
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(74, 124, 192, 20, 10);
    ctx.fill();

    // 萌萌表情贴纸
    ctx.fillStyle = '#3b2416';
    ctx.beginPath();
    ctx.arc(144, 248, 7.5, 0, Math.PI * 2);
    ctx.arc(196, 248, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(170, 255, 11, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 110, 135, 0.45)';
    ctx.beginPath();
    ctx.ellipse(128, 259, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(212, 259, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  // 4. 圣诞帽小企鹅
  function drawPenguin() {
    const c = createCanvas(360, 400);
    const ctx = c.getContext('2d');

    // 橙色小脚
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(142, 360, 30, 16, -0.15, 0, Math.PI * 2);
    ctx.ellipse(218, 360, 30, 16, 0.15, 0, Math.PI * 2);
    ctx.fill();

    // 翅膀
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(86, 250, 26, 62, 0.38, 0, Math.PI * 2);
    ctx.ellipse(274, 250, 26, 62, -0.38, 0, Math.PI * 2);
    ctx.fill();

    // 圆滚滚企鹅身
    const bg = ctx.createRadialGradient(165, 195, 25, 180, 235, 145);
    bg.addColorStop(0, '#334155');
    bg.addColorStop(0.7, '#1e293b');
    bg.addColorStop(1, '#0f172a');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.ellipse(180, 236, 98, 124, 0, 0, Math.PI * 2);
    ctx.fill();

    // 白色脸蛋+肚皮
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(180, 268, 72, 82, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(150, 184, 34, 0, Math.PI * 2);
    ctx.arc(210, 184, 34, 0, Math.PI * 2);
    ctx.fill();

    // 眼睛
    [148, 212].forEach((x) => {
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(x, 180, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x - 3.5, 176, 3.8, 0, Math.PI * 2);
      ctx.fill();
    });

    // 橙色小嘴
    ctx.fillStyle = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(164, 195);
    ctx.lineTo(196, 195);
    ctx.quadraticCurveTo(180, 222, 164, 195);
    ctx.fill();

    // 粉腮红
    ctx.fillStyle = 'rgba(251, 113, 133, 0.38)';
    ctx.beginPath();
    ctx.ellipse(126, 200, 14, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(234, 200, 14, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // 红色圣诞帽
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(116, 126);
    ctx.quadraticCurveTo(174, 34, 256, 86);
    ctx.quadraticCurveTo(222, 108, 240, 130);
    ctx.closePath();
    ctx.fill();

    // 白绒毛边与绒球
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(108, 116, 144, 24, 12);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(258, 90, 16, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  // 5. 招财胖橘猫
  function drawOrangeCat() {
    const c = createCanvas(360, 390);
    const ctx = c.getContext('2d');

    // 耳朵
    ctx.fillStyle = '#ea7b24';
    ctx.beginPath();
    ctx.moveTo(96, 135); ctx.lineTo(106, 52); ctx.lineTo(162, 92); ctx.closePath();
    ctx.moveTo(264, 135); ctx.lineTo(254, 52); ctx.lineTo(198, 92); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fda4af';
    ctx.beginPath();
    ctx.moveTo(108, 124); ctx.lineTo(114, 72); ctx.lineTo(148, 96); ctx.closePath();
    ctx.moveTo(252, 124); ctx.lineTo(246, 72); ctx.lineTo(212, 96); ctx.closePath();
    ctx.fill();

    // 胖胖大橘圆身
    const g = ctx.createRadialGradient(170, 210, 30, 180, 230, 150);
    g.addColorStop(0, '#ffbf69');
    g.addColorStop(0.65, '#f28c28');
    g.addColorStop(1, '#c86011');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(180, 232, 114, 132, 0, 0, Math.PI * 2);
    ctx.fill();

    // 奶油肚皮
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(180, 278, 72, 74, 0, 0, Math.PI * 2);
    ctx.fill();

    // 额头橘纹
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(156, 108); ctx.lineTo(164, 132);
    ctx.moveTo(180, 102); ctx.lineTo(180, 130);
    ctx.moveTo(204, 108); ctx.lineTo(196, 132);
    ctx.stroke();

    // 眯眯笑眼
    ctx.strokeStyle = '#3b1d0a';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.arc(140, 174, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(220, 174, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // 腮红与小嘴
    ctx.fillStyle = 'rgba(255, 100, 110, 0.35)';
    ctx.beginPath();
    ctx.ellipse(118, 190, 15, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(242, 190, 15, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f472b6';
    ctx.beginPath();
    ctx.arc(180, 186, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b1d0a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(180, 192);
    ctx.quadraticCurveTo(170, 206, 158, 198);
    ctx.moveTo(180, 192);
    ctx.quadraticCurveTo(190, 206, 202, 198);
    ctx.stroke();

    // 金色大铃铛红项圈
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(180, 182, 74, 0.28 * Math.PI, 0.72 * Math.PI);
    ctx.stroke();

    const bell = ctx.createRadialGradient(174, 250, 3, 180, 256, 18);
    bell.addColorStop(0, '#fef08a');
    bell.addColorStop(0.7, '#eab308');
    bell.addColorStop(1, '#a16207');
    ctx.fillStyle = bell;
    ctx.beginPath();
    ctx.arc(180, 256, 16, 0, Math.PI * 2);
    ctx.fill();

    return c;
  }

  // 6. 美味芝士大汉堡
  function drawBurger() {
    const c = createCanvas(360, 340);
    const ctx = c.getContext('2d');

    // 下层底面包
    ctx.fillStyle = '#d98a36';
    ctx.beginPath();
    ctx.roundRect(64, 232, 232, 54, [10, 10, 30, 30]);
    ctx.fill();

    // 多汁肉饼
    ctx.fillStyle = '#6b2d18';
    ctx.beginPath();
    ctx.roundRect(54, 190, 252, 48, 24);
    ctx.fill();

    // 融化芝士片
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(58, 186);
    ctx.lineTo(302, 186);
    ctx.lineTo(286, 224);
    ctx.lineTo(234, 202);
    ctx.lineTo(180, 238);
    ctx.lineTo(126, 204);
    ctx.lineTo(74, 224);
    ctx.closePath();
    ctx.fill();

    // 番茄片
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.roundRect(68, 166, 224, 24, 12);
    ctx.fill();

    // 翠绿生菜波浪
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const cx = 66 + i * 38;
      ctx.arc(cx, 164, 24, 0, Math.PI * 2);
    }
    ctx.fill();

    // 顶层拱形芝麻面包
    const bunG = ctx.createRadialGradient(155, 92, 16, 180, 134, 135);
    bunG.addColorStop(0, '#f7be6d');
    bunG.addColorStop(0.65, '#de8a31');
    bunG.addColorStop(1, '#b45c17');
    ctx.fillStyle = bunG;
    ctx.beginPath();
    ctx.moveTo(58, 152);
    ctx.bezierCurveTo(58, 52, 302, 52, 302, 152);
    ctx.quadraticCurveTo(180, 164, 58, 152);
    ctx.fill();

    // 芝麻粒
    ctx.fillStyle = '#fef3c7';
    [
      [126, 100, -0.3], [166, 86, 0.1], [208, 92, 0.3],
      [244, 114, 0.5], [104, 126, -0.4], [150, 118, -0.1],
      [194, 116, 0.2], [234, 136, 0.2]
    ].forEach(([x, y, rot]) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    return c;
  }

  const PRESET_DEFS = [
    {
      id: 'tabby-cat',
      name: '虎斑小猫',
      draw: drawTabbyCat,
      bg: ['#3b4252', '#4c566a', '#2e3440']
    },
    {
      id: 'shiba',
      name: '微笑柴犬',
      draw: drawShiba,
      bg: ['#5c4738', '#7c624e', '#3d2f24']
    },
    {
      id: 'boba-tea',
      name: '波霸奶茶',
      draw: drawBobaTea,
      bg: ['#4a3545', '#6b4963', '#2e1f2b']
    },
    {
      id: 'penguin',
      name: '圣诞企鹅',
      draw: drawPenguin,
      bg: ['#253b59', '#385880', '#18263b']
    },
    {
      id: 'orange-cat',
      name: '招财大橘',
      draw: drawOrangeCat,
      bg: ['#523c28', '#785535', '#332215']
    },
    {
      id: 'burger',
      name: '芝士汉堡',
      draw: drawBurger,
      bg: ['#4f332c', '#734a3c', '#2e1b16']
    }
  ];

  const cache = new Map();

  function getPreset(id) {
    const def = PRESET_DEFS.find((p) => p.id === id) || PRESET_DEFS[0];
    if (!cache.has(def.id)) {
      const raw = def.draw();
      const cutout = applyStickerOutline(raw, 8);
      const photo = wrapAsPhoto(raw, def.bg);
      cache.set(def.id, {
        id: def.id,
        name: def.name,
        raw,
        cutout,
        photo,
        thumbUrl: cutout.toDataURL('image/png')
      });
    }
    return cache.get(def.id);
  }

  function getAllPresets() {
    return PRESET_DEFS.map((d) => getPreset(d.id));
  }

  global.ChristmasPresets = {
    getPreset,
    getAllPresets,
    applyStickerOutline
  };
})(window);
