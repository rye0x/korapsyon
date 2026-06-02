<script lang="ts">
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import bgImage from '$lib/assets/newbg.png';
	import logoImage from '$lib/assets/logo.png';
	import type { Snippet } from 'svelte';

	interface Props {
		children?: Snippet;
		prefix?: string;
		hideSubtitle?: boolean;
	}

	let { children, prefix, hideSubtitle = false }: Props = $props();

	const VERSION = 'v1.2';
</script>

<main style="background-image: url({bgImage});">
	<div class="vignette"></div>

	<div class="content">
		<div class="info-col">
			{#if prefix}
				<p class="prefix-label" in:fly={{ y: 8, duration: 500, easing: cubicOut }}>
					{prefix}
				</p>
			{/if}

			<h1
				class="title"
				aria-label={prefix ? `${prefix} Korapsyon` : 'Korapsyon'}
				in:fly={{ y: 20, duration: 600, delay: 80, easing: cubicOut }}
			>
				<span aria-hidden="true">K</span><img
					class="title-logo"
					src={logoImage}
					alt=""
					aria-hidden="true"
				/><span aria-hidden="true">rapsyon</span>
			</h1>

			<div class="rule" in:fly={{ y: 8, duration: 500, delay: 160, easing: cubicOut }}>
				<span class="rule-line"></span>
				<span class="rule-glyph">✦</span>
				<span class="rule-line"></span>
			</div>

			{#if !hideSubtitle}
				<p class="subtitle" in:fly={{ y: 20, duration: 600, delay: 230, easing: cubicOut }}>
					A social deduction game of governance, theft, and accountability. Game theory disguised as politics.
				</p>
			{/if}
		</div>

		{@render children?.()}
	</div>

	<span class="version">{VERSION}</span>
</main>

<style>
	main {
		position: relative;
		display: flex;
		align-items: stretch;
		justify-content: center;
		min-height: 100vh;
		background-color: #0a0b16;
		background-size: cover;
		background-position: center;
		background-repeat: no-repeat;
		background-attachment: fixed;
		overflow-x: hidden;
		isolation: isolate;
	}

	.vignette {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background-color: rgba(10, 11, 22, 0.55);
	}

	.content {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: flex-start;
		gap: clamp(0.75rem, 1.5vw, 1.5rem);
		padding: clamp(2rem, 8vw, 3rem) clamp(1.25rem, 4vw, 3rem) clamp(1rem, 3vw, 2rem);
		width: 100%;
		max-width: none;
		min-height: 100vh;
	}

	@media (min-width: 768px) {
		.content {
			align-items: flex-start;
			justify-content: flex-start;
			padding-top: clamp(1.25rem, 4vw, 3rem);
		}
	}

	.info-col {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.9rem;
		text-align: center;
		width: 100%;
		max-width: 32rem;
	}

	@media (min-width: 768px) {
		.info-col {
			align-items: flex-start;
			text-align: left;
			width: fit-content;
			max-width: none;
		}
	}

	.prefix-label {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: var(--tracking-brand-xl);
		font-size: clamp(0.75rem, 1.6vw, 1.1rem);
		color: var(--color-brand-gold);
		margin: 0;
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.7);
	}

	.title {
		font-family: var(--font-script);
		font-weight: 400;
		font-size: clamp(4rem, 17vw, 8rem);
		line-height: 1;
		letter-spacing: 0.02em;
		color: #fffaee;
		text-shadow:
			0 2px 0 rgba(0, 0, 0, 0.55),
			0 4px 18px rgba(0, 0, 0, 0.85),
			0 0 32px rgba(0, 0, 0, 0.6);
		margin: 0;
		white-space: nowrap;
		display: inline-flex;
		align-items: center;
	}

	.title-logo {
		height: 0.85em;
		width: 0.85em;
		object-fit: contain;
		display: inline-block;
		vertical-align: middle;
		margin: 0 0.02em;
		filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.65));
	}

	.rule {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		width: 100%;
		color: #f5c842;
	}

	.rule-line {
		flex: 1;
		height: 1px;
		background-color: rgba(255, 215, 107, 0.55);
	}

	.rule-glyph {
		font-size: 0.85rem;
		opacity: 0.85;
	}

	.subtitle {
		font-family: var(--font-body);
		color: #fffaee;
		font-size: clamp(1.15rem, 3.6vw, 1.35rem);
		line-height: 1.55;
		max-width: 36rem;
		margin: 0;
		font-style: italic;
		text-shadow: 0 1px 8px rgba(0, 0, 0, 0.85);
	}

	/* Scale the hero up on large monitors so it doesn't sit tiny in the
	   top-left corner. Laptop/tablet/mobile are left untouched. */
	@media (min-width: 1800px) {
		.content {
			gap: clamp(1rem, 1.5vw, 2.25rem);
			padding-top: clamp(3rem, 5vw, 6rem);
			padding-left: clamp(3rem, 5vw, 7rem);
		}

		.info-col {
			gap: 1.25rem;
		}

		.prefix-label {
			font-size: clamp(1.1rem, 0.4rem + 1vw, 1.8rem);
		}

		.title {
			font-size: clamp(8rem, 0.5rem + 9vw, 14rem);
		}

		.subtitle {
			font-size: clamp(1.35rem, 0.5rem + 1.6vw, 2.4rem);
			max-width: 44rem;
		}
	}

	.version {
		position: fixed;
		bottom: 1rem;
		right: 1.5rem;
		z-index: 2;
		font-family: var(--font-label);
		font-size: 0.75rem;
		letter-spacing: var(--tracking-brand-wide);
		text-transform: uppercase;
		color: rgba(255, 250, 238, 0.55);
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.7);
		pointer-events: none;
	}

</style>
