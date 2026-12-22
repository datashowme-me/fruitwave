import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import JSZip from 'jszip';

// PNG chunk helper
function makePNG(w, h, getPixelRGBA) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  function chunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type);
    const body = Buffer.concat([t, data]);
    const crc = Buffer.alloc(4);
    let c = 0xffffffff;
    for (let i = 0; i < body.length; i++) {
      c ^= body[i];
      for (let j = 0; j < 8; j++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
    crc.writeUInt32BE((c ^ 0xffffffff) >>> 0, 0);
    return Buffer.concat([len, t, data, crc]);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  
  const rows = [];
  for (let y = 0; y < h; y++) {
    const scanline = Buffer.alloc(1 + w * 4);
    scanline[0] = 0; // Filter type 0 (None)
    for (let x = 0; x < w; x++) {
      const [r, g, b, a] = getPixelRGBA(x, y, w, h);
      scanline[1 + x * 4] = r;
      scanline[2 + x * 4] = g;
      scanline[3 + x * 4] = b;
      scanline[4 + x * 4] = a;
    }
    rows.push(scanline);
  }
  const idatData = zlib.deflateSync(Buffer.concat(rows));
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', idatData), chunk('IEND', Buffer.alloc(0))]);
}

// Generate stylized watermelon icon
function createWatermelonIcon(size) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.46;

  // 6 Seed angles
  const seedAngles = [0.2, 1.2, 2.2, 3.3, 4.3, 5.4];

  return makePNG(size, size, (x, y) => {
    const dx = x - cx;
    const dy = y - cy;
    const d = Math.hypot(dx, dy);

    if (d > R) {
      return [0, 0, 0, 0]; // Transparent outer
    }

    const theta = Math.atan2(dy, dx);

    // Outer Rind (Green with subtle stripes)
    if (d > R * 0.82) {
      const isStripe = Math.sin(theta * 12) > 0.1;
      return isStripe ? [5, 150, 105, 255] : [16, 185, 129, 255];
    }

    // Inner Rind (Pale Mint / White)
    if (d > R * 0.72) {
      return [209, 250, 229, 255];
    }

    // Check seeds
    if (d > R * 0.35 && d < R * 0.55 && size >= 32) {
      for (const sa of seedAngles) {
        let diff = Math.abs(theta - sa);
        if (diff > Math.PI) diff = 2 * Math.PI - diff;
        if (diff < 0.15) {
          return [30, 27, 75, 255]; // Dark seed
        }
      }
    }

    // Juicy Red Flesh with radial highlight
    const highlight = Math.max(0, 1 - d / (R * 0.72));
    const r = Math.min(255, Math.floor(244 + highlight * 11));
    const g = Math.floor(63 - highlight * 20);
    const b = Math.floor(94 - highlight * 20);
    return [r, g, b, 255];
  });
}

// Generate store promo and screenshot graphics
function createStoreScreenshot(w, h) {
  return makePNG(w, h, (x, y) => {
    const normY = y / h;
    const bgR = Math.floor(15 + normY * 12);
    const bgG = Math.floor(23 + normY * 10);
    const bgB = Math.floor(42 - normY * 15);

    if (y < 60) {
      return [28, 25, 23, 255];
    }

    const slashDist = Math.abs((y - 0.35 * h) - (x - 0.3 * w) * -0.5);
    if (slashDist < 12 && x > w * 0.2 && x < w * 0.8) {
      const intensity = 1 - slashDist / 12;
      return [
        Math.floor(255 * intensity),
        Math.floor(255 * (0.8 + 0.2 * intensity)),
        Math.floor(180 * intensity),
        255
      ];
    }

    const d1 = Math.hypot(x - w * 0.4, y - h * 0.5);
    if (d1 < 90) return [239, 68, 68, 255];

    const d2 = Math.hypot(x - w * 0.65, y - h * 0.45);
    if (d2 < 70) return [245, 158, 11, 255];

    return [bgR, bgG, bgB, 255];
  });
}

// Official Chrome Web Store _locales Internationalization Dictionary
const CHROME_LOCALES = {
  en: {
    appName: { message: "FruitWave - Gesture Fruit Slicer" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "Slice fruits with real hand gestures or mouse swipes! 90s combos, sonic clap shockwave, 100% offline & zero privacy leak." },
    actionTitle: { message: "FruitWave - Click to Play" },
    playFullscreen: { message: "🚀 Play Fullscreen in New Tab" },
    playMouse: { message: "🖱️ Mouse / Touch Quick Slice" },
    popupTagline: { message: "MediaPipe Local Gesture Vision · Wave to Slice" },
    offlineBadge: { message: "Chrome Web Store MV3 Compliant · 100% Offline Safe" }
  },
  zh_CN: {
    appName: { message: "FruitWave - 体感切水果 (Gesture Fruit Slicer)" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "挥手即切的体感切水果游戏！支持摄像头手势挥砍与鼠标划屏，90秒爽快连击，双掌合击气刃清屏，纯本地运算零隐私泄露。" },
    actionTitle: { message: "FruitWave - 点击畅玩" },
    playFullscreen: { message: "🚀 在新标签页全屏畅玩" },
    playMouse: { message: "🖱️ 鼠标/触控划屏快速开切" },
    popupTagline: { message: "MediaPipe 纯本地手势识别 · 挥手即切" },
    offlineBadge: { message: "已适配 Chrome Web Store Manifest V3 · 100% 离线安全" }
  },
  zh_TW: {
    appName: { message: "FruitWave - 體感切水果 (Gesture Fruit Slicer)" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "揮手即切的體感切水果遊戲！支援攝影機手勢與滑鼠劃動，90秒爽快連擊，雙掌合擊氣刃清屏，純本地運算零隱私外洩。" },
    actionTitle: { message: "FruitWave - 點擊暢玩" },
    playFullscreen: { message: "🚀 在新分頁全螢幕暢玩" },
    playMouse: { message: "🖱️ 滑鼠/觸控快速開切" },
    popupTagline: { message: "MediaPipe 本地手勢識別 · 揮手即切" },
    offlineBadge: { message: "適配 Chrome Web Store Manifest V3 · 100% 離線安全" }
  },
  es: {
    appName: { message: "FruitWave - Cortador de Frutas por Gestos" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "¡Corta frutas con gestos reales de cámara o ratón! Combos de 90s, ondas sónicas con palmas, 100% offline y sin fuga de datos." },
    actionTitle: { message: "FruitWave - Clic para Jugar" },
    playFullscreen: { message: "🚀 Jugar a Pantalla Completa en Nueva Pestaña" },
    playMouse: { message: "🖱️ Corte Rápido con Ratón/Táctil" },
    popupTagline: { message: "Visión Local por Gestos MediaPipe · Mueve tu mano" },
    offlineBadge: { message: "Compatible con Chrome Web Store MV3 · 100% Seguro Offline" }
  },
  ja: {
    appName: { message: "FruitWave - ジェスチャー フルーツスライサー" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "カメラの前で手を振るだけでフルーツを爽快カット！90秒連撃コンボ、両手拍手のソニックブラスト、完全オフラインで安心。" },
    actionTitle: { message: "FruitWave - クリックしてプレイ" },
    playFullscreen: { message: "🚀 新しいタブで全画面プレイ" },
    playMouse: { message: "🖱️ マウス/タッチで即スタート" },
    popupTagline: { message: "MediaPipe 完全ローカル手勢認識 · 手を振ってカット" },
    offlineBadge: { message: "Chrome Web Store MV3 準拠 · 100% オフライン安心" }
  },
  ko: {
    appName: { message: "FruitWave - 제스처 과일 자르기" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "웹캠 앞에서 손을 흔들어 과일을 베어보세요! 90초 콤보 액션, 손뼉 음속 파동, 100% 로컬 연산으로 완벽한 개인정보 보호." },
    actionTitle: { message: "FruitWave - 클릭하여 시작" },
    playFullscreen: { message: "🚀 새 탭에서 전체화면 플레이" },
    playMouse: { message: "🖱️ 마우스 / 터치로 빠른 시작" },
    popupTagline: { message: "MediaPipe 로컬 제스처 비전 · 손짓으로 싹둑" },
    offlineBadge: { message: "Chrome Web Store MV3 표준 준수 · 100% 오프라인" }
  },
  fr: {
    appName: { message: "FruitWave - Trancheur de Fruits par Gestes" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "Tranchez des fruits avec vos gestes ou à la souris ! Combos de 90s, onde de choc des paumes, 100% hors-ligne et respectueux de la vie privée." },
    actionTitle: { message: "FruitWave - Cliquez pour Jouer" },
    playFullscreen: { message: "🚀 Jouer en Plein Écran dans un Nouvel Onglet" },
    playMouse: { message: "🖱️ Tranchage Rapide Souris / Tactile" },
    popupTagline: { message: "Vision Gestuelle MediaPipe Locale · Bougez la main" },
    offlineBadge: { message: "Conforme Chrome Web Store MV3 · 100% Hors-Ligne" }
  },
  de: {
    appName: { message: "FruitWave - Gesten-Fruchtschneider" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "Schneide Früchte mit Handbewegungen oder Maus! 90s Combos, Klatsch-Schockwelle, 100% offline & absolut datensicher." },
    actionTitle: { message: "FruitWave - Zum Spielen klicken" },
    playFullscreen: { message: "🚀 Im neuen Tab im Vollbildmodus spielen" },
    playMouse: { message: "🖱️ Schneller Start mit Maus / Touch" },
    popupTagline: { message: "MediaPipe Lokale Gestenerkennung · Hand schwingen" },
    offlineBadge: { message: "Chrome Web Store MV3-konform · 100% Offline-sicher" }
  },
  pt_BR: {
    appName: { message: "FruitWave - Cortador de Frutas por Gestos" },
    appShortName: { message: "FruitWave" },
    appDescription: { message: "Corte frutas com gestos na câmera ou arrastando o mouse! Combos em 90s, impacto de palmas, 100% offline e privacidade total." },
    actionTitle: { message: "FruitWave - Clique para Jogar" },
    playFullscreen: { message: "🚀 Jogar em Tela Cheia em Nova Aba" },
    playMouse: { message: "🖱️ Corte Rápido com Mouse / Toque" },
    popupTagline: { message: "Visão Gestual Local MediaPipe · Acene para cortar" },
    offlineBadge: { message: "Compatível Chrome Web Store MV3 · 100% Seguro Offline" }
  }
};

async function buildExtension() {
  console.log('Packing 100% offline Multi-Language Chrome extension...');
  const zip = new JSZip();

  // 1. Manifest V3 - Compliant with Chrome Web Store Internationalization (_locales)
  const manifest = {
    manifest_version: 3,
    default_locale: 'en',
    name: '__MSG_appName__',
    short_name: '__MSG_appShortName__',
    version: '3.0.0',
    description: '__MSG_appDescription__',
    minimum_chrome_version: '96',
    offline_enabled: true,
    icons: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
      '48': 'icons/icon-48.png',
      '128': 'icons/icon-128.png',
    },
    action: {
      default_title: '__MSG_actionTitle__',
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

  // 2. _locales Internationalization folders
  for (const [locKey, locMessages] of Object.entries(CHROME_LOCALES)) {
    zip.file(`_locales/${locKey}/messages.json`, JSON.stringify(locMessages, null, 2));
  }

  // 3. background.js
  const backgroundJs = `// FruitWave Chrome Extension Background Service Worker
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    chrome.tabs.create({ url: 'game.html?env=extension' });
  }
});
`;
  zip.file('background.js', backgroundJs);

  // 4. popup.html & popup.js (NO inline scripts - 100% CSP compliant with i18n data attributes)
  const popupHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title data-i18n="appName">FruitWave</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 320px;
      padding: 18px;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0c0a09;
      color: #f8fafc;
      text-align: center;
    }
    .header { margin-bottom: 16px; }
    .icon { font-size: 42px; margin-bottom: 4px; }
    h1 { font-size: 18px; font-weight: 800; color: #34d399; }
    p { font-size: 12px; color: #a8a29e; margin-top: 4px; }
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
      font-weight: 700;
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
      background: #1c1917;
      color: #e7e5e4;
      border: 1px solid #292524;
    }
    .btn-secondary:hover { background: #292524; }
    .badge {
      display: inline-block;
      margin-top: 14px;
      font-size: 11px;
      color: #78716c;
    }
  </style>
</head>
<body>
  <div class="header">
    <div class="icon">🍉</div>
    <h1 data-i18n="appName">FruitWave · Gesture Slicer</h1>
    <p data-i18n="popupTagline">MediaPipe Local Gesture Vision · Wave to Slice</p>
  </div>
  <button id="btn-play" class="btn btn-primary" data-i18n="playFullscreen">🚀 Play Fullscreen in New Tab</button>
  <button id="btn-pointer" class="btn btn-secondary" data-i18n="playMouse">🖱️ Mouse / Touch Quick Slice</button>
  <div class="badge" data-i18n="offlineBadge">Chrome Web Store MV3 · 100% Offline Safe</div>
  <script src="popup.js"></script>
</body>
</html>
`;
  zip.file('popup.html', popupHtml);

  const popupJs = `// FruitWave Chrome Extension Popup Handler
document.addEventListener('DOMContentLoaded', () => {
  // Translate UI with chrome.i18n
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    const msg = typeof chrome !== 'undefined' && chrome.i18n?.getMessage(key);
    if (msg) el.textContent = msg;
  });

  const btnPlay = document.getElementById('btn-play');
  if (btnPlay) {
    btnPlay.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('game.html?env=extension') });
    });
  }

  const btnPointer = document.getElementById('btn-pointer');
  if (btnPointer) {
    btnPointer.addEventListener('click', () => {
      chrome.tabs.create({ url: chrome.runtime.getURL('game.html?env=extension&input=mouse') });
    });
  }
});
`;
  zip.file('popup.js', popupJs);

  // 5. game.html (Pure offline HTML loaded directly from dist/index.html)
  let distIndexHtml = fs.readFileSync(path.resolve('dist/index.html'), 'utf8');
  distIndexHtml = distIndexHtml.replace(/data:image\/svg\+xml,[^"]+/, './icons/icon-32.png');
  distIndexHtml = distIndexHtml.replace('<title>FruitWave - 体感切水果 &amp; Chrome 插件</title>', '<title>FruitWave - Gesture Fruit Slicer</title>');
  zip.file('game.html', distIndexHtml);

  // 6. Assets folder (CSS and JS bundles; skip subdirectories such as chat attachment folders)
  const distAssetsDir = path.resolve('dist/assets');
  if (fs.existsSync(distAssetsDir)) {
    const assetFiles = fs.readdirSync(distAssetsDir);
    for (const f of assetFiles) {
      const fullPath = path.join(distAssetsDir, f);
      if (fs.statSync(fullPath).isFile()) {
        zip.file(`assets/${f}`, fs.readFileSync(fullPath));
      }
    }
  }

  // 7. Vendor folder (MediaPipe model, wasm, vision_bundle)
  function addDirRecursive(dirPath, zipPrefix) {
    if (!fs.existsSync(dirPath)) return;
    const items = fs.readdirSync(dirPath);
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        addDirRecursive(fullPath, `${zipPrefix}/${item}`);
      } else {
        zip.file(`${zipPrefix}/${item}`, fs.readFileSync(fullPath));
      }
    }
  }
  addDirRecursive(path.resolve('public/vendor'), 'vendor');

  // 8. High-Res 3D Stylized Watermelon Icons (16, 32, 48, 128px)
  const iconFolder = zip.folder('icons');
  const sizes = [16, 32, 48, 128];
  for (const s of sizes) {
    const iconPath = path.resolve(`public/icons/icon-${s}.png`);
    if (fs.existsSync(iconPath)) {
      iconFolder.file(`icon-${s}.png`, fs.readFileSync(iconPath));
    } else {
      iconFolder.file(`icon-${s}.png`, createWatermelonIcon(s));
    }
  }

  // 9. Official Chrome Web Store Graphics (1280x800 Screenshot & 440x280 Promo Tile)
  const screenPath = path.resolve('public/assets/store-screenshot-1280x800.png');
  if (fs.existsSync(screenPath)) {
    zip.file('assets/store-screenshot-1280x800.png', fs.readFileSync(screenPath));
  } else {
    zip.file('assets/store-screenshot-1280x800.png', createStoreScreenshot(1280, 800));
  }

  const promoPath = path.resolve('public/assets/store-promo-tile-440x280.png');
  if (fs.existsSync(promoPath)) {
    zip.file('assets/store-promo-tile-440x280.png', fs.readFileSync(promoPath));
  } else {
    zip.file('assets/store-promo-tile-440x280.png', createStoreScreenshot(440, 280));
  }

  // 10. Privacy Policy in HTML & Markdown
  const privacyHtmlContent = fs.readFileSync(path.resolve('public/privacy.html'), 'utf8');
  zip.file('privacy.html', privacyHtmlContent);

  const privacyMd = `# Privacy Policy for FruitWave Chrome Extension
Last Updated: November 2026

FruitWave ("the Extension") takes user privacy extremely seriously.

1. Camera Feed & Computer Vision
- The Extension uses getUserMedia API solely to allow camera gesture controls during gameplay.
- All hand landmark recognition is processed entirely on the user's local device using client-side WebAssembly (MediaPipe).
- No video frames, images, biometric data, or coordinates are ever stored, recorded, or transmitted over the internet.

2. Local Storage
- The Extension uses chrome.storage.local or localStorage solely to remember game scores (high scores) and user preferences.
- No personally identifiable information (PII) is stored.

3. Third-party Analytics & Trackers
- The Extension contains NO analytics trackers, NO third-party advertising, and NO telemetry.
- Zero remote code is executed.
`;
  zip.file('PRIVACY_POLICY.md', privacyMd);

  // 11. Store Listing Guide (Comprehensive fields & answers for CWS Console)
  const storeListingMd = `# Chrome Web Store Publishing Guide with Multi-Language Support

FruitWave now natively supports official Chrome Web Store internationalization (_locales/) across:
- English (en) - Default
- 简体中文 (zh_CN)
- 繁體中文 (zh_TW)
- Español (es)
- 日本語 (ja)
- 한국어 (ko)
- Français (fr)
- Deutsch (de)
- Português (pt_BR)

---

## 1. Fast Submission Steps (3 Minutes)

1. Open [Chrome Web Store Developer Console](https://chrome.google.com/webstore/devconsole/) and sign in.
2. Click **Add new item**, upload:
   \`fruitwave-chrome-extension-v3.0.0.zip\`
3. Because \`manifest.json\` uses \`_locales/\`, Chrome Web Store will automatically populate localized titles and descriptions for users in their respective regions worldwide!

---

## 2. Privacy Practices Questionnaire Answers

- **Single Purpose**:
  \`FruitWave is a motion-controlled and pointer-based arcade fruit slicing game. Its sole purpose is to provide an interactive fruit slicing entertainment experience in the browser.\`

- **Permissions Justification**:
  - \`storage\`: \`The storage permission is used exclusively to persist the player's personal high scores and game preferences (such as blade skin selection and sound mute state) locally on the device.\`

- **Data Usage Declarations**:
  - Does this extension collect user data? **No, I do not collect or use user data.**
  - Check all 4 policy compliance certifications.

- **Camera / getUserMedia Explanation**:
  \`The camera is used solely during gameplay for client-side hand tracking using Google MediaPipe WebAssembly. All video processing occurs strictly in volatile device memory and no images, frames, or landmarks are ever recorded or transmitted over any network.\`

- **Privacy Policy URL**:
  Host \`privacy.html\` on GitHub Pages, Vercel, or personal site.
`;
  zip.file('STORE_LISTING_GUIDE.md', storeListingMd);

  // 12. SUBMISSION_METADATA.json
  const submissionData = {
    title: 'FruitWave - Gesture Fruit Slicer',
    short_description: 'Slice fruits with real hand gestures or mouse swipes! 90s combos, sonic clap shockwave, 100% offline & zero privacy leak.',
    category: 'games/arcade',
    default_locale: 'en',
    supported_locales: ['en', 'zh_CN', 'zh_TW', 'es', 'ja', 'ko', 'fr', 'de', 'pt_BR'],
    pricing: 'free',
    permissions_justification: {
      storage: 'Used exclusively to persist high scores and sound/skin preferences locally on device.',
    },
    privacy_practices: {
      single_purpose: 'Motion-controlled and pointer-based arcade fruit slicing game in the browser.',
      collects_user_data: false,
      not_selling_data: true,
      not_using_for_unrelated_purposes: true,
      not_using_for_credit_or_lending: true,
      camera_processing: 'All vision inference is strictly local on-device via WebAssembly; no frames or landmarks transmitted.',
    },
    target_audience: {
      primarily_for_children_under_13: false,
      audience_type: 'general_audience_all_ages',
    },
  };
  zip.file('SUBMISSION_METADATA.json', JSON.stringify(submissionData, null, 2));

  // Generate ZIP file and sync to both public/ (dev) and dist/ (production)
  const zipFilename = 'fruitwave-chrome-extension-v3.0.0.zip';
  const content = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
  const targetDirs = [path.resolve('public'), path.resolve('dist')];

  for (const dir of targetDirs) {
    if (!fs.existsSync(dir)) continue;
    for (const existing of fs.readdirSync(dir)) {
      if (/^fruitwave-chrome-extension-v[\d.]+\.zip$/.test(existing) && existing !== zipFilename) {
        fs.unlinkSync(path.join(dir, existing));
      }
    }
    const outPath = path.join(dir, zipFilename);
    fs.writeFileSync(outPath, content);
    console.log(`Saved to ${path.relative(process.cwd(), outPath)} (${(content.length / 1024 / 1024).toFixed(2)} MB)`);
  }
}

buildExtension().catch((err) => {
  console.error(err);
  process.exit(1);
});
