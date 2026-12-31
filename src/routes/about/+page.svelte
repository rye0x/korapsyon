<script lang="ts">
	import { onMount } from 'svelte';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import seal from '$lib/assets/seal.webp';
	import { attachScopedUiSounds } from '$lib/sounds';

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

	let containerEl: HTMLElement;

	onMount(() => attachScopedUiSounds(containerEl));
</script>

<svelte:head>
	<title>Credits | Korapsyon</title>
	<meta name="description" content="About Korapsyon, a Math 197 (Game Theory) project." />
</svelte:head>

<main bind:this={containerEl} class="page">
	<PageHeader title="Credits" />

	<div class="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] lg:gap-16">
		<div class="max-w-[65ch] space-y-8 text-lg">
			<section class="space-y-3">
				<h2 class="text-3xl">The project</h2>
				<p>
					This site accompanies our work for Math 197, Game Theory. It is a small interactive project
					focused on incentives, equilibria, and how local choices can produce surprising global
					outcomes.
				</p>
				<p>
					The gameplay is inspired by Werewolf (social deduction) and similar party games, reframed as
					a game theory experiment. Roles encode private information; the public discussion encodes
					the strategy.
				</p>
			</section>

			<section>
				<h2 class="mb-3 text-3xl">Contributors</h2>
				<ul class="gap-x-8 sm:columns-2">
					{#each CONTRIBUTORS as name (name)}
						<li class="py-0.5">{name}</li>
					{/each}
				</ul>
				<p class="mt-4"><strong>Adviser:</strong> Paul Samuel Ignacio</p>
			</section>
		</div>

		<section class="panel self-start p-6">
			<img src={seal} alt="The Korapsyon seal" width="512" height="512" class="mx-auto mb-6 h-auto w-44" />
			<h2 class="mb-4 text-2xl">What the seal means</h2>
			<dl class="space-y-4">
				<div>
					<dt class="brand-label text-lg">The eye</dt>
					<dd>
						Oversight. In Korapsyon, every action leaves a trace. The question is who is reading them.
					</dd>
				</div>
				<div>
					<dt class="brand-label text-lg">The rays</dt>
					<dd>
						The Philippine sun's eight rays, one for each of eight provinces, tie the game to a
						national story of accountability and pride.
					</dd>
				</div>
				<div>
					<dt class="brand-label text-lg">CXCVIII</dt>
					<dd>The batch number, 198, written in Roman numerals.</dd>
				</div>
			</dl>
		</section>
	</div>

	<footer class="mt-14 text-sm">
		© {new Date().getFullYear()} Math CXCVIII, Korapsyon. All rights reserved. Developed by rye0x.
	</footer>
</main>
