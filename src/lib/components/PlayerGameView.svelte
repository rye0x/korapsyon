<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import RoleCard from '$lib/components/RoleCard.svelte';
	import PresidentCard from '$lib/components/PresidentCard.svelte';
	import TrackerStrip from '$lib/components/TrackerStrip.svelte';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	const localId = $derived(roomStore.localParticipant?.id ?? '');
	const localRole = $derived(gameStore.localRole);
	const isCorrupt = $derived(localRole?.type === 'corrupt-politician');
	const isCoa = $derived(localRole?.type === 'coa');
	const isGoodPolitician = $derived(localRole?.type === 'good-politician');
	const isLocalPresident = $derived(
		gameStore.presidentId != null && gameStore.presidentId === localId
	);
</script>

{#if localRole}
	<div class="space-y-4">
		<RoleCard role={localRole} />

		<TrackerStrip
			trackers={gameStore.trackers}
			showPublic={isGoodPolitician}
			showCorrupt={isCorrupt}
			label={isGoodPolitician ? 'Your Progress' : isCorrupt ? 'Corruption Fund' : ''}
		/>

		{#if isLocalPresident}
			<PresidentCard />
		{/if}

		{#if isCoa && gameStore.coaSilencedThisYear}
			<div class="rounded-lg border border-red-400/50 bg-red-500/10 p-3 text-sm text-red-500 font-medium">
				You have been <strong>silenced</strong> this round. You cannot speak during Discussion.
			</div>
		{/if}

		{#if gameStore.project.phase !== 'idle'}
			<div class="rounded-lg border p-4 space-y-2">
				<h4 class="font-medium flex items-center gap-2">
					<Briefcase class="h-4 w-4" />
					Project Status
				</h4>
				{#if gameStore.project.phase === 'president-selecting' && isLocalPresident}
					<p class="text-sm text-amber-500 font-medium">You are selecting a project. Check the dialog.</p>
				{:else if gameStore.project.phase === 'president-selecting'}
					<p class="text-sm text-muted-foreground">The President is selecting a project...</p>
				{:else if gameStore.project.phase === 'committee-alerted' && gameStore.project.selectedProject}
					{@const isOnCommittee = gameStore.project.committeeIds.includes(localId)}
					{#if isOnCommittee}
						<div class="rounded-lg bg-blue-500/10 p-3 text-sm text-blue-500">
							<p class="font-medium">You are on the committee!</p>
							<p class="mt-1">Project: {gameStore.project.selectedProject.name}</p>
							<p>Waiting for moderator to start voting...</p>
						</div>
					{:else}
						<p class="text-sm text-muted-foreground">A committee has been selected. Waiting for voting...</p>
					{/if}
				{:else if gameStore.project.phase === 'voting'}
					<p class="text-sm text-muted-foreground">Committee is voting on the project...</p>
				{:else if gameStore.project.phase === 'committee-selection'}
					<p class="text-sm text-muted-foreground">Moderator is selecting the committee...</p>
				{/if}
			</div>
		{/if}
	</div>
{:else}
	<div class="flex min-h-[200px] items-center justify-center">
		<Loader2 class="h-8 w-8 animate-spin text-muted-foreground" />
	</div>
{/if}
