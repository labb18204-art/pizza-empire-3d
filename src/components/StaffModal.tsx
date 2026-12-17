import { Crown, Users, X } from 'lucide-react';
import { TRANSLATIONS } from '../i18n/translations';
import {
  LanguageCode,
  STAFF_ROLES,
  StaffCounts,
  StaffRole,
  getStaffHireCost,
} from '../types/game';
import { formatMoney } from '../utils/format';

interface StaffModalProps {
  language: LanguageCode;
  money: number;
  staffCounts: StaffCounts;
  totalStaffCount: number;
  vipsServed: number;
  onHire: (role: StaffRole) => void;
  onClose: () => void;
}

const ROLE_STYLES: Record<
  StaffRole,
  { badgeBg: string; badgeBorder: string; dotColor: string; hatLabel: string }
> = {
  chef: {
    badgeBg: 'bg-white text-slate-900',
    badgeBorder: 'border-slate-300',
    dotColor: '#ffffff',
    hatLabel: '👨‍🍳',
  },
  waiter: {
    badgeBg: 'bg-red-600 text-white',
    badgeBorder: 'border-neutral-900',
    dotColor: '#dc2626',
    hatLabel: '🍕',
  },
  dishCleaner: {
    badgeBg: 'bg-blue-600 text-white',
    badgeBorder: 'border-blue-300',
    dotColor: '#2563eb',
    hatLabel: '🍽️',
  },
  janitor: {
    badgeBg: 'bg-emerald-600 text-white',
    badgeBorder: 'border-emerald-300',
    dotColor: '#16a34a',
    hatLabel: '🧹',
  },
  guard: {
    badgeBg: 'bg-blue-950 text-amber-300',
    badgeBorder: 'border-amber-400/70',
    dotColor: '#1e3a8a',
    hatLabel: '🛡️',
  },
  collector: {
    badgeBg: 'bg-amber-400 text-slate-950',
    badgeBorder: 'border-amber-200',
    dotColor: '#eab308',
    hatLabel: '💵',
  },
};

export function StaffModal({
  language,
  money,
  staffCounts,
  totalStaffCount,
  vipsServed,
  onHire,
  onClose,
}: StaffModalProps) {
  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-3 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[86vh] flex flex-col rounded-3xl bg-[#241814] border border-amber-300/30 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-amber-300/15">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-300 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
                {t.staffModalTitle}
              </h2>
              <div className="flex items-center gap-2 text-xs text-amber-200/80 font-mono-num mt-0.5">
                <span>
                  {t.activeStaffLabel}: <strong className="text-amber-300">{totalStaffCount}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Crown className="w-3.5 h-3.5 text-amber-400" />
                  {t.vipsServedLabel}: <strong className="text-amber-300">{vipsServed}</strong>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="font-mono-num text-sm sm:text-base font-bold text-emerald-300">
              {formatMoney(money)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 text-amber-100 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 5 Staff Roles List */}
        <div className="p-4 space-y-2.5 overflow-y-auto">
          {STAFF_ROLES.map((role) => {
            const count = staffCounts[role] || 0;
            const cost = getStaffHireCost(role, count);
            const canAfford = money >= cost;
            const info = t.staffRoles[role];
            const style = ROLE_STYLES[role];

            return (
              <div
                key={role}
                className="flex items-center justify-between gap-3 rounded-2xl bg-black/30 border border-amber-300/15 p-3 sm:px-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl border-2 flex items-center justify-center text-lg shrink-0 shadow-sm ${style.badgeBg} ${style.badgeBorder}`}
                    aria-hidden="true"
                  >
                    {style.hatLabel}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-display font-bold text-sm sm:text-base text-white">
                        {info.name} #{count + 1}
                      </span>
                      <span className="font-mono-num text-xs font-semibold text-amber-300">
                        ({t.activeStaffLabel}: {count})
                      </span>
                    </div>
                    <p className="text-xs text-amber-100/75 leading-snug mt-0.5 line-clamp-2">
                      {info.desc}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onHire(role)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm shrink-0 flex flex-col items-center justify-center transition-colors ${
                    canAfford
                      ? 'bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 cursor-pointer shadow-md'
                      : 'bg-white/10 text-amber-100/45 cursor-not-allowed'
                  }`}
                >
                  <span>{t.hireBtn}</span>
                  <span className="font-mono-num text-xs font-extrabold">{formatMoney(cost)}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
