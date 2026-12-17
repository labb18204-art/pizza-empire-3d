import { Crown, LocateFixed, Moon, RotateCcw, RotateCw, ShieldAlert, Sparkles, Star, Sun, Sunrise, Sunset, Volume2, VolumeX, Zap, ZoomIn, ZoomOut } from 'lucide-react';
import { LANGUAGE_LABELS, TRANSLATIONS } from '../i18n/translations';
import { DayInfoState } from '../hooks/usePizzaGame';
import {
  BranchProgressInfo,
  CarryItemType,
  GameSaveState,
  LanguageCode,
  SpecialEventState,
  TOTAL_BRANCHES,
  getBranchTheme,
} from '../types/game';
import { formatCountdown, formatMoney } from '../utils/format';

interface TopHudProps {
  saveState: GameSaveState;
  activeEvent: SpecialEventState | null;
  nowMs: number;
  carryItems: CarryItemType[];
  dirtyCount: number;
  totalStaffCount: number;
  branchProgress: BranchProgressInfo;
  completedBranchesCount: number;
  vipBannerActive: boolean;
  thiefBannerActive: boolean;
  dayInfo: DayInfoState;
  onSelectLanguage: (lang: LanguageCode) => void;
  onToggleMute: () => void;
  onResetCamera: () => void;
  onRotateCamera: (deltaAzimuth: number) => void;
  onZoomCamera: (deltaDistance: number) => void;
  onSkipNight: () => void;
}

const LANGUAGES: LanguageCode[] = ['es', 'en', 'pt', 'fr', 'de'];

export function TopHud({
  saveState,
  activeEvent,
  nowMs,
  carryItems,
  dirtyCount,
  totalStaffCount,
  branchProgress,
  completedBranchesCount,
  vipBannerActive,
  thiefBannerActive,
  dayInfo,
  onSelectLanguage,
  onToggleMute,
  onResetCamera,
  onRotateCamera,
  onZoomCamera,
  onSkipNight,
}: TopHudProps) {
  const t = TRANSLATIONS[saveState.language];
  const boostRemaining = Math.max(0, saveState.boostUntil - nowMs);
  const eventRemaining = activeEvent ? Math.max(0, activeEvent.endsAt - nowMs) : 0;
  const theme = getBranchTheme(saveState.currentBranch);

  const freshCount = carryItems.filter((i) => i === 'fresh_pizza').length;
  const burnedCount = carryItems.filter((i) => i === 'burned_pizza').length;
  const dirtyPlateCount = carryItems.filter((i) => i === 'dirty_plate').length;

  return (
    <header className="absolute top-0 left-0 right-0 z-10 p-2.5 sm:p-4 pointer-events-none flex flex-col gap-2">
      <div className="flex items-start justify-between gap-2">
        {/* Left: Cash, Stats & Real Branch Progress Bar (0%-100%) */}
        <div className="pointer-events-auto flex flex-col gap-1.5 rounded-2xl bg-[#241814]/94 border border-amber-300/25 px-3.5 py-2.5 shadow-lg max-w-[235px] sm:max-w-xs">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono-num text-xl sm:text-2xl font-bold text-amber-300 leading-tight">
              {formatMoney(saveState.money)}
            </span>
            <span className="font-mono-num text-[11px] font-bold text-emerald-300">
              x{saveState.prestigeMultiplier}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] sm:text-xs font-semibold text-amber-100/90 font-mono-num">
            <span className="inline-flex items-center gap-1 text-amber-300">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {saveState.rating.toFixed(1)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.staffBtnLabel}: {totalStaffCount}
            </span>
            {saveState.vipsServed > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300">VIP: {saveState.vipsServed}</span>
              </>
            )}
          </div>

          {/* Day / Night Status & Optional Next Day Button */}
          <div className="flex items-center justify-between gap-2 pt-1 border-t border-amber-300/15 text-[11px] font-semibold text-amber-100/90">
            <span className="inline-flex items-center gap-1.5 font-mono-num">
              {dayInfo.phase === 'dawn' && <Sunrise className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
              {dayInfo.phase === 'day' && <Sun className="w-3.5 h-3.5 text-yellow-300 shrink-0" />}
              {dayInfo.phase === 'sunset' && <Sunset className="w-3.5 h-3.5 text-orange-400 shrink-0" />}
              {dayInfo.phase === 'night' && <Moon className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
              <span>
                {t.dayNumberLabel} {dayInfo.dayCount} · {t.phaseLabels[dayInfo.phase]}
              </span>
            </span>

            {dayInfo.dayTime >= 0.66 && (
              <span className="text-[10px] font-bold text-sky-300 shrink-0">
                {dayInfo.canSkipNight ? t.quietNightNotice : t.closingNightNotice}
              </span>
            )}
          </div>

          {dayInfo.canSkipNight && (
            <button
              type="button"
              onClick={onSkipNight}
              className="mt-0.5 w-full min-h-[36px] px-2.5 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-400 active:scale-[0.98] text-white font-display font-bold text-[11px] flex items-center justify-center gap-1.5 shadow-md transition-colors cursor-pointer"
            >
              <Sunrise className="w-3.5 h-3.5 shrink-0" />
              <span>{t.sleepNextDay}</span>
            </button>
          )}

          {/* Current Branch Progress Bar (0% - 100%) */}
          <div className="pt-1 border-t border-amber-300/15">
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-semibold text-amber-100/85 mb-1">
              <span className="truncate">
                #{saveState.currentBranch + 1}/{TOTAL_BRANCHES} · {t.branchThemeNames[theme.id]}
              </span>
              <span className="font-mono-num font-bold text-amber-300 shrink-0">
                {branchProgress.percent}%
                {completedBranchesCount > 0 ? ` · ${completedBranchesCount}/${TOTAL_BRANCHES}` : ''}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-black/45 overflow-hidden border border-amber-300/15">
              <div
                className={`h-full transition-all duration-300 ${
                  branchProgress.isComplete ? 'bg-emerald-400' : 'bg-amber-400'
                }`}
                style={{ width: `${branchProgress.percent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Center-ish Carry Status Chip (only when holding items) */}
        {carryItems.length > 0 && (
          <div
            className={`hidden sm:flex items-center gap-2 rounded-xl px-3.5 py-2 border shadow-lg text-xs font-bold ${
              burnedCount > 0 || dirtyPlateCount > 0
                ? 'bg-rose-950/92 border-rose-400/40 text-rose-200'
                : 'bg-[#241814]/92 border-amber-300/30 text-amber-200'
            }`}
          >
            {freshCount > 0 && (
              <span>
                🍕 {t.carryFreshPizza} ({freshCount}/6) · {t.goTableHint}
              </span>
            )}
            {burnedCount > 0 && (
              <span>
                💀 {t.carryBurnedPizza} ({burnedCount}) · {t.goTrashHint}
              </span>
            )}
            {dirtyPlateCount > 0 && (
              <span>
                🍽️ {t.carryDirtyPlate} ({dirtyPlateCount}) · {t.goTrashHint}
              </span>
            )}
          </div>
        )}

        {/* Right: Utility & Camera Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-1.5">
          <div className="flex items-center gap-1.5">
            <div className="rounded-xl bg-[#241814]/92 border border-amber-300/20 p-1 shadow-lg flex items-center">
              <select
                aria-label="Language"
                value={saveState.language}
                onChange={(e) => onSelectLanguage(e.target.value as LanguageCode)}
                className="min-h-[36px] bg-transparent text-amber-100 text-xs font-bold px-2 py-1 rounded-lg focus:outline-none cursor-pointer"
              >
                {LANGUAGES.map((code) => (
                  <option key={code} value={code} className="bg-slate-900 text-white">
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={onResetCamera}
              title={t.resetCamera}
              aria-label={t.resetCamera}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#241814]/92 border border-amber-300/20 text-amber-100 hover:text-amber-300 shadow-lg transition-colors cursor-pointer"
            >
              <LocateFixed className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              title={saveState.muted ? t.unmute : t.mute}
              aria-label={saveState.muted ? t.unmute : t.mute}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-[#241814]/92 border border-amber-300/20 text-amber-100 hover:text-amber-300 shadow-lg transition-colors cursor-pointer"
            >
              {saveState.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-[#241814]/90 border border-amber-300/20 p-1 shadow-lg">
            <button
              type="button"
              onClick={() => onRotateCamera(-0.45)}
              title={t.rotateLeft}
              aria-label={t.rotateLeft}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-amber-100 hover:bg-amber-400/15 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onRotateCamera(0.45)}
              title={t.rotateRight}
              aria-label={t.rotateRight}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-amber-100 hover:bg-amber-400/15 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-4 bg-amber-300/20 mx-0.5" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onZoomCamera(-2.4)}
              title={t.zoomIn}
              aria-label={t.zoomIn}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-amber-100 hover:bg-amber-400/15 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onZoomCamera(2.4)}
              title={t.zoomOut}
              aria-label={t.zoomOut}
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-amber-100 hover:bg-amber-400/15 hover:text-amber-300 transition-colors cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Carry Status + Dirty Floor Warning + Active Event / Boost Banner */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {carryItems.length > 0 && (
          <div
            className={`sm:hidden rounded-xl px-3 py-1 border shadow-md text-[11px] font-bold ${
              burnedCount > 0 || dirtyPlateCount > 0
                ? 'bg-rose-950/92 border-rose-400/40 text-rose-200'
                : 'bg-[#241814]/92 border-amber-300/30 text-amber-200'
            }`}
          >
            {freshCount > 0 && `🍕 ${freshCount}/6 · ${t.goTableHint}`}
            {burnedCount > 0 && `💀 ${burnedCount} · ${t.goTrashHint}`}
            {dirtyPlateCount > 0 && `🍽️ ${dirtyPlateCount} · ${t.goTrashHint}`}
          </div>
        )}

        {dirtyCount >= 3 && (
          <div className="rounded-xl bg-rose-950/95 border border-rose-400/50 text-rose-200 px-3 py-1 shadow-md text-xs font-bold flex items-center gap-1.5">
            <span>🤢</span>
            <span>
              {t.floorDirtyWarn} ({dirtyCount})
            </span>
          </div>
        )}

        {thiefBannerActive && (
          <div className="rounded-xl bg-rose-600 text-white px-4 py-1.5 shadow-xl border border-rose-200/70 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span className="font-display font-extrabold text-xs sm:text-sm whitespace-nowrap">
              {t.thiefAlertBanner}
            </span>
          </div>
        )}

        {vipBannerActive && (
          <div className="rounded-xl bg-gradient-to-r from-amber-300 to-yellow-400 text-slate-950 px-4 py-1.5 shadow-xl border border-white/60 flex items-center gap-2">
            <Crown className="w-4 h-4 fill-slate-950 shrink-0" />
            <span className="font-display font-extrabold text-xs sm:text-sm whitespace-nowrap">
              {t.vipArrivedBanner}
            </span>
          </div>
        )}

        {eventRemaining > 0 && activeEvent && (
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 px-3.5 py-1.5 shadow-lg border border-amber-200/70">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="font-display font-extrabold text-xs sm:text-sm whitespace-nowrap">
              {activeEvent.type === 'rush_hour' ? t.rushHourTitle : t.goldenVipTitle}
            </span>
            <span className="font-mono-num text-xs font-bold bg-slate-950/15 px-1.5 py-0.5 rounded">
              {formatCountdown(eventRemaining)}
            </span>
          </div>
        )}

        {boostRemaining > 0 && (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-1.5 shadow-lg border border-emerald-300/40">
            <Zap className="w-3.5 h-3.5 fill-white shrink-0" />
            <span className="font-display font-bold text-xs whitespace-nowrap">{t.boostActiveLabel}</span>
            <span className="font-mono-num text-xs font-bold">{formatCountdown(boostRemaining)}</span>
          </div>
        )}
      </div>
    </header>
  );
}
