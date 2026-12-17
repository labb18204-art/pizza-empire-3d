import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BranchSaveSnapshot,
  CarryItemType,
  DayPhase,
  FloatingPopup,
  GameSaveState,
  INITIAL_PAD_PAID,
  INITIAL_SAVE_STATE,
  INITIAL_STAFF_COUNTS,
  INITIAL_UNLOCKED_PADS,
  LanguageCode,
  OfflineSummary,
  PAD_DEFINITIONS,
  PadId,
  SpecialEventState,
  StaffCounts,
  StaffRole,
  TOTAL_BRANCHES,
  buildStaffCostsMap,
  computeBranchProgress,
  createInitialBranchSnapshot,
  createInitialBranchesArray,
  getStaffHireCost,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { formatMoney } from '../utils/format';
import { TRANSLATIONS } from '../i18n/translations';

const STORAGE_KEY = 'pizza_empire_3d_arcade_v4';
const PREV_STORAGE_KEY = 'pizza_empire_3d_arcade_v3';
const LEGACY_STORAGE_KEY = 'pizza_empire_3d_arcade_v2';

function sanitizeBranchSnapshot(
  raw: Partial<BranchSaveSnapshot> | undefined,
  fallbackCompleted = false
): BranchSaveSnapshot {
  const nextUnlocked = { ...INITIAL_UNLOCKED_PADS };
  const nextPaid = { ...INITIAL_PAD_PAID };
  const rawPads: Record<string, boolean> = raw?.unlockedPads ?? {};
  const rawPaid: Record<string, number> = raw?.padPaid ?? {};

  PAD_DEFINITIONS.forEach((def) => {
    const isCompletedFallback = fallbackCompleted;
    nextUnlocked[def.id] = isCompletedFallback ? true : Boolean(rawPads[def.id]);
    nextPaid[def.id] = isCompletedFallback ? def.cost : Math.max(0, rawPaid[def.id] || 0);
  });

  const nextStaff: StaffCounts = {
    ...INITIAL_STAFF_COUNTS,
    ...(raw?.staffCounts || {}),
  };
  if (fallbackCompleted) {
    (Object.keys(nextStaff) as StaffRole[]).forEach((r) => {
      nextStaff[r] = Math.max(1, nextStaff[r] || 0);
    });
  }

  const progress = computeBranchProgress(nextUnlocked, nextStaff);

  return {
    money: typeof raw?.money === 'number' && Number.isFinite(raw.money) ? Math.max(0, raw.money) : 40,
    branchEarned:
      typeof raw?.branchEarned === 'number' && Number.isFinite(raw.branchEarned) ? Math.max(0, raw.branchEarned) : 0,
    rating:
      typeof raw?.rating === 'number' && Number.isFinite(raw.rating)
        ? Math.min(5.0, Math.max(1.0, raw.rating))
        : 4.5,
    unlockedPads: nextUnlocked,
    padPaid: nextPaid,
    staffCounts: nextStaff,
    completed: Boolean(raw?.completed || progress.isComplete || fallbackCompleted),
  };
}

function withActiveBranchSynced(state: GameSaveState): GameSaveState {
  const idx = Math.max(0, Math.min(TOTAL_BRANCHES - 1, state.currentBranch));
  const progress = computeBranchProgress(state.unlockedPads, state.staffCounts);
  const prevSnap = state.branches[idx] || createInitialBranchSnapshot(false);
  const isCompleted = Boolean(prevSnap.completed || progress.isComplete);

  const nextBranches = state.branches.slice();
  nextBranches[idx] = {
    money: state.money,
    branchEarned: state.branchEarned,
    rating: state.rating,
    unlockedPads: state.unlockedPads,
    padPaid: state.padPaid,
    staffCounts: state.staffCounts,
    completed: isCompleted,
  };

  let nextMaxUnlocked = state.maxUnlockedBranch;
  if (isCompleted && idx < TOTAL_BRANCHES - 1) {
    nextMaxUnlocked = Math.max(nextMaxUnlocked, idx + 1);
  }

  return {
    ...state,
    branches: nextBranches,
    maxUnlockedBranch: nextMaxUnlocked,
  };
}

function loadSaveState(): { state: GameSaveState; isReturning: boolean; offline: OfflineSummary | null } {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ??
      localStorage.getItem(PREV_STORAGE_KEY) ??
      localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return { state: INITIAL_SAVE_STATE, isReturning: false, offline: null };

    const parsed = JSON.parse(raw) as Partial<GameSaveState> & {
      unlockedPads?: Record<string, boolean>;
      padPaid?: Record<string, number>;
    };

    let currentBranch = 0;
    let maxUnlockedBranch = 0;
    let branches = createInitialBranchesArray();

    if (Array.isArray(parsed.branches) && parsed.branches.length > 0) {
      branches = Array.from({ length: TOTAL_BRANCHES }, (_, idx) =>
        sanitizeBranchSnapshot(parsed.branches?.[idx], false)
      );
      currentBranch = Math.max(0, Math.min(TOTAL_BRANCHES - 1, Math.floor(parsed.currentBranch ?? 0)));
      maxUnlockedBranch = Math.max(
        currentBranch,
        Math.min(TOTAL_BRANCHES - 1, Math.floor(parsed.maxUnlockedBranch ?? currentBranch))
      );
      branches.forEach((b, idx) => {
        if (b.completed && idx < TOTAL_BRANCHES - 1) {
          maxUnlockedBranch = Math.max(maxUnlockedBranch, idx + 1);
        }
      });
    } else {
      // Legacy v2/v3 save migration
      const legacyBranch = Math.max(0, Math.min(TOTAL_BRANCHES - 1, Math.floor(parsed.prestigeCount ?? 0)));
      currentBranch = legacyBranch;
      branches = Array.from({ length: TOTAL_BRANCHES }, (_, idx) => {
        if (idx < legacyBranch) {
          return createInitialBranchSnapshot(true);
        }
        if (idx === legacyBranch) {
          return sanitizeBranchSnapshot(
            {
              money: parsed.money,
              branchEarned: parsed.branchEarned,
              rating: parsed.rating,
              unlockedPads: parsed.unlockedPads as Record<PadId, boolean> | undefined,
              padPaid: parsed.padPaid as Record<PadId, number> | undefined,
              staffCounts: parsed.staffCounts,
              completed: false,
            },
            false
          );
        }
        return createInitialBranchSnapshot(false);
      });
      maxUnlockedBranch =
        branches[currentBranch].completed && currentBranch < TOTAL_BRANCHES - 1
          ? currentBranch + 1
          : currentBranch;
    }

    const activeSnap = branches[currentBranch];
    const mergedBase: GameSaveState = {
      ...INITIAL_SAVE_STATE,
      ...parsed,
      money: activeSnap.money,
      branchEarned: activeSnap.branchEarned,
      rating: activeSnap.rating,
      unlockedPads: activeSnap.unlockedPads,
      padPaid: activeSnap.padPaid,
      staffCounts: activeSnap.staffCounts,
      staffNextCosts: buildStaffCostsMap(activeSnap.staffCounts),
      currentBranch,
      maxUnlockedBranch,
      branches,
      prestigeCount: currentBranch,
      prestigeMultiplier: currentBranch + 1,
      gameCompletedShown: Boolean(parsed.gameCompletedShown),
      vipsServed: parsed.vipsServed ?? 0,
      dayCount: Math.max(1, parsed.dayCount ?? INITIAL_SAVE_STATE.dayCount),
      dayTime:
        typeof parsed.dayTime === 'number' && Number.isFinite(parsed.dayTime)
          ? ((parsed.dayTime % 1) + 1) % 1
          : INITIAL_SAVE_STATE.dayTime,
    };

    const merged = withActiveBranchSynced(mergedBase);

    const now = Date.now();
    const elapsedSec = Math.max(0, Math.floor((now - (merged.lastSavedAt || now)) / 1000));
    const totalStaff =
      merged.staffCounts.chef +
      merged.staffCounts.waiter +
      merged.staffCounts.dishCleaner +
      merged.staffCounts.janitor +
      merged.staffCounts.guard +
      merged.staffCounts.collector;
    const hasAutoCrew = totalStaff > 0 || merged.unlockedPads.delivery;

    let offline: OfflineSummary | null = null;
    if (elapsedSec >= 18 && hasAutoCrew) {
      const cappedSec = Math.min(elapsedSec, 4 * 3600);
      const crewRate = computePassiveRate(merged);
      const earned = Math.floor(crewRate * cappedSec * 0.65);
      if (earned >= 5) {
        offline = { earned, elapsedSeconds: cappedSec };
      }
    }

    return { state: merged, isReturning: true, offline };
  } catch {
    return { state: INITIAL_SAVE_STATE, isReturning: false, offline: null };
  }
}

function computePassiveRate(state: GameSaveState): number {
  const unlockedTables =
    2 +
    PAD_DEFINITIONS.reduce((acc, def) => {
      if (def.category === 'table' && state.unlockedPads[def.id]) {
        const isVip = def.id === 'table11' || def.id === 'table15' || def.id === 'table16';
        return acc + (isVip ? 1.8 : 1);
      }
      return acc;
    }, 0);

  const chefs = state.staffCounts.chef;
  const waiters = state.staffCounts.waiter;
  let automation = 0;
  if (chefs > 0 && waiters > 0) {
    automation += unlockedTables * (0.12 + Math.min(chefs, waiters) * 0.05);
  } else if (chefs > 0 || waiters > 0) {
    automation += unlockedTables * 0.05;
  }
  if (state.staffCounts.dishCleaner > 0) automation *= 1.16;
  if (state.staffCounts.janitor > 0) automation *= 1.12;
  if (state.staffCounts.guard > 0) automation *= 1.08;
  if (state.staffCounts.collector > 0) automation *= 1.15;
  if (state.unlockedPads.delivery) automation += 0.45;

  const basePizza = 16 * (0.8 + state.rating * 0.1) * state.prestigeMultiplier;
  return automation * basePizza;
}

export interface DayInfoState {
  dayCount: number;
  dayTime: number;
  phase: DayPhase;
  canSkipNight: boolean;
  customersInside: number;
}

function phaseFromDayTime(t: number): DayPhase {
  if (t < 0.09) return 'dawn';
  if (t < 0.57) return 'day';
  if (t < 0.68) return 'sunset';
  return 'night';
}

export function usePizzaGame() {
  const initialRef = useRef<ReturnType<typeof loadSaveState> | null>(null);
  if (!initialRef.current) {
    initialRef.current = loadSaveState();
  }

  const [saveState, setSaveState] = useState<GameSaveState>(initialRef.current.state);
  const [hasExistingSave] = useState<boolean>(initialRef.current.isReturning);
  const [offlineSummary, setOfflineSummary] = useState<OfflineSummary | null>(initialRef.current.offline);
  const [activeEvent, setActiveEvent] = useState<SpecialEventState | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const [carryItems, setCarryItems] = useState<CarryItemType[]>([]);
  const [dirtyCount, setDirtyCount] = useState<number>(0);
  const [vipBannerActive, setVipBannerActive] = useState<boolean>(false);
  const [thiefBannerActive, setThiefBannerActive] = useState<boolean>(false);
  const [dayInfo, setDayInfo] = useState<DayInfoState>(() => ({
    dayCount: initialRef.current!.state.dayCount,
    dayTime: initialRef.current!.state.dayTime,
    phase: phaseFromDayTime(initialRef.current!.state.dayTime),
    canSkipNight: false,
    customersInside: 0,
  }));

  const popupIdRef = useRef(1);
  const vipTimerRef = useRef<number | null>(null);
  const thiefTimerRef = useRef<number | null>(null);
  const liveDayRef = useRef<{ dayCount: number; dayTime: number }>({
    dayCount: initialRef.current.state.dayCount,
    dayTime: initialRef.current.state.dayTime,
  });
  const lastPersistedDayTimeRef = useRef<number>(initialRef.current.state.dayTime);
  const stateRef = useRef(saveState);
  stateRef.current = saveState;
  const eventRef = useRef(activeEvent);
  eventRef.current = activeEvent;

  useEffect(() => {
    soundEngine.setMuted(saveState.muted);
  }, [saveState.muted]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...saveState, lastSavedAt: Date.now() }));
    } catch {
      // Ignore quota errors
    }
  }, [saveState]);

  useEffect(() => {
    const persistNow = () => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            ...withActiveBranchSynced(stateRef.current),
            dayCount: liveDayRef.current.dayCount,
            dayTime: liveDayRef.current.dayTime,
            lastSavedAt: Date.now(),
          })
        );
      } catch {
        // Ignore
      }
    };
    window.addEventListener('beforeunload', persistNow);
    return () => window.removeEventListener('beforeunload', persistNow);
  }, []);

  const spawnPopup = useCallback(
    (x: number, y: number, text: string, variant: FloatingPopup['variant'] = 'normal') => {
      const id = popupIdRef.current++;
      setPopups((prev) => [...prev.slice(-14), { id, x, y, text, variant }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }, 1150);
    },
    []
  );

  // Periodic special events (calm spacing)
  const nextEventAtRef = useRef<number>(Date.now() + 34000);
  useEffect(() => {
    const interval = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);

      if (eventRef.current && now >= eventRef.current.endsAt) {
        setActiveEvent(null);
        nextEventAtRef.current = now + 44000 + Math.random() * 16000;
      }

      if (!eventRef.current && now >= nextEventAtRef.current) {
        const type = Math.random() < 0.55 ? 'rush_hour' : 'golden_vip';
        setActiveEvent({ type, multiplier: 3, endsAt: now + 20000 });
        soundEngine.playSpecialEvent();
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const eventMultiplier = activeEvent && activeEvent.endsAt > nowMs ? activeEvent.multiplier : 1;
  const boostMultiplier = saveState.boostUntil > nowMs ? 2 : 1;
  const totalMultiplier = saveState.prestigeMultiplier * eventMultiplier * boostMultiplier;
  const pizzaBaseValue = Math.round(16 * (0.8 + saveState.rating * 0.1) * totalMultiplier);

  const branchProgress = useMemo(
    () => computeBranchProgress(saveState.unlockedPads, saveState.staffCounts),
    [saveState.unlockedPads, saveState.staffCounts]
  );

  const completedBranchesCount = useMemo(
    () => saveState.branches.filter((b) => b.completed).length,
    [saveState.branches]
  );
  const allBranchesCompleted = completedBranchesCount >= TOTAL_BRANCHES;

  const hasNewBranchReady = useMemo(() => {
    if (!branchProgress.isComplete) return false;
    const nextIdx = saveState.currentBranch + 1;
    if (nextIdx >= TOTAL_BRANCHES) return false;
    const nextBranch = saveState.branches[nextIdx];
    return Boolean(nextBranch && !nextBranch.completed && nextBranch.branchEarned === 0);
  }, [branchProgress.isComplete, saveState.currentBranch, saveState.branches]);

  const totalStaffCount = useMemo(
    () =>
      saveState.staffCounts.chef +
      saveState.staffCounts.waiter +
      saveState.staffCounts.dishCleaner +
      saveState.staffCounts.janitor +
      saveState.staffCounts.guard +
      saveState.staffCounts.collector,
    [saveState.staffCounts]
  );

  const handleCollectCash = useCallback(
    (amount: number, isVip: boolean, isGiantVip: boolean, x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      setSaveState((prev) =>
        withActiveBranchSynced({
          ...prev,
          money: prev.money + amount,
          totalEarned: prev.totalEarned + amount,
          branchEarned: prev.branchEarned + amount,
          pizzasSold: prev.pizzasSold + 1,
        })
      );
      const label = isGiantVip ? `👑 +${formatMoney(amount)} ${t.vipCashTag}` : `+${formatMoney(amount)}`;
      spawnPopup(x, y, label, isVip || isGiantVip ? 'vip' : 'normal');
    },
    [spawnPopup]
  );

  const handlePadSpend = useCallback((padId: PadId, amount: number) => {
    setSaveState((prev) => {
      const def = PAD_DEFINITIONS.find((p) => p.id === padId);
      if (!def || prev.unlockedPads[padId]) return prev;
      const currentPaid = prev.padPaid[padId] || 0;
      const actualSpend = Math.min(amount, prev.money, Math.max(0, def.cost - currentPaid));
      if (actualSpend <= 0) return prev;
      const nextPaid = currentPaid + actualSpend;
      const nextUnlocked =
        nextPaid >= def.cost ? { ...prev.unlockedPads, [padId]: true } : prev.unlockedPads;
      return withActiveBranchSynced({
        ...prev,
        money: prev.money - actualSpend,
        padPaid: { ...prev.padPaid, [padId]: nextPaid },
        unlockedPads: nextUnlocked,
      });
    });
  }, []);

  const handlePadCompleted = useCallback(
    (padId: PadId, x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      spawnPopup(x, y, `✓ ${t.padLabels[padId]}`, 'vip');
    },
    [spawnPopup]
  );

  const hireStaff = useCallback((role: StaffRole) => {
    soundEngine.unlock();
    setSaveState((prev) => {
      const currentCount = prev.staffCounts[role] || 0;
      const cost = getStaffHireCost(role, currentCount);
      if (prev.money < cost) return prev;
      soundEngine.playBuildZone();
      const nextStaffCounts: StaffCounts = {
        ...prev.staffCounts,
        [role]: currentCount + 1,
      };
      return withActiveBranchSynced({
        ...prev,
        money: prev.money - cost,
        staffCounts: nextStaffCounts,
        staffNextCosts: buildStaffCostsMap(nextStaffCounts),
      });
    });
  }, []);

  const handleRatingChange = useCallback(
    (delta: number, mood: 'happy' | 'angry' | 'clean' | 'dirty' | 'vip_angry', x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      setSaveState((prev) =>
        withActiveBranchSynced({
          ...prev,
          rating: Math.round(Math.min(5.0, Math.max(1.0, prev.rating + delta)) * 100) / 100,
        })
      );
      if (mood === 'vip_angry') {
        spawnPopup(x, y, `👑😡 ${t.vipAngryWalkout}`, 'warn');
      } else if (mood === 'angry') {
        spawnPopup(x, y, `😡 ${t.angryWalkout}`, 'warn');
      } else if (mood === 'dirty') {
        spawnPopup(x, y, `🤢 ${t.floorDirtyWarn}`, 'warn');
      } else if (mood === 'clean') {
        spawnPopup(x, y, `✨ ${t.cleanedFloor}`, 'tap');
      } else if (delta >= 0.04) {
        spawnPopup(x, y, `😍 ${t.perfectPizza}`, 'tap');
      }
    },
    [spawnPopup]
  );

  const handleBurnAlert = useCallback(
    (x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      spawnPopup(x, y, `💀 ${t.burnedAlert}`, 'warn');
    },
    [spawnPopup]
  );

  const handleTrashCleared = useCallback(
    (x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      spawnPopup(x, y, `🗑️ ${t.trashDiscardHint}`, 'tap');
    },
    [spawnPopup]
  );

  const handleVipArrived = useCallback(() => {
    setVipBannerActive(true);
    if (vipTimerRef.current !== null) {
      window.clearTimeout(vipTimerRef.current);
    }
    vipTimerRef.current = window.setTimeout(() => {
      setVipBannerActive(false);
    }, 4500);
  }, []);

  const handleVipServed = useCallback(() => {
    setSaveState((prev) => ({
      ...prev,
      vipsServed: prev.vipsServed + 1,
    }));
  }, []);

  const handleTimeUpdate = useCallback(
    (dayCount: number, dayTime: number, phase: DayPhase, canSkipNight: boolean, customersInside: number) => {
      liveDayRef.current = { dayCount, dayTime };
      setDayInfo({ dayCount, dayTime, phase, canSkipNight, customersInside });
      const delta = Math.abs(dayTime - lastPersistedDayTimeRef.current);
      if (dayCount !== stateRef.current.dayCount || delta >= 0.025) {
        lastPersistedDayTimeRef.current = dayTime;
        setSaveState((prev) => ({
          ...prev,
          dayCount,
          dayTime,
        }));
      }
    },
    []
  );

  const handleThiefAlert = useCallback(() => {
    setThiefBannerActive(true);
    if (thiefTimerRef.current !== null) {
      window.clearTimeout(thiefTimerRef.current);
    }
    thiefTimerRef.current = window.setTimeout(() => {
      setThiefBannerActive(false);
    }, 4500);
  }, []);

  const handleThiefStopped = useCallback(
    (bonus: number, x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      setThiefBannerActive(false);
      setSaveState((prev) =>
        withActiveBranchSynced({
          ...prev,
          money: prev.money + bonus,
          totalEarned: prev.totalEarned + bonus,
          branchEarned: prev.branchEarned + bonus,
        })
      );
      spawnPopup(x, y, `🚨 +${formatMoney(bonus)} ${t.thiefStoppedToast}`, 'vip');
    },
    [spawnPopup]
  );

  const handleThiefEscaped = useCallback(
    (x: number, y: number) => {
      const t = TRANSLATIONS[stateRef.current.language];
      setThiefBannerActive(false);
      setSaveState((prev) =>
        withActiveBranchSynced({
          ...prev,
          rating: Math.round(Math.min(5.0, Math.max(1.0, prev.rating - 0.12)) * 100) / 100,
        })
      );
      spawnPopup(x, y, `🦹 ${t.thiefEscapedWarn}`, 'warn');
    },
    [spawnPopup]
  );

  const activateBoost2x = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playSpecialEvent();
    const fiveMinMs = 5 * 60 * 1000;
    setSaveState((prev) => ({
      ...prev,
      boostUntil: Math.max(Date.now(), prev.boostUntil) + fiveMinMs,
    }));
  }, []);

  const claimOfflineEarnings = useCallback(
    (multiplier: 1 | 2) => {
      soundEngine.unlock();
      if (!offlineSummary) return;
      const reward = offlineSummary.earned * multiplier;
      soundEngine.playCashRegister();
      setSaveState((prev) =>
        withActiveBranchSynced({
          ...prev,
          money: prev.money + reward,
          totalEarned: prev.totalEarned + reward,
          branchEarned: prev.branchEarned + reward,
        })
      );
      setOfflineSummary(null);
    },
    [offlineSummary]
  );

  const travelToBranch = useCallback((targetIndex: number) => {
    soundEngine.unlock();
    soundEngine.playPrestigeFanfare();
    setSaveState((prev) => {
      const synced = withActiveBranchSynced(prev);
      if (targetIndex < 0 || targetIndex >= TOTAL_BRANCHES) return synced;
      if (targetIndex > synced.maxUnlockedBranch || targetIndex === synced.currentBranch) return synced;

      const targetSnap = synced.branches[targetIndex] || createInitialBranchSnapshot(false);
      return {
        ...synced,
        currentBranch: targetIndex,
        prestigeCount: targetIndex,
        prestigeMultiplier: targetIndex + 1,
        money: targetSnap.money,
        branchEarned: targetSnap.branchEarned,
        rating: targetSnap.rating,
        unlockedPads: { ...targetSnap.unlockedPads },
        padPaid: { ...targetSnap.padPaid },
        staffCounts: { ...targetSnap.staffCounts },
        staffNextCosts: buildStaffCostsMap(targetSnap.staffCounts),
        dayCount: liveDayRef.current.dayCount,
        dayTime: liveDayRef.current.dayTime,
        lastSavedAt: Date.now(),
      };
    });
    setActiveEvent(null);
    setDirtyCount(0);
    setVipBannerActive(false);
    setThiefBannerActive(false);
    setCarryItems([]);
  }, []);

  const markGameCompleteShown = useCallback(() => {
    setSaveState((prev) => (prev.gameCompletedShown ? prev : { ...prev, gameCompletedShown: true }));
  }, []);

  const setLanguage = useCallback((lang: LanguageCode) => {
    soundEngine.playUpgradeClick();
    setSaveState((prev) => ({ ...prev, language: lang }));
  }, []);

  const toggleMute = useCallback(() => {
    setSaveState((prev) => {
      const nextMuted = !prev.muted;
      soundEngine.setMuted(nextMuted);
      if (!nextMuted) {
        soundEngine.unlock();
        soundEngine.playUpgradeClick();
      }
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const padLabels = useMemo(() => TRANSLATIONS[saveState.language].padLabels, [saveState.language]);

  return {
    saveState,
    hasExistingSave,
    offlineSummary,
    activeEvent,
    nowMs,
    popups,
    carryItems,
    setCarryItems,
    dirtyCount,
    setDirtyCount,
    vipBannerActive,
    thiefBannerActive,
    dayInfo,
    totalStaffCount,
    pizzaBaseValue,
    branchProgress,
    completedBranchesCount,
    allBranchesCompleted,
    hasNewBranchReady,
    padLabels,
    hireStaff,
    handleCollectCash,
    handlePadSpend,
    handlePadCompleted,
    handleRatingChange,
    handleBurnAlert,
    handleTrashCleared,
    handleVipArrived,
    handleVipServed,
    handleTimeUpdate,
    handleThiefAlert,
    handleThiefStopped,
    handleThiefEscaped,
    activateBoost2x,
    claimOfflineEarnings,
    travelToBranch,
    markGameCompleteShown,
    setLanguage,
    toggleMute,
  };
}
