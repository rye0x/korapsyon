/** The table the cards are shown on: a sealed pack that tears open, then a row to browse. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { CardLayers } from '$lib/tcg';
import { CARD_WIDTH, createCard, loadTexture, type CardModel } from './card-model';
import { createPack, PACK_WIDTH, type PackModel } from './pack-model';

export interface CardStageOptions {
	/** No idle motion and no opening sequence: for reduced motion. */
	still: boolean;
	lowPower: boolean;
	onTear(): void;
	/** The cards are out of the pack. */
	onOpened(): void;
	onFocus(index: number): void;
	onFlip(): void;
}

export interface CardStage {
	/** Puts a pack on the table. A pack that was opened before goes straight to its cards. */
	show(pack: { art: string; back: string; cards: CardLayers[] }, opened: boolean): Promise<void>;
	open(): void;
	focus(index: number): void;
	flip(): void;
	dispose(): void;
}

type Phase = 'empty' | 'sealed' | 'tearing' | 'opening' | 'browse';

interface Slot {
	layers: CardLayers;
	/** Only the cards near the focused one are built. The rest are places in the row. */
	model: CardModel | null;
	loading: boolean;
	rulesAsked: boolean;
	position: THREE.Vector3;
	turn: number;
	/** Relief is pressed flat while the card is still inside the pack. */
	depth: number;
}

const FOV = 30;
/** Seconds after the tear when each part of the opening starts. */
const PACK_DROPS = 0.12;
const CARDS_SPREAD = 0.7;
const OPENING_ENDS = 1.5;
const TAP_SLOP = 6;
/** The height and width the camera must take in: the whole pack, then closer for one card. */
const PACK_VIEW = { height: 10.4, width: 6.7 };
const CARD_VIEW = { height: 8.3, width: 6.4 };
const READ_VIEW = { height: 7.5, width: 5.35 };

export function createCardStage(canvas: HTMLCanvasElement, options: CardStageOptions): CardStage {
	const { still, lowPower } = options;
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
	renderer.setPixelRatio(Math.min(devicePixelRatio, lowPower ? 1.5 : 2));
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;

	const scene = new THREE.Scene();
	const pmrem = new THREE.PMREMGenerator(renderer);
	const room = new RoomEnvironment();
	const environment = pmrem.fromScene(room, 0.04);
	scene.environment = environment.texture;
	scene.environmentIntensity = 0.55;
	const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80);

	// A warm key from the upper left, a red rim and a cold fill: the storm outside, a lamp within.
	const key = new THREE.DirectionalLight(0xfff0dc, 2.4);
	key.position.set(-5, 7, 9);
	const rim = new THREE.DirectionalLight(0xff4a44, 1.3);
	rim.position.set(8, 2, -3);
	const fill = new THREE.DirectionalLight(0x9fc0e8, 0.7);
	fill.position.set(6, -4, 8);
	scene.add(key, rim, fill);

	const glow = new THREE.Sprite(
		new THREE.SpriteMaterial({
			map: glowTexture(),
			blending: THREE.AdditiveBlending,
			transparent: true,
			depthWrite: false,
			opacity: 0
		})
	);
	scene.add(glow);

	let phase: Phase = 'empty';
	let pack: PackModel | null = null;
	let backTexture: THREE.Texture | null = null;
	let slots: Slot[] = [];
	const fields = new Map<string, Promise<THREE.Texture>>();
	/** How many cards to build on each side of the focused one. */
	let reach = 2;
	let focused = 0;
	let flipped = false;
	let peel = 0;
	let peelTarget = 0;
	let openedAt = 0;
	let spinFromDrag = 0;
	let now = 0;
	let closeness = 0;
	let reading = 0;
	let announced = false;
	let visible = true;
	/** Rises with each show(), so a slow load for an earlier pack is dropped. */
	let ticket = 0;
	let disposed = false;
	const pointer = new THREE.Vector2();
	const lean = new THREE.Vector2();

	function clear(): void {
		if (pack) {
			scene.remove(pack.group);
			pack.dispose();
			pack = null;
		}
		for (const slot of slots) {
			unload(slot);
		}
		slots = [];
		backTexture?.dispose();
		backTexture = null;
		phase = 'empty';
		(glow.material as THREE.SpriteMaterial).opacity = 0;
	}

	function unload(slot: Slot): void {
		if (!slot.model) return;
		scene.remove(slot.model.group);
		slot.model.dispose();
		slot.model = null;
		slot.rulesAsked = false;
	}

	/** Cards of one side or sector share a background. */
	function fieldTexture(url: string): Promise<THREE.Texture> {
		let field = fields.get(url);
		if (!field) {
			field = loadTexture(url);
			fields.set(url, field);
			// Forget a failed download, so the next visit tries again.
			field.catch(() => fields.delete(url));
		}
		return field;
	}

	async function load(slot: Slot, index: number, back: THREE.Texture): Promise<void> {
		const mine = ticket;
		slot.loading = true;
		try {
			const model = await createCard(slot.layers, await fieldTexture(slot.layers.field), back);
			if (mine !== ticket || Math.abs(around(index - focused)) > reach + 2) {
				model.dispose();
				return;
			}
			slot.model = model;
			model.group.visible = false;
			scene.add(model.group);
			// It was turned over while it was still loading.
			if (flipped && slots[focused] === slot) askRules(slot);
		} finally {
			slot.loading = false;
		}
		if (still && phase !== 'empty') draw(0);
	}

	/** Builds the cards that can be seen from here, and lets go of the ones far away. */
	async function tend(): Promise<void> {
		const back = backTexture;
		if (!back) return;
		await Promise.all(
			slots.map((slot, i) => {
				const steps = Math.abs(around(i - focused));
				if (steps > reach + 2) unload(slot);
				return steps <= reach && !slot.model && !slot.loading ? load(slot, i, back) : undefined;
			})
		);
	}

	async function show(
		next: { art: string; back: string; cards: CardLayers[] },
		opened: boolean
	): Promise<void> {
		const mine = ++ticket;
		clear();
		const [art, back] = await Promise.all([loadTexture(next.art), loadTexture(next.back)]);
		if (mine !== ticket) {
			art.dispose();
			back.dispose();
			return;
		}
		backTexture = back;
		focused = 0;
		flipped = false;
		peel = peelTarget = 0;
		closeness = opened ? 1 : 0;
		slots = next.cards.map((layers) => ({
			layers,
			model: null,
			loading: false,
			rulesAsked: false,
			position: new THREE.Vector3(0, -0.45, 0),
			turn: opened ? 0 : Math.PI,
			depth: 0.15
		}));
		await tend();
		if (mine !== ticket) {
			art.dispose();
			return;
		}
		if (opened) {
			art.dispose();
			phase = 'browse';
		} else {
			pack = createPack(art);
			scene.add(pack.group);
			phase = 'sealed';
		}
		// Upload every texture now, so the reveal does not stutter.
		await renderer.compileAsync(scene, camera);
		if (mine === ticket) draw(0);
	}

	function open(): void {
		if (phase !== 'sealed') return;
		phase = 'tearing';
		peelTarget = 1;
		options.onTear();
		if (still) draw(0);
	}

	function release(): void {
		phase = 'opening';
		openedAt = now;
		if (still) finishOpening();
	}

	function finishOpening(): void {
		phase = 'browse';
		if (pack) {
			scene.remove(pack.group);
			pack.dispose();
			pack = null;
		}
		(glow.material as THREE.SpriteMaterial).opacity = 0;
	}

	function focus(index: number): void {
		if (index < 0 || index >= slots.length) return;
		focused = index;
		flipped = false;
		// A card that fails to load leaves a gap in the row; the next move tries again.
		tend().catch(() => {});
		if (still) draw(0);
	}

	function flip(): void {
		// The page may turn a card as soon as it hears the pack is open, while the row still spreads.
		if (phase !== 'browse' && !announced) return;
		flipped = !flipped;
		// A card turned before it ever faced front still has its printed back.
		askRules(slots[focused]);
		if (still) draw(0);
	}

	function askRules(slot: Slot): void {
		if (slot.rulesAsked || !slot.model) return;
		slot.rulesAsked = true;
		slot.model
			.showRules()
			.then(() => {
				if (still && !disposed) draw(0);
			})
			.catch(() => (slot.rulesAsked = false));
	}

	/** Moves a value toward its target at the same speed on any frame rate. */
	function follow(value: number, target: number, speed: number, dt: number): number {
		return still ? target : target + (value - target) * Math.exp(-speed * dt);
	}

	/** The row is a loop: the shortest way round from the focused card. */
	function around(offset: number): number {
		const count = slots.length;
		return ((((offset + Math.floor(count / 2)) % count) + count) % count) - Math.floor(count / 2);
	}

	function placeCards(dt: number, spread: number): void {
		slots.forEach((slot, i) => {
			const offset = around(i - focused);
			const steps = Math.abs(offset);
			const out = spread - steps * 0.08 > 0;
			const target = new THREE.Vector3(0, -0.45, -0.09 * (steps * 2 + (offset < 0 ? 1 : 0)));
			let turn = Math.PI;
			if (out) {
				const front = offset === 0;
				target.set(
					front ? 0 : Math.sign(offset) * (4.5 + (steps - 1) * 2.6),
					0,
					front ? 0.6 : -1.6 - steps * 1.1
				);
				turn = front ? (flipped ? Math.PI : 0) + spinFromDrag : -Math.sign(offset) * 0.62;
			}
			if (!slot.model) {
				// Not built yet: wait in place, so the card appears where it belongs.
				slot.position.copy(target);
				slot.turn = turn;
				slot.depth = 0.15;
				return;
			}
			const speed = 9;
			slot.position.x = follow(slot.position.x, target.x, speed, dt);
			slot.position.y = follow(slot.position.y, target.y, speed, dt);
			slot.position.z = follow(slot.position.z, target.z, speed, dt);
			slot.turn = follow(slot.turn, turn, offset === 0 && drag ? 24 : speed, dt);
			slot.depth = follow(slot.depth, phase === 'opening' && spread < -0.15 ? 0.15 : 1, 10, dt);

			const { group } = slot.model;
			// Its reverse is out of sight now, so it can quietly become the rules.
			if (out && steps < 2 && Math.abs(slot.turn) < 1) askRules(slot);
			group.visible = steps <= reach;
			group.position.copy(slot.position);
			group.scale.set(1, 1, slot.depth);
			group.rotation.set(0, slot.turn, 0);
			if (out && offset === 0) {
				// The chosen card floats and leans toward the pointer.
				group.position.y += still ? 0 : Math.sin(now * 1.1) * 0.07;
				// It holds steadier while its rules are being read.
				const loose = 1 - reading * 0.75;
				group.rotation.x = loose * (-lean.y * 0.32 + (still ? 0 : Math.sin(now * 0.8) * 0.03));
				group.rotation.y += loose * (lean.x * 0.42 + (still ? 0 : Math.sin(now * 0.6) * 0.07));
			}
		});
	}

	function draw(dt: number): void {
		now += dt;
		const near = phase === 'browse' || (phase === 'opening' && now - openedAt > PACK_DROPS);
		closeness = follow(closeness, near ? 1 : 0, 4, dt);
		reading = follow(reading, flipped ? 1 : 0, 6, dt);
		camera.position.z = THREE.MathUtils.lerp(
			distanceFor(PACK_VIEW),
			THREE.MathUtils.lerp(distanceFor(CARD_VIEW), distanceFor(READ_VIEW), reading),
			closeness
		);
		lean.x = follow(lean.x, pointer.x, 7, dt);
		lean.y = follow(lean.y, pointer.y, 7, dt);
		if (!drag) spinFromDrag = follow(spinFromDrag, 0, 9, dt);

		if (pack && (phase === 'sealed' || phase === 'tearing')) {
			const before = peel;
			peel = follow(peel, peelTarget, phase === 'tearing' ? 9 : 18, dt);
			if (peel !== before) pack.peel(peel);
			pack.group.position.y = still ? 0 : Math.sin(now * 1.2) * 0.08;
			pack.group.rotation.set(
				-lean.y * 0.25,
				lean.x * 0.5 + (still ? 0 : Math.sin(now * 0.7) * 0.12),
				0
			);
			for (const slot of slots) if (slot.model) slot.model.group.visible = false;
			if (phase === 'tearing' && peel > 0.985) release();
		}

		const since = now - openedAt;
		if (phase === 'opening') {
			if (pack) {
				// The strip flies off; the wrapper slides down and leaves the cards standing.
				const fly = Math.min(since / 0.6, 1);
				pack.strip.position.set(fly * 5, fly * (3.4 - fly * 1.2), fly * 3);
				pack.strip.rotation.set(fly * 2.2, fly * 1.4, -fly * 2.6);
				const drop = THREE.MathUtils.clamp((since - PACK_DROPS) / 0.65, 0, 1);
				pack.group.position.y = -15 * drop * drop * (3 - 2 * drop);
				pack.group.rotation.set(0, 0, 0);
				pack.strip.position.y -= pack.group.position.y;
			}
			const flare = Math.sin(Math.min(since / 0.9, 1) * Math.PI);
			(glow.material as THREE.SpriteMaterial).opacity = flare * 0.75;
			glow.scale.setScalar(9 + since * 9);
			glow.position.set(0, 2.6 - since * 2, -1.2);
			if (!announced && since > CARDS_SPREAD) {
				announced = true;
				options.onOpened();
			}
			if (since > OPENING_ENDS) finishOpening();
		}
		if (phase === 'opening' || phase === 'browse') {
			placeCards(dt, phase === 'browse' ? Infinity : since - CARDS_SPREAD);
			if (still && !announced) {
				announced = true;
				options.onOpened();
			}
		}
		renderer.render(scene, camera);
	}

	// Pointer: tear the pack, turn a card with the mouse, or swipe the row on a phone.
	let drag: { id: number; x: number; y: number; touch: boolean } | null = null;
	const raycaster = new THREE.Raycaster();

	function unitsPerPixel(): number {
		const height = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
		return height / canvas.clientHeight;
	}

	function handleDown(e: PointerEvent): void {
		if (drag || e.button !== 0) return;
		drag = { id: e.pointerId, x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' };
		canvas.setPointerCapture(e.pointerId);
	}

	function handleMove(e: PointerEvent): void {
		const box = canvas.getBoundingClientRect();
		pointer.set(
			THREE.MathUtils.clamp(((e.clientX - box.left) / box.width) * 2 - 1, -1, 1),
			THREE.MathUtils.clamp(1 - ((e.clientY - box.top) / box.height) * 2, -1, 1)
		);
		if (drag?.id !== e.pointerId) return;
		const moved = (e.clientX - drag.x) * unitsPerPixel();
		if (phase === 'sealed') {
			peelTarget = THREE.MathUtils.clamp(Math.abs(moved) / PACK_WIDTH, 0, 1);
			if (peelTarget > 0.6) open();
		} else if (phase === 'browse' && !drag.touch) {
			spinFromDrag = (moved / CARD_WIDTH) * Math.PI;
		}
		if (still) draw(0);
	}

	function handleUp(e: PointerEvent): void {
		if (drag?.id !== e.pointerId) return;
		const { x, y, touch } = drag;
		drag = null;
		const dx = e.clientX - x;
		const tapped = Math.hypot(dx, e.clientY - y) < TAP_SLOP;
		if (e.type === 'pointercancel') {
			peelTarget = phase === 'sealed' ? 0 : peelTarget;
		} else if (phase === 'sealed') {
			if (tapped) open();
			else peelTarget = 0;
		} else if (phase === 'browse') {
			if (tapped) tap(e);
			else if (touch && Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
			else if (Math.abs(spinFromDrag) > Math.PI / 2) turnOver();
		}
		if (touch) pointer.set(0, 0);
		if (still) draw(0);
	}

	/** Dragged past halfway: the card settles on its other side, from where it is now. */
	function turnOver(): void {
		const rest = flipped ? Math.PI : 0;
		flipped = !flipped;
		const slot = slots[focused];
		const target = flipped ? Math.PI : 0;
		slot.turn += target - rest - Math.sign(spinFromDrag) * Math.PI;
		spinFromDrag = 0;
		options.onFlip();
	}

	function step(by: number): void {
		const next = (focused + by + slots.length) % slots.length;
		focus(next);
		options.onFocus(next);
	}

	function tap(e: PointerEvent): void {
		const box = canvas.getBoundingClientRect();
		raycaster.setFromCamera(
			new THREE.Vector2(
				((e.clientX - box.left) / box.width) * 2 - 1,
				1 - ((e.clientY - box.top) / box.height) * 2
			),
			camera
		);
		const [hit] = raycaster.intersectObjects(
			slots.flatMap((slot) => (slot.model && slot.model.group.visible ? [slot.model.group] : []))
		);
		if (!hit) return;
		const index = slots.findIndex((slot) => slot.model?.group === hit.object.parent);
		if (index === focused) {
			flip();
			options.onFlip();
		} else step(index - focused);
	}

	function handleLeave(): void {
		if (!drag) pointer.set(0, 0);
	}

	/** How far back the camera stands to fit a view in both directions. */
	function distanceFor(view: { height: number; width: number }): number {
		const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
		return Math.max(view.height, view.width / camera.aspect) / 2 / half + 0.6;
	}

	function resize(): void {
		const { clientWidth: width, clientHeight: height } = canvas.parentElement!;
		if (!width || !height) return;
		renderer.setSize(width, height, false);
		camera.aspect = width / height;
		camera.updateProjectionMatrix();
		// A wide screen shows more of the row.
		reach = THREE.MathUtils.clamp(Math.ceil(camera.aspect * 2.1), 2, 6);
		tend().catch(() => {});
		draw(0);
	}

	let last = 0;
	function loop(time: number): void {
		// After a pause, carry on from where it stopped instead of jumping.
		const dt = Math.min((time - last) / 1000, 0.05);
		last = time;
		draw(dt);
	}
	function updateLoop(): void {
		renderer.setAnimationLoop(visible && !document.hidden && !still ? loop : null);
	}

	const sizes = new ResizeObserver(resize);
	sizes.observe(canvas.parentElement!);
	const sight = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		updateLoop();
	});
	sight.observe(canvas);
	document.addEventListener('visibilitychange', updateLoop);
	canvas.addEventListener('pointerdown', handleDown);
	canvas.addEventListener('pointermove', handleMove);
	canvas.addEventListener('pointerup', handleUp);
	canvas.addEventListener('pointercancel', handleUp);
	canvas.addEventListener('pointerleave', handleLeave);
	resize();
	updateLoop();

	return {
		async show(next, opened) {
			announced = opened;
			await show(next, opened);
		},
		open,
		focus,
		flip,
		dispose() {
			ticket++;
			disposed = true;
			renderer.setAnimationLoop(null);
			sizes.disconnect();
			sight.disconnect();
			document.removeEventListener('visibilitychange', updateLoop);
			canvas.removeEventListener('pointerdown', handleDown);
			canvas.removeEventListener('pointermove', handleMove);
			canvas.removeEventListener('pointerup', handleUp);
			canvas.removeEventListener('pointercancel', handleUp);
			canvas.removeEventListener('pointerleave', handleLeave);
			clear();
			for (const field of fields.values()) {
				field.then(
					(texture) => texture.dispose(),
					() => {}
				);
			}
			(glow.material as THREE.SpriteMaterial).map?.dispose();
			glow.material.dispose();
			environment.dispose();
			room.dispose();
			pmrem.dispose();
			renderer.dispose();
		}
	};
}

function glowTexture(): THREE.CanvasTexture {
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = 128;
	const context = canvas.getContext('2d')!;
	const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
	gradient.addColorStop(0, 'rgba(255,240,215,1)');
	gradient.addColorStop(0.3, 'rgba(255,120,100,0.5)');
	gradient.addColorStop(1, 'rgba(200,32,42,0)');
	context.fillStyle = gradient;
	context.fillRect(0, 0, 128, 128);
	return new THREE.CanvasTexture(canvas);
}
