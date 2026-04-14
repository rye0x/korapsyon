<script lang="ts">
	import type { PlayerGameState } from '$lib/types/game';
	import Shield from '@lucide/svelte/icons/shield';
	import Skull from '@lucide/svelte/icons/skull';

	interface Props {
		playerState: PlayerGameState;
		roleName: string;
		year: number;
	}

	let { playerState, roleName, year }: Props = $props();

	const eliminated = $derived(playerState.status === 'eliminated');
</script>

<div class="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background/95 p-6 text-center backdrop-blur">
	{#if eliminated}
		<div class="mb-6 rounded-full bg-red-500/10 p-6">
			<Skull class="h-16 w-16 text-red-500" />
		</div>
		<h1 class="mb-2 text-4xl font-bold text-red-500">Eliminated</h1>
		<p class="mb-6 max-w-md text-muted-foreground">
			You have been permanently removed from the game. You can no longer speak, vote, or take any
			actions. Please wait until the game ends.
		</p>
	{:else}
		<div class="mb-6 rounded-full bg-amber-500/10 p-6">
			<Shield class="h-16 w-16 text-amber-500" />
		</div>
		<h1 class="mb-2 text-4xl font-bold text-amber-500">Jailed</h1>
		<p class="mb-6 max-w-md text-muted-foreground">
			You are serving time in jail. While jailed you lose <strong>all privileges</strong> — no
			voting, no discussion, no abilities, no tax contribution to the Kaban ng Bayan.
		</p>
		<div class="mb-6 flex flex-col items-center gap-1">
			<span class="text-xs uppercase tracking-wide text-muted-foreground">Years remaining</span>
			<span class="font-mono text-6xl font-bold text-amber-500">
				{playerState.jailYearsRemaining}
			</span>
		</div>
	{/if}

	<div class="flex flex-col items-center gap-0.5 text-xs text-muted-foreground">
		<span>Role: <span class="font-medium text-foreground">{roleName}</span></span>
		<span>Strikes: <span class="font-medium text-foreground">{playerState.strikes}/2</span></span>
		<span>Current Year: <span class="font-medium text-foreground">{year}</span></span>
	</div>
</div>
