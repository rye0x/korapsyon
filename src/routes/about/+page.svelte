<script lang="ts">
	import GameBar from '$lib/components/GameBar.svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import TitleBackdrop from '$lib/components/TitleBackdrop.svelte';
	import seal from '$lib/assets/tcg/seal.webp';
	import { gamepad } from '$lib/gamepad.svelte';
	import { playSelect } from '$lib/sounds';

	const CONTRIBUTORS = [
		'Genesis Eron Acosta',
		'Jerome Kenneth Aguilar',
		'Joshua David Agustin',
		'Jerome Alberto',
		'Gerry Aldueza',
		'Jemaima Kaira Anggaco',
		'Noreen Dyan Arachea',
		'Amber May Bagtang',
		'Eunice Michaela Basa',
		'Bea Andrea Cabaluna',
		'Clyde Julius Ceniedo',
		'Ryanne Andrei Concepcion',
		'Maria Aliana Domingo',
		'Mirachelle Escalante',
		'Nico Guevarra',
		'Melle Jefferson Larua',
		'Roccelli Maria Pascual',
		'Mikaela Ramilo',
		'Jonel Edward Rebutiaco',
		'Lalaine Santarpio',
		'Rica Sungduan',
		'Aleja Jeremiah Talaue',
		'Krista Janelle Zamora'
	];

	const SEAL_PARTS = [
		{
			name: 'The eye',
			meaning:
				'Oversight. In Korapsyon, every action leaves a trace. The question is who is reading them.'
		},
		{
			name: 'The rays',
			meaning:
				"The Philippine sun's eight rays, one for each of eight provinces, tie the game to a national story of accountability and pride."
		},
		{ name: 'CXCVIII', meaning: 'The batch number, 198, written in Roman numerals.' }
	];

	const TABS = ['The team', 'The project', 'The seal'] as const;

	let tab = $state(0);

	function choose(index: number): void {
		const next = (index + TABS.length) % TABS.length;
		if (next === tab) return;
		playSelect();
		tab = next;
	}

	function handleKeydown(e: KeyboardEvent): void {
		if (e.altKey || e.ctrlKey || e.metaKey) return;
		if (e.key === 'ArrowRight') choose(tab + 1);
		else if (e.key === 'ArrowLeft') choose(tab - 1);
	}

	$effect(() =>
		gamepad.on((button) => {
			if (button === 'right') choose(tab + 1);
			else if (button === 'left') choose(tab - 1);
		})
	);
</script>

<svelte:head>
	<title>Credits | Korapsyon</title>
	<meta name="description" content="About Korapsyon, a Math 197 (Game Theory) project." />
</svelte:head>

<svelte:window onkeydown={handleKeydown} />

<main class="screen">
	<div class="scene"><TitleBackdrop /></div>

	<div class="head">
		<PageHeader title="Credits" />
		<div class="tabs" role="group" aria-label="Credits sections">
			{#each TABS as name, i (name)}
				<button type="button" class="tab" aria-pressed={i === tab} onclick={() => choose(i)}
					>{name}</button
				>
			{/each}
		</div>
	</div>

	<div class="body">
		{#if tab === 0}
			<div class="team">
				<dl class="leads">
					<div class="lead red">
						<dt>Adviser</dt>
						<dd>Paul Samuel Ignacio</dd>
					</div>
					<div class="lead ivory">
						<dt>Website</dt>
						<dd class="handle">rye0x</dd>
					</div>
				</dl>
				<ul class="plates" aria-label="Contributors">
					{#each CONTRIBUTORS as name (name)}<li>{name}</li>{/each}
				</ul>
			</div>
		{:else if tab === 1}
			<div class="project">
				<p class="big">A Math 197, Game Theory project by Math CXCVIII</p>
				<div class="columns">
					<p>
						This site accompanies our work for Math 197, Game Theory. It is a small interactive
						project focused on incentives, equilibria, and how local choices can produce surprising
						global outcomes.
					</p>
					<p>
						The gameplay is inspired by Werewolf (social deduction) and similar party games,
						reframed as a game theory experiment. Roles encode private information; the public
						discussion encodes the strategy.
					</p>
				</div>
				<p class="legal">
					© {new Date().getFullYear()} Math CXCVIII, Korapsyon. All rights reserved.
				</p>
			</div>
		{:else}
			<div class="seal">
				<img src={seal} alt="The Korapsyon seal" width="512" height="512" />
				<dl>
					{#each SEAL_PARTS as part (part.name)}
						<div>
							<dt>{part.name}</dt>
							<dd>{part.meaning}</dd>
						</div>
					{/each}
				</dl>
			</div>
		{/if}
	</div>

	<GameBar actions={[{ label: 'Switch', keys: ['←', '→'], pad: '✛' }]} />
</main>

<style>
	.screen {
		--edge: clamp(1.25rem, 3.5vw, 3.5rem);
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-rows: auto 1fr auto;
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

	.scene::after {
		content: '';
		position: absolute;
		inset: 0;
		background: rgb(3 5 7 / 0.66);
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		justify-content: space-between;
		gap: 1rem 2rem;
		padding: max(1.5rem, env(safe-area-inset-top)) var(--edge) 0;
	}

	.tabs {
		display: flex;
		gap: 0.5rem;
	}

	.tab {
		min-height: 2.75rem;
		padding: 0 1.1rem;
		border-radius: 0.3rem;
		background: #2a343c;
		color: rgb(233 226 211 / 0.8);
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 900;
		text-transform: uppercase;
		white-space: nowrap;
		transform: skewX(-7deg);
		transition:
			background-color 150ms ease,
			transform 160ms var(--ease-out-strong);
	}

	.tab[aria-pressed='true'] {
		background: var(--blood);
		box-shadow: 0 0 0 3px var(--bone);
		color: #fff;
	}

	.tab:active {
		transform: skewX(-7deg) scale(0.97);
	}

	.body {
		display: grid;
		align-items: center;
		width: min(100%, 84rem);
		margin-inline: auto;
		padding: 2rem calc(var(--edge) + 0.75rem);
	}

	/* The team: one plate a name, in the panels of the main menu. */
	.team {
		display: grid;
		gap: 0.75rem;
	}

	.leads {
		display: grid;
		grid-template-columns: 1.6fr 1fr;
		gap: 0.75rem;
	}

	.lead {
		display: grid;
		align-content: end;
		min-height: clamp(6.5rem, 17svh, 9.5rem);
		padding: 0.9rem 1.4rem;
		border-radius: 0.35rem;
		box-shadow: 0 14px 30px rgb(0 0 0 / 0.5);
		transform: skewX(-7deg);
	}

	.red {
		background: linear-gradient(160deg, #c41a22, #5e070c);
	}

	.ivory {
		background: linear-gradient(160deg, #efe7d6, #b9ac92);
		color: #15181b;
	}

	.lead dt {
		font-weight: 600;
	}

	.lead dd {
		font-family: var(--font-display);
		font-size: clamp(1.75rem, 4.4vw, 4rem);
		font-weight: 900;
		line-height: 0.92;
		text-transform: uppercase;
	}

	.lead .handle {
		text-transform: none;
	}

	.plates {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.5rem 0.75rem;
	}

	.plates li {
		display: flex;
		align-items: center;
		min-height: clamp(2.5rem, 6.6svh, 3.75rem);
		padding: 0.25rem 1.1rem;
		border-left: 4px solid var(--blood);
		border-radius: 0.25rem;
		background: rgb(16 22 28 / 0.88);
		font-family: var(--font-display);
		font-size: clamp(1.125rem, 1.7vw, 1.5rem);
		font-weight: 800;
		line-height: 1;
		text-transform: uppercase;
		transform: skewX(-7deg);
	}

	.big {
		max-width: 18ch;
		font-family: var(--font-display);
		font-size: clamp(2.5rem, 6.5vw, 5.5rem);
		font-weight: 900;
		line-height: 0.95;
		text-transform: uppercase;
	}

	.columns {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 34rem));
		gap: 1.5rem 3rem;
		margin: 2.25rem 0;
		font-size: 1.125rem;
		line-height: 1.65;
	}

	.legal {
		color: rgb(233 226 211 / 0.75);
		font-size: 0.9375rem;
	}

	.seal {
		display: grid;
		grid-template-columns: auto minmax(0, 34rem);
		align-items: center;
		justify-content: center;
		gap: clamp(2rem, 6vw, 6rem);
	}

	.seal img {
		width: clamp(12rem, 52svh, 28rem);
		height: auto;
		filter: drop-shadow(0 24px 50px rgb(0 0 0 / 0.7));
	}

	.seal dl {
		display: grid;
		gap: 2rem;
	}

	.seal dt {
		font-family: var(--font-display);
		font-size: clamp(1.75rem, 3.4vw, 2.75rem);
		font-weight: 900;
		line-height: 1;
		text-transform: uppercase;
	}

	.seal dd {
		margin-top: 0.4rem;
		font-size: 1.125rem;
		line-height: 1.6;
	}

	@media (max-width: 1000px) {
		.plates {
			grid-template-columns: repeat(3, 1fr);
		}
	}

	@media (max-width: 720px) {
		.tabs {
			width: 100%;
		}

		.tab {
			flex: 1;
			padding: 0 0.5rem;
			font-size: 1.125rem;
		}

		.body {
			padding-block: 1.25rem;
		}

		.lead {
			min-height: 4.75rem;
			padding: 0.6rem 0.9rem;
		}

		.plates {
			grid-template-columns: repeat(2, 1fr);
			gap: 0.25rem 0.5rem;
		}

		.plates li {
			min-height: 2.2rem;
			padding: 0.05rem 0.6rem;
			font-size: 1rem;
		}

		.columns,
		.seal {
			grid-template-columns: minmax(0, 1fr);
			justify-items: center;
		}

		.seal img {
			width: 11rem;
		}

		.seal dl {
			gap: 1.25rem;
		}
	}
</style>
