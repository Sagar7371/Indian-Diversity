import { useEffect, useRef } from 'react';

export const TYPING_IDLE_MS = 700;

// The scheduler is injectable so exact debounce timing and cleanup can be
// verified without sleeping in tests.
export function createTypingGradientController(getElement, scheduler = globalThis) {
  let idleTimer = null;

  const pause = () => {
    if (idleTimer !== null) scheduler.clearTimeout(idleTimer);
    idleTimer = null;
    getElement()?.removeAttribute('data-gradient-running');
  };

  const activity = () => {
    if (idleTimer !== null) scheduler.clearTimeout(idleTimer);
    getElement()?.setAttribute('data-gradient-running', 'true');
    idleTimer = scheduler.setTimeout(pause, TYPING_IDLE_MS);
  };

  return { activity, pause };
}

/**
 * Keep the CSS animation mounted and change only its play state. A ref and
 * timeout avoid rerendering the page when the typing indicator starts/stops.
 */
export function useTypingGradient() {
  const ref = useRef(null);
  const controller = useRef(null);

  if (!controller.current) {
    controller.current = createTypingGradientController(() => ref.current);
  }

  const { activity, pause } = controller.current;
  useEffect(() => pause, [pause]);

  return { ref, activity, pause };
}
