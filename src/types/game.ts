export type LanguageCode = 'es' | 'en' | 'pt' | 'fr' | 'de';

export type StaffRole = 'chef' | 'waiter' | 'dishCleaner' | 'janitor' | 'guard' | 'collector';

export type DayPhase = 'dawn' | 'day' | 'sunset' | 'night';

export const TOTAL_BRANCHES = 10;

export type BranchId =
  | 'classic'
  | 'downtown'
  | 'park'
  | 'beach'
  | 'neon'
  | 'campus'
  | 'market'
  | 'station'
  | 'luxury'
  | 'skyline';

export type PadId =
  | 'table3'
  | 'table4'
  | 'table5'
  | 'table6'
  | 'oven2'
  | 'expansion1'
  | 'oven3'
  | 'table7'
  | 'table8'
  | 'table9'
  | 'table10'
  | 'table11'
  | 'expansion2'
  | 'table12'
  | 'table13'
  | 'table14'
  | 'table15'
  | 'table16'
  | 'delivery';

export type SpecialEventType = 'rush_hour' | 'golden_vip';

export type CarryItemType = 'fresh_pizza' | 'burned_pizza' | 'dirty_plate';

export interface SpecialEventState {
  type: SpecialEventType;
  multiplier: number;
  endsAt: number;
}

export interface FloatingPopup {
  id: number;
  x: number;
  y: number;
  text: string;
  variant: 'normal' | 'vip' | 'tap' | 'warn';
}

export interface PadDefinition {
  id: PadId;
  cost: number;
  requires?: PadId;
  x: number;
  z: number;
  category: 'table' | 'kitchen' | 'expansion';
}

// Spacious 20x16 base hall (x: -10..+10, z: -8..+8) + East Salon (+10..+20) + Grand VIP Lounge (+20..+30)
export const PAD_DEFINITIONS: PadDefinition[] = [
  // Base Hall (table1 & table2 + oven1 active at start)
  { id: 'table3', cost: 85, x: 2.0, z: 4.2, category: 'table' },
  { id: 'table4', cost: 220, x: 6.6, z: -4.2, category: 'table' },
  { id: 'table5', cost: 420, x: 6.6, z: 0.0, category: 'table' },
  { id: 'oven2', cost: 580, x: -4.8, z: -3.4, category: 'kitchen' },
  { id: 'table6', cost: 780, x: 6.6, z: 4.2, category: 'table' },
  { id: 'expansion1', cost: 1250, x: 8.8, z: 2.1, category: 'expansion' },

  // East Salon (x: +10..+20)
  { id: 'table7', cost: 1650, requires: 'expansion1', x: 12.2, z: -4.2, category: 'table' },
  { id: 'table8', cost: 2250, requires: 'expansion1', x: 12.2, z: 0.0, category: 'table' },
  { id: 'oven3', cost: 2850, requires: 'expansion1', x: -1.6, z: -3.4, category: 'kitchen' },
  { id: 'table9', cost: 3400, requires: 'expansion1', x: 12.2, z: 4.2, category: 'table' },
  { id: 'table10', cost: 4250, requires: 'expansion1', x: 16.8, z: -4.2, category: 'table' },
  { id: 'table11', cost: 5400, requires: 'expansion1', x: 16.8, z: 1.5, category: 'table' },
  { id: 'expansion2', cost: 7200, requires: 'expansion1', x: 18.8, z: -1.4, category: 'expansion' },

  // Grand VIP Lounge (x: +20..+30)
  { id: 'table12', cost: 8800, requires: 'expansion2', x: 22.2, z: -4.2, category: 'table' },
  { id: 'table13', cost: 10800, requires: 'expansion2', x: 22.2, z: 0.0, category: 'table' },
  { id: 'table14', cost: 13200, requires: 'expansion2', x: 22.2, z: 4.2, category: 'table' },
  { id: 'delivery', cost: 12000, requires: 'expansion2', x: 28.4, z: 5.0, category: 'expansion' },
  { id: 'table15', cost: 16500, requires: 'expansion2', x: 26.8, z: -3.6, category: 'table' },
  { id: 'table16', cost: 21000, requires: 'expansion2', x: 26.8, z: 1.4, category: 'table' },
];

export const STAFF_ROLES: StaffRole[] = ['waiter', 'chef', 'dishCleaner', 'janitor', 'guard', 'collector'];

export const STAFF_BASE_COSTS: Record<StaffRole, number> = {
  waiter: 135,
  janitor: 155,
  chef: 195,
  dishCleaner: 220,
  guard: 260,
  collector: 290,
};

export const STAFF_COST_GROWTH = 1.6;

export function getStaffHireCost(role: StaffRole, currentCount: number): number {
  return Math.round(STAFF_BASE_COSTS[role] * Math.pow(STAFF_COST_GROWTH, currentCount));
}

export type StaffCounts = Record<StaffRole, number>;

export const INITIAL_STAFF_COUNTS: StaffCounts = {
  waiter: 0,
  chef: 0,
  dishCleaner: 0,
  janitor: 0,
  guard: 0,
  collector: 0,
};

export function buildStaffCostsMap(counts: StaffCounts): StaffCounts {
  return {
    waiter: getStaffHireCost('waiter', counts.waiter || 0),
    chef: getStaffHireCost('chef', counts.chef || 0),
    dishCleaner: getStaffHireCost('dishCleaner', counts.dishCleaner || 0),
    janitor: getStaffHireCost('janitor', counts.janitor || 0),
    guard: getStaffHireCost('guard', counts.guard || 0),
    collector: getStaffHireCost('collector', counts.collector || 0),
  };
}

export interface BranchTheme {
  index: number;
  id: BranchId;
  multiplier: number;
  skyHex: number;
  nightSkyHex: number;
  groundHex: number;
  roadHex: number;
  curbHex: number;
  cobbleBase: string;
  cobbleStones: [string, string, string, string];
  floorLight: string;
  floorAccent: string;
  stuccoHex: number;
  trimHex: number;
  awningColor: string;
  ginghamTint: string;
  signAccent: string;
  accentHex: string;
  treeStyle: 'oak' | 'pine' | 'palm' | 'cypress';
  featureProp: BranchId;
}

export const BRANCH_THEMES: BranchTheme[] = [
  {
    index: 0,
    id: 'classic',
    multiplier: 1,
    skyHex: 0xfff3e2,
    nightSkyHex: 0x162038,
    groundHex: 0x5c8a47,
    roadHex: 0x333944,
    curbHex: 0xd6cfc4,
    cobbleBase: '#9C9488',
    cobbleStones: ['#D6CFC4', '#CBC3B7', '#DFD8CE', '#C2B9AC'],
    floorLight: '#F7EFE2',
    floorAccent: '#D95D39',
    stuccoHex: 0xfff3e0,
    trimHex: 0xc2492c,
    awningColor: '#D93829',
    ginghamTint: 'rgba(205, 32, 32, 0.72)',
    signAccent: '#F59E0B',
    accentHex: '#EA580C',
    treeStyle: 'oak',
    featureProp: 'classic',
  },
  {
    index: 1,
    id: 'downtown',
    multiplier: 2,
    skyHex: 0xdbeafe,
    nightSkyHex: 0x0f172a,
    groundHex: 0x64748b,
    roadHex: 0x1e293b,
    curbHex: 0xcbd5e1,
    cobbleBase: '#788496',
    cobbleStones: ['#CBD5E1', '#B8C4D4', '#E2E8F0', '#A3B1C2'],
    floorLight: '#F1F5F9',
    floorAccent: '#2563EB',
    stuccoHex: 0xeff6ff,
    trimHex: 0x1e40af,
    awningColor: '#1D4ED8',
    ginghamTint: 'rgba(37, 99, 235, 0.68)',
    signAccent: '#38BDF8',
    accentHex: '#2563EB',
    treeStyle: 'oak',
    featureProp: 'downtown',
  },
  {
    index: 2,
    id: 'park',
    multiplier: 3,
    skyHex: 0xecfccb,
    nightSkyHex: 0x14281d,
    groundHex: 0x4d9b41,
    roadHex: 0x3f4752,
    curbHex: 0xe7e0d2,
    cobbleBase: '#9A9B83',
    cobbleStones: ['#DCE5C9', '#CED9B8', '#E7EED8', '#BFCAA8'],
    floorLight: '#FAFDF4',
    floorAccent: '#16A34A',
    stuccoHex: 0xf7fee7,
    trimHex: 0x15803d,
    awningColor: '#16A34A',
    ginghamTint: 'rgba(22, 163, 74, 0.68)',
    signAccent: '#84CC16',
    accentHex: '#16A34A',
    treeStyle: 'oak',
    featureProp: 'park',
  },
  {
    index: 3,
    id: 'beach',
    multiplier: 4,
    skyHex: 0xe0f7ff,
    nightSkyHex: 0x0f2544,
    groundHex: 0xf3d49b,
    roadHex: 0x4b5563,
    curbHex: 0xfef3c7,
    cobbleBase: '#D9C08C',
    cobbleStones: ['#F6E7C1', '#EED8A8', '#FBF0D3', '#E3C991'],
    floorLight: '#FFFDF7',
    floorAccent: '#0EA5E9',
    stuccoHex: 0xfefce8,
    trimHex: 0x0284c7,
    awningColor: '#0EA5E9',
    ginghamTint: 'rgba(14, 165, 233, 0.66)',
    signAccent: '#FB923C',
    accentHex: '#0284C7',
    treeStyle: 'palm',
    featureProp: 'beach',
  },
  {
    index: 4,
    id: 'neon',
    multiplier: 5,
    skyHex: 0xe9d5ff,
    nightSkyHex: 0x100826,
    groundHex: 0x26233a,
    roadHex: 0x151326,
    curbHex: 0x64748b,
    cobbleBase: '#2A2640',
    cobbleStones: ['#3E385C', '#342F50', '#4A436C', '#2E2A45'],
    floorLight: '#F3E8FF',
    floorAccent: '#DB2777',
    stuccoHex: 0xede9fe,
    trimHex: 0x7e22ce,
    awningColor: '#EC4899',
    ginghamTint: 'rgba(219, 39, 119, 0.7)',
    signAccent: '#22D3EE',
    accentHex: '#DB2777',
    treeStyle: 'pine',
    featureProp: 'neon',
  },
  {
    index: 5,
    id: 'campus',
    multiplier: 6,
    skyHex: 0xfef3c7,
    nightSkyHex: 0x1e2136,
    groundHex: 0x5f9442,
    roadHex: 0x3b424d,
    curbHex: 0xe5d6c5,
    cobbleBase: '#A17C6B',
    cobbleStones: ['#C79A85', '#B98A75', '#D4A893', '#AA7E6B'],
    floorLight: '#FFF9F2',
    floorAccent: '#B91C1C',
    stuccoHex: 0xfef2f2,
    trimHex: 0x991b1b,
    awningColor: '#991B1B',
    ginghamTint: 'rgba(153, 27, 27, 0.7)',
    signAccent: '#FBBF24',
    accentHex: '#DC2626',
    treeStyle: 'oak',
    featureProp: 'campus',
  },
  {
    index: 6,
    id: 'market',
    multiplier: 7,
    skyHex: 0xffedd5,
    nightSkyHex: 0x261a1b,
    groundHex: 0x769349,
    roadHex: 0x454144,
    curbHex: 0xe7d3b4,
    cobbleBase: '#9F866B',
    cobbleStones: ['#DFC4A6', '#D1B392', '#EAD2B6', '#C2A382'],
    floorLight: '#FFFBEB',
    floorAccent: '#D97706',
    stuccoHex: 0xfff7ed,
    trimHex: 0xb45309,
    awningColor: '#EA580C',
    ginghamTint: 'rgba(217, 119, 6, 0.7)',
    signAccent: '#84CC16',
    accentHex: '#D97706',
    treeStyle: 'cypress',
    featureProp: 'market',
  },
  {
    index: 7,
    id: 'station',
    multiplier: 8,
    skyHex: 0xe2e8f0,
    nightSkyHex: 0x111827,
    groundHex: 0x52606d,
    roadHex: 0x272c36,
    curbHex: 0xcbd5e1,
    cobbleBase: '#727B88',
    cobbleStones: ['#B0B9C6', '#9FA8B6', '#C2CAD6', '#8E98A6'],
    floorLight: '#F8FAFC',
    floorAccent: '#475569',
    stuccoHex: 0xf1f5f9,
    trimHex: 0x334155,
    awningColor: '#334155',
    ginghamTint: 'rgba(71, 85, 105, 0.72)',
    signAccent: '#F59E0B',
    accentHex: '#475569',
    treeStyle: 'pine',
    featureProp: 'station',
  },
  {
    index: 8,
    id: 'luxury',
    multiplier: 9,
    skyHex: 0xfdf2f8,
    nightSkyHex: 0x18182e,
    groundHex: 0x628b58,
    roadHex: 0x20242c,
    curbHex: 0xfef9e7,
    cobbleBase: '#CFC8BC',
    cobbleStones: ['#FAF7F0', '#EFE9DD', '#FFFDF8', '#E5DEC9'],
    floorLight: '#FFFDF9',
    floorAccent: '#CA8A04',
    stuccoHex: 0xfffbeb,
    trimHex: 0x854d0e,
    awningColor: '#92400E',
    ginghamTint: 'rgba(180, 83, 9, 0.7)',
    signAccent: '#FDE047',
    accentHex: '#CA8A04',
    treeStyle: 'cypress',
    featureProp: 'luxury',
  },
  {
    index: 9,
    id: 'skyline',
    multiplier: 10,
    skyHex: 0xfde68a,
    nightSkyHex: 0x0b1120,
    groundHex: 0x38bdf8,
    roadHex: 0x172033,
    curbHex: 0xfde047,
    cobbleBase: '#515A6B',
    cobbleStones: ['#CBD5E1', '#B6C2D1', '#E2E8F0', '#9AA8B8'],
    floorLight: '#FFFBEB',
    floorAccent: '#9333EA',
    stuccoHex: 0xfaf5ff,
    trimHex: 0x6b21a8,
    awningColor: '#7E22CE',
    ginghamTint: 'rgba(147, 51, 234, 0.7)',
    signAccent: '#FACC15',
    accentHex: '#9333EA',
    treeStyle: 'cypress',
    featureProp: 'skyline',
  },
];

export function getBranchTheme(branchIndex: number): BranchTheme {
  const idx = Math.max(0, Math.min(TOTAL_BRANCHES - 1, Math.floor(branchIndex)));
  return BRANCH_THEMES[idx];
}

export interface BranchProgressInfo {
  completed: number;
  total: number;
  percent: number;
  isComplete: boolean;
}

export function computeBranchProgress(
  unlockedPads: Record<PadId, boolean>,
  staffCounts: StaffCounts
): BranchProgressInfo {
  const padCompleted = PAD_DEFINITIONS.reduce((acc, p) => acc + (unlockedPads[p.id] ? 1 : 0), 0);
  const staffRolesCovered = STAFF_ROLES.reduce((acc, r) => acc + ((staffCounts[r] || 0) >= 1 ? 1 : 0), 0);
  const total = PAD_DEFINITIONS.length + STAFF_ROLES.length; // 19 + 6 = 25
  const completed = padCompleted + staffRolesCovered;
  const percent = Math.min(100, Math.round((completed / total) * 100));
  return {
    completed,
    total,
    percent,
    isComplete: completed >= total,
  };
}

export interface BranchSaveSnapshot {
  money: number;
  branchEarned: number;
  rating: number;
  unlockedPads: Record<PadId, boolean>;
  padPaid: Record<PadId, number>;
  staffCounts: StaffCounts;
  completed: boolean;
}

export interface GameSaveState {
  money: number;
  totalEarned: number;
  branchEarned: number;
  pizzasSold: number;
  vipsServed: number;
  rating: number;
  prestigeCount: number;
  prestigeMultiplier: number;
  currentBranch: number;
  maxUnlockedBranch: number;
  branches: BranchSaveSnapshot[];
  gameCompletedShown: boolean;
  dayCount: number;
  dayTime: number;
  unlockedPads: Record<PadId, boolean>;
  padPaid: Record<PadId, number>;
  staffCounts: StaffCounts;
  staffNextCosts: StaffCounts;
  language: LanguageCode;
  muted: boolean;
  boostUntil: number;
  lastSavedAt: number;
}

export interface OfflineSummary {
  earned: number;
  elapsedSeconds: number;
}

export const INITIAL_UNLOCKED_PADS: Record<PadId, boolean> = {
  table3: false,
  table4: false,
  table5: false,
  table6: false,
  oven2: false,
  expansion1: false,
  oven3: false,
  table7: false,
  table8: false,
  table9: false,
  table10: false,
  table11: false,
  expansion2: false,
  table12: false,
  table13: false,
  table14: false,
  table15: false,
  table16: false,
  delivery: false,
};

export const INITIAL_PAD_PAID: Record<PadId, number> = {
  table3: 0,
  table4: 0,
  table5: 0,
  table6: 0,
  oven2: 0,
  expansion1: 0,
  oven3: 0,
  table7: 0,
  table8: 0,
  table9: 0,
  table10: 0,
  table11: 0,
  expansion2: 0,
  table12: 0,
  table13: 0,
  table14: 0,
  table15: 0,
  table16: 0,
  delivery: 0,
};

export function createInitialBranchSnapshot(completed = false): BranchSaveSnapshot {
  const unlockedPads: Record<PadId, boolean> = { ...INITIAL_UNLOCKED_PADS };
  const padPaid: Record<PadId, number> = { ...INITIAL_PAD_PAID };
  const staffCounts: StaffCounts = { ...INITIAL_STAFF_COUNTS };
  if (completed) {
    PAD_DEFINITIONS.forEach((def) => {
      unlockedPads[def.id] = true;
      padPaid[def.id] = def.cost;
    });
    STAFF_ROLES.forEach((r) => {
      staffCounts[r] = 1;
    });
  }
  return {
    money: 40,
    branchEarned: 0,
    rating: 4.5,
    unlockedPads,
    padPaid,
    staffCounts,
    completed,
  };
}

export function createInitialBranchesArray(): BranchSaveSnapshot[] {
  return Array.from({ length: TOTAL_BRANCHES }, () => createInitialBranchSnapshot(false));
}

export const INITIAL_SAVE_STATE: GameSaveState = {
  money: 40,
  totalEarned: 0,
  branchEarned: 0,
  pizzasSold: 0,
  vipsServed: 0,
  rating: 4.5,
  prestigeCount: 0,
  prestigeMultiplier: 1,
  currentBranch: 0,
  maxUnlockedBranch: 0,
  branches: createInitialBranchesArray(),
  gameCompletedShown: false,
  dayCount: 1,
  dayTime: 0.14,
  unlockedPads: { ...INITIAL_UNLOCKED_PADS },
  padPaid: { ...INITIAL_PAD_PAID },
  staffCounts: { ...INITIAL_STAFF_COUNTS },
  staffNextCosts: buildStaffCostsMap(INITIAL_STAFF_COUNTS),
  language: 'es',
  muted: false,
  boostUntil: 0,
  lastSavedAt: Date.now(),
};
