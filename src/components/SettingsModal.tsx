import React from 'react';
import { X, Volume2, VolumeX, Music, Video, Keyboard, Globe } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { SupportedLang, TRANSLATIONS, SUPPORTED_LANGUAGES } from '../game/i18n';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  soundOn: boolean;
  onToggleSound: () => void;
  bgmOn: boolean;
  onToggleBgm: () => void;
  kidsMode: boolean;
  onToggleKidsMode: () => void;
  lang: SupportedLang;
  onSelectLanguage: (lang: SupportedLang) => void;
}

export const SettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  soundOn,
  onToggleSound,
  bgmOn,
  onToggleBgm,
  kidsMode,
  onToggleKidsMode,
  lang,
  onSelectLanguage,
}) => {
  if (!isOpen) return null;

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-lg bg-stone-900 border border-stone-700/80 rounded-2xl shadow-2xl text-stone-100 p-6 md:p-8 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <h2 className="text-2xl font-black text-white mb-1">{t.settings}</h2>
        <p className="text-xs text-stone-400 mb-6">
          {t.appSubtitle}
        </p>

        <div className="space-y-4">
          {/* Language Selector Card */}
          <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-lg bg-teal-500/10 text-teal-400">
                  <Globe className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-stone-200">{t.language}</div>
                  <div className="text-xs text-stone-400">Automatic detection &amp; instant switch</div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {SUPPORTED_LANGUAGES.map((sl) => (
                <button
                  key={sl.code}
                  onClick={() => onSelectLanguage(sl.code)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition ${
                    lang === sl.code
                      ? 'bg-emerald-500 text-stone-950 border-emerald-400 shadow-md shadow-emerald-500/20'
                      : 'bg-stone-900/80 hover:bg-stone-800 border-stone-700 text-stone-300'
                  }`}
                >
                  <span className="text-base">{sl.flag}</span>
                  <span className="truncate">{sl.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Sound FX Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-stone-800/70 border border-stone-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                {soundOn ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
              </div>
              <div>
                <div className="font-bold text-sm text-stone-200">{t.soundEffects}</div>
                <div className="text-xs text-stone-400">Web Audio API real-time synthesis</div>
              </div>
            </div>
            <button
              onClick={() => {
                onToggleSound();
                soundEngine.playWhoosh(1200);
              }}
              className={`px-4 py-2 rounded-lg font-bold text-xs transition ${
                soundOn
                  ? 'bg-emerald-500 text-stone-950'
                  : 'bg-stone-700 text-stone-300 hover:bg-stone-600'
              }`}
            >
              {soundOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Dojo Ambient Rhythm */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-stone-800/70 border border-stone-700/60">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-cyan-500/10 text-cyan-400">
                <Music className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-stone-200">Dojo Ambient Rhythm</div>
                <div className="text-xs text-stone-400">Calm pentatonic Japanese ambient drone</div>
              </div>
            </div>
            <button
              onClick={onToggleBgm}
              className={`px-4 py-2 rounded-lg font-bold text-xs transition ${
                bgmOn
                  ? 'bg-cyan-500 text-stone-950'
                  : 'bg-stone-700 text-stone-300 hover:bg-stone-600'
              }`}
            >
              {bgmOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Kids Mode Toggle */}
          <div className="flex items-center justify-between p-4 rounded-xl bg-amber-950/30 border border-amber-500/40">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-amber-500/10 text-amber-400 text-lg">
                👶
              </div>
              <div>
                <div className="font-bold text-sm text-stone-200">{t.kidsMode}</div>
                <div className="text-xs text-amber-300/80">{t.kidsModeDesc}</div>
              </div>
            </div>
            <button
              onClick={onToggleKidsMode}
              className={`px-4 py-2 rounded-lg font-bold text-xs transition shrink-0 ${
                kidsMode
                  ? 'bg-amber-400 text-stone-950'
                  : 'bg-stone-700 text-stone-300 hover:bg-stone-600'
              }`}
            >
              {kidsMode ? 'ON' : 'OFF'}
            </button>
          </div>

          {/* Privacy Note */}
          <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60 flex items-start gap-3">
            <Video className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs text-stone-300 leading-relaxed">
              <div className="font-bold text-stone-200 mb-0.5">Privacy Commitment</div>
              All video frames and hand tracking landmarks are processed strictly inside on-device volatile WebAssembly (MediaPipe) memory. Zero video or biometric coordinates are ever recorded or transmitted over the internet.
            </div>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="p-4 rounded-xl bg-stone-800/70 border border-stone-700/60">
            <div className="flex items-center gap-2 font-bold text-sm text-stone-200 mb-2">
              <Keyboard className="w-4 h-4 text-amber-400" />
              Keyboard Shortcuts
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs text-stone-300">
              <div className="flex items-center justify-between bg-stone-900/60 px-2.5 py-1.5 rounded">
                <span>{t.paused} / {t.resume}</span>
                <kbd className="px-1.5 py-0.5 bg-stone-800 border border-stone-700 rounded text-amber-300 font-mono">Space</kbd>
              </div>
              <div className="flex items-center justify-between bg-stone-900/60 px-2.5 py-1.5 rounded">
                <span>Fullscreen</span>
                <kbd className="px-1.5 py-0.5 bg-stone-800 border border-stone-700 rounded text-amber-300 font-mono">F</kbd>
              </div>
              <div className="flex items-center justify-between bg-stone-900/60 px-2.5 py-1.5 rounded">
                <span>{t.soundEffects}</span>
                <kbd className="px-1.5 py-0.5 bg-stone-800 border border-stone-700 rounded text-amber-300 font-mono">M</kbd>
              </div>
              <div className="flex items-center justify-between bg-stone-900/60 px-2.5 py-1.5 rounded">
                <span>{t.playAgain}</span>
                <kbd className="px-1.5 py-0.5 bg-stone-800 border border-stone-700 rounded text-amber-300 font-mono">R</kbd>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-stone-950 font-bold transition"
          >
            OK
          </button>
        </div>
      </div>
    </div>
  );
};
