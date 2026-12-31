import { settings } from './settings.svelte';

/*
 * Every UI sound is synthesised with Web Audio: short wooden knocks and a gavel,
 * so the menus sound like a desk in a government office rather than a phone.
 * Each play is detuned a little so repeated presses never sound mechanical.
 */

const INTERACTIVE_SELECTOR = 'button, a[href], [role="button"]';
const OPT_OUT_ATTR = 'data-no-ui-sound';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let room: ConvolverNode | null = null;
let noise: AudioBuffer | null = null;
let lastHover = 0;

function audio(): AudioContext | null {
	if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
	// Browsers refuse to start audio before the first tap or key press, and warn if asked.
	if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
	if (!ctx) {
		ctx = new AudioContext();
		master = ctx.createGain();
		master.connect(ctx.destination);

		// A short, dark room tail: a wooden office, not a cathedral.
		room = ctx.createConvolver();
		room.buffer = impulse(ctx, 0.9, 3.2);
		const wet = ctx.createGain();
		wet.gain.value = 0.22;
		const tone = ctx.createBiquadFilter();
		tone.type = 'lowpass';
		tone.frequency.value = 2400;
		room.connect(tone).connect(wet).connect(master);

		noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
		const data = noise.getChannelData(0);
		for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
	}
	if (ctx.state === 'suspended') void ctx.resume();
	return ctx;
}

function impulse(ac: AudioContext, seconds: number, decay: number): AudioBuffer {
	const length = Math.floor(ac.sampleRate * seconds);
	const buffer = ac.createBuffer(2, length, ac.sampleRate);
	for (let c = 0; c < 2; c++) {
		const ch = buffer.getChannelData(c);
		for (let i = 0; i < length; i++) {
			ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
		}
	}
	return buffer;
}

const jitter = (amount: number) => 1 + (Math.random() * 2 - 1) * amount;

interface Knock {
	/** Body pitch at the strike and where it falls to, in Hz. */
	from: number;
	to: number;
	/** How long the body rings, in seconds. */
	body: number;
	/** Pitch of the hollow wood resonance. */
	wood: number;
	/** Brightness of the contact click. */
	click: number;
	gain: number;
	/** Share sent to the room tail. */
	space: number;
}

/** One strike of wood on wood: a falling low body, a hollow mid and a tiny click. */
function knock(k: Knock, at = 0) {
	const ac = audio();
	if (!ac || !master || !room || !noise || !settings.sound || settings.volume <= 0) return;
	const t = ac.currentTime + 0.005 + at;
	const pitch = jitter(0.04);

	const out = ac.createGain();
	out.gain.value = k.gain * settings.volume;
	out.connect(master);
	const send = ac.createGain();
	send.gain.value = k.space;
	out.connect(send).connect(room);

	// Low body: the "thock".
	const body = ac.createOscillator();
	body.type = 'sine';
	body.frequency.setValueAtTime(k.from * pitch, t);
	body.frequency.exponentialRampToValueAtTime(k.to * pitch, t + k.body * 0.6);
	const bodyGain = ac.createGain();
	bodyGain.gain.setValueAtTime(0.0001, t);
	bodyGain.gain.exponentialRampToValueAtTime(1, t + 0.003);
	bodyGain.gain.exponentialRampToValueAtTime(0.0001, t + k.body);
	body.connect(bodyGain).connect(out);
	body.start(t);
	body.stop(t + k.body + 0.02);

	// Hollow wood resonance: a band of noise that rings briefly.
	const wood = ac.createBufferSource();
	wood.buffer = noise;
	const woodBand = ac.createBiquadFilter();
	woodBand.type = 'bandpass';
	woodBand.frequency.value = k.wood * pitch;
	woodBand.Q.value = 9;
	const woodGain = ac.createGain();
	woodGain.gain.setValueAtTime(2.4, t);
	woodGain.gain.exponentialRampToValueAtTime(0.0001, t + k.body * 0.45);
	wood.connect(woodBand).connect(woodGain).connect(out);
	wood.start(t);
	wood.stop(t + k.body * 0.5);

	// Contact click, kept short and dark so it never sounds like plastic.
	const click = ac.createBufferSource();
	click.buffer = noise;
	const clickBand = ac.createBiquadFilter();
	clickBand.type = 'bandpass';
	clickBand.frequency.value = k.click * pitch;
	clickBand.Q.value = 1.4;
	const clickGain = ac.createGain();
	clickGain.gain.setValueAtTime(0.5, t);
	clickGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
	click.connect(clickBand).connect(clickGain).connect(out);
	click.start(t);
	click.stop(t + 0.02);
}

/** Creates the audio context early. Call it from a user gesture to unlock sound. */
export function preloadAudio() {
	audio();
}

/** Moving focus: a soft fingertip tap on a wooden desk. */
export function playHover() {
	const now = performance.now();
	if (now - lastHover < 45) return;
	lastHover = now;
	knock({ from: 520, to: 380, body: 0.05, wood: 1500, click: 3200, gain: 0.16, space: 0.1 });
}

/** Choosing something: a deep, satisfying thock. */
export function playSelect() {
	knock({ from: 190, to: 95, body: 0.16, wood: 820, click: 2100, gain: 0.55, space: 0.35 });
}

/** Going back: the same wood, lower and shorter. */
export function playBack() {
	knock({ from: 140, to: 80, body: 0.12, wood: 560, click: 1500, gain: 0.45, space: 0.3 });
}

/** Starting the game or a room: a gavel, struck twice. */
export function playGavel() {
	const strike = { from: 150, to: 70, body: 0.24, wood: 640, click: 1800, gain: 0.8, space: 0.6 };
	knock(strike);
	knock({ ...strike, gain: 0.6 }, 0.16);
}

/** A stretch of filtered noise that sweeps between two pitches: foil, paper, cloth. */
function rustle(from: number, to: number, seconds: number, gain: number, grain = 0) {
	const ac = audio();
	if (!ac || !master || !room || !noise || !settings.sound || settings.volume <= 0) return;
	const t = ac.currentTime + 0.005;
	const source = ac.createBufferSource();
	source.buffer = noise;
	source.loop = true;
	const band = ac.createBiquadFilter();
	band.type = 'bandpass';
	band.Q.value = 0.9;
	band.frequency.setValueAtTime(from * jitter(0.06), t);
	band.frequency.exponentialRampToValueAtTime(to, t + seconds);
	const level = ac.createGain();
	const peak = gain * settings.volume;
	level.gain.setValueAtTime(0.0001, t);
	level.gain.exponentialRampToValueAtTime(peak, t + 0.02);
	// Foil gives way in little snaps, not one smooth hiss.
	for (let i = 1; i <= grain; i++) {
		const at = t + 0.02 + (seconds * 0.8 * i) / grain;
		level.gain.linearRampToValueAtTime(peak * (0.25 + Math.random() * 0.9), at);
	}
	level.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
	source.connect(band).connect(level).connect(master);
	level.connect(room);
	source.start(t);
	source.stop(t + seconds + 0.02);
}

/** Tearing a foil pack open. */
export function playTear() {
	rustle(2200, 5200, 0.42, 0.5, 22);
	knock({ from: 170, to: 80, body: 0.18, wood: 700, click: 1900, gain: 0.35, space: 0.4 }, 0.36);
}

/** A card sliding or turning over. */
export function playCard() {
	rustle(900, 2600, 0.11, 0.28);
}

function findInteractive(target: EventTarget | null): HTMLElement | null {
	if (!(target instanceof Element)) return null;
	const el = target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
	if (!el) return null;
	if (el.closest(`[${OPT_OUT_ATTR}]`)) return null;
	if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return null;
	return el;
}

/** Plays the hover tap and select thock for every control inside `container`. */
export function attachScopedUiSounds(container: HTMLElement): () => void {
	function onPointerOver(e: PointerEvent) {
		if (e.pointerType !== 'mouse') return;
		const el = findInteractive(e.target);
		if (!el) return;
		const related = e.relatedTarget as Node | null;
		if (related && el.contains(related)) return;
		playHover();
	}

	function onClick(e: MouseEvent) {
		if (findInteractive(e.target)) playSelect();
	}

	container.addEventListener('pointerover', onPointerOver);
	container.addEventListener('click', onClick, true);

	return () => {
		container.removeEventListener('pointerover', onPointerOver);
		container.removeEventListener('click', onClick, true);
	};
}
