import React from 'react';
import { X, Sparkles, Check } from 'lucide-react';
import { BladeSkin } from '../game/types';
import { BLADE_SKINS } from '../game/fruits';
import { SupportedLang, TRANSLATIONS } from '../game/i18n';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  activeSkin: BladeSkin;
  onSelectSkin: (skin: BladeSkin) => void;
  lang?: SupportedLang;
}

export const BladeCustomizerModal: React.FC<Props> = ({
  isOpen,
  onClose,
  activeSkin,
  onSelectSkin,
  lang = 'en',
}) => {
  if (!isOpen) return null;

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const getSkinName = (id: string, defName: string) => {
    if (id === 'emerald') return t.bladeEmerald;
    if (id === 'crimson') return t.bladeCrimson;
    if (id === 'cyber') return t.bladeCyber;
    if (id === 'sakura') return t.bladeSakura;
    if (id === 'solar') return t.bladeSolar;
    return defName;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-xl bg-stone-900 border border-stone-700/80 rounded-2xl shadow-2xl text-stone-100 p-6 md:p-8">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-stone-800 hover:bg-stone-700 text-stone-400 hover:text-white transition"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-6 h-6 text-amber-400" />
          <h2 className="text-2xl font-black text-white">{t.bladeSkins}</h2>
        </div>
        <p className="text-xs text-stone-400 mb-6">
          Custom trail colors, glow shaders, and burst sparks for hand gestures and swipe slicing.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {BLADE_SKINS.map((skin) => {
            const isSelected = skin.id === activeSkin.id;
            return (
              <button
                key={skin.id}
                onClick={() => {
                  onSelectSkin(skin);
                }}
                className={`flex flex-col text-left p-4 rounded-xl border transition-all ${
                  isSelected
                    ? 'bg-stone-800/90 border-emerald-400 shadow-lg shadow-emerald-500/10'
                    : 'bg-stone-800/50 hover:bg-stone-800 border-stone-700/70 hover:border-stone-600'
                }`}
              >
                <div className="flex items-center justify-between w-full mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{skin.icon}</span>
                    <span className="font-bold text-base text-stone-100">{getSkinName(skin.id, skin.name)}</span>
                  </div>
                  {isSelected && (
                    <span className="p-1 rounded-full bg-emerald-500/20 text-emerald-400">
                      <Check className="w-4 h-4" />
                    </span>
                  )}
                </div>

                <p className="text-xs text-stone-400 mb-3 leading-relaxed">
                  {skin.description}
                </p>

                {/* Blade Trail Preview Bar */}
                <div className="w-full h-3 rounded-full overflow-hidden flex items-center bg-stone-950 p-0.5 border border-stone-700/50">
                  <div
                    className="w-full h-full rounded-full transition-all"
                    style={{
                      background: `linear-gradient(90deg, ${skin.color} 0%, ${skin.secondaryColor} 50%, #ffffff 100%)`,
                      boxShadow: `0 0 8px ${skin.glowColor}`,
                    }}
                  />
                </div>
              </button>
            );
          })}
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
