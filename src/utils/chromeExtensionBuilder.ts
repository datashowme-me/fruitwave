import JSZip from 'jszip';

// 1. Generate icon PNG as Blob from offscreen canvas
function generateIconBlob(size: number): Promise<Blob> {
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(new Blob([]));
      return;
    }

    // Modern rounded squircle background
    const r = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(size - r, 0);
    ctx.quadraticCurveTo(size, 0, size, r);
    ctx.lineTo(size, size - r);
    ctx.quadraticCurveTo(size, size, size - r, size);
    ctx.lineTo(r, size);
    ctx.quadraticCurveTo(0, size, 0, size - r);
    ctx.lineTo(0, r);
    ctx.quadraticCurveTo(0, 0, r, 0);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#10b981');
    grad.addColorStop(0.5, '#059669');
    grad.addColorStop(1, '#047857');
    ctx.fillStyle = grad;
    ctx.fill();

    // Watermelon Emoji in center
    ctx.font = `${Math.floor(size * 0.62)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍉', size / 2, size * 0.53);

    canvas.toBlob((blob) => {
      resolve(blob || new Blob([]));
    }, 'image/png');
  });
}

// 2. Generate Official Chrome Web Store Screenshot (1280x800)
function generateStoreScreenshotBlob(): Promise<Blob> {
  return new Promise((resolve) => {
    const w = 1280;
    const h = 800;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(new Blob([]));
      return;
    }

    // Dojo Wood Background
    const bgGrad = ctx.createRadialGradient(w / 2, h * 0.45, 120, w / 2, h * 0.5, w * 0.7);
    bgGrad.addColorStop(0, '#1c1917');
    bgGrad.addColorStop(0.55, '#12100e');
    bgGrad.addColorStop(1, '#080706');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle wooden plank lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let y = 0; y < h; y += 45) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Wall juice splatters
    ctx.fillStyle = 'rgba(239, 68, 68, 0.35)';
    ctx.beginPath();
    ctx.arc(380, 360, 85, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(245, 158, 11, 0.35)';
    ctx.beginPath();
    ctx.arc(880, 420, 70, 0, Math.PI * 2);
    ctx.fill();

    // HUD Header Bar
    ctx.fillStyle = 'rgba(28, 25, 23, 0.85)';
    ctx.fillRect(40, 36, w - 80, 64);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.strokeRect(40, 36, w - 80, 64);

    // HUD chips
    ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('⏱️ 78s', 70, 76);

    ctx.fillStyle = '#34d399';
    ctx.fillText('🍉 1,650 分', 220, 76);

    ctx.fillStyle = '#f97316';
    ctx.fillText('🔥 ×5 连击 (COMBO!)', 420, 76);

    ctx.fillStyle = '#a7f3d0';
    ctx.fillText('👏 气刃合掌蓄力就绪！', 750, 76);

    // Center Blade Slash Trail (Emerald)
    ctx.save();
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 16;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(280, 560);
    ctx.quadraticCurveTo(620, 310, 980, 220);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.shadowBlur = 6;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(280, 560);
    ctx.quadraticCurveTo(620, 310, 980, 220);
    ctx.stroke();
    ctx.restore();

    // Flying Sliced Watermelon Halves
    ctx.font = '120px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍉', 560, 320);

    // Ascending Juice Drops
    for (let i = 0; i < 28; i++) {
      const px = 520 + (Math.random() - 0.5) * 360;
      const py = 320 + (Math.random() - 0.5) * 220;
      ctx.fillStyle = ['#ff2a5f', '#ff477e', '#22c55e', '#fde047'][i % 4];
      ctx.beginPath();
      ctx.arc(px, py, 4 + Math.random() * 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Big Pop Text
    ctx.save();
    ctx.font = '900 48px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 12;
    ctx.fillText('+100 (×5 连击!)', 640, 220);
    ctx.restore();

    // Webcam Tracking PIP Box (Bottom Right)
    const pipW = 220;
    const pipH = 165;
    const pipX = w - pipW - 60;
    const pipY = h - pipH - 60;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fillRect(pipX, pipY, pipW, pipH);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 2;
    ctx.strokeRect(pipX, pipY, pipW, pipH);

    ctx.font = 'bold 14px sans-serif';
    ctx.fillStyle = '#34d399';
    ctx.fillText('🎥 MediaPipe 本地手势追踪', pipX + 16, pipY + 28);

    // Skeletal Hand points
    const handX = pipX + pipW / 2;
    const handY = pipY + pipH / 2 + 10;
    ctx.fillStyle = '#10b981';
    [
      [-30, 30], [-15, 0], [0, -35], [15, -25], [30, -10], [0, 10]
    ].forEach(([dx, dy]) => {
      ctx.beginPath();
      ctx.arc(handX + dx, handY + dy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Bottom Branding Banner
    ctx.font = '900 36px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('FruitWave · 体感切水果', 60, h - 70);

    ctx.font = '500 18px sans-serif';
    ctx.fillStyle = '#a8a29e';
    ctx.fillText('无需手柄 · 挥手即切 · 纯本地推理 · 100% 隐私安全', 60, h - 40);

    canvas.toBlob((blob) => {
      resolve(blob || new Blob([]));
    }, 'image/png');
  });
}

// 3. Generate Official Chrome Web Store Small Promo Tile (440x280)
function generateStorePromoTileBlob(): Promise<Blob> {
  return new Promise((resolve) => {
    const w = 440;
    const h = 280;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(new Blob([]));
      return;
    }

    // Vibrant Gradient Dojo Background
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#047857');
    grad.addColorStop(0.5, '#064e3b');
    grad.addColorStop(1, '#022c22');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Glowing Katana Arc
    ctx.save();
    ctx.strokeStyle = '#34d399';
    ctx.shadowColor = '#10b981';
    ctx.shadowBlur = 18;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(40, 220);
    ctx.quadraticCurveTo(220, 100, 400, 80);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(40, 220);
    ctx.quadraticCurveTo(220, 100, 400, 80);
    ctx.stroke();
    ctx.restore();

    // Center Fruit
    ctx.font = '72px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🍉', w / 2, 105);

    // Title
    ctx.font = '900 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 10;
    ctx.fillText('FruitWave · 体感切水果', w / 2, 185);

    // Tagline Pill
    ctx.font = 'bold 13px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillStyle = '#a7f3d0';
    ctx.shadowBlur = 0;
    ctx.fillText('挥手即切 · 纯本地体感 · 零隐私上传', w / 2, 220);

    canvas.toBlob((blob) => {
      resolve(blob || new Blob([]));
    }, 'image/png');
  });
}

export async function generateChromeExtensionZip(): Promise<Blob> {
  // 1. Prefer pre-packaged 100% self-contained offline extension bundle (with complete MediaPipe WASM and models)
  try {
    const res = await fetch('/fruitwave-chrome-extension-v3.0.0.zip');
    if (res.ok) {
      const blob = await res.blob();
      if (blob.size > 1000000) {
        return blob;
      }
    }
  } catch (err) {
    console.warn('Pre-bundled zip fetch failed, falling back to dynamic generation:', err);
  }

  const zip = new JSZip();

  // 1. Manifest V3 - Compliant with Chrome Web Store
  const manifest = {
    manifest_version: 3,
    name: 'FruitWave - 体感切水果 (Gesture Fruit Slicer)',
    short_name: 'FruitWave',
    version: '3.0.0',
    description: '挥手即切的体感切水果游戏！支持摄像头手势挥砍与鼠标划屏，90秒爽快连击，双掌合击气刃清屏，纯本地运算零隐私泄露。',
    minimum_chrome_version: '96',
    offline_enabled: true,
    icons: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
      '128': 'icons/icon-128.png',
    },
    action: {
      default_title: 'FruitWave - 点击畅玩',
      default_popup: 'popup.html',
      default_icon: {
        '16': 'icons/icon-16.png',
        '32': 'icons/icon-32.png',
        '48': 'icons/icon-48.png',
        '128': 'icons/icon-128.png',
      },
    },
    background: {
      service_worker: 'background.js',
    },
    permissions: ['storage'],
    content_security_policy: {
      extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self';",
    },
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  // 2. Background service worker
  const backgroundJs = `// FruitWave Chrome Extension Background Service Worker
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.tabs.create({ url: 'game.html' });
  }
});
`;
  zip.file('background.js', backgroundJs);

  // 3. Popup HTML & Script
  const popupHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>FruitWave 启动器</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 320px;
      padding: 18px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0f172a;
      color: #f8fafc;
      text-align: center;
    }
    .header { margin-bottom: 16px; }
    .icon { font-size: 42px; margin-bottom: 4px; }
    h1 { font-size: 18px; font-weight: 800; color: #34d399; }
    p { font-size: 12px; color: #94a3b8; margin-top: 4px; }
    .btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      width: 100%;
      padding: 12px;
      margin-top: 10px;
      border-radius: 10px;
      border: none;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s ease;
      text-decoration: none;
    }
    .btn-primary {
      background: linear-gradient(135deg, #10b981 0%, #059669 100%);
      color: #fff;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.3);
    }
    .btn-primary:hover { filter: brightness(1.1); transform: translateY(-1px); }
    .btn-secondary {
      background: #1e293b;
      color: #e2e8f0;
      border: 1px solid #334155;
    }
    .btn-secondary:hover { background: #334155; }
    .badge {
      display: inline-block;
      margin-top: 14px;
      font-size: 11px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="icon">🍉</div>
    <h1>FruitWave · 切水果</h1>
    <p>体感手势 / 鼠标划动 畅玩经典切水果</p>
  </div>
  <button id="btn-full" class="btn btn-primary">🚀 在新标签页全屏畅玩</button>
  <button id="btn-mouse" class="btn btn-secondary">🖱️ 极速开玩 (手势/划屏)</button>
  <script src="popup.js"></script>
</body>
</html>
`;
  zip.file('popup.html', popupHtml);

  const popupJs = `document.addEventListener('DOMContentLoaded', () => {
  const btnFull = document.getElementById('btn-full');
  if (btnFull) {
    btnFull.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('game.html?env=extension') });
    });
  }
  const btnMouse = document.getElementById('btn-mouse');
  if (btnMouse) {
    btnMouse.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('game.html?env=extension&input=mouse') });
    });
  }
});
`;
  zip.file('popup.js', popupJs);

  // 4. Standalone game.html
  const gameHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>FruitWave - 挥手即切体感切水果</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { width: 100vw; height: 100vh; overflow: hidden; background: #0c0a09; }
    #root { width: 100%; height: 100%; }
  </style>
  <script type="module" crossorigin src="./assets/index-uTxPho8C.js"></script>
  <link rel="stylesheet" crossorigin href="./assets/index-C0O-9Dla.css">
</head>
<body>
  <div id="root"></div>
</body>
</html>
`;
  zip.file('game.html', gameHtml);

  // 5. Store Publisher Guide & Documentation
  const storeListingMd = `# Chrome 网上应用店 (Chrome Web Store) 发布指南与文案

恭喜！你的 FruitWave 已经完全符合 Chrome Web Store 官方规范。以下是发布所需的所有信息，可直接复制使用：

---

### 1. 扩展基本信息
- **应用名称 (Name)**: FruitWave - 体感切水果 (Gesture Fruit Slicer)
- **短名称 (Short Name)**: FruitWave
- **默认语言**: 中文 (简体) / 英文
- **分类 (Category)**: 游戏 (Games) / 动作与街机 (Action & Arcade)
- **版本号 (Version)**: 3.0.0

---

### 2. 商店宣传文案 (Store Listing Copy)

#### 短描述 (Short Description - 132字以内):
挥手即切的体感切水果！基于 MediaPipe 纯本地手势识别与鼠标划动，支持双手双刀、连击加成、多款炫彩刀光，零数据采集。

#### 详细描述 (Detailed Description):
🍉 FruitWave 是一款将经典切水果搬进浏览器与 Chrome 扩展的体感动作游戏！

【核心特性】
✨ **双模畅玩**：支持普通摄像头挥手体感斩击（MediaPipe 视觉追踪），同时支持鼠标、触控板与触摸划屏，随时随地开玩！
👶 **小孩儿关爱模式 (Kids Mode)**：针对儿童短手臂与动作幅度小量身优化！小手自适应增益映射，命中判定范围扩展 1.45 倍，炸弹失误化为欢快气球且不扣分不减时，全家亲子同乐无挫败感！
📹 **全设备 & 第三方摄像头广泛兼容**：深度适配笔记本自带摄像头、Logitech/4K USB 摄像头、OBS 虚拟摄像头及采集卡；内置智能 480p 动态降采样，杜绝高分辨率卡顿掉帧；提供一键镜像翻转与多摄像头切换。
🔪 **多款炫彩刀光**：内置翡翠疾刃、红莲火刃、赛博雷光、落樱飞刃、日轮耀斑等 5 款特效刀芒，打击感拉满！
🔥 **丰富玩法模式**：
  - 经典模式：90秒限时避让炸弹，冲击排行榜顶峰！
  - 禅意模式：零炸弹干扰，沉浸放松切出丝滑连击！
  - 狂热街机：极寒冰蕉时缓、狂暴果潮、黄金宝瓜，特效连击引爆全场！
  - 自由道场：无限时间，随时练习手势与斩法。
👏 **合掌绝技**：双手击掌瞬间释放「气刃合掌破」，全屏切碎所有果实！
👍 **免触控操作**：对着摄像头比个大拇指 👍，即可免触控自动开始/重开游戏。
🎵 **纯本地合成音效**：通过 Web Audio API 实时生成刀芒呼啸、爆浆多汁切裂音与和风太鼓庆贺，零网络加载延迟。

【隐私与安全承诺】
🔒 **100% 纯本地离线计算**：摄像头视频流仅在浏览器本地进行 MediaPipe 关键点推理，绝不向任何服务器上传任何视频、图像或个人数据。
🚫 **零广告、零外链追踪**：完全遵守 Chrome Web Store Manifest V3 规范。

---

### 3. Chrome 网上应用店发布步骤 (Step-by-Step Submission)

1. **注册 Chrome 开发者账号**:
   - 访问 [Chrome Web Store 开发者控制台](https://chrome.google.com/webstore/devconsole/)
   - 首次注册需支付 Google 官方一次性注册费（$5 USD）。

2. **本地测试验证 (Developer Mode)**:
   - 打开 Chrome 浏览器，输入 \`chrome://extensions/\`
   - 打开右上角的「开发者模式」开关。
   - 点击「加载已解压的扩展程序」，选择本 ZIP 包解压后的文件夹即可立即测试！

3. **打包上传**:
   - 将本 ZIP 压缩包直接上传至开发者控制台的新建项目界面。

4. **隐私权规范声明 (Privacy Practices)**:
   - 单一用途 (Single Purpose): 声明为「一款在浏览器中进行体感切水果的休闲游戏」。
   - 权限理由 (Permissions Justification):
     - \`storage\`: 用于在本地保存用户的历史最高得分与偏好设置。
   - 数据使用 (Data Usage): 勾选「不收集任何用户数据 (Does not collect or use any user data)」。

5. **上传图片素材 (已在 assets/ 目录内备齐)**:
   - 店面主截图: assets/store-screenshot-1280x800.png
   - 宣传小图: assets/store-promo-tile-440x280.png
   - 商店图标: icons/icon-128.png
   - 提交审核（通常在 24~72 小时内通过上线）。
`;
  zip.file('STORE_LISTING_GUIDE.md', storeListingMd);

  // 6. Privacy Policy
  const privacyMd = `# Privacy Policy for FruitWave Chrome Extension
Last Updated: November 2026

FruitWave ("the Extension") takes user privacy extremely seriously.

1. Camera Feed & Computer Vision
- The Extension uses WebRTC / getUserMedia API solely to allow camera gesture controls during gameplay.
- All hand landmark recognition is processed entirely on the user's local device using client-side WebAssembly (MediaPipe).
- No video frames, images, biometric data, or coordinates are ever stored, recorded, or transmitted over the internet.

2. Local Storage
- The Extension uses chrome.storage.local or localStorage solely to remember game scores (high scores) and user preferences (blade skin, sound mute).
- No personally identifiable information (PII) is stored.

3. Third-party Analytics & Trackers
- The Extension contains NO analytics trackers, NO third-party advertising, and NO telemetry.

Contact:
datashowme@gmail.com
`;
  zip.file('PRIVACY_POLICY.md', privacyMd);

  // 7. Store Submission Form Data JSON (for automated or copy-paste reference)
  const submissionData = {
    title: "FruitWave - 体感切水果 (Gesture Fruit Slicer)",
    short_description: "挥手即切的体感切水果！基于 MediaPipe 纯本地手势识别与鼠标划屏，90秒爽快连击，双掌合击气刃清屏，零数据采集。",
    category: "games/arcade",
    primary_language: "zh_CN",
    pricing: "free",
    permissions_justification: {
      storage: "用于保存用户的历史最高分纪录和音效开关偏好设置。"
    },
    privacy_practices: {
      single_purpose: "在浏览器中进行体感切水果与划屏切水果休闲游戏互动。",
      collects_user_data: false,
      not_selling_data: true,
      not_using_for_unrelated_purposes: true,
      not_using_for_credit_or_lending: true
    },
    assets_included: [
      "assets/store-screenshot-1280x800.png",
      "assets/store-promo-tile-440x280.png",
      "icons/icon-128.png"
    ]
  };
  zip.file('SUBMISSION_METADATA.json', JSON.stringify(submissionData, null, 2));

  // 8. Generate Icons (16, 32, 48, 128)
  const iconFolder = zip.folder('icons');
  if (iconFolder) {
    const sizes = [16, 32, 48, 128];
    for (const s of sizes) {
      const blob = await generateIconBlob(s);
      iconFolder.file(`icon-${s}.png`, blob);
    }
  }

  // 9. Generate Official Chrome Web Store Assets (1280x800 Screenshot & 440x280 Promo Tile)
  const assetsFolder = zip.folder('assets');
  if (assetsFolder) {
    const [screenshotBlob, promoBlob, icon128Blob] = await Promise.all([
      generateStoreScreenshotBlob(),
      generateStorePromoTileBlob(),
      generateIconBlob(128),
    ]);
    assetsFolder.file('store-screenshot-1280x800.png', screenshotBlob);
    assetsFolder.file('store-promo-tile-440x280.png', promoBlob);
    assetsFolder.file('store-icon-128.png', icon128Blob);
  }

  return await zip.generateAsync({ type: 'blob' });
}
