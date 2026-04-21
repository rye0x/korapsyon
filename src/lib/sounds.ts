const HOVER_SRC = '/sounds/click.mp3';
const SELECT_SRC = '/sounds/confirm.mp3';
const HOVER_VOLUME = 0.5;
const SELECT_VOLUME = 0.8;

const INTERACTIVE_SELECTOR = 'button, a[href], [role="button"]';
const OPT_OUT_ATTR = 'data-no-ui-sound';

let hoverAudio: HTMLAudioElement | null = null;
let selectAudio: HTMLAudioElement | null = null;

export function preloadAudio() {
	if (typeof window === 'undefined') return;
	if (!hoverAudio) {
		hoverAudio = new Audio(HOVER_SRC);
		hoverAudio.preload = 'auto';
	}
	if (!selectAudio) {
		selectAudio = new Audio(SELECT_SRC);
		selectAudio.preload = 'auto';
	}
}

function play(base: HTMLAudioElement | null, volume: number) {
	if (!base) return;
	const instance = base.cloneNode(true) as HTMLAudioElement;
	instance.volume = volume;
	const playback = instance.play();
	if (playback && typeof playback.catch === 'function') {
		playback.catch(() => {});
	}
}

export function playHover() {
	preloadAudio();
	play(hoverAudio, HOVER_VOLUME);
}

export function playSelect() {
	preloadAudio();
	play(selectAudio, SELECT_VOLUME);
}

function findInteractive(target: EventTarget | null): HTMLElement | null {
	if (!(target instanceof Element)) return null;
	const el = target.closest<HTMLElement>(INTERACTIVE_SELECTOR);
	if (!el) return null;
	if (el.closest(`[${OPT_OUT_ATTR}]`)) return null;
	if (el.hasAttribute('disabled') || el.getAttribute('aria-disabled') === 'true') return null;
	return el;
}

export function attachScopedUiSounds(container: HTMLElement): () => void {
	preloadAudio();

	function onPointerOver(e: PointerEvent) {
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
