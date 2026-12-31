<script lang="ts">
	import type { PlayerGameState } from '$lib/types/game';

	interface Props {
		playerState: PlayerGameState;
		year: number;
	}

	let { playerState, year }: Props = $props();

	const eliminated = $derived(playerState.status === 'eliminated');
</script>

<section class="space-y-4 py-6">
	<h1 class="text-corrupt text-6xl font-extrabold tracking-tight">
		{eliminated ? "You're out" : "You're in jail"}
	</h1>
	{#if eliminated}
		<p class="text-xl">
			You are out of the game for good. You can no longer speak, vote, or act. Stay and watch how it
			ends.
		</p>
	{:else}
		<p class="text-xl">
			<span class="figure text-3xl">{playerState.jailYearsRemaining}</span>
			{playerState.jailYearsRemaining === 1 ? 'year' : 'years'} left. Until then you cannot vote, speak
			in Discussion, or use abilities, and you do not pay into the Kaban ng Bayan.
		</p>
	{/if}
	<p>Strikes: {playerState.strikes} of 2. It is Year {year}.</p>
</section>
