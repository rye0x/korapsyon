<script lang="ts">
	import { fade } from 'svelte/transition';
	import { projectArt } from '$lib/card-art';

	interface Props {
		projectName: string;
		result: 'success' | 'failure';
		cost: number;
		kickback: number;
		votes: Array<{ name: string; vote: 'support' | 'oppose' }>;
	}

	let { projectName, result, cost, kickback, votes }: Props = $props();

	const isPassed = $derived(result === 'success');
</script>

<div
	in:fade={{ duration: 250 }}
	class="grid items-center gap-6 p-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-10 lg:grid-cols-1 lg:gap-6 xl:grid-cols-[auto_minmax(0,1fr)]"
>
	<img
		src={projectArt(projectName)?.image}
		alt=""
		width="800"
		height="1372"
		class="mx-auto h-auto max-h-[52vh] w-auto max-w-[45vw] lg:max-h-[32vh] xl:max-h-[52vh] {isPassed ? '' : 'grayscale'}"
	/>
	<div>
		<h1
			class="text-5xl font-extrabold tracking-tight break-words sm:text-6xl {isPassed
				? 'text-good'
				: 'text-corrupt'}"
		>
			{isPassed ? 'Aprobado' : 'Tinanggihan'}
		</h1>
		<p class="brand-label mt-1 text-2xl sm:text-3xl">{projectName}</p>
		<p class="mt-2 text-xl">Halaga {cost}, kickback {kickback}</p>
		<ul class="divide-border mt-4 max-w-md divide-y text-lg">
			{#each votes as v, i (i)}
				<li class="flex justify-between gap-6 py-1">
					<span>{v.name}</span>
					<span class="brand-label {v.vote === 'support' ? 'text-good' : 'text-corrupt'}">
						{v.vote === 'support' ? 'Sang-ayon' : 'Tutol'}
					</span>
				</li>
			{/each}
		</ul>
	</div>
</div>
