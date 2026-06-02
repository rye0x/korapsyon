<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import HeroLayout from './HeroLayout.svelte';
	import HeroMenu, { type HeroMenuItem } from './HeroMenu.svelte';
	import badPoliticianImg from '$lib/assets/character/BadPolitician.png';
	import goodPoliticianImg from '$lib/assets/character/GoodPolitician.png';
	import presidentImg from '$lib/assets/character/President.png';
	import lawyerImg from '$lib/assets/character/Lawyer.png';
	import healthImg from '$lib/assets/mainproject/Health.png';
	import infrastructureImg from '$lib/assets/mainproject/Infrastructure.png';
	import bigEducImg from '$lib/assets/bigproject/B_Educ_School Renovation.png';

	const items: HeroMenuItem[] = [
		{ key: 'play', label: 'Play', onSelect: () => goto(resolve('/play')) },
		{ key: 'characters', label: 'Characters', onSelect: () => goto(resolve('/characters')) },
		{ key: 'projects', label: 'Projects', onSelect: () => goto(resolve('/projects')) },
		{
			key: 'how-to-play',
			label: 'How to Play',
			onSelect: () => {
				window.location.href = 'https://docs.playkorapsyon.com';
			}
		},
		{ key: 'about', label: 'Credits', onSelect: () => goto(resolve('/about')) }
	];

	const CHAR_RATIO = '1500 / 2100';
	const MAIN_RATIO = '1930 / 3308';
	const BIG_RATIO = '1194 / 2048';

	// Two staggered rows, like a hand of playing cards.
	// Back row = projects, raised up and behind. Front row = characters,
	// lower and in front, overlapping the back row. Each card keeps its own
	// aspect ratio so the whole card (border included) stays fully visible.
	//
	// x / y are expressed as FRACTIONS of the card width (not pixels) so the
	// whole fan scales proportionally on any screen size — mobile to ultrawide.
	const backRow = [
		{ src: bigEducImg, ratio: BIG_RATIO, rot: -12, x: -0.68, y: -0.54, z: 1 },
		{ src: healthImg, ratio: MAIN_RATIO, rot: 0, x: 0, y: -0.61, z: 1 },
		{ src: infrastructureImg, ratio: MAIN_RATIO, rot: 12, x: 0.68, y: -0.54, z: 1 }
	];

	const frontRow = [
		{ src: lawyerImg, ratio: CHAR_RATIO, rot: -16, x: -0.88, y: 0.17, z: 3 },
		{ src: goodPoliticianImg, ratio: CHAR_RATIO, rot: -6, x: -0.32, y: 0.05, z: 4 },
		{ src: presidentImg, ratio: CHAR_RATIO, rot: 4, x: 0.32, y: 0.05, z: 5, hero: true },
		{ src: badPoliticianImg, ratio: CHAR_RATIO, rot: 14, x: 0.88, y: 0.17, z: 4 }
	];

	const fanCards = [...backRow, ...frontRow];
</script>

<HeroLayout>
	<HeroMenu {items} />

	<aside class="card-showcase" aria-hidden="true">
		<p class="showcase-caption" in:fly={{ y: 12, duration: 600, delay: 950, easing: cubicOut }}>
			<span class="showcase-eyebrow">Coming Soon</span>
			<span class="showcase-title">Physical Cards</span>
		</p>
		<div class="card-fan" in:fly={{ y: 24, duration: 700, delay: 1100, easing: cubicOut }}>
			{#each fanCards as card, i (i)}
				<div
					class="fan-card"
					class:is-hero={card.hero}
					style="--rot: {card.rot}deg; --x: {card.x}; --y: {card.y}; --z: {card.z}; aspect-ratio: {card.ratio};"
				>
					<img class="fan-img" src={card.src} alt="" loading="lazy" />
				</div>
			{/each}
		</div>
	</aside>
</HeroLayout>

<style>
	.card-showcase {
		position: fixed;
		top: 50%;
		/* Center within the right half of the screen (split layout). */
		left: 72%;
		transform: translate(-50%, -50%);
		z-index: 2;
		display: none;
		flex-direction: column;
		align-items: center;
		gap: 4px;
		pointer-events: none;
		/* Single source of truth for the fan's scale. Everything below is
		   derived from this, so the whole hand grows/shrinks together and
		   stays well-proportioned from laptop to ultrawide. */
		--card-w: clamp(10rem, 12vw, 17rem);
	}

	/* Only show alongside the left-aligned menu, where there's open space. */
	@media (min-width: 1100px) {
		.card-showcase {
			display: flex;
		}
	}

	.card-fan {
		position: relative;
		width: calc(var(--card-w) * 3);
		/* Hug the raised back row so there's no dead space below the caption. */
		height: calc(var(--card-w) * 2.3);
		/* Push the cards down a bit, away from the caption. */
		margin-top: calc(var(--card-w) * 0.18);
	}

	.fan-card {
		position: absolute;
		bottom: 0;
		left: 50%;
		z-index: var(--z, 1);
		width: var(--card-w);
		margin-left: calc(var(--card-w) / -2);
		transform-origin: bottom center;
		transform: translateX(calc(var(--x) * var(--card-w)))
			translateY(calc(var(--y) * var(--card-w))) rotate(var(--rot));
		border-radius: 0.75rem;
		overflow: hidden;
		background: #0a0b16;
		border: 1px solid rgba(255, 215, 107, 0.35);
		box-shadow:
			0 12px 30px rgba(0, 0, 0, 0.55),
			0 2px 8px rgba(0, 0, 0, 0.4);
		transition:
			transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1),
			aspect-ratio 360ms ease;
	}

	.fan-card .fan-img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		/* Whole card stays visible (border and all). */
		object-fit: contain;
		object-position: center;
	}

	/* The hero card sits front-most with a subtle gold ring. */
	.fan-card.is-hero {
		box-shadow:
			0 18px 40px rgba(0, 0, 0, 0.6),
			0 0 0 1px rgba(255, 215, 107, 0.5);
	}

	/* Gently spread both rows on hover of the whole showcase. */
	.card-showcase:hover .fan-card {
		transform: translateX(calc(var(--x) * var(--card-w) * 1.16))
			translateY(calc(var(--y) * var(--card-w) - var(--card-w) * 0.05))
			rotate(calc(var(--rot) * 1.1));
	}

	.showcase-caption {
		position: relative;
		z-index: 10;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.3rem;
		/* Nudge the text up a little, closer to the top (scales with the fan). */
		margin: 0 0 calc(var(--card-w) * -0.07);
		transform: translateY(calc(var(--card-w) * -0.07));
		text-align: center;
	}

	.showcase-eyebrow {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: var(--tracking-brand-xl);
		font-size: clamp(1.5rem, 2.4vw, 3.25rem);
		font-weight: 600;
		color: var(--color-brand-gold);
		text-shadow: 0 2px 10px rgba(0, 0, 0, 0.8);
	}

	.showcase-title {
		font-family: var(--font-script);
		font-size: clamp(1.85rem, 2.6vw, 3.5rem);
		line-height: 1;
		color: #fffaee;
		text-shadow:
			0 2px 0 rgba(0, 0, 0, 0.5),
			0 4px 18px rgba(0, 0, 0, 0.85);
	}

	@media (prefers-reduced-motion: reduce) {
		.card-showcase:hover .fan-card {
			transform: translateX(calc(var(--x) * var(--card-w)))
				translateY(calc(var(--y) * var(--card-w))) rotate(var(--rot));
		}
	}
</style>
