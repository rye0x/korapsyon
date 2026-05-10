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
		align-items: flex-start;
		gap: 0.6rem;
		flex-shrink: 0;
		align-self: flex-start;
	}

	.nav-btn-wrap {
		display: flex;
		justify-content: flex-start;
	}

	.nav-links :global(.nav-btn) {
		font-family: var(--font-label);
		font-size: clamp(1.6rem, 6vw, 4.25rem);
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
		max-width: 100%;
		white-space: normal;
		text-align: left;
		text-wrap: balance;
		word-break: break-word;
		box-shadow: none;
		color: #fffaee;
		text-shadow: 0 2px 10px rgba(0, 0, 0, 0.85);
		transition:
			color 0.2s ease,
			text-shadow 0.2s ease,
			transform 0.2s ease;
	}

	.nav-links :global(.nav-btn:not(.bg-primary)) {
		background: transparent;
		border: none;
		color: #fffaee;
	}

	.nav-links :global(.nav-btn:hover),
	.nav-links :global(.nav-btn.is-focused) {
		background: transparent;
		border: none;
		color: #ffd76b;
		text-shadow:
			0 0 12px rgba(255, 215, 107, 0.55),
			0 1px 6px rgba(0, 0, 0, 0.85);
		box-shadow: none;
		cursor: pointer;
	}

	.nav-links :global(.nav-btn:focus-visible) {
		outline: none;
	}

</style>
