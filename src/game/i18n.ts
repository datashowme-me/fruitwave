/**
 * Comprehensive Multi-Language (i18n) Engine for FruitWave (v3.0 AAA Dojo Edition)
 * Automatically detects user's browser language with on-the-fly switching.
 * Supported: English (en), 简体中文 (zh), 繁體中文 (zh-TW), Español (es),
 * 日本語 (ja), 한국어 (ko), Français (fr), Deutsch (de), Português (pt).
 */

export type SupportedLang = 'en' | 'zh' | 'zh-TW' | 'es' | 'ja' | 'ko' | 'fr' | 'de' | 'pt';

export interface LanguageMeta {
  code: SupportedLang;
  label: string;
  flag: string;
}

export const SUPPORTED_LANGUAGES: LanguageMeta[] = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'zh', label: '简体中文', flag: '🇨🇳' },
  { code: 'zh-TW', label: '繁體中文', flag: '🇭🇰' },
  { code: 'es', label: 'Español', flag: '🇪🇸' },
  { code: 'ja', label: '日本語', flag: '🇯🇵' },
  { code: 'ko', label: '한국어', flag: '🇰🇷' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', label: 'Português', flag: '🇧🇷' },
];

export interface TranslationDictionary {
  // App Header & Branding
  appTitle: string;
  appSubtitle: string;
  publishExtension: string;
  bladeSkins: string;
  settings: string;

  // Kids Mode
  kidsMode: string;
  kidsModeBadge: string;
  kidsModeActive: string;
  kidsModeDesc: string;

  // Game Modes
  modeClassic: string;
  modeZen: string;
  modeFrenzy: string;
  modePractice: string;
  modeClassicDesc: string;
  modeZenDesc: string;
  modeFrenzyDesc: string;
  modePracticeDesc: string;
  modeClassicShort: string;
  modeZenShort: string;
  modeFrenzyShort: string;

  // In-Game HUD
  score: string;
  best: string;
  timeRemaining: string;
  combo: string;
  clapReady: string;
  clapCharging: string;

  // Game States & Menus
  startCamera: string;
  startPointer: string;
  sliceToStart: string;
  clickOrSliceHint: string;
  thumbsUpPrompt: string;
  playAgain: string;
  backToDojo: string;
  gameOver: string;
  paused: string;
  resume: string;
  pressSpaceToResume: string;
  pressSpaceToPause: string;

  // Stats & Arcade Grade
  fruitsSliced: string;
  maxCombo: string;
  bombsHit: string;
  clapsTriggered: string;
  masterGrade: string;
  bestSingleSlash: string;
  criticalHits: string;
  blitzCombos: string;
  giantSlices: string;

  // Camera & Device Controls
  cameraPermissionDenied: string;
  cameraInitError: string;
  cameraLoading: string;
  mirrorCamera: string;
  switchCamera: string;
  dockCamera: string;
  hideCamera: string;
  showCamera: string;
  cameraZoomLow: string;
  cameraZoomFull: string;

  // Canvas Feedback & Banners
  bannerClapBlast: string;
  bannerClapBlastSub: string;
  bannerBalloonPop: string;
  bannerTimeFreeze: string;
  bannerFruitFrenzy: string;
  bannerDragonBonus: string;
  bannerCombo: string;
  criticalHit: string;
  blitzComboLabel: string;
  giantFruitAlert: string;
  giantExplodeBanner: string;
  bombGameOver: string;
  bombPenalty: string;
  lifeRestored: string;
  livesMissed: string;

  // Settings & Customizer
  soundEffects: string;
  bladeEmerald: string;
  bladeCrimson: string;
  bladeCyber: string;
  bladeSakura: string;
  bladeSolar: string;
  bladeSelect: string;
  equipped: string;

  // Language Picker
  language: string;
}

export const TRANSLATIONS: Record<SupportedLang, TranslationDictionary> = {
  en: {
    appTitle: 'FruitWave',
    appSubtitle: 'Hand-Crafted Gesture & Pointer Dojo',
    publishExtension: 'Chrome Extension',
    bladeSkins: 'Blade Skins',
    settings: 'Settings',

    kidsMode: 'Kids Mode',
    kidsModeBadge: 'Adaptive Reach & Balloon Shield',
    kidsModeActive: 'Kids Mode Active',
    kidsModeDesc: 'Calibrated for children: adaptive arm-reach amplification, generous hitboxes, zero miss-strike loss, and bombs turn into playful balloons!',

    modeClassic: 'Classic (3 Strikes)',
    modeZen: 'Zen (90s)',
    modeFrenzy: 'Frenzy (60s)',
    modePractice: 'Dojo Practice',
    modeClassicDesc: '3 lives, no timer! Avoid bombs and recover +1 life every 100 pts.',
    modeZenDesc: '90 seconds of pure relaxation. Zero bombs, master your combos.',
    modeFrenzyDesc: '60s arcade storm! Freeze bananas, fruit fountains & giant bosses.',
    modePracticeDesc: 'Infinite training dojo to master gestures and blade arcs.',
    modeClassicShort: 'CLASSIC · 3 LIVES',
    modeZenShort: 'ZEN · 90s',
    modeFrenzyShort: 'FRENZY · 60s',

    score: 'Score',
    best: 'Best',
    timeRemaining: 'Time',
    combo: 'COMBO',
    clapReady: 'Sonic Blast Ready (Clap)',
    clapCharging: 'Sonic Blast Charging...',

    startCamera: 'Camera Hand Mode',
    startPointer: 'Mouse / Touch Slice',
    sliceToStart: 'Slice any dojo fruit ring to begin',
    clickOrSliceHint: 'Drag across a fruit, wave your hand, or click a ring',
    thumbsUpPrompt: 'Thumbs Up to Start',
    playAgain: 'Play Again',
    backToDojo: 'Back to Dojo',
    gameOver: 'ROUND COMPLETE',
    paused: 'DOJO PAUSED',
    resume: 'Resume Slicing',
    pressSpaceToResume: 'Press Space to Resume',
    pressSpaceToPause: 'Press Space to Pause',

    fruitsSliced: 'Fruits Sliced',
    maxCombo: 'Max Combo',
    bombsHit: 'Bombs Hit',
    clapsTriggered: 'Sonic Claps',
    masterGrade: 'Dojo Rank',
    bestSingleSlash: 'Best Single Slash',
    criticalHits: 'Critical Hits',
    blitzCombos: 'Blitz Combos',
    giantSlices: 'Giant Boss Hits',

    cameraPermissionDenied: 'Camera permission denied. Please allow camera in the browser address bar, or use mouse/touch slicing.',
    cameraInitError: 'Could not access camera device.',
    cameraLoading: 'Initializing MediaPipe AI Vision...',
    mirrorCamera: 'Mirror Camera',
    switchCamera: 'Switch Camera',
    dockCamera: 'Dock Position',
    hideCamera: 'Minimize Cam',
    showCamera: 'Expand Cam',
    cameraZoomLow: 'Kids Low Zoom',
    cameraZoomFull: 'Full Frame',

    bannerClapBlast: 'SONIC CLAP BLAST!',
    bannerClapBlastSub: 'Dual-hand shockwave cleared all fruits!',
    bannerBalloonPop: 'Balloon Popped! (Child Safe)',
    bannerTimeFreeze: 'BLIZZARD SLOW-MO!',
    bannerFruitFrenzy: 'FRUIT FRENZY STORM!',
    bannerDragonBonus: 'GOLDEN MELON +50!',
    bannerCombo: 'COMBO SLICE!',
    criticalHit: 'CRITICAL! +10',
    blitzComboLabel: 'FRUIT BLITZ',
    giantFruitAlert: 'ROYAL POMEGRANATE! MULTI-SLICE!',
    giantExplodeBanner: 'SUPER BURST!',
    bombGameOver: 'BOMB DETONATED!',
    bombPenalty: 'BOMB HIT! -10',
    lifeRestored: '+1 LIFE RESTORED!',
    livesMissed: '3 FRUITS MISSED!',

    soundEffects: 'Sound Effects & Dojo Music',
    bladeEmerald: 'Emerald Edge',
    bladeCrimson: 'Crimson Flame',
    bladeCyber: 'Cyber Lightning',
    bladeSakura: 'Sakura Petals',
    bladeSolar: 'Solar Flare',
    bladeSelect: 'Select Blade',
    equipped: 'Equipped',

    language: 'Language',
  },

  zh: {
    appTitle: 'FruitWave · 体感切水果道场',
    appSubtitle: '高精度手绘木纹道场 · 挥手即切',
    publishExtension: 'Chrome 插件发布',
    bladeSkins: '神兵刀光',
    settings: '偏好设置',

    kidsMode: '儿童关爱模式',
    kidsModeBadge: '小手自适应增益 · 气球免失误',
    kidsModeActive: '儿童模式',
    kidsModeDesc: '针对儿童短臂展与小手掌调校：自适应特写增益、1.45倍宽容判定、无漏果扣命，炸弹变身调皮气球！',

    modeClassic: '经典三命',
    modeZen: '禅意九十秒',
    modeFrenzy: '狂热街机',
    modePractice: '自由道场',
    modeClassicDesc: '经典三命无时限！切中炸弹即止，每满100分恢复一命。',
    modeZenDesc: '90秒零炸弹纯粹切瓜，专心拉满一刀连斩！',
    modeFrenzyDesc: '60秒极速狂欢！冰蕉时缓、果潮喷泉与巨型王果齐发！',
    modePracticeDesc: '无限时间无压力，自由磨练手势与斩击弧线。',
    modeClassicShort: '经典 · 三命',
    modeZenShort: '禅意 · 90秒',
    modeFrenzyShort: '狂热 · 60秒',

    score: '得分',
    best: '历史最高',
    timeRemaining: '时间',
    combo: '连击',
    clapReady: '双掌合击就绪',
    clapCharging: '合掌充能中...',

    startCamera: '开启摄像头挥手开切',
    startPointer: '鼠标/触屏直接开切',
    sliceToStart: '挥刀切开下方道场果环直接开局',
    clickOrSliceHint: '鼠标划过果环、镜头前挥手，或点击果环均可开局',
    thumbsUpPrompt: '比大拇指即可开切',
    playAgain: '再来一局',
    backToDojo: '返回道场',
    gameOver: '本局道场结算',
    paused: '道场暂停中',
    resume: '继续挥刀',
    pressSpaceToResume: '按空格键继续游戏',
    pressSpaceToPause: '按空格键暂停游戏',

    fruitsSliced: '切碎果实',
    maxCombo: '最高连击',
    bombsHit: '触碰炸弹',
    clapsTriggered: '合掌破空',
    masterGrade: '道场段位',
    bestSingleSlash: '单刀最高连斩',
    criticalHits: '暴击次数',
    blitzCombos: '一刀连斩',
    giantSlices: '巨果连切',

    cameraPermissionDenied: '摄像头权限未允许，请在浏览器地址栏允许使用摄像头，或切换为鼠标划屏模式。',
    cameraInitError: '无法访问摄像头设备',
    cameraLoading: 'MediaPipe 本地模型载入中...',
    mirrorCamera: '镜像翻转',
    switchCamera: '切换摄像头',
    dockCamera: '窗口停靠位置',
    hideCamera: '折叠画面',
    showCamera: '展开画面',
    cameraZoomLow: '儿童特写',
    cameraZoomFull: '全景画面',

    bannerClapBlast: '双掌破空清屏!',
    bannerClapBlastSub: '气刃冲击波斩落全场果实',
    bannerBalloonPop: '调皮气球爆开啦！(儿童保护)',
    bannerTimeFreeze: '极寒冰霜时缓!',
    bannerFruitFrenzy: '狂暴狂热果潮!',
    bannerDragonBonus: '黄金宝瓜 +50!',
    bannerCombo: '连击斩!',
    criticalHit: '暴击! +10',
    blitzComboLabel: '一刀连斩',
    giantFruitAlert: '巨型王果降临！狂挥连切！',
    giantExplodeBanner: '巨果爆裂!',
    bombGameOver: '切中炸弹！挑战结束',
    bombPenalty: '炸弹冲击! -10分',
    lifeRestored: '百分解锁 +1 生命!',
    livesMissed: '漏果三次！挑战结束',

    soundEffects: '打击音效与和风配乐',
    bladeEmerald: '翡翠疾刃',
    bladeCrimson: '红莲火刃',
    bladeCyber: '赛博雷光',
    bladeSakura: '落樱飞刃',
    bladeSolar: '日轮耀斑',
    bladeSelect: '佩戴此刀',
    equipped: '当前佩戴',

    language: '语言选择',
  },

  'zh-TW': {
    appTitle: 'FruitWave · 體感切水果道場',
    appSubtitle: '高精度手繪木紋道場 · 揮手即切',
    publishExtension: 'Chrome 擴充發布',
    bladeSkins: '神兵刀光',
    settings: '偏好設定',

    kidsMode: '兒童關愛模式',
    kidsModeBadge: '小手自適應增益 · 氣球免失誤',
    kidsModeActive: '兒童模式',
    kidsModeDesc: '針對兒童短臂展與小手掌調校：自適應特寫增益、1.45倍寬容判定、無漏果扣命，炸彈變身氣球！',

    modeClassic: '經典三命',
    modeZen: '禪意九十秒',
    modeFrenzy: '狂熱街機',
    modePractice: '自由道場',
    modeClassicDesc: '經典三命無時限！切中炸彈即止，每滿100分恢復一命。',
    modeZenDesc: '90秒零炸彈純粹切瓜，專心拉滿一刀連斬！',
    modeFrenzyDesc: '60秒極速狂歡！冰蕉時緩、果潮噴泉與巨型王果齊發！',
    modePracticeDesc: '無限時間無壓力，自由磨練手勢與斬擊弧線。',
    modeClassicShort: '經典 · 三命',
    modeZenShort: '禪意 · 90秒',
    modeFrenzyShort: '狂熱 · 60秒',

    score: '得分',
    best: '歷史最高',
    timeRemaining: '時間',
    combo: '連擊',
    clapReady: '雙掌合擊就緒',
    clapCharging: '合掌充能中...',

    startCamera: '開啟攝影機揮手開切',
    startPointer: '滑鼠/觸控直接開切',
    sliceToStart: '揮刀切開下方道場果環直接開局',
    clickOrSliceHint: '滑鼠劃過果環、鏡頭前揮手，或點擊果環均可開局',
    thumbsUpPrompt: '比大拇指即可開切',
    playAgain: '再來一局',
    backToDojo: '返回道場',
    gameOver: '本局道場結算',
    paused: '道場暫停中',
    resume: '繼續揮刀',
    pressSpaceToResume: '按空白鍵繼續遊戲',
    pressSpaceToPause: '按空白鍵暫停遊戲',

    fruitsSliced: '切碎果實',
    maxCombo: '最高連擊',
    bombsHit: '觸碰炸彈',
    clapsTriggered: '合掌破空',
    masterGrade: '道場段位',
    bestSingleSlash: '單刀最高連斬',
    criticalHits: '暴擊次數',
    blitzCombos: '一刀連斬',
    giantSlices: '巨果連切',

    cameraPermissionDenied: '攝影機權限未允許，請在瀏覽器網址列允許使用攝影機，或切換為滑鼠模式。',
    cameraInitError: '無法存取攝影機裝置',
    cameraLoading: 'MediaPipe 本地模型載入中...',
    mirrorCamera: '鏡像翻轉',
    switchCamera: '切換攝影機',
    dockCamera: '視窗停靠位置',
    hideCamera: '收合畫面',
    showCamera: '展開畫面',
    cameraZoomLow: '兒童特寫',
    cameraZoomFull: '全景畫面',

    bannerClapBlast: '雙掌破空清屏!',
    bannerClapBlastSub: '氣刃衝擊波斬落全場果實',
    bannerBalloonPop: '調皮氣球爆開啦！(兒童保護)',
    bannerTimeFreeze: '極寒冰霜時緩!',
    bannerFruitFrenzy: '狂暴狂熱果潮!',
    bannerDragonBonus: '黃金寶瓜 +50!',
    bannerCombo: '連擊斬!',
    criticalHit: '暴擊! +10',
    blitzComboLabel: '一刀連斬',
    giantFruitAlert: '巨型王果降臨！狂揮連切！',
    giantExplodeBanner: '巨果爆裂!',
    bombGameOver: '切中炸彈！挑戰結束',
    bombPenalty: '炸彈衝擊! -10分',
    lifeRestored: '百分解鎖 +1 生命!',
    livesMissed: '漏果三次！挑戰結束',

    soundEffects: '打擊音效與和風配樂',
    bladeEmerald: '翡翠疾刃',
    bladeCrimson: '紅蓮火刃',
    bladeCyber: '賽博雷光',
    bladeSakura: '落櫻飛刃',
    bladeSolar: '日輪耀斑',
    bladeSelect: '佩戴此刀',
    equipped: '當前佩戴',

    language: '語言設定',
  },

  es: {
    appTitle: 'FruitWave',
    appSubtitle: 'Dojo Artesanal de Gestos y Ratón',
    publishExtension: 'Extensión Chrome',
    bladeSkins: 'Skins de Hoja',
    settings: 'Ajustes',

    kidsMode: 'Modo Niños',
    kidsModeBadge: 'Alcance Adaptable y Escudo Globo',
    kidsModeActive: 'Modo Niños',
    kidsModeDesc: 'Optimizado para niños: alcance adaptativo, áreas un 45% mayores, sin vidas perdidas y bombas convertidas en globos.',

    modeClassic: 'Clásico (3 Vidas)',
    modeZen: 'Zen (90s)',
    modeFrenzy: 'Frenesí (60s)',
    modePractice: 'Dojo Práctica',
    modeClassicDesc: '3 vidas sin límite de tiempo. Esquiva bombas y recupera +1 vida cada 100 pts.',
    modeZenDesc: '90 segundos sin bombas. Corta y enlaza combos a tu ritmo.',
    modeFrenzyDesc: '60s de tormenta frutal con hielo, lluvia y fruta jefe gigante.',
    modePracticeDesc: 'Modo infinito para entrenar gestos y cortes.',
    modeClassicShort: 'CLÁSICO · 3 VIDAS',
    modeZenShort: 'ZEN · 90s',
    modeFrenzyShort: 'FRENESÍ · 60s',

    score: 'Puntos',
    best: 'Récord',
    timeRemaining: 'Tiempo',
    combo: 'COMBO',
    clapReady: 'Onda Sónica Lista (Aplaude)',
    clapCharging: 'Cargando Onda Sónica...',

    startCamera: 'Modo Cámara y Gestos',
    startPointer: 'Corte con Ratón / Táctil',
    sliceToStart: 'Corta un aro de fruta para empezar',
    clickOrSliceHint: 'Desliza sobre una fruta, agita la mano o haz clic',
    thumbsUpPrompt: 'Pulgar arriba para empezar',
    playAgain: 'Jugar de Nuevo',
    backToDojo: 'Volver al Dojo',
    gameOver: 'FIN DE RONDA',
    paused: 'DOJO EN PAUSA',
    resume: 'Continuar',
    pressSpaceToResume: 'Espacio para continuar',
    pressSpaceToPause: 'Espacio para pausar',

    fruitsSliced: 'Frutas Cortadas',
    maxCombo: 'Combo Máximo',
    bombsHit: 'Bombas Tocadas',
    clapsTriggered: 'Ondas de Palmas',
    masterGrade: 'Rango Dojo',
    bestSingleSlash: 'Mejor Corte Único',
    criticalHits: 'Golpes Críticos',
    blitzCombos: 'Combos Blitz',
    giantSlices: 'Cortes al Jefe',

    cameraPermissionDenied: 'Permiso de cámara denegado. Permítelo en la barra de direcciones o juega con ratón.',
    cameraInitError: 'No se pudo acceder a la cámara.',
    cameraLoading: 'Cargando IA MediaPipe...',
    mirrorCamera: 'Modo Espejo',
    switchCamera: 'Cambiar Cámara',
    dockCamera: 'Posición de Ventana',
    hideCamera: 'Minimizar Cámara',
    showCamera: 'Mostrar Cámara',
    cameraZoomLow: 'Zoom Niños',
    cameraZoomFull: 'Vista Completa',

    bannerClapBlast: '¡ONDA SÓNICA DE PALMAS!',
    bannerClapBlastSub: '¡El choque de manos cortó todas las frutas!',
    bannerBalloonPop: '¡Globo estallado! (Seguro)',
    bannerTimeFreeze: '¡CÁMARA LENTA HELADA!',
    bannerFruitFrenzy: '¡TORRENTE DE FRUTAS!',
    bannerDragonBonus: '¡SANDÍA DE ORO +50!',
    bannerCombo: '¡CORTE COMBO!',
    criticalHit: '¡CRÍTICO! +10',
    blitzComboLabel: 'FRUTA BLITZ',
    giantFruitAlert: '¡GRANADA REAL! ¡CORTA SIN PARAR!',
    giantExplodeBanner: '¡SÚPER ESTALLIDO!',
    bombGameOver: '¡BOMBA DETONADA!',
    bombPenalty: '¡BOMBA! -10',
    lifeRestored: '¡+1 VIDA RECUPERADA!',
    livesMissed: '¡3 FRUTAS PERDIDAS!',

    soundEffects: 'Efectos de Sonido y Música',
    bladeEmerald: 'Filo Esmeralda',
    bladeCrimson: 'Llama Carmesí',
    bladeCyber: 'Rayo Cibernético',
    bladeSakura: 'Pétalos de Sakura',
    bladeSolar: 'Llamarada Solar',
    bladeSelect: 'Equipar Hoja',
    equipped: 'Equipado',

    language: 'Idioma',
  },

  ja: {
    appTitle: 'FruitWave · 体感道場',
    appSubtitle: '手描き木目道場 · 手を振って一閃',
    publishExtension: 'Chrome 拡張機能',
    bladeSkins: '刃のスキン',
    settings: '設定',

    kidsMode: 'キッズモード',
    kidsModeBadge: '小手適応 · 風船シールド',
    kidsModeActive: 'キッズモード',
    kidsModeDesc: 'お子様向け調整：リーチ自動拡大、判定1.45倍、ミス減点なし、爆弾は楽しい風船に！',

    modeClassic: 'クラシック (3命)',
    modeZen: '禅 (90秒)',
    modeFrenzy: 'フレンジー (60秒)',
    modePractice: '自由道場',
    modeClassicDesc: '3ライフ制！爆弾厳禁、100点ごとに1ライフ回復。',
    modeZenDesc: '90秒爆弾ゼロ。一太刀コンボを極める禅モード。',
    modeFrenzyDesc: '60秒の怒涛ラッシュ！氷結・果物嵐・巨大王果が出現！',
    modePracticeDesc: '時間無制限で太刀筋とジェスチャーを稽古。',
    modeClassicShort: 'クラシック · 3命',
    modeZenShort: '禅 · 90秒',
    modeFrenzyShort: 'フレンジー · 60秒',

    score: 'スコア',
    best: 'ハイスコア',
    timeRemaining: '時間',
    combo: 'コンボ',
    clapReady: '掌撃発動可 (両手拍手)',
    clapCharging: '掌撃チャージ中...',

    startCamera: 'カメラ体感で開始',
    startPointer: 'マウス/タッチで開始',
    sliceToStart: '道場の果実リングを斬って開始',
    clickOrSliceHint: 'ドラッグ・手を振る・クリックで開始できます',
    thumbsUpPrompt: '親指を立てて開始',
    playAgain: 'もう一度斬る',
    backToDojo: '道場へ戻る',
    gameOver: '稽古終了',
    paused: '一時停止中',
    resume: '再開する',
    pressSpaceToResume: 'スペースキーで再開',
    pressSpaceToPause: 'スペースキーで一時停止',

    fruitsSliced: '斬った果実',
    maxCombo: '最大コンボ',
    bombsHit: '爆弾接触',
    clapsTriggered: '掌撃回数',
    masterGrade: '道場段位',
    bestSingleSlash: '一閃最大連斬',
    criticalHits: '会心の一撃',
    blitzCombos: 'ブリッツ連斬',
    giantSlices: '巨果連撃',

    cameraPermissionDenied: 'カメラが拒否されました。アドレスバーで許可するかマウスで遊んでください。',
    cameraInitError: 'カメラにアクセスできません。',
    cameraLoading: 'MediaPipe AI ロード中...',
    mirrorCamera: '左右反転',
    switchCamera: 'カメラ切替',
    dockCamera: 'カメラ位置',
    hideCamera: 'カメラを閉じる',
    showCamera: 'カメラを開く',
    cameraZoomLow: 'キッズ拡大',
    cameraZoomFull: '全体表示',

    bannerClapBlast: '掌撃ソニックブラスト！',
    bannerClapBlastSub: '両手の衝撃波で全果実を一刀両断！',
    bannerBalloonPop: '風船が弾けた！(安全)',
    bannerTimeFreeze: '氷結スローモーション！',
    bannerFruitFrenzy: '果実フレンジーの嵐！',
    bannerDragonBonus: '黄金スイカ +50!',
    bannerCombo: '連斬コンボ！',
    criticalHit: '会心の一撃! +10',
    blitzComboLabel: '一閃連斬',
    giantFruitAlert: '巨大王果出現！連続で斬り刻め！',
    giantExplodeBanner: '大爆裂！',
    bombGameOver: '爆弾に接触！',
    bombPenalty: '爆弾衝撃! -10',
    lifeRestored: '+1 ライフ回復！',
    livesMissed: '3回取り逃し！',

    soundEffects: '効果音と和風BGM',
    bladeEmerald: '翡翠の疾刃',
    bladeCrimson: '紅蓮の炎刃',
    bladeCyber: 'サイバー雷光',
    bladeSakura: '桜吹雪の刃',
    bladeSolar: '日輪フレア',
    bladeSelect: 'この刃を装備',
    equipped: '装備中',

    language: '言語',
  },

  ko: {
    appTitle: 'FruitWave · 과일 도장',
    appSubtitle: '수채화 목재 도장 · 제스처 & 마우스',
    publishExtension: 'Chrome 확장',
    bladeSkins: '칼날 스킨',
    settings: '설정',

    kidsMode: '어린이 모드',
    kidsModeBadge: '작은 손 보정 · 풍선 보호',
    kidsModeActive: '어린이 모드',
    kidsModeDesc: '어린이 맞춤 설정: 팔 범위 확대, 1.45배 판정, 목숨 차감 없음, 폭탄은 귀여운 풍선으로 변신!',

    modeClassic: '클래식 (3목숨)',
    modeZen: '선 모드 (90초)',
    modeFrenzy: '광란 (60초)',
    modePractice: '자유 도장',
    modeClassicDesc: '3목숨 무한 도전! 폭탄 주의, 100점마다 목숨 +1 회복.',
    modeZenDesc: '90초 폭탄 없음. 일섬 콤보를 마음껏 노리세요.',
    modeFrenzyDesc: '60초 아케이드 폭풍! 빙결, 과일 분수, 거대 보스 과일 출현!',
    modePracticeDesc: '시간 제한 없이 제스처와 칼질을 연습하세요.',
    modeClassicShort: '클래식 · 3목숨',
    modeZenShort: '선 · 90초',
    modeFrenzyShort: '광란 · 60초',

    score: '점수',
    best: '최고 기록',
    timeRemaining: '시간',
    combo: '콤보',
    clapReady: '손뼉 충격파 준비됨',
    clapCharging: '충격파 충전 중...',

    startCamera: '카메라 제스처 시작',
    startPointer: '마우스 / 터치 시작',
    sliceToStart: '아래 과일 링을 베어 바로 시작하세요',
    clickOrSliceHint: '마우스 드래그, 손 흔들기, 또는 클릭으로 시작',
    thumbsUpPrompt: '엄지 척으로 시작',
    playAgain: '다시 도전',
    backToDojo: '도장으로',
    gameOver: '라운드 종료',
    paused: '일시정지',
    resume: '계속하기',
    pressSpaceToResume: '스페이스바로 계속하기',
    pressSpaceToPause: '스페이스바로 일시정지',

    fruitsSliced: '자른 과일',
    maxCombo: '최대 콤보',
    bombsHit: '폭탄 접촉',
    clapsTriggered: '손뼉 충격파',
    masterGrade: '도장 등급',
    bestSingleSlash: '일섬 최대 연베기',
    criticalHits: '치명타',
    blitzCombos: '블리츠 콤보',
    giantSlices: '거대 과일 연타',

    cameraPermissionDenied: '카메라 권한이 거부되었습니다. 주소창에서 허용하거나 마우스로 플레이하세요.',
    cameraInitError: '카메라에 접근할 수 없습니다.',
    cameraLoading: 'MediaPipe AI 로딩 중...',
    mirrorCamera: '좌우 반전',
    switchCamera: '카메라 전환',
    dockCamera: '창 위치',
    hideCamera: '카메라 접기',
    showCamera: '카메라 펼치기',
    cameraZoomLow: '어린이 확대',
    cameraZoomFull: '전체 화면',

    bannerClapBlast: '손뼉 음속 파동!',
    bannerClapBlastSub: '양손 충격파로 모든 과일을 베었습니다!',
    bannerBalloonPop: '풍선 팡! (어린이 보호)',
    bannerTimeFreeze: '빙결 슬로모션!',
    bannerFruitFrenzy: '과일 광란 폭풍!',
    bannerDragonBonus: '황금 수박 +50!',
    bannerCombo: '콤보 일섬!',
    criticalHit: '치명타! +10',
    blitzComboLabel: '블리츠 연베기',
    giantFruitAlert: '거대 왕과일 등장! 빠르게 연타하세요!',
    giantExplodeBanner: '초대형 폭발!',
    bombGameOver: '폭탄 폭발!',
    bombPenalty: '폭탄 충격! -10',
    lifeRestored: '+1 목숨 회복!',
    livesMissed: '과일 3개 놓침!',

    soundEffects: '효과음 및 도장 음악',
    bladeEmerald: '에메랄드 칼날',
    bladeCrimson: '홍련의 불꽃',
    bladeCyber: '사이버 뇌광',
    bladeSakura: '벚꽃 비도',
    bladeSolar: '태양 플레어',
    bladeSelect: '장착하기',
    equipped: '장착 중',

    language: '언어',
  },

  fr: {
    appTitle: 'FruitWave',
    appSubtitle: 'Dojo Artisanal par Gestes & Souris',
    publishExtension: 'Extension Chrome',
    bladeSkins: 'Lames',
    settings: 'Paramètres',

    kidsMode: 'Mode Enfants',
    kidsModeBadge: 'Portée Adaptative & Ballons',
    kidsModeActive: 'Mode Enfants',
    kidsModeDesc: 'Calibré pour les enfants : portée amplifiée, zones +45%, aucune vie perdue et bombes changées en ballons !',

    modeClassic: 'Classique (3 Vies)',
    modeZen: 'Zen (90s)',
    modeFrenzy: 'Frénésie (60s)',
    modePractice: 'Dojo Libre',
    modeClassicDesc: '3 vies, sans chrono ! Évitez les bombes, +1 vie tous les 100 pts.',
    modeZenDesc: '90 secondes sans bombes. Enchaînez les coupes parfaites.',
    modeFrenzyDesc: '60s d’orage fruité : gel, fontaines et fruit géant boss !',
    modePracticeDesc: 'Mode infini pour perfectionner vos gestes et lames.',
    modeClassicShort: 'CLASSIQUE · 3 VIES',
    modeZenShort: 'ZEN · 90s',
    modeFrenzyShort: 'FRÉNÉSIE · 60s',

    score: 'Score',
    best: 'Record',
    timeRemaining: 'Temps',
    combo: 'COMBO',
    clapReady: 'Onde Sonique Prête (Clap)',
    clapCharging: 'Chargement Onde...',

    startCamera: 'Mode Caméra Gestes',
    startPointer: 'Trancher à la Souris',
    sliceToStart: 'Tranchez un anneau de fruit pour commencer',
    clickOrSliceHint: 'Glissez, agitez la main ou cliquez sur un anneau',
    thumbsUpPrompt: 'Pouce en l’air pour démarrer',
    playAgain: 'Rejouer',
    backToDojo: 'Retour au Dojo',
    gameOver: 'FIN DE MANCHE',
    paused: 'DOJO EN PAUSE',
    resume: 'Reprendre',
    pressSpaceToResume: 'Espace pour reprendre',
    pressSpaceToPause: 'Espace pour mettre en pause',

    fruitsSliced: 'Fruits Tranchés',
    maxCombo: 'Combo Max',
    bombsHit: 'Bombes Touchées',
    clapsTriggered: 'Ondes Soniques',
    masterGrade: 'Rang Dojo',
    bestSingleSlash: 'Meilleure Coupe Unique',
    criticalHits: 'Coups Critiques',
    blitzCombos: 'Combos Blitz',
    giantSlices: 'Coupes Boss Géant',

    cameraPermissionDenied: 'Autorisation caméra refusée. Autorisez-la ou jouez à la souris.',
    cameraInitError: 'Impossible d’accéder à la caméra.',
    cameraLoading: 'Chargement MediaPipe AI...',
    mirrorCamera: 'Miroir',
    switchCamera: 'Changer Caméra',
    dockCamera: 'Position',
    hideCamera: 'Réduire',
    showCamera: 'Agrandir',
    cameraZoomLow: 'Zoom Enfants',
    cameraZoomFull: 'Plein Cadre',

    bannerClapBlast: 'ONDE SONIQUE !',
    bannerClapBlastSub: 'Le choc des mains a tranché tous les fruits !',
    bannerBalloonPop: 'Ballon éclaté ! (Sécurisé)',
    bannerTimeFreeze: 'RALENTI POLAIRE !',
    bannerFruitFrenzy: 'ORAGE DE FRUITS !',
    bannerDragonBonus: 'PASTÈQUE D’OR +50 !',
    bannerCombo: 'COMBO TRANCHÉ !',
    criticalHit: 'CRITIQUE ! +10',
    blitzComboLabel: 'BLITZ FRUITS',
    giantFruitAlert: 'GRENADE ROYALE ! MULTI-COUPES !',
    giantExplodeBanner: 'SUPER EXPLOSION !',
    bombGameOver: 'BOMBE DÉTONÉE !',
    bombPenalty: 'BOMBE ! -10',
    lifeRestored: '+1 VIE RESTAURÉE !',
    livesMissed: '3 FRUITS MANQUÉS !',

    soundEffects: 'Effets Sonores & Musique Dojo',
    bladeEmerald: 'Lame d’Émeraude',
    bladeCrimson: 'Flamme Pourpre',
    bladeCyber: 'Foudre Cyber',
    bladeSakura: 'Pétales de Cerisier',
    bladeSolar: 'Éruption Solaire',
    bladeSelect: 'Équiper',
    equipped: 'Équipée',

    language: 'Langue',
  },

  de: {
    appTitle: 'FruitWave',
    appSubtitle: 'Handgemaltes Gesten- & Maus-Dojo',
    publishExtension: 'Chrome-Erweiterung',
    bladeSkins: 'Klingen',
    settings: 'Einstellungen',

    kidsMode: 'Kindermodus',
    kidsModeBadge: 'Adaptive Reichweite & Ballons',
    kidsModeActive: 'Kindermodus',
    kidsModeDesc: 'Für Kinder optimiert: größere Trefferzonen, kein Lebensverlust und Bomben werden zu harmlosen Ballons!',

    modeClassic: 'Klassisch (3 Leben)',
    modeZen: 'Zen (90s)',
    modeFrenzy: 'Frenzy (60s)',
    modePractice: 'Dojo Übung',
    modeClassicDesc: '3 Leben ohne Zeitlimit! Meide Bomben, +1 Leben alle 100 Pkt.',
    modeZenDesc: '90 Sekunden ohne Bomben. Meistere lange Blitz-Combos.',
    modeFrenzyDesc: '60s Arcade-Sturm mit Frost-Bananen, Fontänen & Riesen-Boss!',
    modePracticeDesc: 'Endloses Training für Gesten und Klingenführung.',
    modeClassicShort: 'KLASSISCH · 3 LEBEN',
    modeZenShort: 'ZEN · 90s',
    modeFrenzyShort: 'FRENZY · 60s',

    score: 'Punkte',
    best: 'Rekord',
    timeRemaining: 'Zeit',
    combo: 'COMBO',
    clapReady: 'Schallwelle Bereit (Klatschen)',
    clapCharging: 'Schallwelle lädt...',

    startCamera: 'Kamera-Gestenmodus',
    startPointer: 'Maus / Touch Schnitt',
    sliceToStart: 'Zerschneide einen Fruchtring zum Starten',
    clickOrSliceHint: 'Ziehen, Hand schwingen oder Ring anklicken',
    thumbsUpPrompt: 'Daumen hoch zum Starten',
    playAgain: 'Nochmal spielen',
    backToDojo: 'Zurück zum Dojo',
    gameOver: 'RUNDE BEENDET',
    paused: 'DOJO PAUSIERT',
    resume: 'Weiterspielen',
    pressSpaceToResume: 'Leertaste zum Fortsetzen',
    pressSpaceToPause: 'Leertaste zum Pausieren',

    fruitsSliced: 'Früchte Zerteilt',
    maxCombo: 'Max. Combo',
    bombsHit: 'Bomben Berührt',
    clapsTriggered: 'Schall-Klatschen',
    masterGrade: 'Dojo-Rang',
    bestSingleSlash: 'Bester Einzelschnitt',
    criticalHits: 'Kritische Treffer',
    blitzCombos: 'Blitz-Combos',
    giantSlices: 'Riesen-Boss Treffer',

    cameraPermissionDenied: 'Kamerazugriff verweigert. Bitte erlauben oder mit Maus spielen.',
    cameraInitError: 'Kamera nicht erreichbar.',
    cameraLoading: 'MediaPipe KI wird geladen...',
    mirrorCamera: 'Spiegeln',
    switchCamera: 'Kamera Wechseln',
    dockCamera: 'Position',
    hideCamera: 'Minimieren',
    showCamera: 'Maximieren',
    cameraZoomLow: 'Kinder-Zoom',
    cameraZoomFull: 'Vollbild',

    bannerClapBlast: 'SCHALL-KLATSCHWELLE!',
    bannerClapBlastSub: 'Handflächen-Schockwelle zerteilte alle Früchte!',
    bannerBalloonPop: 'Ballon geplatzt! (Sicher)',
    bannerTimeFreeze: 'EIS-ZEITLUPE!',
    bannerFruitFrenzy: 'FRUCHT-STURM!',
    bannerDragonBonus: 'GOLDENE MELONE +50!',
    bannerCombo: 'COMBO SCHNITT!',
    criticalHit: 'KRITISCH! +10',
    blitzComboLabel: 'FRUCHT-BLITZ',
    giantFruitAlert: 'KÖNIGS-GRANATAPFEL! MULTI-SCHNITT!',
    giantExplodeBanner: 'SUPER-EXPLOSION!',
    bombGameOver: 'BOMBE DETONIERT!',
    bombPenalty: 'BOMBE! -10',
    lifeRestored: '+1 LEBEN ERHALTEN!',
    livesMissed: '3 FRÜCHTE VERPASST!',

    soundEffects: 'Soundeffekte & Dojo-Musik',
    bladeEmerald: 'Smaragdklinge',
    bladeCrimson: 'Purpurflamme',
    bladeCyber: 'Cyberblitz',
    bladeSakura: 'Kirschblüten',
    bladeSolar: 'Sonneneruption',
    bladeSelect: 'Ausrüsten',
    equipped: 'Ausgerüstet',

    language: 'Sprache',
  },

  pt: {
    appTitle: 'FruitWave',
    appSubtitle: 'Dojo Artesanal por Gestos e Mouse',
    publishExtension: 'Extensão Chrome',
    bladeSkins: 'Lâminas',
    settings: 'Configurações',

    kidsMode: 'Modo Crianças',
    kidsModeBadge: 'Alcance Adaptável & Balões',
    kidsModeActive: 'Modo Crianças',
    kidsModeDesc: 'Ajustado para crianças: alcance amplificado, acertos 45% maiores, sem perda de vidas e bombas viram balões!',

    modeClassic: 'Clássico (3 Vidas)',
    modeZen: 'Zen (90s)',
    modeFrenzy: 'Frenesi (60s)',
    modePractice: 'Dojo Livre',
    modeClassicDesc: '3 vidas sem tempo! Evite bombas e recupere +1 vida a cada 100 pts.',
    modeZenDesc: '90 segundos sem bombas. Foque em combos perfeitos.',
    modeFrenzyDesc: '60s de tempestade: gelo, fontes de frutas e fruta gigante chefe!',
    modePracticeDesc: 'Treino infinito para dominar gestos e cortes.',
    modeClassicShort: 'CLÁSSICO · 3 VIDAS',
    modeZenShort: 'ZEN · 90s',
    modeFrenzyShort: 'FRENESI · 60s',

    score: 'Pontos',
    best: 'Recorde',
    timeRemaining: 'Tempo',
    combo: 'COMBO',
    clapReady: 'Onda Sônica Pronta (Palmas)',
    clapCharging: 'Carregando Onda...',

    startCamera: 'Modo Câmera Gestos',
    startPointer: 'Corte com Mouse / Toque',
    sliceToStart: 'Corte um anel de fruta para começar',
    clickOrSliceHint: 'Arraste, acene com a mão ou clique em um anel',
    thumbsUpPrompt: 'Polegar para cima para iniciar',
    playAgain: 'Jogar Novamente',
    backToDojo: 'Voltar ao Dojo',
    gameOver: 'FIM DA RODADA',
    paused: 'DOJO PAUSADO',
    resume: 'Continuar',
    pressSpaceToResume: 'Espaço para continuar',
    pressSpaceToPause: 'Espaço para pausar',

    fruitsSliced: 'Frutas Cortadas',
    maxCombo: 'Combo Máximo',
    bombsHit: 'Bombas Tocadas',
    clapsTriggered: 'Palmas Sônicas',
    masterGrade: 'Rank Dojo',
    bestSingleSlash: 'Melhor Corte Único',
    criticalHits: 'Acertos Críticos',
    blitzCombos: 'Combos Blitz',
    giantSlices: 'Cortes no Chefe',

    cameraPermissionDenied: 'Permissão de câmera negada. Habilite ou jogue no mouse.',
    cameraInitError: 'Não foi possível acessar a câmera.',
    cameraLoading: 'Carregando MediaPipe AI...',
    mirrorCamera: 'Espelhar',
    switchCamera: 'Trocar Câmera',
    dockCamera: 'Posição',
    hideCamera: 'Minimizar',
    showCamera: 'Expandir',
    cameraZoomLow: 'Zoom Infantil',
    cameraZoomFull: 'Quadro Cheio',

    bannerClapBlast: 'ONDA SÔNICA DE PALMAS!',
    bannerClapBlastSub: 'O impacto das mãos cortou todas as frutas!',
    bannerBalloonPop: 'Balão estourado! (Seguro)',
    bannerTimeFreeze: 'CÂMERA LENTA CONGELANTE!',
    bannerFruitFrenzy: 'TSUNAMI DE FRUTAS!',
    bannerDragonBonus: 'MELANCIA DOURADA +50!',
    bannerCombo: 'CORTE COMBO!',
    criticalHit: 'CRÍTICO! +10',
    blitzComboLabel: 'FRUTA BLITZ',
    giantFruitAlert: 'ROMÃ REAL! CORTE SEM PARAR!',
    giantExplodeBanner: 'SUPER EXPLOSÃO!',
    bombGameOver: 'BOMBA DETONADA!',
    bombPenalty: 'BOMBA! -10',
    lifeRestored: '+1 VIDA RESTAURADA!',
    livesMissed: '3 FRUTAS PERDIDAS!',

    soundEffects: 'Efeitos Sonoros e Música Dojo',
    bladeEmerald: 'Lâmina Esmeralda',
    bladeCrimson: 'Chama Carmesim',
    bladeCyber: 'Raio Cibernético',
    bladeSakura: 'Pétalas de Sakura',
    bladeSolar: 'Clarão Solar',
    bladeSelect: 'Equipar',
    equipped: 'Equipado',

    language: 'Idioma',
  },
};

export function detectBrowserLanguage(): SupportedLang {
  try {
    const saved = localStorage.getItem('fruitwave-lang') as SupportedLang;
    if (saved && TRANSLATIONS[saved]) {
      return saved;
    }
  } catch {
    // ignore
  }

  if (typeof navigator !== 'undefined') {
    const raw = (navigator.language || (navigator as unknown as { userLanguage?: string }).userLanguage || '').toLowerCase();
    if (raw.startsWith('zh-tw') || raw.startsWith('zh-hk') || raw.startsWith('zh-mo')) return 'zh-TW';
    if (raw.startsWith('zh')) return 'zh';
    if (raw.startsWith('es')) return 'es';
    if (raw.startsWith('ja')) return 'ja';
    if (raw.startsWith('ko')) return 'ko';
    if (raw.startsWith('fr')) return 'fr';
    if (raw.startsWith('de')) return 'de';
    if (raw.startsWith('pt')) return 'pt';
  }

  return 'en';
}

export function saveLanguagePreference(lang: SupportedLang) {
  try {
    localStorage.setItem('fruitwave-lang', lang);
    const winWithChrome = typeof window !== 'undefined'
      ? (window as unknown as { chrome?: { storage?: { local?: { set?: (items: Record<string, unknown>) => void } } } })
      : null;
    winWithChrome?.chrome?.storage?.local?.set?.({ 'fruitwave-lang': lang });
  } catch {
    // ignore
  }
}
