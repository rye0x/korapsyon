<script lang="ts">
	import { goto } from '$app/navigation';
	import type { Snippet } from 'svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import TitleBackdrop from './TitleBackdrop.svelte';
	import { gamepad } from '$lib/gamepad.svelte';

	interface Props {
		/** A submenu's name. Leave out on the main menu. */
		title?: string;
		/** Where Back, Esc and the controller's B button go. */
		back?: string;
		children?: Snippet;
		/** Hide the menu while the start screen is showing over the scene. */
		concealed?: boolean;
	}

	let { title, back, children, concealed = false }: Props = $props();

	const VERSION = 'v1.3';

	function isDialogOpen(): boolean {
		return document.querySelector('[role="dialog"], [role="alertdialog"]') !== null;
	}

	function goBack(): void {
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		if (back && !isDialogOpen()) goto(back);
	}

	function handleKeydown(e: KeyboardEvent): void {
		if (e.key === 'Escape') goBack();
	}

	$effect(() =>
		gamepad.on((button) => {
			if (button === 'b') goBack();
		})
	);
</script>

<svelte:window onkeydown={handleKeydown} />

<main class="screen" class:concealed>
	<div class="scene"><TitleBackdrop /></div>

	{#if back}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a class="back" href={back}><ArrowLeft class="size-5" /> Back</a>
	{/if}

	<div class="column">
		{#if title}
			<p class="kicker">Korapsyon</p>
			<h1 class="title">{title}</h1>
		{:else}
			<h1 class="title wordmark">Korapsyon</h1>
		{/if}
		{@render children?.()}
	</div>

	<footer class="hints" class:pad={gamepad.connected} aria-hidden="true">
		{#if gamepad.connected}
			<span><kbd>✛</kbd> Move</span>
			<span><kbd class="round">A</kbd> Select</span>
			{#if back}<span><kbd class="round">B</kbd> Back</span>{/if}
		{:else}
			<span><kbd>↑</kbd><kbd>↓</kbd> Move</span>
			<span><kbd>Enter</kbd> Select</span>
			{#if back}<span><kbd>Esc</kbd> Back</span>{/if}
		{/if}
	</footer>

	<span class="version">{VERSION}</span>
</main>

<style>
	/* The title screens share one look: a government thriller at night. */
	.screen {
		--bone: #ece5d6;
		--ash: #8e9a98;
		--blood: #c8202a;
		--sun: var(--blood);
		--title-font: var(--font-display);
		--type-font: var(--font-body);
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-columns: minmax(0, 30rem);
		align-content: center;
		min-height: 100svh;
		padding: max(4.5rem, env(safe-area-inset-top)) clamp(1.25rem, 6vw, 6.5rem)
			max(4.5rem, env(safe-area-inset-bottom));
		overflow: hidden;
		background: #05080a;
		color: var(--bone);
	}

	.column,
	.hints,
	.version {
		transition: opacity 400ms ease;
	}

	.concealed :is(.column, .hints, .version) {
		opacity: 0;
		pointer-events: none;
	}

	.scene {
		position: absolute;
		inset: 0;
		z-index: -1;
	}

	/* A shadow on the left keeps the menu readable without boxing it in. */
	.scene::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(
			90deg,
			rgb(2 4 5 / 0.85) 0%,
			rgb(2 4 5 / 0.55) 32%,
			transparent 60%
		);
		pointer-events: none;
	}

	@media (max-width: 640px) {
		.scene::after {
			background: rgb(2 4 5 / 0.55);
		}
	}

	.back {
		position: absolute;
		top: max(1rem, env(safe-area-inset-top));
		left: clamp(0.5rem, 5vw, 6rem);
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		color: var(--bone);
		font-family: var(--title-font);
		font-weight: 600;
		letter-spacing: 0.12em;
		text-decoration: none;
		text-transform: uppercase;
	}

	@media (hover: hover) and (pointer: fine) {
		.back:hover {
			color: #fff;
		}
	}

	.title {
		margin: 0 0 2rem;
		font-family: var(--title-font);
		font-size: clamp(3rem, 9vw, 5rem);
		font-weight: 900;
		letter-spacing: 0.03em;
		line-height: 0.9;
		text-transform: uppercase;
		transform: skewX(-7deg);
		transform-origin: left bottom;
		text-shadow: 0 3px 0 var(--blood);
	}

	.wordmark {
		font-size: clamp(3rem, 10vw, 5.25rem);
		letter-spacing: 0.08em;
	}

	.kicker {
		margin: 0 0 0.5rem;
		color: var(--ash);
		font-family: var(--title-font);
		font-size: 0.9375rem;
		font-weight: 600;
		letter-spacing: 0.3em;
		text-transform: uppercase;
	}

	.hints {
		position: absolute;
		left: clamp(1.25rem, 6vw, 6.5rem);
		bottom: max(1.5rem, env(safe-area-inset-bottom));
		display: none;
		gap: 1.5rem;
		color: var(--ash);
		font-family: var(--type-font);
		font-size: 0.9375rem;
	}

	@media (hover: hover) and (pointer: fine) {
		.hints {
			display: flex;
		}
	}

	.hints.pad {
		display: flex;
	}

	.hints span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}

	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 1.75rem;
		height: 1.75rem;
		padding: 0 0.45rem;
		border: 1px solid rgb(236 229 214 / 0.35);
		border-radius: 0.25rem;
		color: var(--bone);
		font-family: var(--type-font);
		font-size: 0.8125rem;
	}

	kbd.round {
		padding: 0;
		border-radius: 50%;
	}

	.version {
		position: absolute;
		right: clamp(1.25rem, 4vw, 3rem);
		bottom: max(1.5rem, env(safe-area-inset-bottom));
		color: var(--ash);
		font-family: var(--type-font);
		font-size: 0.875rem;
	}
</style>
