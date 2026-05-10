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
	transition:fade={{ duration: 350 }}
	class="flex h-full w-full flex-col items-center justify-center gap-4 px-6 py-5 text-center"
>
	<p
		in:fly={{ y: -6, duration: 300 }}
		class="brand-label text-xs tracking-[0.32em] text-muted-foreground"
	>
		BOTO SA PROYEKTO
	</p>

	<h1
		in:fly={{ y: 8, duration: 350, delay: 60 }}
		class="brand-display max-w-3xl text-3xl uppercase leading-tight sm:text-4xl"
		style="color: var(--color-brand-navy);"
	>
		{projectName}
	</h1>

	<div class="flex items-center gap-2">
		{#if result === 'success'}
			<CheckCircle class="h-7 w-7 text-emerald-700" />
			<span
				class="brand-label text-xl font-bold uppercase tracking-[0.2em] text-emerald-700 sm:text-2xl"
			>Aprobado</span>
		{:else}
			<XCircle class="h-7 w-7" style="color: var(--color-brand-crimson);" />
			<span
				class="brand-label text-xl font-bold uppercase tracking-[0.2em] sm:text-2xl"
				style="color: var(--color-brand-crimson);"
			>Tinanggihan</span>
		{/if}
	</div>

	<div class="flex items-center justify-center gap-6 text-sm">
		<div>
			<p class="brand-label text-[0.6rem] text-muted-foreground">Halaga ng Proyekto</p>
			<p class="font-mono text-2xl font-bold" style="color: var(--color-brand-gold-dark);">{cost}</p>
		</div>
		<div class="h-8 w-px bg-border"></div>
		<div>
			<p class="brand-label text-[0.6rem] text-muted-foreground">Kickback</p>
			<p class="font-mono text-2xl font-bold" style="color: var(--color-brand-crimson);">{kickback}</p>
		</div>
	</div>

	<div class="w-full max-w-md space-y-1.5">
		<p class="brand-label text-[0.6rem] text-muted-foreground">Boto ng Komite</p>
		<div class="grid gap-1">
			{#each votes as v, i}
				<div
					in:fly={{ x: -10, delay: i * 60, duration: 250 }}
					class="flex items-center justify-between rounded-md border bg-card px-3 py-1.5 text-sm shadow-card
						{v.vote === 'support'
							? 'border-emerald-700/30'
							: 'border-[color:var(--color-brand-crimson)]/30'}"
				>
					<span class="text-foreground">{v.name}</span>
					<span
						class="brand-label text-xs uppercase tracking-wide"
						style="color: {v.vote === 'support' ? '#0f5132' : 'var(--color-brand-crimson)'};"
					>
						{v.vote === 'support' ? 'Sang-ayon' : 'Tutol'}
					</span>
				</div>
			{/each}
		</div>
		<p class="text-xs text-muted-foreground text-right">
			{supportVotes.length} sang-ayon · {opposeVotes.length} tutol
		</p>
	</div>

	<p class="text-sm italic text-muted-foreground">"{flavor}"</p>
</div>
