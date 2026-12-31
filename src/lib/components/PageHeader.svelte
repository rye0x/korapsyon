<script lang="ts">
	interface Props {
		title: string;
		intro?: string;
	}

	let { title, intro }: Props = $props();
</script>

<header>
	<h1>{title}</h1>
	{#if intro}<p>{intro}</p>{/if}
</header>

<style>
	/* The same slanted, red-shadowed lettering as the title on the main menu. */
	h1 {
		font-family: var(--font-display);
		font-size: clamp(2.75rem, 7vw, 4.75rem);
		font-weight: 900;
		letter-spacing: 0.03em;
		line-height: 0.9;
		text-transform: uppercase;
		transform: skewX(-7deg);
		transform-origin: left bottom;
		text-shadow: 0 3px 0 var(--blood);
	}

	p {
		max-width: 60ch;
		margin-top: 0.75rem;
		color: rgb(233 226 211 / 0.82);
	}
</style>
