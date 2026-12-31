<script lang="ts">
	import { settings } from '$lib/settings.svelte';
	import type { PalaceScene } from '$lib/three/palace-scene';

	interface Props {
		/** Show the game's title as 3D letters behind the palace. */
		title?: boolean;
	}

	let { title = false }: Props = $props();

	let canvas = $state<HTMLCanvasElement>();
	let failed = $state(false);
	let ready = $state(false);

	// three.js is loaded only here, so the game screens never pay for it. The motion
	// setting replaces the canvas, and with it the scene.
	$effect(() => {
		const surface = canvas;
		if (!surface) return;
		let scene: PalaceScene | undefined;
		let cancelled = false;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches || settings.reduceMotion;
		failed = false;
		ready = false;
		const lowPower =
			matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

		import('$lib/three/palace-scene')
			.then(({ createPalaceScene }) => {
				if (cancelled) return;
				scene = createPalaceScene(surface, { still, lowPower, title });
				return scene.ready.then(() => {
					if (!cancelled) ready = true;
				});
			})
			.catch(() => {
				// No WebGL, or a failed download: the dark gradient stays, with the title as plain text.
				if (!cancelled) failed = true;
			});

		function handleMove(e: PointerEvent): void {
			scene?.setPointer(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
		}
		if (!still && matchMedia('(hover: hover)').matches) addEventListener('pointermove', handleMove);

		return () => {
			cancelled = true;
			removeEventListener('pointermove', handleMove);
			scene?.dispose();
		};
	});
</script>

<div class="backdrop" aria-hidden="true">
	{#key settings.reduceMotion}<canvas bind:this={canvas} class:ready></canvas>{/key}
	{#if title && failed}<span class="flat-title">Korapsyon</span>{/if}
	<div class="grain"></div>
	<div class="vignette"></div>
</div>

<style>
	.backdrop {
		position: absolute;
		inset: 0;
		overflow: hidden;
		background: radial-gradient(ellipse at 60% 40%, #101a24, #03070a 70%);
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 900ms ease;
	}

	canvas.ready {
		opacity: 1;
	}

	.flat-title {
		position: absolute;
		top: 12%;
		left: 50%;
		color: var(--bone);
		font-family: var(--font-display);
		font-size: clamp(3.5rem, 13vw, 9.5rem);
		font-weight: 900;
		line-height: 0.9;
		text-transform: uppercase;
		text-shadow: 0 4px 0 var(--blood);
		transform: translateX(-50%) skewX(-7deg);
	}

	.grain {
		position: absolute;
		inset: -20%;
		background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
		opacity: 0.1;
		mix-blend-mode: overlay;
		pointer-events: none;
		animation: grain 0.8s steps(5) infinite;
	}

	@keyframes grain {
		20% {
			transform: translate(-3%, 2%);
		}
		40% {
			transform: translate(2%, -3%);
		}
		60% {
			transform: translate(-2%, -1%);
		}
		80% {
			transform: translate(3%, 3%);
		}
	}

	.vignette {
		position: absolute;
		inset: 0;
		background: radial-gradient(ellipse at 58% 45%, transparent 45%, rgb(0 0 0 / 0.75) 100%);
		pointer-events: none;
	}

	@media (prefers-reduced-motion: reduce) {
		.grain {
			animation: none;
		}
	}

	:global(html[data-motion='reduce']) .grain {
		animation: none;
	}
</style>
