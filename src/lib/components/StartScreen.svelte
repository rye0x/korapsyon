<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { playGavel, preloadAudio } from '$lib/sounds';
	import { gamepad } from '$lib/gamepad.svelte';

	interface Props {
		/** Turns true once the player presses a key, taps or presses a controller button. */
		started?: boolean;
	}

	let { started = $bindable(false) }: Props = $props();

	const SESSION_KEY = 'korapsyon_started';

	let visible = $state(false);
	let isTouch = $state(false);
	let buttonEl = $state<HTMLButtonElement>();

	// Browsers keep a page silent until the first key press or tap, so this screen
	// is also what lets the menu sounds play. It shows once per browser session.
	function start(): void {
		if (!visible) return;
		sessionStorage.setItem(SESSION_KEY, '1');
		preloadAudio();
		playGavel();
		visible = false;
		started = true;
	}

	function handleKeydown(e: KeyboardEvent): void {
		if (!visible || e.altKey || e.ctrlKey || e.metaKey || e.key === 'Tab') return;
		e.preventDefault();
		start();
	}

	onMount(() => {
		isTouch = matchMedia('(hover: none)').matches;
		if (sessionStorage.getItem(SESSION_KEY)) started = true;
		else visible = true;
	});

	$effect(() => buttonEl?.focus());
	$effect(() => gamepad.on(start));
</script>

<svelte:window onkeydown={handleKeydown} />

{#if visible}
	<button
		bind:this={buttonEl}
		type="button"
		class="start"
		onclick={start}
		out:fade={{ duration: 300 }}
	>
		<span class="line">Everyone has a secret role. Someone is stealing from the nation.</span>
		<span class="prompt">{isTouch ? 'Tap to start' : 'Press any key'}</span>
	</button>
{/if}

<style>
	.start {
		position: fixed;
		inset: 0;
		z-index: 40;
		isolation: isolate;
		width: 100%;
		background: linear-gradient(180deg, transparent 50%, rgb(2 4 6 / 0.45));
		color: var(--bone);
		text-align: center;
		cursor: pointer;
	}

	.start:focus-visible {
		outline: none;
	}

	/* The tagline sits over the dark river, above the prompt, where it can be read. */
	.line {
		position: absolute;
		left: 50%;
		bottom: calc(max(14svh, 6rem) + 3.5rem);
		width: min(34ch, calc(100% - 3rem));
		translate: -50% 0;
		text-shadow: 0 2px 12px rgb(0 0 0 / 0.8);
		font-family: var(--font-body);
		font-size: clamp(1.0625rem, 2.6vw, 1.375rem);
		color: rgb(236 229 214 / 0.85);
		animation: appear 600ms var(--ease-out-strong) 1.1s both;
	}

	.prompt {
		position: absolute;
		left: 50%;
		bottom: max(14svh, 6rem);
		translate: -50% 0;
		font-family: var(--font-display);
		font-size: 1.375rem;
		font-weight: 700;
		letter-spacing: 0.3em;
		text-transform: uppercase;
		white-space: nowrap;
		animation:
			appear 600ms var(--ease-out-strong) 1.6s both,
			pulse 2.2s ease-in-out 2.2s infinite;
	}

	@keyframes appear {
		from {
			opacity: 0;
			transform: translateY(0.5rem);
		}
	}

	@keyframes pulse {
		50% {
			opacity: 0.35;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.line,
		.prompt {
			animation: none;
		}
	}
</style>
