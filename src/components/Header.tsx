import React, { useState, useSyncExternalStore } from 'react';
import {
  Globe,
  Sliders,
  Eye,
  WifiOff,
  MapPin,
  KeyRound,
} from 'lucide-react';
import { STATIC_AI, hasKey, openKeyDialog, subscribeKey } from '../services/aiClient';
import { MyFarmSettings } from '../types/research';

interface HeaderProps {
  language: 'en' | 'es';
  onToggleLanguage: () => void;
  textSize: 'normal' | 'large' | 'xlarge';
  onCycleTextSize: () => void;
  highContrast: boolean;
  onToggleHighContrast: () => void;
  lowDataMode: boolean;
  onToggleLowDataMode: () => void;
  farmSettings: MyFarmSettings;
  onOpenFarmSettings: () => void;
  currentView: 'feed' | 'article' | 'about';
  onNavigateFeed: () => void;
  onNavigateAbout: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  language,
  onToggleLanguage,
  textSize,
  onCycleTextSize,
  highContrast,
  onToggleHighContrast,
  lowDataMode,
  onToggleLowDataMode,
  farmSettings,
  onOpenFarmSettings,
  currentView,
  onNavigateFeed,
  onNavigateAbout,
}) => {
  const [showControlsDrawer, setShowControlsDrawer] = useState(false);
  const aiKeySaved = useSyncExternalStore(subscribeKey, hasKey, () => false);

  const getTextSizeLabel = () => {
    if (textSize === 'normal') return 'A';
    if (textSize === 'large') return 'A+';
    return 'A++';
  };

  return (
    <header className="sticky top-0 z-40 bg-[#500000] text-white shadow-md border-b border-[#3b0000]">
      {/* Main Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16 gap-3 sm:gap-4">
          {/* Brand Zone (min-w-0 + truncate let it shrink on phones instead of overflowing) */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onNavigateFeed}
              className="text-left focus-visible:outline-2 focus-visible:outline-white rounded-lg p-1 min-w-0 max-w-full"
            >
              <div className="text-base min-[380px]:text-lg sm:text-2xl font-black tracking-tight leading-none text-white whitespace-nowrap truncate">
                AgriLife Research-to-Field
              </div>
              <div className="text-[11px] sm:text-xs text-stone-200 font-medium tracking-wide mt-0.5 truncate">
                {language === 'es'
                  ? 'Investigación de Texas A&M, hecha práctica.'
                  : 'Texas A&M research, made practical.'}
              </div>
            </button>
          </div>

          {/* Desktop Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-stone-100">
            <button
              type="button"
              onClick={onNavigateFeed}
              className={`hover:text-white transition-colors pb-1 border-b-2 ${
                currentView === 'feed' ? 'border-white text-white' : 'border-transparent text-stone-200'
              }`}
            >
              {language === 'es' ? 'Biblioteca' : 'Library'}
            </button>
            <button
              type="button"
              onClick={onNavigateAbout}
              aria-current={currentView === 'about' ? 'page' : undefined}
              className={`hover:text-white transition-colors pb-1 border-b-2 ${
                currentView === 'about' ? 'border-white text-white' : 'border-transparent text-stone-200'
              }`}
            >
              {language === 'es' ? 'Acerca de' : 'About'}
            </button>
            <button
              type="button"
              onClick={onOpenFarmSettings}
              className="hover:text-white transition-colors text-stone-200 inline-flex items-center gap-1.5"
            >
              <MapPin className="w-4 h-4 text-amber-300" />
              <span>
                {language === 'es' ? 'Mi Campo:' : 'My Farm:'}{' '}
                <strong className="text-white">{farmSettings.county} Co.</strong>
              </span>
            </button>
          </nav>

          {/* Primary Quick Controls */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Language Toggle */}
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={language === 'es' ? 'Cambiar a inglés' : 'Switch to Spanish'}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#3b0000] hover:bg-[#2b0000] text-xs font-bold border border-white/20 transition-colors"
              title="Toggle English / Español"
            >
              <Globe className="w-4 h-4 mr-1 text-amber-300" aria-hidden="true" />
              <span>{language === 'en' ? 'ES' : 'EN'}</span>
            </button>

            {/* Accessibility & Modes Toggle Drawer Trigger on Mobile */}
            <button
              type="button"
              onClick={() => setShowControlsDrawer(!showControlsDrawer)}
              aria-label={language === 'es' ? 'Ajustes de pantalla' : 'Display settings'}
              aria-expanded={showControlsDrawer}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg bg-[#3b0000] hover:bg-[#2b0000] border border-white/20 text-white transition-colors"
              title="Text size, contrast, low data, AI key"
            >
              <Sliders className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Secondary Accessibility & Status Toolbar (Expandable on Mobile, Inline on Desktop) */}
        {showControlsDrawer && (
          <div className="py-2.5 px-3 mb-2 bg-[#3b0000] rounded-xl flex flex-wrap items-center justify-between gap-2.5 text-xs border border-white/10 animate-in fade-in">
            <div className="flex flex-wrap items-center gap-2">
              {/* Text Size */}
              <button
                type="button"
                onClick={onCycleTextSize}
                className="min-h-[38px] px-3 rounded-md bg-white/10 hover:bg-white/20 text-white font-bold flex items-center gap-1.5 transition-colors"
                title="Change font size"
              >
                <span>Text:</span>
                <span className="bg-white text-[#500000] px-1.5 py-0.5 rounded text-xs font-black">
                  {getTextSizeLabel()}
                </span>
              </button>

              {/* High Contrast */}
              <button
                type="button"
                onClick={onToggleHighContrast}
                className={`min-h-[38px] px-3 rounded-md font-bold flex items-center gap-1.5 transition-colors ${
                  highContrast
                    ? 'bg-amber-300 text-stone-950 font-black'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title="High Contrast Mode for direct sunlight"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{language === 'es' ? 'Alto Contraste' : 'High Contrast'}</span>
              </button>

              {/* Low Data Mode */}
              <button
                type="button"
                onClick={onToggleLowDataMode}
                className={`min-h-[38px] px-3 rounded-md font-bold flex items-center gap-1.5 transition-colors ${
                  lowDataMode
                    ? 'bg-amber-300 text-stone-950 font-black'
                    : 'bg-white/10 hover:bg-white/20 text-white'
                }`}
                title="Low-Data Mode: hides images and video for rural cellular links"
              >
                <WifiOff className="w-3.5 h-3.5" />
                <span>{language === 'es' ? 'Bajo Consumo de Datos' : 'Low-Data Mode'}</span>
              </button>

              {/* Gemini key (static GitHub Pages build only) */}
              {STATIC_AI && (
                <button
                  type="button"
                  onClick={() => openKeyDialog()}
                  className={`min-h-[38px] px-3 rounded-md font-bold flex items-center gap-1.5 transition-colors ${
                    aiKeySaved
                      ? 'bg-emerald-400 text-stone-950 font-black'
                      : 'bg-white/10 hover:bg-white/20 text-white'
                  }`}
                  title="Your own Gemini API key, stored only in this browser"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>
                    {aiKeySaved
                      ? language === 'es' ? 'Clave de IA: activa' : 'AI key: on'
                      : language === 'es' ? 'Clave de IA' : 'AI key'}
                  </span>
                </button>
              )}
            </div>

            {/* Mobile quick links */}
            <div className="flex lg:hidden flex-wrap items-center gap-x-4 gap-y-1 pt-1 border-t border-white/10 w-full">
              <button
                type="button"
                onClick={onOpenFarmSettings}
                className="text-amber-300 font-bold inline-flex items-center gap-1 py-1"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{farmSettings.county} Co.</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowControlsDrawer(false);
                  onNavigateAbout();
                }}
                className="text-stone-100 underline font-semibold py-1"
              >
                {language === 'es' ? 'Acerca del proyecto' : 'About the project'}
              </button>
            </div>
          </div>
        )}
      </div>
    </header>
  );
};
