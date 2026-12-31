<script lang="ts" module>
	import type { PackKey } from '$lib/tcg';

	export interface CollectionCard {
		/** Matches the card's files in assets/tcg. */
		id: string;
		name: string;
		/** The card's rules in full, for screen readers. They are printed on its reverse. */
		rules: string;
		holo?: boolean;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import GameBar, { type BarAction } from './GameBar.svelte';
	import PageHeader from './PageHeader.svelte';
	import { CARD_BACK, cardLayers, cardTheme, flatCard, PACK_ART } from '$lib/tcg';
	import { gamepad } from '$lib/gamepad.svelte';
	import { playCard, playTear, preloadAudio } from '$lib/sounds';
	import type { CardStage } from '$lib/three/card-stage';

	interface Props {
		title: string;
		intro: string;
		pack: PackKey;
		cards: CollectionCard[];
	}

	let { title, intro, pack, cards }: Props = $props();

	/** Packs already opened in this browser session go straight to their cards. */
	const OPENED_KEY = 'korapsyon_opened_packs';

	let canvas: HTMLCanvasElement;
	let stage: CardStage | undefined;
	let rosterEl = $state<HTMLElement>();
	let focused = $state(0);
	let opened = $state(false);
	let ready = $state(false);
	/** No WebGL: a flat card stands in for the 3D one. */
	let flat = $state(false);
	let flipped = $state(false);

	const card = $derived(cards[focused]);
	const actions: BarAction[] = $derived(
		opened
			? [
					{ label: 'Move', keys: ['←', '→'], pad: '✛' },
					{
						label: flipped ? 'See the card' : 'Read the rules',
						keys: ['Enter'],
						pad: 'A',
						run: flip
					}
				]
			: [{ label: 'Open', keys: ['Enter'], pad: 'A' }]
	);

	function openedPacks(): string[] {
		return JSON.parse(sessionStorage.getItem(OPENED_KEY) ?? '[]');
	}

	async function layOut(): Promise<void> {
		opened = openedPacks().includes(pack);
		await stage?.show(
			{
				art: PACK_ART[pack],
				back: CARD_BACK,
				cards: cards.map((c) => cardLayers(c.id, c.holo ?? true))
			},
			opened
		);
		// The player may have moved along the roster while the cards were loading.
		if (focused !== 0) stage?.focus(focused);
		ready = true;
	}

	function open(): void {
		if (ready) stage?.open();
	}

	function focusCard(index: number): void {
		const next = (index + cards.length) % cards.length;
		if (next === focused) return;
		playCard();
		focused = next;
		flipped = false;
		stage?.focus(next);
	}

	function flip(): void {
		if (!ready) return;
		playCard();
		flipped = !flipped;
		stage?.flip();
	}

	function handleKeydown(e: KeyboardEvent): void {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'Enter' || e.key === ' ') {
			// A focused button or link answers for itself.
			if ((e.target as HTMLElement).closest('a, button')) return;
			e.preventDefault();
			if (opened) flip();
			else open();
		} else if (opened && e.key === 'ArrowRight') focusCard(focused + 1);
		else if (opened && e.key === 'ArrowLeft') focusCard(focused - 1);
	}

	// Keep the chosen card's picture in view when the roster is longer than the screen.
	$effect(() => {
		const item = rosterEl?.children[focused] as HTMLElement | undefined;
		if (!rosterEl || !item) return;
		rosterEl.scrollTo({ left: item.offsetLeft - (rosterEl.clientWidth - item.offsetWidth) / 2 });
	});

	$effect(() =>
		gamepad.on((button) => {
			if (button === 'a') {
				if (opened) flip();
				else open();
			} else if (!opened) return;
			else if (button === 'right') focusCard(focused + 1);
			else if (button === 'left') focusCard(focused - 1);
		})
	);

	onMount(() => {
		preloadAudio();
		let cancelled = false;
		const still =
			matchMedia('(prefers-reduced-motion: reduce)').matches ||
			document.documentElement.dataset.motion === 'reduce';
		const lowPower =
			matchMedia('(pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

		import('$lib/three/card-stage')
			.then(({ createCardStage }) => {
				if (cancelled) return;
				stage = createCardStage(canvas, {
					still,
					lowPower,
					onTear: playTear,
					onOpened() {
						opened = true;
						sessionStorage.setItem(
							OPENED_KEY,
							JSON.stringify([...new Set([...openedPacks(), pack])])
						);
						playCard();
					},
					onFocus(index) {
						focused = index;
						flipped = false;
						playCard();
					},
					onFlip() {
						flipped = !flipped;
						playCard();
					}
				});
				return layOut();
			})
			.catch(() => {
				stage?.dispose();
				stage = undefined;
				if (cancelled) return;
				flat = true;
				opened = true;
				ready = true;
			});

		return () => {
			cancelled = true;
			stage?.dispose();
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<main class="screen {opened ? cardTheme(card.id) : pack}">
	<div class="glow" aria-hidden="true"></div>

	<div class="head">
		<PageHeader {title} {intro} />
	</div>

	<div class="table" aria-hidden="true">
		<canvas bind:this={canvas} class:ready></canvas>
		{#if flat}
			<img
				class="flat"
				src={flipped ? cardLayers(card.id).rules : flatCard(card.id)}
				alt=""
				width="900"
				height="1260"
			/>
		{/if}
	</div>

	<div class="foot">
		{#if opened}
			<p class="sr-only" aria-live="polite">{card.name}. {card.rules}</p>
			<ul class="roster" bind:this={rosterEl} aria-label="All cards">
				{#each cards as item, i (item.id)}
					<li>
						<button
							type="button"
							class="pick {cardTheme(item.id)}"
							aria-label={item.name}
							aria-current={i === focused}
							onclick={() => (i === focused ? flip() : focusCard(i))}
						>
							<img src={cardLayers(item.id).figure} alt="" decoding="async" />
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<button type="button" class="open" disabled={!ready} onclick={open}>Open the pack</button>
		{/if}
	</div>

	<GameBar {actions} />
</main>

<style>
	.screen {
		--tone: #6b7a86;
		--edge: clamp(1.25rem, 3.5vw, 3.5rem);
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-rows: auto minmax(0, 1fr) auto auto;
		height: 100svh;
		min-height: 34rem;
		overflow: hidden;
		background: #06090c;
	}

	.good {
		--tone: #2f62a8;
	}

	.corrupt,
	.characters {
		--tone: #b3181f;
	}

	.president {
		--tone: #8a5a33;
	}

	.agriculture {
		--tone: #3d7556;
	}

	.education,
	.projects {
		--tone: #3464a0;
	}

	.health {
		--tone: #b0303a;
	}

	.infrastructure {
		--tone: #586772;
	}

	/* The table takes on the colour of the card that is up. */
	.glow {
		position: absolute;
		inset: 0;
		z-index: -1;
		background-color: var(--tone);
		mask-image: radial-gradient(58% 62% at 50% 52%, rgb(0 0 0 / 0.55), transparent);
		transition: background-color 500ms ease;
	}

	.head {
		position: relative;
		z-index: 1;
		padding: max(1.5rem, env(safe-area-inset-top)) var(--edge) 0;
	}

	/* Keeps the line clear of the card in the middle. */
	.head :global(header p) {
		max-width: min(24rem, 27vw);
	}

	/* The table runs under the title, so the cards can be as large as the screen allows. */
	.table {
		position: relative;
		min-height: 0;
		margin-top: -3.5rem;
	}

	canvas {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		opacity: 0;
		cursor: grab;
		touch-action: none;
		transition: opacity 400ms ease;
	}

	canvas:active {
		cursor: grabbing;
	}

	canvas.ready {
		opacity: 1;
	}

	.flat {
		position: absolute;
		inset: 3.5rem 0 0;
		width: auto;
		height: calc(100% - 3.5rem);
		margin-inline: auto;
		object-fit: contain;
	}

	/* The roster and the open button share one spot, so nothing moves when the pack opens. */
	.foot {
		display: grid;
		place-items: center;
		height: 7rem;
		min-width: 0;
	}

	.roster {
		display: flex;
		align-items: center;
		justify-content: safe center;
		gap: 0.5rem;
		width: 100%;
		height: 100%;
		padding-inline: 1rem;
		overflow-x: auto;
		scrollbar-width: none;
	}

	/* A long roster scrolls instead of shrinking its pictures to nothing. */
	.roster li {
		flex: 0 1 4.5rem;
		min-width: 3.25rem;
	}

	.pick {
		display: block;
		width: 100%;
		height: 4.25rem;
		overflow: hidden;
		border-radius: 0.3rem;
		background: var(--tone);
		transform: skewX(-7deg);
		filter: brightness(0.6) saturate(0.85);
		transition:
			transform 220ms var(--ease-out-strong),
			filter 150ms ease;
	}

	.pick img {
		width: 100%;
		height: 100%;
		padding: 0.2rem 0.1rem 0;
		object-fit: contain;
		object-position: 50% 100%;
		transform: skewX(7deg) scale(1.12);
	}

	.pick[aria-current='true'] {
		box-shadow: 0 0 0 3px var(--bone);
		transform: skewX(-7deg) translateY(-0.4rem) scale(1.12);
		filter: none;
	}

	.pick:active {
		transform: skewX(-7deg) scale(0.96);
	}

	@media (hover: hover) and (pointer: fine) {
		.pick:not([aria-current='true']):hover {
			filter: brightness(0.85);
		}
	}

	.open {
		min-height: 3.5rem;
		padding: 0 2.5rem;
		border-radius: 0.35rem;
		background: var(--bone);
		color: #0a0e12;
		font-family: var(--font-display);
		font-size: 1.625rem;
		font-weight: 900;
		letter-spacing: 0.03em;
		text-transform: uppercase;
		transform: skewX(-7deg);
		box-shadow: 0 4px 0 var(--blood);
		transition: transform 160ms var(--ease-out-strong);
	}

	.open:active {
		transform: skewX(-7deg) scale(0.97);
	}

	@media (max-width: 860px) {
		.head {
			padding-top: max(1rem, env(safe-area-inset-top));
		}

		/* A phone needs the height for the card. */
		.head :global(header p) {
			display: none;
		}

		.table {
			margin-top: 0;
		}

		.flat {
			inset: 0;
			height: 100%;
		}

		.foot {
			height: 6.25rem;
		}

		.roster {
			gap: 0.4rem;
			padding-inline: 0.75rem;
		}

		.roster li {
			min-width: 2.85rem;
		}

		.pick {
			height: 3.5rem;
		}
	}
</style>
