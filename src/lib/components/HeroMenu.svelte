<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { Button } from '$lib/components/ui/button';
	import { animate } from 'motion';
	import { playHover, playSelect, preloadAudio } from '$lib/sounds';

	export interface HeroMenuItem {
		key: string;
		label: string;
		onSelect: () => void;
	}

	interface Props {
		items: HeroMenuItem[];
		blockKeys?: boolean;
		startDelay?: number;
	}

	let { items, blockKeys = false, startDelay = 380 }: Props = $props();

	let focusedIndex = $state(0);
	let buttonEls: (HTMLElement | null)[] = $state(untrack(() => items.map(() => null)));

	async function moveFocus(index: number) {
		focusedIndex = ((index % items.length) + items.length) % items.length;
		await tick();
		const el = buttonEls[focusedIndex];
		if (el) {
			el.focus({ preventScroll: true });
			animate(el, { scale: [1, 1.08, 1.04] }, { duration: 0.35, ease: [0.22, 1, 0.36, 1] });
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (blockKeys) return;
		if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
			e.preventDefault();
			playHover();
			moveFocus(focusedIndex + 1);
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
			e.preventDefault();
			playHover();
			moveFocus(focusedIndex - 1);
		} else if (e.key === 'Enter' || e.key === ' ') {
			const item = items[focusedIndex];
			if (item) {
				e.preventDefault();
				playSelect();
				setTimeout(() => item.onSelect(), 140);
			}
		}
	}

	function handleHover(index: number, el: HTMLElement) {
		if (focusedIndex !== index) {
			focusedIndex = index;
			playHover();
			animate(el, { scale: [1, 1.06, 1.04] }, { duration: 0.3, ease: [0.22, 1, 0.36, 1] });
		}
	}

	function handleClick(item: HeroMenuItem) {
		playSelect();
		setTimeout(() => item.onSelect(), 140);
	}

	onMount(() => {
		preloadAudio();
		moveFocus(0);
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<nav class="nav-links" aria-label="Primary">
	{#each items as item, i (item.key)}
		<div
			class="nav-btn-wrap"
			in:fly={{ y: 20, duration: 600, delay: startDelay + i * 130, easing: cubicOut }}
		>
			<Button
				size="lg"
				variant={focusedIndex === i ? 'default' : 'outline'}
				class="nav-btn {focusedIndex === i ? 'is-focused' : ''}"
				onclick={() => handleClick(item)}
				onmouseenter={(e: MouseEvent) => handleHover(i, e.currentTarget as HTMLElement)}
				onfocus={() => {
					focusedIndex = i;
				}}
				bind:ref={buttonEls[i]}
			>
				{item.label}
			</Button>
		</div>
	{/each}
</nav>

<style>
	.nav-links {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.4rem;
		flex-shrink: 0;
		align-self: center;
		width: 100%;
		margin-top: clamp(1rem, 4vw, 2rem);
		margin-bottom: 0;
		margin-inline: auto;
	}

	@media (min-width: 768px) {
		.nav-links {
			align-items: flex-start;
			align-self: flex-start;
			gap: 0.6rem;
			width: auto;
			margin-top: 0;
			margin-bottom: 0;
			margin-inline: 0;
		}
	}

	.nav-btn-wrap {
		display: flex;
		justify-content: center;
		width: 100%;
	}

	@media (min-width: 768px) {
		.nav-btn-wrap {
			justify-content: flex-start;
			width: auto;
		}
	}

	.nav-links :global(.nav-btn) {
		font-family: var(--font-label);
		font-size: clamp(1.2rem, 5.5vw, 2.25rem);
		font-weight: 600;
		line-height: 1.05;
		letter-spacing: var(--tracking-brand-wide);
		text-transform: uppercase;
		background: transparent;
		border: none;
		border-radius: 0;
		padding: 0.25rem 0;
		height: auto;
		min-height: 0;
		width: auto;
		max-width: 100%;
		white-space: normal;
		text-align: center;
		text-wrap: balance;
		word-break: break-word;
		box-shadow: none;
		color: #fffaee;
		text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85);
		transition:
			color 0.2s ease,
			text-shadow 0.2s ease,
			background 0.2s ease,
			border-color 0.2s ease,
			transform 0.2s ease;
	}

	.nav-links :global(.nav-btn:not(.bg-primary)) {
		color: #fffaee;
	}

	.nav-links :global(.nav-btn:hover),
	.nav-links :global(.nav-btn.is-focused) {
		color: #ffd76b;
		text-shadow:
			0 0 12px rgba(255, 215, 107, 0.55),
			0 1px 6px rgba(0, 0, 0, 0.85);
		cursor: pointer;
	}

	.nav-links :global(.nav-btn:focus-visible) {
		outline: none;
	}

	@media (max-width: 767px) {
		.nav-links :global(.nav-btn) {
			background: rgba(10, 11, 22, 0.35);
			border: 1px solid rgba(255, 215, 107, 0.4);
			border-radius: 0.75rem;
			padding: 0.75rem 1.25rem;
			width: 100%;
			max-width: 22rem;
			box-shadow: 0 4px 16px rgba(0, 0, 0, 0.35);
			backdrop-filter: blur(2px);
		}

		.nav-links :global(.nav-btn:hover),
		.nav-links :global(.nav-btn.is-focused) {
			background: rgba(255, 215, 107, 0.12);
			border-color: rgba(255, 215, 107, 0.85);
			box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
		}
	}

	@media (min-width: 768px) {
		.nav-links :global(.nav-btn) {
			text-align: left;
			font-size: clamp(1.5rem, 4.5vw, 3.25rem);
		}
	}

	/* Grow the menu on large monitors to match the scaled-up hero. */
	@media (min-width: 1800px) {
		.nav-links {
			gap: 1rem;
		}

		.nav-links :global(.nav-btn) {
			font-size: clamp(3.25rem, 0.5rem + 3vw, 4.75rem);
		}
	}

</style>
