<script lang="ts" module>
	export interface HeroMenuItem {
		key: string;
		label: string;
		/** Shown under the menu while this item is highlighted. */
		description?: string;
		/** Pages are real links, so they work before the scripts have loaded. */
		href?: string;
		onSelect?: () => void;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { playHover, playSelect, preloadAudio } from '$lib/sounds';
	import { gamepad } from '$lib/gamepad.svelte';

	interface Props {
		items: HeroMenuItem[];
		/** Index of the highlighted item. */
		focused?: number;
		/** Ignore arrow keys and the controller, for example while a dialog is open. */
		blockKeys?: boolean;
		/** Move keyboard focus to the highlighted item when this turns true. */
		autofocus?: boolean;
		label?: string;
	}

	let {
		items,
		focused = $bindable(0),
		blockKeys = false,
		autofocus = false,
		label = 'Menu'
	}: Props = $props();

	let navEl: HTMLElement;
	let highlight = $state({ y: 0, height: 0, shown: false });

	function controls(): HTMLElement[] {
		return [...navEl.querySelectorAll<HTMLElement>('[data-menu-item]')];
	}

	function measure(): void {
		const el = controls()[focused];
		if (el) highlight = { y: el.offsetTop, height: el.offsetHeight, shown: true };
	}

	function move(step: number): void {
		focused = (focused + step + items.length) % items.length;
		controls()[focused]?.focus();
		playHover();
	}

	function select(item: HeroMenuItem): void {
		playSelect();
		item.onSelect?.();
	}

	function handleKeydown(e: KeyboardEvent): void {
		if (blockKeys || e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'ArrowDown') {
			e.preventDefault();
			move(1);
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			move(-1);
		}
	}

	function handlePointerEnter(e: PointerEvent, index: number): void {
		if (e.pointerType !== 'mouse' || focused === index) return;
		focused = index;
		playHover();
	}

	$effect(() => {
		void focused;
		void items.length;
		measure();
	});

	$effect(() => {
		const observer = new ResizeObserver(measure);
		observer.observe(navEl);
		return () => observer.disconnect();
	});

	// Only on devices with a pointer: on a phone a focus ring would show on load.
	$effect(() => {
		if (autofocus && matchMedia('(hover: hover)').matches) controls()[focused]?.focus();
	});

	$effect(() =>
		gamepad.on((button) => {
			if (blockKeys) return;
			if (button === 'down') move(1);
			else if (button === 'up') move(-1);
			else if (button === 'a') controls()[focused]?.click();
		})
	);

	onMount(preloadAudio);
</script>

<svelte:window onkeydown={handleKeydown} />

<nav bind:this={navEl} aria-label={label}>
	<span
		class="highlight"
		class:shown={highlight.shown}
		style:transform="translateY({highlight.y}px)"
		style:height="{highlight.height}px"
		aria-hidden="true"
	></span>
	<ul>
		{#each items as item, i (item.key)}
			<li>
				<svelte:element
					this={item.href ? 'a' : 'button'}
					href={item.href}
					type={item.href ? undefined : 'button'}
					role={item.href ? 'link' : 'button'}
					tabindex="0"
					data-menu-item
					class="item"
					class:focused={i === focused}
					onfocus={() => (focused = i)}
					onpointerenter={(e: PointerEvent) => handlePointerEnter(e, i)}
					onclick={() => select(item)}
				>
					{item.label}
				</svelte:element>
			</li>
		{/each}
	</ul>
	<p class="description" aria-live="polite">{items[focused]?.description ?? ''}</p>
</nav>

<style>
	nav {
		position: relative;
	}

	ul {
		display: grid;
		gap: 0.25rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	/* One highlight slides to the chosen item, like a console menu. */
	.highlight {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		background: linear-gradient(90deg, rgb(200 32 42 / 0.32), rgb(200 32 42 / 0) 85%);
		box-shadow: inset 3px 0 0 var(--blood, #c8202a);
		opacity: 0;
		pointer-events: none;
		transition:
			transform 220ms var(--ease-out-strong),
			opacity 150ms ease;
	}

	.highlight.shown {
		opacity: 1;
	}

	.item {
		display: flex;
		align-items: center;
		width: 100%;
		min-height: 3.25rem;
		padding: 0.25rem 1.25rem;
		color: var(--ash, #8e9a98);
		font-family: var(--title-font, serif);
		font-size: clamp(1.3rem, 3.8vw, 1.875rem);
		font-weight: 700;
		letter-spacing: 0.1em;
		text-align: start;
		text-decoration: none;
		text-transform: uppercase;
		transition:
			color 150ms ease,
			transform 220ms var(--ease-out-strong);
	}

	.item:focus-visible {
		outline: none;
	}

	.item.focused {
		color: var(--bone, #ece5d6);
		transform: translateX(0.5rem);
	}

	.item.focused:active {
		transform: translateX(0.5rem) scale(0.98);
	}

	.description {
		min-height: 3em;
		margin: 1.5rem 0 0;
		padding-inline: 1.25rem;
		max-width: 36ch;
		color: rgb(236 229 214 / 0.82);
		font-family: var(--font-body);
		font-size: 1.0625rem;
	}

	@media (hover: none) {
		.description {
			display: none;
		}
	}
</style>
