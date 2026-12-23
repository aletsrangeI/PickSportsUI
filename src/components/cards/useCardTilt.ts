import { useEffect, type RefObject } from 'react';

/** Fracción de la distancia que el resorte recorre por cuadro (de v1.js). */
const SPRING = 0.12;
/** Distancia por debajo de la cual el resorte se considera quieto. */
const SETTLE = 0.01;

interface TiltPose {
  /** Puntero en porcentaje dentro de la caja de la carta. */
  px: number;
  py: number;
  /** Opacidad del brillo (0 en reposo, 1 con puntero). */
  o: number;
  /** Ángulos de giro en grados. */
  rx: number;
  ry: number;
  /** Posición del fondo del foil en porcentaje. */
  bx: number;
  by: number;
}

const REST: TiltPose = { px: 50, py: 50, o: 0, rx: 0, ry: 0, bx: 50, by: 50 };

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value));
}

/** Pose que corresponde a un punto de la caja (mapeo de v1.js). */
function poseAt(x: number, y: number): TiltPose {
  return {
    px: x,
    py: y,
    o: 1,
    rx: -(x - 50) / 3.5,
    ry: (y - 50) / 3.5,
    bx: 37 + x * 0.26,
    by: 33 + y * 0.34,
  };
}

/** Escribe las variables que leen holo.css y los brillos. */
function paint(element: HTMLElement, pose: TiltPose): void {
  const style = element.style;
  const fromCenter = Math.min(1, Math.hypot(pose.px - 50, pose.py - 50) / 50);
  style.setProperty('--pointer-x', `${pose.px}%`);
  style.setProperty('--pointer-y', `${pose.py}%`);
  style.setProperty('--pointer-from-center', String(fromCenter));
  style.setProperty('--pointer-from-top', String(pose.py / 100));
  style.setProperty('--pointer-from-left', String(pose.px / 100));
  style.setProperty('--card-opacity', String(pose.o));
  style.setProperty('--rotate-x', `${pose.rx}deg`);
  style.setProperty('--rotate-y', `${pose.ry}deg`);
  style.setProperty('--background-x', `${pose.bx}%`);
  style.setProperty('--background-y', `${pose.by}%`);
}

/**
 * Inclinación y brillo de la carta siguiendo el puntero o el toque. Mide sobre
 * la caja que no gira (el elemento raíz). Con prefers-reduced-motion no hay
 * giro ni resortes: solo cambia la posición del brillo.
 */
export function useCardTilt(targetRef: RefObject<HTMLElement | null>, enabled: boolean): void {
  useEffect(() => {
    const element = targetRef.current;
    if (!enabled || !element) return;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let current: TiltPose = { ...REST };
    let target: TiltPose = { ...REST };
    let frame = 0;

    const step = () => {
      let moving = false;
      const keys = Object.keys(current) as Array<keyof TiltPose>;
      for (const key of keys) {
        const delta = target[key] - current[key];
        current[key] += delta * SPRING;
        if (Math.abs(delta) > SETTLE) moving = true;
      }
      paint(element, current);
      frame = moving ? requestAnimationFrame(step) : 0;
    };

    const go = (pose: TiltPose) => {
      if (reduceMotion) {
        current = { ...pose, rx: 0, ry: 0, bx: 50, by: 50 };
        paint(element, current);
        return;
      }
      target = pose;
      if (!frame) frame = requestAnimationFrame(step);
    };

    const poseFromEvent = (event: PointerEvent): TiltPose => {
      const box = element.getBoundingClientRect();
      const x = clampPercent(((event.clientX - box.left) / box.width) * 100);
      const y = clampPercent(((event.clientY - box.top) / box.height) * 100);
      return poseAt(x, y);
    };

    const onDown = (event: PointerEvent) => {
      element.setPointerCapture(event.pointerId);
      element.classList.add('interacting');
      go(poseFromEvent(event));
    };
    const onMove = (event: PointerEvent) => {
      element.classList.add('interacting');
      go(poseFromEvent(event));
    };
    const rest = () => {
      element.classList.remove('interacting');
      go({ ...REST });
    };
    const onUp = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') rest();
    };

    element.addEventListener('pointerdown', onDown);
    element.addEventListener('pointermove', onMove);
    element.addEventListener('pointerleave', rest);
    element.addEventListener('pointercancel', rest);
    element.addEventListener('pointerup', onUp);

    return () => {
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerleave', rest);
      element.removeEventListener('pointercancel', rest);
      element.removeEventListener('pointerup', onUp);
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      element.classList.remove('interacting');
    };
  }, [targetRef, enabled]);
}
