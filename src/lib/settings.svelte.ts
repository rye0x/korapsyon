import { browser } from '$app/environment';

interface Settings {
	sound: boolean;
	volume: number;
	reduceMotion: boolean;
}

const STORAGE_KEY = 'korapsyon_settings';
const DEFAULTS: Settings = { sound: true, volume: 0.8, reduceMotion: false };

function load(): Settings {
	if (!browser) return { ...DEFAULTS };
	try {
		return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') };
	} catch {
		return { ...DEFAULTS };
	}
}

const state = $state<Settings>(load());

/** Saves the settings and applies the motion choice to the page. */
function apply(): void {
	if (!browser) return;
	document.documentElement.dataset.motion = state.reduceMotion ? 'reduce' : 'system';
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
	} catch {
		// Storage is full or blocked: the choice still holds until the page closes.
	}
}

export const settings = {
	get sound() {
		return state.sound;
	},
	set sound(value: boolean) {
		state.sound = value;
		apply();
	},
	get volume() {
		return state.volume;
	},
	set volume(value: number) {
		state.volume = Math.min(1, Math.max(0, value));
		apply();
	},
	get reduceMotion() {
		return state.reduceMotion;
	},
	set reduceMotion(value: boolean) {
		state.reduceMotion = value;
		apply();
	},
	apply
};
