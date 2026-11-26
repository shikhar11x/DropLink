import { useRef } from 'react';

// Pointer-driven 3D tilt. Children can use translateZ(...) to pop out of the surface.
export default function Tilt({ children, max = 8, className = '' }) {
  const ref = useRef(null);
  const move = (e) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    el.classList.remove('idle');
    el.style.setProperty('--ry', `${px * max * 2}deg`);
    el.style.setProperty('--rx', `${-py * max * 2}deg`);
  };
  const leave = () => {
    const el = ref.current;
    if (!el) return;
    el.classList.add('idle');
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
  };
  return <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`tilt idle ${className}`}>{children}</div>;
}