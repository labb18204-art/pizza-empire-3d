import { useRef, useState } from 'react';

interface VirtualJoystickProps {
  onChange: (x: number, y: number) => void;
}

export function VirtualJoystick({ onChange }: VirtualJoystickProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  const maxRadius = 38;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    onChange(dx / maxRadius, dy / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={(e) => {
        e.stopPropagation();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        pointerIdRef.current = e.pointerId;
        setActive(true);
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        updateFromClient(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        if (pointerIdRef.current === e.pointerId) {
          resetStick();
        }
      }}
      onPointerCancel={() => resetStick()}
      style={{ touchAction: 'none' }}
      className={`relative w-28 h-28 rounded-full border-2 flex items-center justify-center select-none transition-colors cursor-grab active:cursor-grabbing ${
        active
          ? 'bg-[#241814]/80 border-amber-400/75 shadow-xl'
          : 'bg-[#241814]/55 border-amber-200/35 shadow-lg'
      }`}
    >
      {/* Directional crosshairs */}
      <div className="w-14 h-14 rounded-full border border-white/10 pointer-events-none" />
      {/* Movable thumb knob */}
      <div
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
        className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-amber-300 to-orange-500 border-2 border-white/80 shadow-md pointer-events-none"
      />
    </div>
  );
}
