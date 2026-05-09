<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import { spectatorFlavor } from '$lib/spectator-flavor';
	import CheckCircle from '@lucide/svelte/icons/check-circle';
	import XCircle from '@lucide/svelte/icons/x-circle';

	interface Props {
		projectName: string;
		result: 'success' | 'failure';
		cost: number;
		kickback: number;
		votes: Array<{ name: string; vote: 'support' | 'oppose' }>;
	}

	let { projectName, result, cost, kickback, votes }: Props = $props();

	const flavor = $derived(spectatorFlavor('project-outcome'));
	const supportVotes = $derived(votes.filter((v) => v.vote === 'support'));
	const opposeVotes = $derived(votes.filter((v) => v.vote === 'oppose'));
</script>

<div
	transition:fade={{ duration: 400 }}
	class="flex flex-col items-center justify-center p-6 w-full max-w-lg"
>
	<div class="rounded-2xl border bg-background/40 p-6 w-full shadow-2xl space-y-5
		{result === 'success' ? 'border-emerald-500/40' : 'border-brand-crimson/40'}">

		<div class="text-center space-y-1">
			<p class="text-xs tracking-[0.2em] uppercase text-muted-foreground">Project Vote</p>
			<h2 class="text-2xl font-bold">{projectName}</h2>
		</div>

		<div class="flex items-center justify-center gap-2">
			{#if result === 'success'}
				<CheckCircle class="h-6 w-6 text-emerald-400" />
				<span class="text-xl font-bold text-emerald-400">APPROVED</span>
			{:else}
				<XCircle class="h-6 w-6 text-brand-crimson" />
				<span class="text-xl font-bold text-brand-crimson">REJECTED</span>
			{/if}
		</div>

		<div class="grid grid-cols-2 gap-3 text-center">
			<div class="rounded-lg border bg-muted/30 p-3">
				<p class="text-xs text-muted-foreground">Project Cost</p>
				<p class="text-lg font-bold font-mono text-brand-gold-dark">{cost}</p>
			</div>
			<div class="rounded-lg border bg-muted/30 p-3">
				<p class="text-xs text-muted-foreground">Kickback</p>
				<p class="text-lg font-bold font-mono text-brand-crimson">{kickback}</p>
			</div>
		</div>

		<div class="space-y-2">
			<p class="text-xs font-medium text-muted-foreground uppercase tracking-wide">Committee Votes</p>
			<div class="grid gap-1.5">
				{#each votes as v, i}
					<div
						in:fly={{ x: -10, delay: i * 60, duration: 250 }}
						class="flex items-center justify-between rounded-md px-3 py-1.5 text-sm
							{v.vote === 'support' ? 'bg-[#0a1a10]/40 border border-emerald-500/20' : 'bg-[#1a0a08]/40 border border-brand-crimson/20'}"
					>
						<span>{v.name}</span>
						<span class="font-semibold capitalize {v.vote === 'support' ? 'text-emerald-400' : 'text-brand-crimson'}">
							{v.vote}
						</span>
					</div>
				{/each}
			</div>
			<p class="text-xs text-muted-foreground text-right">
				{supportVotes.length} support · {opposeVotes.length} oppose
			</p>
		</div>

		<p class="text-xs italic text-center text-muted-foreground">"{flavor}"</p>
	</div>
</div>
