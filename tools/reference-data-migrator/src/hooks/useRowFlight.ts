import { useCallback, useLayoutEffect, useRef } from 'react';
import { motionTokens, tokens } from '@fluentui/react-components';

/** The most rows that fly at once; the rest of a large move just appear or vanish. */
const MAX_FLIGHTS = 12;
/** Milliseconds between one row taking off and the next. */
const FLIGHT_STAGGER_MS = 40;
const FLIGHT_DURATION_MS = motionTokens.durationUltraSlow;

/** Which way rows move: from the left list to the right one (added) or back (removed). */
export type FlightDirection = 'toRight' | 'toLeft';

/** A row captured when its flight was launched: where it was and a copy of it. */
interface Departure {
    direction: FlightDirection;
    rect: DOMRect;
    ghost: HTMLElement;
}

/** The names in each list; a launched row lands when its name appears in the list it moves to. */
export interface FlightLists {
    left: readonly string[];
    right: readonly string[];
}

/** What {@link useRowFlight} returns. */
export interface RowFlight {
    /** A ref callback for a row of the left list, keyed by the item's name. */
    leftRef: (name: string) => (element: HTMLElement | null) => void;
    /** A ref callback for a row of the right list, keyed by the item's name. */
    rightRef: (name: string) => (element: HTMLElement | null) => void;
    /** Captures the rows about to move; call it before changing the lists. */
    launch: (names: readonly string[], direction: FlightDirection) => void;
}

function prefersReducedMotion(): boolean {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Puts a row's copy over the row's old place, inside the Fluent provider so it keeps the theme's colors. */
function placeGhost(ghost: HTMLElement, from: DOMRect, near: HTMLElement): void {
    Object.assign(ghost.style, {
        position: 'fixed',
        left: `${from.left}px`,
        top: `${from.top}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
        margin: '0',
        boxSizing: 'border-box',
        zIndex: '1000',
        pointerEvents: 'none',
        backgroundColor: tokens.colorNeutralBackground1,
        borderRadius: tokens.borderRadiusMedium,
        boxShadow: tokens.shadow16,
    });
    (near.closest<HTMLElement>('.fui-FluentProvider') ?? document.body).appendChild(ghost);
}

function removeWhenDone(animation: Animation, ghost: HTMLElement): void {
    animation.onfinish = () => ghost.remove();
    animation.oncancel = () => ghost.remove();
}

/**
 * Animates rows moving between two lists, such as tables added to and removed from the schema.
 * {@link RowFlight.launch} copies the rows before they leave their list. When an item shows up in the other list, its
 * copy glides from the old row to the new one while the new row fades in. When it doesn't show up (the other list is
 * filtered), the copy fades and slides away where it was. Only the first rows of a large move animate, and nothing
 * animates when the system asks for reduced motion.
 *
 * @param lists - The names currently in each list.
 * @returns Ref callbacks for both lists and the launch function.
 */
export function useRowFlight(lists: FlightLists): RowFlight {
    const left = useRef(new Map<string, HTMLElement>());
    const right = useRef(new Map<string, HTMLElement>());
    const pending = useRef(new Map<string, Departure>());
    const refCallbacks = useRef(new Map<string, (element: HTMLElement | null) => void>());

    const refFor = useCallback((map: Map<string, HTMLElement>, side: string, name: string) => {
        const key = `${side}:${name}`;
        let callback = refCallbacks.current.get(key);
        if (!callback) {
            callback = (element: HTMLElement | null) => {
                if (element) map.set(name, element);
                else map.delete(name);
            };
            refCallbacks.current.set(key, callback);
        }
        return callback;
    }, []);

    const leftRef = useCallback((name: string) => refFor(left.current, 'left', name), [refFor]);
    const rightRef = useCallback((name: string) => refFor(right.current, 'right', name), [refFor]);

    const launch = useCallback((names: readonly string[], direction: FlightDirection) => {
        pending.current.clear();
        if (prefersReducedMotion()) return;
        const sources = direction === 'toRight' ? left.current : right.current;
        for (const name of names.slice(0, MAX_FLIGHTS)) {
            const source = sources.get(name);
            if (!source) continue;
            const rect = source.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) continue;
            pending.current.set(name, { direction, rect, ghost: source.cloneNode(true) as HTMLElement });
        }
    }, []);

    // Play the launched moves once the lists changed, before the browser paints the new rows.
    useLayoutEffect(() => {
        if (pending.current.size === 0) return;
        let index = 0;
        let scrolled = false;
        for (const [name, departure] of [...pending.current]) {
            const toList = departure.direction === 'toRight' ? lists.right : lists.left;
            const fromList = departure.direction === 'toRight' ? lists.left : lists.right;
            const target = (departure.direction === 'toRight' ? right.current : left.current).get(name);
            const arrived = toList.includes(name) && target !== undefined;
            // Still in its own list and not in the other: the move hasn't happened (yet).
            if (!arrived && fromList.includes(name)) continue;
            pending.current.delete(name);

            const { rect: from, ghost } = departure;
            const delay = index++ * FLIGHT_STAGGER_MS;

            if (!arrived) {
                // Nowhere to land: fade and slide away where the row was.
                const anchor = left.current.values().next().value ?? right.current.values().next().value ?? document.body;
                placeGhost(ghost, from, anchor);
                const shift = departure.direction === 'toRight' ? 40 : -40;
                removeWhenDone(
                    ghost.animate(
                        [
                            { transform: 'translateX(0) scale(1)', opacity: 1 },
                            { transform: `translateX(${shift}px) scale(0.96)`, opacity: 0 },
                        ],
                        { duration: motionTokens.durationSlow, delay, easing: motionTokens.curveAccelerateMid, fill: 'both' },
                    ),
                    ghost,
                );
                continue;
            }

            if (!scrolled) {
                target.scrollIntoView({ block: 'nearest' });
                scrolled = true;
            }
            const to = target.getBoundingClientRect();
            placeGhost(ghost, from, target);
            const dx = to.left - from.left;
            const dy = to.top - from.top;
            removeWhenDone(
                ghost.animate(
                    [
                        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                        { transform: `translate(${dx / 2}px, ${dy / 2}px) scale(1.03)`, opacity: 1, offset: 0.5 },
                        { transform: `translate(${dx}px, ${dy}px) scale(1)`, opacity: 0.4, width: `${to.width}px` },
                    ],
                    { duration: FLIGHT_DURATION_MS, delay, easing: motionTokens.curveEasyEaseMax, fill: 'both' },
                ),
                ghost,
            );
            // The new row stays hidden until the copy is almost there, then fades in under it.
            target.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], {
                duration: FLIGHT_DURATION_MS + motionTokens.durationNormal,
                delay,
                easing: motionTokens.curveLinear,
                fill: 'backwards',
            });
        }
    }, [lists.left, lists.right]);

    return { leftRef, rightRef, launch };
}
