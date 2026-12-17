import { Coins, Lock, MapPin, Trophy, X, Zap, CheckCircle2 } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  BRANCH_THEMES,
  BranchSaveSnapshot,
  LanguageCode,
  OfflineSummary,
  TOTAL_BRANCHES,
  computeBranchProgress,
} from '../types/game';
import { formatMoney } from '../utils/format';

interface OfflineModalProps {
  language: LanguageCode;
  summary: OfflineSummary;
  onCollect: () => void;
  onDoubleReward: () => void;
}

export function OfflineModal({ language, summary, onCollect, onDoubleReward }: OfflineModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-[#241814] border border-amber-300/30 p-6 text-center shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-amber-400/20 text-amber-300 flex items-center justify-center mx-auto mb-3">
          <Coins className="w-6 h-6" />
        </div>
        <h2 className="font-display text-xl font-extrabold text-white">{t.offlineTitle}</h2>
        <p className="text-sm text-amber-100/80 mt-1.5">{t.offlineBody}</p>

        <div className="my-4 py-3 px-4 rounded-2xl bg-black/35 border border-amber-300/20">
          <span className="font-mono-num text-3xl font-bold text-amber-300">
            +{formatMoney(summary.earned)}
          </span>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onDoubleReward}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Zap className="w-4 h-4 fill-slate-950" />
            <span>{t.offlineDouble}</span>
          </button>

          <button
            type="button"
            onClick={onCollect}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm transition-colors cursor-pointer"
          >
            {t.offlineCollect}
          </button>
        </div>
      </div>
    </div>
  );
}

interface MapTravelModalProps {
  language: LanguageCode;
  currentBranch: number;
  maxUnlockedBranch: number;
  branches: BranchSaveSnapshot[];
  allBranchesCompleted: boolean;
  onTravel: (index: number) => void;
  onViewEnding: () => void;
  onClose: () => void;
}

export function MapTravelModal({
  language,
  currentBranch,
  maxUnlockedBranch,
  branches,
  allBranchesCompleted,
  onTravel,
  onViewEnding,
  onClose,
}: MapTravelModalProps) {
  const t = TRANSLATIONS[language];
  const completedCount = branches.filter((b) => b.completed).length;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-5">
      <div className="w-full max-w-2xl max-h-[84vh] flex flex-col rounded-3xl bg-[#241814] border border-amber-300/30 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-amber-300/15 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
                {t.mapModalTitle}
              </h2>
              <p className="text-xs text-amber-100/75 mt-0.5">{t.mapModalSubtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num text-xs font-bold text-emerald-300">
              {completedCount}/{TOTAL_BRANCHES}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/15 text-amber-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Optional Trophy Replay Bar when 10/10 completed */}
        {allBranchesCompleted && (
          <div className="px-5 py-2.5 bg-amber-400/15 border-b border-amber-300/25 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-200">
              <Trophy className="w-4 h-4 text-amber-300 shrink-0" />
              <span>{t.gameCompleteTitle}</span>
            </div>
            <button
              type="button"
              onClick={onViewEnding}
              className="min-h-[36px] px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition-colors cursor-pointer shrink-0"
            >
              {t.viewEndingBtn}
            </button>
          </div>
        )}

        {/* Scrollable 10 Branch Cards */}
        <div className="p-4 sm:p-5 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {BRANCH_THEMES.map((theme, idx) => {
            const snap = branches[idx];
            const progress = snap
              ? computeBranchProgress(snap.unlockedPads, snap.staffCounts)
              : { percent: 0, isComplete: false };
            const isCurrent = idx === currentBranch;
            const isUnlocked = idx <= maxUnlockedBranch;
            const isCompleted = Boolean(snap?.completed);

            return (
              <div
                key={theme.id}
                className={`rounded-2xl p-3.5 border flex flex-col justify-between gap-3 transition-colors ${
                  isCurrent
                    ? 'bg-amber-400/12 border-amber-300/60'
                    : isUnlocked
                      ? 'bg-black/30 border-amber-300/20'
                      : 'bg-black/20 border-white/10 opacity-75'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-8 rounded-md shrink-0 border border-white/20"
                        style={{ backgroundColor: theme.accentHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num text-xs font-bold text-amber-300">
                            #{idx + 1}
                          </span>
                          <h3 className="font-display text-sm font-extrabold text-white truncate">
                            {t.branchThemeNames[theme.id]}
                          </h3>
                        </div>
                        <p className="text-[11px] text-amber-100/70 line-clamp-2 mt-0.5 leading-snug">
                          {t.branchThemeDescs[theme.id]}
                        </p>
                      </div>
                    </div>

                    <span className="font-mono-num text-xs font-bold text-emerald-300 shrink-0">
                      x{theme.multiplier}
                    </span>
                  </div>

                  {/* Branch Progress Bar */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-amber-100/80 mb-1">
                      <span className="inline-flex items-center gap-1">
                        {isCompleted && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                        {isCompleted ? t.branchCompletedTag : t.branchProgressLabel}
                      </span>
                      <span className="font-mono-num font-bold text-amber-300">{progress.percent}%</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-black/45 overflow-hidden border border-white/10">
                      <div
                        className={`h-full transition-all ${
                          isCompleted ? 'bg-emerald-400' : 'bg-amber-400'
                        }`}
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Action / Status Footer */}
                <div className="pt-1">
                  {isCurrent ? (
                    <div className="w-full min-h-[40px] rounded-xl bg-amber-300/15 border border-amber-300/35 text-amber-200 font-bold text-xs flex items-center justify-center">
                      {t.branchCurrentTag}
                    </div>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onTravel(idx)}
                      className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 active:scale-[0.98] text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.travelBtn}</span>
                    </button>
                  ) : (
                    <div className="w-full min-h-[40px] px-3 rounded-xl bg-white/5 border border-white/10 text-amber-100/60 font-semibold text-[11px] flex items-center justify-center gap-1.5 text-center">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{t.branchUnlockHint}</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface GameCompletedModalProps {
  language: LanguageCode;
  totalEarned: number;
  vipsServed: number;
  onContinueExploring: () => void;
  onClose: () => void;
}

export function GameCompletedModal({
  language,
  totalEarned,
  vipsServed,
  onContinueExploring,
  onClose,
}: GameCompletedModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#241814] border-2 border-amber-300/60 p-6 text-center shadow-2xl">
        <div className="w-16 h-16 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center mx-auto mb-4">
          <Trophy className="w-9 h-9" />
        </div>

        <h2 className="font-display text-2xl font-extrabold text-amber-300">{t.gameCompleteTitle}</h2>
        <p className="text-sm sm:text-base text-white font-semibold mt-2.5 leading-relaxed">
          {t.gameCompleteBody}
        </p>

        <div className="my-5 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-black/35 border border-amber-300/20 p-3">
            <div className="font-mono-num text-lg font-extrabold text-emerald-300">
              {TOTAL_BRANCHES}/{TOTAL_BRANCHES}
            </div>
            <div className="text-[11px] text-amber-100/75 mt-0.5 leading-tight">
              {t.gameCompleteStatsBranches}
            </div>
          </div>

          <div className="rounded-2xl bg-black/35 border border-amber-300/20 p-3">
            <div className="font-mono-num text-lg font-extrabold text-amber-300 truncate">
              {formatMoney(totalEarned)}
            </div>
            <div className="text-[11px] text-amber-100/75 mt-0.5 leading-tight">
              {t.gameCompleteStatsMoney}
            </div>
          </div>

          <div className="rounded-2xl bg-black/35 border border-amber-300/20 p-3">
            <div className="font-mono-num text-lg font-extrabold text-white">{vipsServed}</div>
            <div className="text-[11px] text-amber-100/75 mt-0.5 leading-tight">
              {t.gameCompleteStatsVips}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onContinueExploring}
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm transition-colors cursor-pointer"
          >
            {t.gameCompleteContinueBtn}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-amber-100 font-bold text-sm transition-colors cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}

interface RewardSimModalProps {
  language: LanguageCode;
  progress: number;
}

export function RewardSimModal({ language, progress }: RewardSimModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xs rounded-3xl bg-[#241814] border border-emerald-400/40 p-6 text-center shadow-2xl">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center mx-auto mb-3">
          <Zap className="w-6 h-6 fill-emerald-300" />
        </div>
        <h3 className="font-display text-lg font-bold text-white">{t.adSimTitle}</h3>
        <p className="text-xs text-amber-100/75 mt-1">{t.adSimDesc}</p>

        <div className="mt-4 h-2.5 w-full rounded-full bg-black/40 overflow-hidden">
          <div
            className="h-full bg-emerald-400 transition-all duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}
