<script lang="ts">
	import { onMount } from 'svelte';
	import { playHover, playSelect, preloadAudio } from '$lib/sounds';

	export interface HeroMenuItem {
		key: string;
		label: string;
		/** Pages are real links, so they work before the scripts have loaded. */
		href?: string;
		onSelect?: () => void;
	}

	interface Props {
		items: HeroMenuItem[];
		blockKeys?: boolean;
	}

	let { items, blockKeys = false }: Props = $props();

	let navEl: HTMLElement;

	const STEP: Record<string, number> = {
		ArrowDown: 1,
		ArrowRight: 1,
		ArrowUp: -1,
		ArrowLeft: -1
	};

	/** Arrow keys move through the menu. Enter and Space stay native, so any other
	 *  focused control on the page keeps working. */
	function handleKeydown(e: KeyboardEvent) {
		const step = STEP[e.key];
		if (blockKeys || !step) return;
		e.preventDefault();
		const controls = [...navEl.querySelectorAll<HTMLElement>('a, button')];
		const current = controls.indexOf(document.activeElement as HTMLElement);
		const next = current === -1 ? 0 : (current + step + controls.length) % controls.length;
		controls[next].focus();
		playHover();
	}

	function handleClick(item: HeroMenuItem) {
		playSelect();
		item.onSelect?.();
	}

	onMount(preloadAudio);
</script>

<svelte:window onkeydown={handleKeydown} />

<nav bind:this={navEl} aria-label="Primary">
	{#each items as item, i (item.key)}
		<!-- Callers pass resolved paths. -->
		<!-- eslint-disable svelte/no-navigation-without-resolve -->
		<svelte:element
			this={item.href ? 'a' : 'button'}
			href={item.href}
			type={item.href ? undefined : 'button'}
			role={item.href ? 'link' : 'button'}
			class="item"
			class:lead={i === 0}
			onclick={() => handleClick(item)}
			onpointerenter={(e: PointerEvent) => e.pointerType === 'mouse' && playHover()}
		>
			{item.label}
		</svelte:element>
	{/each}
</nav>

<style>
	nav {
		display: grid;
		gap: 0.625rem;
	}

	.item {
		display: flex;
		align-items: center;
		min-height: 3.25rem;
		padding: 0.5rem 1.125rem;
		border: 2px solid var(--ink);
		border-radius: var(--radius);
		background: var(--card);
		color: var(--ink);
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 600;
		text-align: left;
		transition:
			background-color 150ms ease,
			transform 150ms var(--ease-out-strong);
	}

	.item.lead {
		min-height: 4.25rem;
		background: var(--primary);
		color: var(--primary-foreground);
		font-size: 1.75rem;
		font-weight: 700;
	}

	.item:active {
		transform: scale(0.98);
	}

	@media (hover: hover) and (pointer: fine) {
		.item:hover {
			background: var(--accent);
		}

		.item.lead:hover {
			background: #182f7a;
		}
	}
</style>
