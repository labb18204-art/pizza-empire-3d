import { Play } from 'lucide-react';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n/translations';
import { LanguageCode } from '../types/game';

interface TitleOverlayProps {
  language: LanguageCode;
  hasExistingSave: boolean;
  onSelectLanguage: (lang: LanguageCode) => void;
  onStart: () => void;
}

const LANGUAGES: LanguageCode[] = ['es', 'en', 'pt', 'fr', 'de'];

export function TitleOverlay({
  language,
  hasExistingSave,
  onSelectLanguage,
  onStart,
}: TitleOverlayProps) {
  const t = TRANSLATIONS[language];

  return (
    <div className="absolute inset-0 z-20 flex flex-col justify-between p-4 sm:p-8 pointer-events-none">
      {/* Top right language selector */}
      <div className="flex justify-end pointer-events-auto">
        <div className="flex items-center gap-1 rounded-xl bg-[#241814]/90 p-1 border border-amber-200/20 shadow-lg">
          {LANGUAGES.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => onSelectLanguage(code)}
              className={`min-h-[36px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                language === code
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-amber-100/80 hover:text-white'
              }`}
            >
              {LANGUAGE_LABELS[code]}
            </button>
          ))}
        </div>
      </div>

      {/* Center / Upper-center Title Lockup leaving generous space for live 3D scene */}
      <div className="flex flex-col items-center text-center max-w-xl mx-auto my-auto">
        <div className="rounded-3xl bg-[#241814]/88 border border-amber-300/25 px-6 py-6 sm:px-10 sm:py-8 shadow-2xl pointer-events-auto">
          {/* Bespoke Inline SVG Pizza Emblem */}
          <svg
            viewBox="0 0 280 86"
            className="w-60 sm:w-72 h-auto mx-auto mb-3"
            aria-label="Pizza Empire 3D"
          >
            {/* Italian Ribbon */}
            <rect x="64" y="4" width="50" height="6" rx="2" fill="#16A34A" />
            <rect x="115" y="4" width="50" height="6" rx="2" fill="#FFF7ED" />
            <rect x="166" y="4" width="50" height="6" rx="2" fill="#DC2626" />

            {/* Stylized Pizza Wedge Icon */}
            <g transform="translate(18, 18)">
              <path d="M24 2 L46 46 Q24 54 2 46 Z" fill="#FACC15" stroke="#EA580C" strokeWidth="3" strokeLinejoin="round" />
              <path d="M4 44 Q24 52 44 44" fill="none" stroke="#D97706" strokeWidth="6" strokeLinecap="round" />
              <circle cx="24" cy="22" r="4.5" fill="#DC2626" />
              <circle cx="17" cy="34" r="4" fill="#DC2626" />
              <circle cx="31" cy="34" r="4" fill="#DC2626" />
            </g>

            {/* Title Text */}
            <text
              x="76"
              y="46"
              fill="#FFF7ED"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="27"
              letterSpacing="-0.5"
            >
              PIZZA EMPIRE
            </text>
            <text
              x="76"
              y="72"
              fill="#FBBF24"
              fontFamily="Outfit, sans-serif"
              fontWeight="800"
              fontSize="22"
              letterSpacing="3"
            >
              3D TYCOON
            </text>
          </svg>

          <p className="text-sm sm:text-base text-amber-100/90 mb-5 max-w-md mx-auto">
            {t.subtitle}
          </p>

          <button
            type="button"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-2.5 min-h-[50px] px-8 py-3 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 active:scale-[0.98] text-slate-950 font-display font-extrabold text-lg shadow-lg transition-transform whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-5 h-5 fill-slate-950" />
            <span>{hasExistingSave ? t.continueGame : t.playNow}</span>
          </button>

          <p className="mt-4 text-xs text-amber-200/75 leading-relaxed">
            {t.controlsHint}
          </p>
        </div>
      </div>

      <div className="h-4" />
    </div>
  );
}
