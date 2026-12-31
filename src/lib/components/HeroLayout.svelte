<script lang="ts">
	import type { Snippet } from 'svelte';
	import GameBar from './GameBar.svelte';
	import PageHeader from './PageHeader.svelte';
	import TitleBackdrop from './TitleBackdrop.svelte';

	interface Props {
		title: string;
		children?: Snippet;
	}

	let { title, children }: Props = $props();
</script>

<!-- A menu screen over the live palace scene, such as Settings. -->
<main class="screen">
	<div class="scene"><TitleBackdrop /></div>
	<div class="column">
		<PageHeader {title} />
		{@render children?.()}
	</div>
	<GameBar />
</main>

<style>
	.screen {
		--title-font: var(--font-display);
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-rows: 1fr auto;
		min-height: 100svh;
		background: #05080a;
		color: var(--bone);
	}

	.scene {
		position: absolute;
		inset: 0;
		z-index: -1;
		overflow: hidden;
	}

	/* A shadow on the left keeps the menu readable without boxing it in. */
	.scene::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(90deg, rgb(2 4 5 / 0.85), rgb(2 4 5 / 0.55) 32%, transparent 60%);
	}

	.column {
		display: grid;
		align-content: center;
		gap: 2rem;
		width: min(100%, 37rem);
		padding: 3rem clamp(1.25rem, 3.5vw, 3.5rem);
	}

	@media (max-width: 640px) {
		.scene::after {
			background: rgb(2 4 5 / 0.55);
		}
	}
</style>
