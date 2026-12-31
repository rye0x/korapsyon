<script lang="ts">
	import { resolve } from '$app/paths';
	import HeroLayout from './HeroLayout.svelte';
	import HeroMenu, { type HeroMenuItem } from './HeroMenu.svelte';
	import { CATEGORY_ART, PRESIDENT_ART, ROLE_ART, projectArt } from '$lib/card-art';

	const items: HeroMenuItem[] = [
		{ key: 'play', label: 'Play', href: resolve('/play') },
		{ key: 'characters', label: 'Characters', href: resolve('/characters') },
		{ key: 'projects', label: 'Projects', href: resolve('/projects') },
		{ key: 'how-to-play', label: 'How to play', href: 'https://docs.playkorapsyon.com' },
		{ key: 'about', label: 'Credits', href: resolve('/about') }
	];

	/** x and y are fractions of the card width, so the fan scales as one piece. */
	const fan = [
		{ src: projectArt('School Renovation')?.image, rot: -12, x: -0.68, y: -0.54 },
		{ src: CATEGORY_ART.health, rot: 0, x: 0, y: -0.61 },
		{ src: CATEGORY_ART.infrastructure, rot: 12, x: 0.68, y: -0.54 },
		{ src: ROLE_ART.lawyer, rot: -16, x: -0.88, y: 0.17 },
		{ src: ROLE_ART['good-politician'], rot: -6, x: -0.32, y: 0.05 },
		{ src: ROLE_ART['corrupt-politician'], rot: 14, x: 0.88, y: 0.17 },
		{ src: PRESIDENT_ART, rot: 4, x: 0.32, y: 0.05 }
	];
</script>

<svelte:head>
	<title>Korapsyon</title>
	<meta
		name="description"
		content="A social deduction game for 13 to 16 players, set in a fictional Philippine government."
	/>
</svelte:head>

<HeroLayout {aside}>
	<HeroMenu {items} />
</HeroLayout>

{#snippet aside()}
	<aside>
		<div class="fan" aria-hidden="true">
			{#each fan as card, i (i)}
				<img
					src={card.src}
					alt=""
					style:--rot="{card.rot}deg"
					style:--x={card.x}
					style:--y={card.y}
				/>
			{/each}
		</div>
		<p>Physical cards are coming soon</p>
	</aside>
{/snippet}

<style>
	aside {
		display: none;
	}

	@media (min-width: 1024px) {
		aside {
			--card-w: clamp(10rem, 14.5vw, 19rem);
			display: grid;
			justify-items: center;
			gap: 2.5rem;
		}
	}

	.fan {
		position: relative;
		width: calc(var(--card-w) * 2.9);
		height: calc(var(--card-w) * 2.35);
	}

	.fan img {
		position: absolute;
		bottom: 0;
		left: 50%;
		width: var(--card-w);
		margin-left: calc(var(--card-w) / -2);
		border-radius: 0.4rem;
		box-shadow: 0 6px 14px rgb(28 22 17 / 0.4);
		transform: translate(calc(var(--x) * var(--card-w)), calc(var(--y) * var(--card-w)))
			rotate(var(--rot));
		transform-origin: bottom center;
	}

	aside p {
		margin: 0;
		padding: 0.6rem 1.1rem 0.5rem;
		border: 2px solid var(--ink);
		border-radius: var(--radius);
		background: var(--sun);
		font-family: var(--font-display);
		font-size: 1.125rem;
		font-weight: 600;
	}
</style>
