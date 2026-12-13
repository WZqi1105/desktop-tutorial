/**
 * 万物皆可圣诞树 · 应用主控脚本
 * 串联 3D 圣诞树舞台、勾画轮廓工作台、内置示例选择、文件上传/拖拽、叠加万物与快照导出
 */
(function () {
  // DOM 元素
  const treeCanvas = document.getElementById('tree-canvas');
  const colorDot = document.getElementById('color-dot');
  const toastEl = document.getElementById('toast');

  const btnColor = document.getElementById('btn-color');
  const btnRotate = document.getElementById('btn-rotate');
  const btnShake = document.getElementById('btn-shake');
  const btnWave = document.getElementById('btn-wave');
  const btnScatter = document.getElementById('btn-scatter');

  const btnSound = document.getElementById('btn-sound');
  const iconSoundOn = document.getElementById('icon-sound-on');
  const iconSoundOff = document.getElementById('icon-sound-off');
  const btnSnapshot = document.getElementById('btn-snapshot');

  const fileInput = document.getElementById('file-input');
  const fileInputModal = document.getElementById('file-input-modal');
  const btnEditCurrent = document.getElementById('btn-edit-current');
  const btnPresets = document.getElementById('btn-presets');
  const btnMixMode = document.getElementById('btn-mix-mode');
  const mixBadge = document.getElementById('mix-badge');

  const itemTray = document.getElementById('item-tray');
  const itemTrayList = document.getElementById('item-tray-list');
  const btnClearExtra = document.getElementById('btn-clear-extra');

  // 勾画工作台元素
  const editorView = document.getElementById('editor-view');
  const outlineCanvas = document.getElementById('outline-canvas');
  const editorStage = document.getElementById('editor-stage');
  const drawGuide = document.getElementById('draw-guide');
  const editorSubtitle = document.getElementById('editor-subtitle');
  const chkStickerBorder = document.getElementById('chk-sticker-border');
  const btnEditorCancel = document.getElementById('btn-editor-cancel');
  const btnUseWhole = document.getElementById('btn-use-whole');
  const btnRedraw = document.getElementById('btn-redraw');
  const btnConfirmCutout = document.getElementById('btn-confirm-cutout');

  // 示例弹窗元素
  const presetModal = document.getElementById('preset-modal');
  const presetBackdrop = document.getElementById('preset-backdrop');
  const btnPresetClose = document.getElementById('btn-preset-close');
  const presetGrid = document.getElementById('preset-grid');
  const dropOverlay = document.getElementById('drop-overlay');

  // 状态管理
  let mixMode = false; // 开启后新挂上的素材会与现有素材一起混挂在树上
  let activeTextures = []; // 当前挂在树上的贴纸 Canvas 列表
  let lastSourcePhoto = null; // 最近一张原图（用于“勾画轮廓”随时重新编辑）
  let toastTimer = null;

  function showToast(text, duration = 2000) {
    toastEl.textContent = text;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, duration);
  }

  // 初始化 3D 圣诞树引擎
  const engine = new window.ChristmasTreeEngine(treeCanvas);

  // 初始化勾画轮廓工作台
  const editor = new window.OutlineEditor({
    canvas: outlineCanvas,
    stageEl: editorStage,
    guideEl: drawGuide,
    subtitleEl: editorSubtitle,
    confirmBtn: btnConfirmCutout,
    stickerCheckbox: chkStickerBorder
  });

  // 更新已挂万物托盘 UI
  function syncTrayUI() {
    if (activeTextures.length <= 1) {
      itemTray.classList.add('hidden');
      return;
    }
    itemTray.classList.remove('hidden');
    itemTrayList.innerHTML = '';
    activeTextures.forEach((canvas) => {
      const img = document.createElement('img');
      img.className = 'tray-thumb';
      img.src = canvas.toDataURL('image/png');
      img.alt = '已挂素材';
      itemTrayList.appendChild(img);
    });
  }

  // 将贴纸应用到圣诞树上
  function applyTextureToTree(textureCanvas, labelText) {
    if (mixMode && activeTextures.length > 0) {
      if (activeTextures.length >= 6) {
        activeTextures.shift();
      }
      activeTextures.push(textureCanvas);
      showToast(`已叠加「${labelText}」（当前共 ${activeTextures.length} 种万物）`);
    } else {
      activeTextures = [textureCanvas];
      showToast(`已把「${labelText}」挂满圣诞树！`);
    }
    engine.setTextures(activeTextures, false);
    syncTrayUI();
    window.ChristmasSound && window.ChristmasSound.playSuccess();
  }

  // 打开勾画轮廓工作台
  function openEditorWithSource(imgOrCanvas) {
    lastSourcePhoto = imgOrCanvas;
    editorView.classList.add('active');
    editorView.setAttribute('aria-hidden', 'false');
    // 等待一帧确保容器尺寸布局完成后初始化画布
    requestAnimationFrame(() => {
      editor.loadSource(imgOrCanvas);
    });
  }

  function closeEditor() {
    editorView.classList.remove('active');
    editorView.setAttribute('aria-hidden', 'true');
  }

  // 读取用户上传的图片文件并进入勾画轮廓界面
  function handleImageFile(file) {
    if (!file || !file.type.startsWith('image/')) {
      showToast('请选择图片文件哦（JPG / PNG / WebP）');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        closePresetModal();
        openEditorWithSource(img);
      };
      img.onerror = () => showToast('图片加载失败，请换一张试试');
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  }

  // ================= 顶部 5 大模式按钮 =================
  function syncThemeDot(theme) {
    colorDot.style.background = theme.dot;
    colorDot.style.boxShadow = `0 0 10px ${theme.dot}`;
  }
  syncThemeDot(engine.getTheme());

  btnColor.addEventListener('click', () => {
    const theme = engine.nextTheme();
    syncThemeDot(theme);
    showToast(`主题配色：${theme.name}`, 1500);
    window.ChristmasSound && window.ChristmasSound.playColorShift();
  });

  function bindModeButton(btn, mode, activeLabel, inactiveLabel) {
    btn.addEventListener('click', () => {
      const on = engine.toggleMode(mode);
      btn.classList.toggle('is-active', on);
      if (mode === 'scatter') {
        btn.querySelector('span').textContent = on ? '聚合' : '散开';
        if (on) window.ChristmasSound && window.ChristmasSound.playScatter();
        else window.ChristmasSound && window.ChristmasSound.playAssemble();
      } else {
        window.ChristmasSound && window.ChristmasSound.playPoke();
      }
      if (activeLabel && inactiveLabel) {
        showToast(on ? activeLabel : inactiveLabel, 1400);
      }
    });
  }

  bindModeButton(btnRotate, 'rotate', '开启 360° 自动旋转', '已暂停旋转（可手动拖动）');
  bindModeButton(btnShake, 'shake', '开启弹性摇晃模式', '已关闭摇晃');
  bindModeButton(btnWave, 'wave', '开启梦幻波浪律动', '已关闭波动');
  bindModeButton(btnScatter, 'scatter', '万物散开成漫天星空！', '万物聚合成圣诞树！');

  // ================= 右上角辅助工具 =================
  let soundOn = true;
  btnSound.addEventListener('click', () => {
    soundOn = !soundOn;
    window.ChristmasSound && window.ChristmasSound.setEnabled(soundOn);
    iconSoundOn.classList.toggle('hidden', !soundOn);
    iconSoundOff.classList.toggle('hidden', soundOn);
    showToast(soundOn ? '已开启圣诞风铃音效' : '已静音', 1300);
    if (soundOn) window.ChristmasSound && window.ChristmasSound.playPoke();
  });

  btnSnapshot.addEventListener('click', () => {
    const dataUrl = engine.captureSnapshot();
    const link = document.createElement('a');
    link.download = `万物皆可圣诞树-${Date.now()}.png`;
    link.href = dataUrl;
    link.click();
    showToast('已保存当前圣诞树高清美照！');
    window.ChristmasSound && window.ChristmasSound.playSuccess();
  });

  // ================= 底部操作栏 =================
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleImageFile(file);
    fileInput.value = '';
  });

  fileInputModal.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleImageFile(file);
    fileInputModal.value = '';
  });

  btnEditCurrent.addEventListener('click', () => {
    if (lastSourcePhoto) {
      openEditorWithSource(lastSourcePhoto);
    } else {
      const def = window.ChristmasPresets.getPreset('tabby-cat');
      openEditorWithSource(def.photo);
    }
  });

  btnMixMode.addEventListener('click', () => {
    mixMode = !mixMode;
    btnMixMode.classList.toggle('is-active-mix', mixMode);
    mixBadge.textContent = mixMode ? '叠加中' : '叠万物';
    showToast(mixMode ? '已开启“叠万物”：再传图或选示例会混合挂在同一棵树上！' : '已切回“单物挂满”模式', 2400);
  });

  btnClearExtra.addEventListener('click', () => {
    if (activeTextures.length > 1) {
      activeTextures = [activeTextures[activeTextures.length - 1]];
      engine.setTextures(activeTextures, false);
      syncTrayUI();
      showToast('已重置为单物挂满圣诞树');
    }
  });

  // ================= 勾画轮廓工作台按钮 =================
  btnEditorCancel.addEventListener('click', closeEditor);

  btnRedraw.addEventListener('click', () => {
    editor.reset();
  });

  btnUseWhole.addEventListener('click', () => {
    const whole = editor.extractWholeImage();
    if (!whole) return;
    closeEditor();
    applyTextureToTree(whole, '整张照片');
  });

  btnConfirmCutout.addEventListener('click', () => {
    const cutout = editor.extractCutout();
    if (!cutout) {
      showToast('请先沿着主体画一圈闭合轮廓哦');
      return;
    }
    closeEditor();
    applyTextureToTree(cutout, '专属抠图');
  });

  // ================= 示例素材弹窗 =================
  function openPresetModal() {
    presetModal.classList.remove('hidden');
  }

  function closePresetModal() {
    presetModal.classList.add('hidden');
  }

  btnPresets.addEventListener('click', openPresetModal);
  btnPresetClose.addEventListener('click', closePresetModal);
  presetBackdrop.addEventListener('click', closePresetModal);

  function renderPresetGrid() {
    const presets = window.ChristmasPresets.getAllPresets();
    presetGrid.innerHTML = '';
    presets.forEach((p) => {
      const card = document.createElement('div');
      card.className = 'preset-card';

      const img = document.createElement('img');
      img.className = 'preset-thumb';
      img.src = p.thumbUrl;
      img.alt = p.name;
      img.addEventListener('click', () => {
        lastSourcePhoto = p.photo;
        closePresetModal();
        applyTextureToTree(p.cutout, p.name);
      });

      const name = document.createElement('div');
      name.className = 'preset-name';
      name.textContent = p.name;

      const btns = document.createElement('div');
      btns.className = 'preset-btns';

      const useBtn = document.createElement('button');
      useBtn.className = 'preset-mini-btn preset-mini-use';
      useBtn.textContent = '直接挂树';
      useBtn.addEventListener('click', () => {
        lastSourcePhoto = p.photo;
        closePresetModal();
        applyTextureToTree(p.cutout, p.name);
      });

      const drawBtn = document.createElement('button');
      drawBtn.className = 'preset-mini-btn preset-mini-draw';
      drawBtn.textContent = '去勾画';
      drawBtn.addEventListener('click', () => {
        closePresetModal();
        openEditorWithSource(p.photo);
      });

      btns.appendChild(useBtn);
      btns.appendChild(drawBtn);
      card.appendChild(img);
      card.appendChild(name);
      card.appendChild(btns);
      presetGrid.appendChild(card);
    });
  }

  // ================= 全局拖拽上传图片 =================
  let dragDepth = 0;
  window.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragDepth++;
    dropOverlay.classList.remove('hidden');
  });
  window.addEventListener('dragover', (e) => {
    e.preventDefault();
  });
  window.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0) dropOverlay.classList.add('hidden');
  });
  window.addEventListener('drop', (e) => {
    e.preventDefault();
    dragDepth = 0;
    dropOverlay.classList.add('hidden');
    const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) handleImageFile(file);
  });

  // ================= 启动初始化：默认展示视频同款虎斑小猫圣诞树 =================
  renderPresetGrid();
  const initialPreset = window.ChristmasPresets.getPreset('tabby-cat');
  lastSourcePhoto = initialPreset.photo;
  activeTextures = [initialPreset.cutout];
  engine.setTextures(activeTextures, false);
})();
