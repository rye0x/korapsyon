<script lang="ts">
	import type { PlayerGameState } from '$lib/types/game';
	import Shield from '@lucide/svelte/icons/shield';
	import Skull from '@lucide/svelte/icons/skull';

	interface Props {
		playerState: PlayerGameState;
		year: number;
	}

	let { playerState, year }: Props = $props();

	const eliminated = $derived(playerState.status === 'eliminated');
</script>

<div
	class="bg-background/95 fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center backdrop-blur"
>
	{#if eliminated}
		<div
			class="mb-6 rounded-full border border-[color:var(--color-brand-crimson)]/40 bg-[color:var(--color-brand-crimson)]/10 p-6"
		>
			<Skull class="h-16 w-16 text-[color:var(--color-brand-crimson)]" />
		</div>
		<h1 class="brand-display mb-2 text-5xl text-[color:var(--color-brand-crimson)]">Eliminated</h1>
		<p class="text-muted-foreground mb-6 max-w-md italic">
			You have been permanently removed from the game. You can no longer speak, vote, or take any
			actions. Please wait until the game ends.
		</p>
	{:else}
		<div
			class="mb-6 rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/10 p-6"
		>
			<Shield class="h-16 w-16 text-[color:var(--color-brand-gold-dark)]" />
		</div>
		<h1 class="brand-display mb-2 text-5xl text-[color:var(--color-brand-gold-dark)]">Jailed</h1>
		<p class="text-muted-foreground mb-6 max-w-md italic">
			You are serving time in jail. While jailed you lose <strong class="text-foreground"
				>all privileges</strong
			> — no voting, no discussion, no abilities, no tax contribution to the Kaban ng Bayan.
		</p>
		<div class="mb-6 flex flex-col items-center gap-1">
			<span class="brand-label text-muted-foreground text-[0.65rem]">Years remaining</span>
			<span class="brand-display text-7xl text-[color:var(--color-brand-gold-dark)]">
				{playerState.jailYearsRemaining}
			</span>
		</div>
	{/if}

	<div class="brand-label text-muted-foreground flex flex-col items-center gap-0.5 text-[0.65rem]">
		<span>Strikes · <span class="text-foreground">{playerState.strikes}/2</span></span>
		<span>Year · <span class="text-foreground">{year}</span></span>
	</div>
</div>
