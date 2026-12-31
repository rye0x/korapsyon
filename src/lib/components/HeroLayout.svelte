<script lang="ts">
	import skyline from '$lib/assets/skyline.webp';
	import eye from '$lib/assets/eye.webp';
	import type { Snippet } from 'svelte';

	interface Props {
		children?: Snippet;
		aside?: Snippet;
	}

	let { children, aside }: Props = $props();

	const VERSION = 'v1.2';
</script>

<main class:has-aside={aside} style:background-image="url({skyline})">
	<div class="column">
		<h1 class="wordmark" aria-label="Korapsyon">
			<span aria-hidden="true">K</span><img src={eye} alt="" width="400" height="400" /><span
				aria-hidden="true">rapsyon</span
			>
		</h1>
		<p class="tagline">
			A social deduction game for 13 to 16 players. Fund the nation, or rob it without getting
			caught.
		</p>
		{@render children?.()}
	</div>

	{@render aside?.()}

	<span class="version">{VERSION}</span>
</main>

<style>
	main {
		position: relative;
		display: grid;
		align-items: center;
		min-height: 100svh;
		padding: max(1.5rem, env(safe-area-inset-top)) clamp(1.25rem, 6vw, 6rem)
			max(3rem, env(safe-area-inset-bottom));
		background: #fbc13f center bottom / cover no-repeat;
		overflow: hidden;
	}

	.column {
		width: 100%;
		max-width: 27rem;
		margin-inline: auto;
	}

	.wordmark {
		display: flex;
		align-items: center;
		margin: 0;
		color: var(--night);
		font-size: clamp(3.25rem, 17.5vw, 5.75rem);
		font-weight: 800;
		letter-spacing: -0.045em;
		line-height: 1;
	}

	.wordmark img {
		width: 0.64em;
		height: 0.64em;
		margin: -0.06em 0.045em 0 0.02em;
	}

	.tagline {
		margin: 0.25rem 0 1.75rem;
		color: var(--night);
		font-size: 1.125rem;
		line-height: 1.45;
		text-wrap: pretty;
	}

	.version {
		position: absolute;
		right: 1.25rem;
		bottom: max(0.75rem, env(safe-area-inset-bottom));
		color: var(--cream);
		font-size: 0.875rem;
	}

	@media (min-width: 1024px) {
		main.has-aside {
			grid-template-columns: minmax(0, 27rem) minmax(0, 1fr);
			gap: clamp(2rem, 6vw, 7rem);
		}

		.column {
			margin-inline: 0;
		}
	}
</style>
