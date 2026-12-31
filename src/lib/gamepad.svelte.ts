import { browser } from '$app/environment';

export type PadButton = 'up' | 'down' | 'left' | 'right' | 'a' | 'b';

/** Standard gamepad layout: D-pad 12 to 15, bottom face button 0, right face button 1. */
const BUTTONS: Array<[number, PadButton]> = [
	[12, 'up'],
	[13, 'down'],
	[14, 'left'],
	[15, 'right'],
	[0, 'a'],
	[1, 'b']
];
const STICK_THRESHOLD = 0.6;

let connected = $state(false);
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
const listeners = new Set<(button: PadButton) => void>();
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
const held = new Set<string>();
let frame = 0;

function pressedButtons(pad: Gamepad): Set<PadButton> {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- bookkeeping, never rendered
	const pressed = new Set<PadButton>();
	for (const [index, button] of BUTTONS) if (pad.buttons[index]?.pressed) pressed.add(button);
	const [x = 0, y = 0] = pad.axes;
	if (y < -STICK_THRESHOLD) pressed.add('up');
	if (y > STICK_THRESHOLD) pressed.add('down');
	if (x < -STICK_THRESHOLD) pressed.add('left');
	if (x > STICK_THRESHOLD) pressed.add('right');
	return pressed;
}

/** Reports each press once, when the button goes down. */
function poll(): void {
	const pads = navigator.getGamepads().filter((pad) => pad !== null);
	for (const pad of pads) {
		const pressed = pressedButtons(pad);
		for (const [, button] of BUTTONS) {
			const id = `${pad.index}:${button}`;
			if (!pressed.has(button)) held.delete(id);
			else if (!held.has(id)) {
				held.add(id);
				listeners.forEach((listener) => listener(button));
			}
		}
	}
	connected = pads.length > 0;
	frame = connected ? requestAnimationFrame(poll) : 0;
}

if (browser) {
	const start = () => {
		if (!frame) frame = requestAnimationFrame(poll);
	};
	addEventListener('gamepadconnected', start);
	// A controller may have been connected before this page loaded the module.
	if (navigator.getGamepads?.().some((pad) => pad !== null)) start();
}

export const gamepad = {
	get connected() {
		return connected;
	},
	/** Returns a function that stops listening. */
	on(listener: (button: PadButton) => void): () => void {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	}
};
