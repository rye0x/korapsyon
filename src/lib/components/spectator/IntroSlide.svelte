<script lang="ts">
	import { fade, fly } from 'svelte/transition';

	interface Props {
		slideIndex: 0 | 1 | 2;
		teamLabel: string;
		players: string[];
	}

	let { slideIndex, teamLabel, players }: Props = $props();

	const teamConfig = $derived(() => {
		if (slideIndex === 0) return { color: 'text-emerald-400', border: 'border-emerald-500/40', bg: 'bg-[#0a1a10]/40', subtitle: 'Guardians of the Public Trust' };
		if (slideIndex === 1) return { color: 'text-brand-crimson', border: 'border-brand-crimson/40', bg: 'bg-[#1a0a08]/40', subtitle: 'Servants of Self-Interest' };
		return { color: 'text-sky-400', border: 'border-sky-500/40', bg: 'bg-sky-950/40', subtitle: 'Voice of the People' };
	});
</script>

<div
	transition:fade={{ duration: 500 }}
	class="flex flex-col items-center justify-center text-center p-8"
>
	<div class="rounded-2xl border {teamConfig().border} {teamConfig().bg} p-8 max-w-lg w-full shadow-2xl space-y-6">
		<div>
			<p class="text-xs tracking-[0.25em] uppercase text-muted-foreground mb-1">Introducing</p>
			<h2 class="text-4xl font-black {teamConfig().color} tracking-tight">{teamLabel}</h2>
			<p class="text-sm italic text-muted-foreground mt-1">{teamConfig().subtitle}</p>
		</div>

		<div class="grid gap-2">
			{#each players as name, i}
				<div
					in:fly={{ y: 10, delay: i * 80, duration: 300 }}
					class="rounded-lg border {teamConfig().border} bg-background/30 px-4 py-2 text-sm font-medium"
				>
					{name}
				</div>
			{/each}
		</div>

		<p class="text-xs text-muted-foreground opacity-60">
			{players.length} member{players.length !== 1 ? 's' : ''}
		</p>
	</div>
</div>
