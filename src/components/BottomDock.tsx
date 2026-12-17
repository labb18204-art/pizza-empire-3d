import { MapPin, Users, Zap } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import { BranchProgressInfo, GameSaveState, TOTAL_BRANCHES } from '../types/game';
import { formatCountdown } from '../utils/format';
import { VirtualJoystick } from './VirtualJoystick';

interface BottomDockProps {
  saveState: GameSaveState;
  nowMs: number;
  branchProgress: BranchProgressInfo;
  hasNewBranchReady: boolean;
  totalStaffCount: number;
  canAffordStaff: boolean;
  onJoystickChange: (x: number, y: number) => void;
  onOpenStaff: () => void;
  onTriggerBoost2x: () => void;
  onOpenMap: () => void;
}

export function BottomDock({
  saveState,
  nowMs,
  branchProgress,
  hasNewBranchReady,
  totalStaffCount,
  canAffordStaff,
  onJoystickChange,
  onOpenStaff,
  onTriggerBoost2x,
  onOpenMap,
}: BottomDockProps) {
  const t = TRANSLATIONS[saveState.language];
  const boostRemaining = Math.max(0, saveState.boostUntil - nowMs);

  return (
    <div className="absolute bottom-0 left-0 right-0 z-10 pointer-events-none flex flex-col">
      {/* Arcade Controls Row (Joystick Left + Staff/Boost/Map Right) */}
      <div className="w-full px-3 sm:px-5 pb-2.5 flex items-end justify-between gap-3">
        <div className="pointer-events-auto">
          <VirtualJoystick onChange={onJoystickChange} />
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={onOpenStaff}
            className={`min-h-[44px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 shadow-lg border transition-colors whitespace-nowrap cursor-pointer ${
              canAffordStaff
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                : 'bg-[#241814]/94 hover:bg-[#33221c] text-amber-100 border-amber-300/30'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" />
            <span>
              {t.staffBtnLabel} ({totalStaffCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onTriggerBoost2x}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-bold text-xs flex items-center gap-1.5 shadow-lg border border-emerald-200/40 whitespace-nowrap cursor-pointer"
          >
            <Zap className="w-4 h-4 fill-slate-950 shrink-0" />
            <span>
              {boostRemaining > 0
                ? `${t.boostActiveLabel} · ${formatCountdown(boostRemaining)}`
                : t.boostBtnTitle}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenMap}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold text-xs flex items-center gap-2 shadow-lg border transition-colors whitespace-nowrap cursor-pointer ${
              hasNewBranchReady
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-amber-200'
                : 'bg-[#241814]/94 hover:bg-[#33221c] text-amber-100 border-amber-300/30'
            }`}
          >
            <MapPin className={`w-4 h-4 shrink-0 ${hasNewBranchReady ? 'text-slate-950' : 'text-amber-400'}`} />
            <span>{hasNewBranchReady ? t.mapNewBranchReady : t.mapBtnLabel}</span>
            <span
              className={`font-mono-num text-[11px] ${
                hasNewBranchReady ? 'text-slate-900 font-extrabold' : 'text-amber-300/90'
              }`}
            >
              {saveState.currentBranch + 1}/{TOTAL_BRANCHES} · {branchProgress.percent}%
            </span>
          </button>
        </div>
      </div>

      {/* Reserved Bottom Ad Banner Slot (never overlaps joystick or action buttons) */}
      <div className="w-full h-11 bg-[#1A110E] border-t border-amber-300/15 flex items-center justify-center px-4 pointer-events-auto">
        <span className="text-[11px] text-amber-200/50 font-medium tracking-wide truncate">
          {t.adBannerPlaceholder}
        </span>
      </div>
    </div>
  );
}
