import React, { useState, useEffect } from 'react';
import { FruitWaveGame } from './components/FruitWaveGame';
import { ExtensionPublishModal } from './components/ExtensionPublishModal';
import { BladeCustomizerModal } from './components/BladeCustomizerModal';
import { SettingsModal } from './components/SettingsModal';
import { BladeSkin } from './game/types';
import { BLADE_SKINS } from './game/fruits';
import { soundEngine } from './game/audio';
import {
  Sparkles,
  Download,
  Sliders,
  Volume2,
  VolumeX,
  ShieldCheck,
  Zap,
  Flame,
  Globe,
} from 'lucide-react';
import {
  detectBrowserLanguage,
  saveLanguagePreference,
  SupportedLang,
  TRANSLATIONS,
  SUPPORTED_LANGUAGES,
} from './game/i18n';

export default function App() {
  const [lang, setLang] = useState<SupportedLang>(() => detectBrowserLanguage());
  const [activeSkin, setActiveSkin] = useState<BladeSkin>(BLADE_SKINS[0]);
  const [soundOn, setSoundOn] = useState(true);
  const [bgmOn, setBgmOn] = useState(true);
  const [kidsMode, setKidsMode] = useState(false);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  // Check if running inside Chrome Extension environment or previewing extension mode
  const isExtension =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'chrome-extension:' ||
     window.location.search.includes('env=extension'));

  // Modals
  const [isPublisherOpen, setIsPublisherOpen] = useState(false);
  const [isCustomizerOpen, setIsCustomizerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  useEffect(() => {
    const anyOpen = isPublisherOpen || isCustomizerOpen || isSettingsOpen;
    if (!anyOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        setIsPublisherOpen(false);
        setIsCustomizerOpen(false);
        setIsSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPublisherOpen, isCustomizerOpen, isSettingsOpen]);

  const handleSelectLanguage = (newLang: SupportedLang) => {
    setLang(newLang);
    saveLanguagePreference(newLang);
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    soundEngine.soundOn = next;
  };

  const toggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    soundEngine.bgmOn = next;
    if (!next) {
      soundEngine.stopDojoAmbient();
    } else {
      soundEngine.startDojoAmbient();
    }
  };

  const toggleKidsMode = () => {
    setKidsMode((k) => !k);
  };

  const currentLangMeta = SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];

  return (
    <div className="flex flex-col w-screen h-screen overflow-hidden bg-[#160d08] text-amber-50">
      {/* Top Application Header */}
      <header className="h-14 border-b border-amber-900/45 bg-[#1a100a]/95 backdrop-blur-md px-2.5 sm:px-4 flex items-center justify-between gap-2 z-30 shrink-0">
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <img
              src="/icons/icon-48.png"
              alt="FruitWave"
              className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="font-black text-base sm:text-lg tracking-tight bg-gradient-to-r from-amber-300 via-yellow-200 to-emerald-300 bg-clip-text text-transparent whitespace-nowrap">
              FruitWave
            </span>
            <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-extrabold rounded bg-amber-500/20 text-amber-300 border border-amber-500/35 whitespace-nowrap">
              v3.0
            </span>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          {/* Language Selector Dropdown */}
          <div className="relative flex items-center min-w-0">
            <Globe className="w-3.5 h-3.5 text-stone-400 absolute left-2 pointer-events-none" />
            <select
              value={lang}
              onChange={(e) => handleSelectLanguage(e.target.value as SupportedLang)}
              className="max-w-[92px] sm:max-w-none pl-6 sm:pl-7 pr-2 sm:pr-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 text-xs font-bold outline-none cursor-pointer appearance-none transition truncate"
              title={t.language}
            >
              {SUPPORTED_LANGUAGES.map((sl) => (
                <option key={sl.code} value={sl.code}>
                  {sl.flag} {sl.label}
                </option>
              ))}
            </select>
          </div>

          {/* Kids Mode Toggle */}
          <button
            onClick={toggleKidsMode}
            className={`flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg border text-xs font-bold transition shrink-0 ${
              kidsMode
                ? 'bg-amber-400 text-stone-950 border-amber-400 shadow-md shadow-amber-400/25'
                : 'bg-stone-800 hover:bg-stone-700 border-stone-700 text-amber-300'
            }`}
            title={t.kidsModeDesc}
          >
            <span>👶</span>
            <span className="hidden sm:inline">{kidsMode ? `${t.kidsMode}: ON` : t.kidsMode}</span>
          </button>

          {/* Chrome Extension Store Publish Button (Visible in web workbench, hidden in extension) */}
          {!isExtension && (
            <button
              onClick={() => setIsPublisherOpen(true)}
              className="flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-black text-xs shadow-md shadow-emerald-500/20 transition transform active:scale-95 shrink-0"
              title="Chrome Extension Store Package"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.publishExtension}</span>
              <span className="sm:hidden">ZIP</span>
              <span className="hidden sm:inline px-1.5 py-0.2 rounded bg-stone-950/20 text-[10px] uppercase tracking-wide">
                MV3
              </span>
            </button>
          )}

          {/* Blade Skin Selector */}
          <button
            onClick={() => setIsCustomizerOpen(true)}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-semibold transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{t.bladeSkins}</span>
          </button>

          {/* Sound Toggle (in-game HUD also provides sound toggle on narrow mobile viewports) */}
          <button
            onClick={toggleSound}
            className="hidden sm:flex p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 transition shrink-0"
            title={t.soundEffects}
          >
            {soundOn ? <Volume2 className="w-4 h-4 text-emerald-400" /> : <VolumeX className="w-4 h-4 text-stone-500" />}
          </button>

          {/* Settings */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-1.5 sm:p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 transition shrink-0"
            title={t.settings}
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Game Stage */}
      <main className="flex-1 relative w-full h-full overflow-hidden">
        <FruitWaveGame
          activeSkin={activeSkin}
          onOpenPublisher={() => setIsPublisherOpen(true)}
          onOpenCustomizer={() => setIsCustomizerOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          soundOn={soundOn}
          onToggleSound={toggleSound}
          kidsMode={kidsMode}
          onToggleKidsMode={toggleKidsMode}
          lang={lang}
          onSelectLanguage={handleSelectLanguage}
        />
      </main>

      {/* Bottom Sub-bar */}
      <footer className="h-9 border-t border-amber-900/40 bg-[#160d08]/95 px-4 flex items-center justify-between text-[11px] text-amber-200/65 shrink-0 z-20">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1 text-emerald-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" />
            MediaPipe On-Device Vision · 100% Offline
          </span>
          <span className="hidden md:inline-flex items-center gap-1 text-stone-400">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            Web Audio Algorithmic Sound FX
          </span>
          <span className="hidden lg:inline-flex items-center gap-1 text-stone-400">
            <Flame className="w-3.5 h-3.5 text-red-400" />
            👏 {t.bannerClapBlast}
          </span>
        </div>

        {!isExtension ? (
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPublisherOpen(true)}
              className="text-emerald-400 hover:text-emerald-300 font-bold hover:underline"
            >
              📦 {t.publishExtension} (.zip)
            </button>
          </div>
        ) : (
          <span className="text-emerald-400/90 font-medium">
            🍉 FruitWave · {currentLangMeta.flag} {currentLangMeta.label}
          </span>
        )}
      </footer>

      {/* Modals */}
      {!isExtension && (
        <ExtensionPublishModal
          isOpen={isPublisherOpen}
          onClose={() => setIsPublisherOpen(false)}
        />
      )}

      <BladeCustomizerModal
        isOpen={isCustomizerOpen}
        onClose={() => setIsCustomizerOpen(false)}
        activeSkin={activeSkin}
        onSelectSkin={(skin) => {
          setActiveSkin(skin);
          setIsCustomizerOpen(false);
        }}
        lang={lang}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        soundOn={soundOn}
        onToggleSound={toggleSound}
        bgmOn={bgmOn}
        onToggleBgm={toggleBgm}
        kidsMode={kidsMode}
        onToggleKidsMode={toggleKidsMode}
        lang={lang}
        onSelectLanguage={handleSelectLanguage}
      />
    </div>
  );
}
