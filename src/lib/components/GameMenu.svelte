<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import { animate } from 'motion';
	import { playHover, playSelect, preloadAudio } from '$lib/sounds';

	type MenuItem =
		| { label: string; href: '/play' | '/about'; external: false }
		| { label: string; href: string; external: true };

	const items: MenuItem[] = [
		{ label: 'Play', href: '/play', external: false },
		{ label: 'Docs', href: 'https://docs.playkorapsyon.com', external: true },
		{ label: 'About', href: '/about', external: false }
	];

	function navigateTo(item: MenuItem) {
		if (item.external) {
			window.location.href = item.href;
		} else {
			goto(resolve(item.href));
		}
	}

	let focusedIndex = $state(0);
	let buttonEls: (HTMLElement | null)[] = $state(items.map(() => null));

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
				setTimeout(() => navigateTo(item), 140);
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

	function handleClick(item: MenuItem) {
		playSelect();
		setTimeout(() => navigateTo(item), 140);
	}

	onMount(() => {
		preloadAudio();
		moveFocus(0);
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<main>
	<div class="overlay"></div>
	<div class="content">
		<h1 class="title" in:fly={{ y: 20, duration: 600, easing: cubicOut }}>Korapsyon</h1>
		<p class="subtitle" in:fly={{ y: 20, duration: 600, delay: 150, easing: cubicOut }}>
			A social deduction game of governance, theft, and accountability
		</p>
		<nav class="nav-links">
			{#each items as item, i (item.href)}
				<div
					class="nav-btn-wrap"
					in:fly={{ y: 20, duration: 600, delay: 300 + i * 150, easing: cubicOut }}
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
	</div>
</main>

<style>
	main {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		min-height: 100vh;
		background: radial-gradient(ellipse at top, #1a1a2e 0%, #0a0a14 70%, #000 100%);
	}

	.overlay {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			to bottom,
			rgba(0, 0, 0, 0.2) 0%,
			rgba(0, 0, 0, 0.4) 50%,
			rgba(0, 0, 0, 0.6) 100%
		);
	}

	.content {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.5rem;
		text-align: center;
		padding: 2rem;
	}

	.title {
		font-family: 'Exo', system-ui, sans-serif;
		font-size: clamp(3.5rem, 10vw, 6.5rem);
		font-weight: 400;
		letter-spacing: 0.04em;
		color: white;
		text-shadow: 0 2px 20px rgba(0, 0, 0, 0.5);
	}

	.subtitle {
		font-family: 'Exo', system-ui, sans-serif;
		color: rgba(255, 255, 255, 0.8);
		font-size: clamp(1rem, 2.5vw, 1.4rem);
		letter-spacing: 0.08em;
		max-width: 32rem;
		line-height: 1.5;
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.4);
	}

	.nav-links {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		max-width: 16rem;
		margin-top: 0.5rem;
	}

	.nav-btn-wrap {
		width: 100%;
	}

	.nav-links :global(.nav-btn) {
		width: 100%;
		font-family: 'Exo', system-ui, sans-serif;
		font-size: 1.35rem;
		font-weight: 400;
		letter-spacing: 0.1em;
		backdrop-filter: blur(8px);
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease,
			color 0.2s ease;
	}

	.nav-links :global(.nav-btn:not(.bg-primary)) {
		background: rgba(255, 255, 255, 0.08);
		border-color: rgba(255, 255, 255, 0.25);
		color: white;
	}

	.nav-links :global(.nav-btn:hover),
	.nav-links :global(.nav-btn.is-focused) {
		background: rgba(255, 255, 255, 0.22);
		border-color: rgba(255, 255, 255, 0.6);
		color: white;
		box-shadow:
			0 0 0 2px rgba(255, 255, 255, 0.15),
			0 8px 24px rgba(0, 0, 0, 0.4);
		cursor: pointer;
	}

	.nav-links :global(.nav-btn:focus-visible) {
		outline: none;
	}
</style>
