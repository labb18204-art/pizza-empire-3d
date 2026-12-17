import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BottomDock } from './components/BottomDock';
import { GameCompletedModal, MapTravelModal, OfflineModal, RewardSimModal } from './components/Modals';
import { StaffModal } from './components/StaffModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TopHud } from './components/TopHud';
import { PizzaSceneManager, SceneCallbacks } from './game/PizzaSceneManager';
import { usePizzaGame } from './hooks/usePizzaGame';
import { soundEngine } from './audio/soundEngine';
import { STAFF_ROLES, getStaffHireCost } from './types/game';

export default function App() {
  const {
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
  } = usePizzaGame();

  const [isPlaying, setIsPlaying] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [showGameCompleteModal, setShowGameCompleteModal] = useState(false);
  const [rewardSimProgress, setRewardSimProgress] = useState<number | null>(null);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = useRef<PizzaSceneManager | null>(null);
  const initialBranchRef = useRef(saveState.currentBranch);
  const initialDayCountRef = useRef(saveState.dayCount);
  const initialDayTimeRef = useRef(saveState.dayTime);

  const canAffordStaff = useMemo(
    () =>
      STAFF_ROLES.some(
        (role) => saveState.money >= getStaffHireCost(role, saveState.staffCounts[role] || 0)
      ),
    [saveState.money, saveState.staffCounts]
  );

  const callbacksRef = useRef<SceneCallbacks>({
    onCollectCash: handleCollectCash,
    onPadSpend: handlePadSpend,
    onPadCompleted: handlePadCompleted,
    onRatingChange: handleRatingChange,
    onCarryChanged: setCarryItems,
    onBurnAlert: handleBurnAlert,
    onTrashCleared: handleTrashCleared,
    onDirtyCountChanged: setDirtyCount,
    onVipArrived: handleVipArrived,
    onVipServed: handleVipServed,
    onTimeUpdate: handleTimeUpdate,
    onThiefAlert: handleThiefAlert,
    onThiefStopped: handleThiefStopped,
    onThiefEscaped: handleThiefEscaped,
  });

  callbacksRef.current = {
    onCollectCash: handleCollectCash,
    onPadSpend: handlePadSpend,
    onPadCompleted: handlePadCompleted,
    onRatingChange: handleRatingChange,
    onCarryChanged: setCarryItems,
    onBurnAlert: handleBurnAlert,
    onTrashCleared: handleTrashCleared,
    onDirtyCountChanged: setDirtyCount,
    onVipArrived: handleVipArrived,
    onVipServed: handleVipServed,
    onTimeUpdate: handleTimeUpdate,
    onThiefAlert: handleThiefAlert,
    onThiefStopped: handleThiefStopped,
    onThiefEscaped: handleThiefEscaped,
  };

  // Mount Three.js scene once in isolated container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const manager = new PizzaSceneManager(
      mount,
      {
        onCollectCash: (amt, vip, giantVip, x, y) =>
          callbacksRef.current.onCollectCash(amt, vip, giantVip, x, y),
        onPadSpend: (id, amt) => callbacksRef.current.onPadSpend(id, amt),
        onPadCompleted: (id, x, y) => callbacksRef.current.onPadCompleted(id, x, y),
        onRatingChange: (d, m, x, y) => callbacksRef.current.onRatingChange(d, m, x, y),
        onCarryChanged: (items) => callbacksRef.current.onCarryChanged(items),
        onBurnAlert: (x, y) => callbacksRef.current.onBurnAlert(x, y),
        onTrashCleared: (x, y) => callbacksRef.current.onTrashCleared(x, y),
        onDirtyCountChanged: (count) => callbacksRef.current.onDirtyCountChanged(count),
        onVipArrived: () => callbacksRef.current.onVipArrived(),
        onVipServed: () => callbacksRef.current.onVipServed(),
        onTimeUpdate: (day, time, phase, canSkip, inside) =>
          callbacksRef.current.onTimeUpdate(day, time, phase, canSkip, inside),
        onThiefAlert: () => callbacksRef.current.onThiefAlert(),
        onThiefStopped: (bonus, x, y) => callbacksRef.current.onThiefStopped(bonus, x, y),
        onThiefEscaped: (x, y) => callbacksRef.current.onThiefEscaped(x, y),
      },
      initialBranchRef.current,
      initialDayCountRef.current,
      initialDayTimeRef.current
    );
    sceneManagerRef.current = manager;

    return () => {
      manager.dispose();
      sceneManagerRef.current = null;
    };
  }, []);

  // Sync game state to 3D scene without tearing down WebGL
  useEffect(() => {
    sceneManagerRef.current?.sync({
      money: saveState.money,
      unlockedPads: saveState.unlockedPads,
      padPaid: saveState.padPaid,
      padLabels,
      staffCounts: saveState.staffCounts,
      activeEvent: activeEvent ? activeEvent.type : null,
      isPlaying,
      pizzaBaseValue,
      rating: saveState.rating,
      prestigeCount: saveState.currentBranch,
    });
  }, [
    saveState.money,
    saveState.unlockedPads,
    saveState.padPaid,
    saveState.staffCounts,
    saveState.rating,
    saveState.currentBranch,
    padLabels,
    activeEvent,
    isPlaying,
    pizzaBaseValue,
  ]);

  // Trigger celebratory ending once when all 10 branches reach 100%
  useEffect(() => {
    if (isPlaying && allBranchesCompleted && !saveState.gameCompletedShown) {
      setShowGameCompleteModal(true);
      markGameCompleteShown();
    }
  }, [isPlaying, allBranchesCompleted, saveState.gameCompletedShown, markGameCompleteShown]);

  const startGame = useCallback(() => {
    soundEngine.unlock();
    soundEngine.playUpgradeClick();
    setIsPlaying(true);
  }, []);

  // Keyboard shortcuts (Enter/Space on Title Screen, P for Staff, M for Map, Escape to close)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isPlaying && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startGame();
      } else if (isPlaying && e.code === 'KeyP') {
        setShowMapModal(false);
        setShowStaffModal((v) => !v);
      } else if (isPlaying && e.code === 'KeyM') {
        setShowStaffModal(false);
        setShowMapModal((v) => !v);
      } else if (e.code === 'Escape') {
        setShowStaffModal(false);
        setShowMapModal(false);
        setShowGameCompleteModal(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPlaying, startGame]);

  const runRewardedAction = useCallback(
    (onComplete: () => void) => {
      if (rewardSimProgress !== null) return;
      setRewardSimProgress(8);
      let current = 8;
      const timer = window.setInterval(() => {
        current += 16;
        if (current >= 100) {
          window.clearInterval(timer);
          setRewardSimProgress(null);
          onComplete();
        } else {
          setRewardSimProgress(current);
        }
      }, 220);
    },
    [rewardSimProgress]
  );

  const handleTravelToBranch = useCallback(
    (targetIndex: number) => {
      setShowMapModal(false);
      setShowStaffModal(false);
      sceneManagerRef.current?.switchBranch(targetIndex);
      travelToBranch(targetIndex);
    },
    [travelToBranch]
  );

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#FFF3E2] select-none">
      {/* Isolated WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Floating 3D-to-2D Cash & Feedback Popups */}
      <div className="absolute inset-0 z-10 pointer-events-none overflow-hidden">
        {popups.map((p) => (
          <div
            key={p.id}
            style={{ left: `${p.x}px`, top: `${p.y}px` }}
            className={`absolute font-mono-num font-extrabold drop-shadow-[0_2px_4px_rgba(0,0,0,0.75)] animate-float-money whitespace-nowrap ${
              p.variant === 'vip'
                ? 'text-amber-300 text-lg sm:text-xl'
                : p.variant === 'tap'
                  ? 'text-emerald-300 text-sm sm:text-base'
                  : p.variant === 'warn'
                    ? 'text-rose-400 text-sm sm:text-base'
                    : 'text-white text-sm sm:text-base'
            }`}
          >
            {p.text}
          </div>
        ))}
      </div>

      {/* Game Shell: Title Screen vs Playing HUD */}
      {!isPlaying ? (
        <TitleOverlay
          language={saveState.language}
          hasExistingSave={hasExistingSave}
          onSelectLanguage={setLanguage}
          onStart={startGame}
        />
      ) : (
        <>
          <TopHud
            saveState={saveState}
            activeEvent={activeEvent}
            nowMs={nowMs}
            carryItems={carryItems}
            dirtyCount={dirtyCount}
            totalStaffCount={totalStaffCount}
            branchProgress={branchProgress}
            completedBranchesCount={completedBranchesCount}
            vipBannerActive={vipBannerActive}
            thiefBannerActive={thiefBannerActive}
            dayInfo={dayInfo}
            onSelectLanguage={setLanguage}
            onToggleMute={toggleMute}
            onResetCamera={() => sceneManagerRef.current?.resetCamera()}
            onRotateCamera={(delta) => sceneManagerRef.current?.rotateCamera(delta)}
            onZoomCamera={(delta) => sceneManagerRef.current?.zoomCamera(delta)}
            onSkipNight={() => sceneManagerRef.current?.skipToNextDay()}
          />

          <BottomDock
            saveState={saveState}
            nowMs={nowMs}
            branchProgress={branchProgress}
            hasNewBranchReady={hasNewBranchReady}
            totalStaffCount={totalStaffCount}
            canAffordStaff={canAffordStaff}
            onJoystickChange={(x, y) => sceneManagerRef.current?.setJoystickInput(x, y)}
            onOpenStaff={() => {
              setShowMapModal(false);
              setShowStaffModal(true);
            }}
            onTriggerBoost2x={() => runRewardedAction(activateBoost2x)}
            onOpenMap={() => {
              setShowStaffModal(false);
              setShowMapModal(true);
            }}
          />
        </>
      )}

      {/* Multi-Role Staff Hiring Modal */}
      {isPlaying && showStaffModal && (
        <StaffModal
          language={saveState.language}
          money={saveState.money}
          staffCounts={saveState.staffCounts}
          totalStaffCount={totalStaffCount}
          vipsServed={saveState.vipsServed}
          onHire={hireStaff}
          onClose={() => setShowStaffModal(false)}
        />
      )}

      {/* 10-Branch World Map & Travel Modal */}
      {isPlaying && showMapModal && (
        <MapTravelModal
          language={saveState.language}
          currentBranch={saveState.currentBranch}
          maxUnlockedBranch={saveState.maxUnlockedBranch}
          branches={saveState.branches}
          allBranchesCompleted={allBranchesCompleted}
          onTravel={handleTravelToBranch}
          onViewEnding={() => {
            setShowMapModal(false);
            setShowGameCompleteModal(true);
          }}
          onClose={() => setShowMapModal(false)}
        />
      )}

      {/* 10/10 Branches Completed Celebration Modal */}
      {isPlaying && showGameCompleteModal && (
        <GameCompletedModal
          language={saveState.language}
          totalEarned={saveState.totalEarned}
          vipsServed={saveState.vipsServed}
          onContinueExploring={() => {
            setShowGameCompleteModal(false);
            setShowMapModal(true);
          }}
          onClose={() => setShowGameCompleteModal(false)}
        />
      )}

      {/* Offline Earnings Welcome Modal */}
      {isPlaying && offlineSummary && rewardSimProgress === null && (
        <OfflineModal
          language={saveState.language}
          summary={offlineSummary}
          onCollect={() => claimOfflineEarnings(1)}
          onDoubleReward={() => runRewardedAction(() => claimOfflineEarnings(2))}
        />
      )}

      {/* Optional Rewarded Bonus Progress Modal */}
      {rewardSimProgress !== null && (
        <RewardSimModal language={saveState.language} progress={rewardSimProgress} />
      )}
    </main>
  );
}
