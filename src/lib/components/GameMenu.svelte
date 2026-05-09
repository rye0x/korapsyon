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
	<div class="vignette"></div>

	<div class="content">
		<span class="batch-id" in:fly={{ y: 8, duration: 500, easing: cubicOut }}>Math · CXCVIII</span>

		<h1 class="title" in:fly={{ y: 20, duration: 600, delay: 80, easing: cubicOut }}>Korapsyon</h1>

		<div class="rule" in:fly={{ y: 8, duration: 500, delay: 180, easing: cubicOut }}>
			<span class="rule-line"></span>
			<span class="rule-glyph">✦</span>
			<span class="rule-line"></span>
		</div>

		<p class="subtitle" in:fly={{ y: 20, duration: 600, delay: 250, easing: cubicOut }}>
			A social deduction game of governance, theft, and accountability.
		</p>

		<nav class="nav-links" aria-label="Primary">
			{#each items as item, i (item.href)}
				<div
					class="nav-btn-wrap"
					in:fly={{ y: 20, duration: 600, delay: 380 + i * 130, easing: cubicOut }}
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
		background:
			radial-gradient(
				ellipse at center top,
				rgba(245, 200, 66, 0.08) 0%,
				rgba(26, 28, 46, 0) 55%
			),
			radial-gradient(ellipse at center, #1a1c2e 0%, #131527 70%, #0a0b16 100%);
		overflow: hidden;
		isolation: isolate;
	}

	/* Subtle parchment-grain vignette so the navy hero feels warm, not corporate. */
	.vignette {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background:
			radial-gradient(ellipse at center, rgba(0, 0, 0, 0) 55%, rgba(0, 0, 0, 0.55) 100%),
			repeating-linear-gradient(
				115deg,
				rgba(245, 241, 228, 0.012) 0px,
				rgba(245, 241, 228, 0.012) 1px,
				transparent 1px,
				transparent 3px
			);
	}

	.content {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.25rem;
		text-align: center;
		padding: 2.5rem 1.5rem;
		max-width: 36rem;
	}

	.batch-id {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: var(--tracking-brand-xl);
		font-size: 0.75rem;
		color: #f5c842;
		padding: 0.35rem 0.85rem;
		border: 1px solid rgba(245, 200, 66, 0.5);
		border-radius: 9999px;
		background: rgba(245, 200, 66, 0.06);
	}

	.title {
		font-family: var(--font-script);
		font-weight: 400;
		font-size: clamp(3.5rem, 11vw, 7rem);
		line-height: 1;
		letter-spacing: 0.02em;
		color: #f5f1e4;
		text-shadow: 0 2px 24px rgba(0, 0, 0, 0.55);
		margin: 0;
	}

	.rule {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		max-width: 18rem;
		color: #f5c842;
	}
	.rule-line {
		flex: 1;
		height: 1px;
		background: linear-gradient(
			to var(--dir, right),
			rgba(245, 200, 66, 0) 0%,
			rgba(245, 200, 66, 0.55) 100%
		);
	}
	.rule-line:last-child {
		--dir: left;
	}
	.rule-glyph {
		font-size: 0.85rem;
		opacity: 0.85;
	}

	.subtitle {
		font-family: var(--font-body);
		color: rgba(245, 241, 228, 0.82);
		font-size: clamp(1rem, 2.2vw, 1.2rem);
		line-height: 1.65;
		max-width: 32rem;
		margin: 0;
		font-style: italic;
	}

	.nav-links {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.7rem;
		width: 100%;
		max-width: 17rem;
		margin-top: 0.75rem;
	}

	.nav-btn-wrap {
		width: 100%;
	}

	.nav-links :global(.nav-btn) {
		width: 100%;
		font-family: var(--font-label);
		font-size: 1.05rem;
		font-weight: 500;
		letter-spacing: var(--tracking-brand-wide);
		text-transform: uppercase;
		border-radius: 6px;
		transition:
			background-color 0.2s ease,
			border-color 0.2s ease,
			box-shadow 0.2s ease,
			color 0.2s ease,
			transform 0.2s ease;
	}

	/* Outline (resting) — gold border on navy, parchment text */
	.nav-links :global(.nav-btn:not(.bg-primary)) {
		background: transparent;
		border: 1.5px solid rgba(245, 200, 66, 0.55);
		color: #f5f1e4;
	}

	/* Default / hover / focused — gold seal CTA: gold bg, navy text */
	.nav-links :global(.nav-btn:hover),
	.nav-links :global(.nav-btn.is-focused) {
		background: #f5c842;
		border-color: #f5c842;
		color: #1a1c2e;
		box-shadow:
			0 0 0 2px rgba(245, 200, 66, 0.18),
			0 8px 24px rgba(245, 200, 66, 0.18);
		cursor: pointer;
	}

	.nav-links :global(.nav-btn:focus-visible) {
		outline: none;
	}
</style>
