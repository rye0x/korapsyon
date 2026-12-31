<script lang="ts">
	import { fade } from 'svelte/transition';
	import { ROLE_ART } from '$lib/card-art';
	import type { RoleType, RoleAlignment } from '$lib/types/game';

	interface Props {
		roleType: RoleType;
		roleName: string;
		alignment: RoleAlignment;
		teamLabel: string;
		players: string[];
	}

	let { roleType, roleName, alignment, teamLabel, players }: Props = $props();
</script>

<div in:fade={{ duration: 250 }} class="slide" class:corrupt={alignment === 'corrupt'}>
	<img src={ROLE_ART[roleType]} alt={roleName} width="900" height="1260" />
	<div>
		<p>{teamLabel}</p>
		<h1>{roleName}</h1>
		<ul>
			{#each players as player, i (i)}<li>{player}</li>{/each}
		</ul>
	</div>
</div>

<style>
	.slide {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(2rem, 6vw, 7rem);
		height: 100%;
		padding: 5vh 7vw;
		background: radial-gradient(circle at 26% 46%, #3570bb 0%, #123058 38%, #060a10 85%);
		color: var(--bone);
	}

	.corrupt {
		background: radial-gradient(circle at 26% 46%, #c41a22 0%, #56070c 38%, #0a0506 85%);
	}

	img {
		width: auto;
		max-width: 38vw;
		height: auto;
		max-height: 88vh;
		filter: drop-shadow(0 30px 60px rgb(0 0 0 / 0.6));
	}

	p {
		font-size: clamp(1.25rem, 2.2vw, 2.25rem);
		font-weight: 600;
	}

	h1 {
		margin-block: 0.5rem 2rem;
		font-size: clamp(3rem, 7.5vw, 8rem);
		font-weight: 900;
		line-height: 0.88;
		text-transform: uppercase;
		transform: skewX(-7deg);
		transform-origin: left bottom;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.6rem;
	}

	li {
		padding: 0.4rem 1.1rem;
		border-radius: 0.3rem;
		background: rgb(6 9 12 / 0.72);
		font-family: var(--font-display);
		font-size: clamp(1.5rem, 2.6vw, 2.75rem);
		font-weight: 800;
		transform: skewX(-7deg);
	}

	@media (max-width: 800px) {
		.slide {
			grid-template-columns: minmax(0, 1fr);
			justify-items: center;
			text-align: center;
		}

		img {
			max-height: 45svh;
		}

		ul {
			justify-content: center;
		}
	}
</style>
