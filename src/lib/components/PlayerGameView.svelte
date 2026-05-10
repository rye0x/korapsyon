<script lang="ts">
	import { gameStore, PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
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
		<!-- Role details (text only). Portrait PNG is reserved for the View Role dialog. -->
		<div class="border-border/60 bg-card text-card-foreground space-y-3 rounded-xl border p-4 shadow-card">
			<div class="flex items-center justify-between gap-2">
				<h3 class="brand-display text-xl">{localRole.name}</h3>
				<span class="brand-label text-muted-foreground text-[0.65rem]">
					{localRole.alignment === 'good'
						? 'Good'
						: localRole.alignment === 'corrupt'
							? 'Corrupt'
							: 'Neutral'}
				</span>
			</div>
			<p class="text-foreground/85 text-sm leading-relaxed italic">
				{localRole.description}
			</p>
			{#if localRole.abilities.length > 0}
				<div class="space-y-2">
					<h4 class="brand-label text-foreground text-xs">Abilities</h4>
					<ul class="space-y-1.5">
						{#each localRole.abilities as ability}
							<li class="text-muted-foreground flex items-start gap-2 text-sm">
								<span class="bg-brand-gold mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"></span>
								<span>{ability}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</div>

		<TrackerStrip
			trackers={gameStore.trackers}
			showPublic={isGoodPolitician}
			showCorrupt={isCorrupt}
			label={isGoodPolitician ? 'Your Progress' : isCorrupt ? 'Corruption Fund' : ''}
		/>

		{#if isLocalPresident}
			<!-- Presidential powers (text only). Portrait reserved for the View Role dialog. -->
			<div class="border-[color:var(--color-brand-gold)]/30 bg-card text-card-foreground space-y-3 rounded-xl border p-4 shadow-card">
				<div class="flex items-center justify-between gap-2">
					<h3 class="brand-display text-xl">{PRESIDENT_INFO.name}</h3>
					<span class="brand-label text-[color:var(--color-brand-gold-dark)] text-[0.65rem]">
						In Office
					</span>
				</div>
				<p class="text-foreground/85 text-sm leading-relaxed italic">
					{PRESIDENT_INFO.description}
				</p>
				{#if PRESIDENT_INFO.abilities.length > 0}
					<div class="space-y-2">
						<h4 class="brand-label text-foreground text-xs">Presidential Powers</h4>
						<ul class="space-y-1.5">
							{#each PRESIDENT_INFO.abilities as ability}
								<li class="text-muted-foreground flex items-start gap-2 text-sm">
									<span class="bg-brand-gold mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"></span>
									<span>{ability}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			</div>
		{/if}

{#if gameStore.project.phase !== 'idle'}
			<div class="bg-muted/30 space-y-2 rounded-lg border p-4">
				<h4 class="brand-display flex items-center gap-2 text-base">
					<Briefcase class="text-brand-gold-dark h-4 w-4" />
					Project Status
				</h4>
				{#if gameStore.project.phase === 'president-selecting' && isLocalPresident}
					<p class="text-sm font-medium text-[color:var(--color-brand-gold-dark)] italic">
						You are selecting a project. Check the dialog.
					</p>
				{:else if gameStore.project.phase === 'president-selecting'}
					<p class="text-muted-foreground text-sm italic">The President is selecting a project…</p>
				{:else if gameStore.project.phase === 'committee-alerted' && gameStore.project.selectedProject}
					{@const isOnCommittee = gameStore.project.committeeIds.includes(localId)}
					{#if isOnCommittee}
						<div
							class="rounded-lg border border-[color:var(--color-brand-indigo)]/30 bg-[color:var(--color-brand-indigo)]/8 p-3 text-sm text-[color:var(--color-brand-indigo)]"
						>
							<p class="brand-label">You are on the committee</p>
							<p class="text-foreground/80 mt-1 italic">
								Project · {gameStore.project.selectedProject.name}
							</p>
							<p class="text-muted-foreground italic">Waiting for moderator to start voting…</p>
						</div>
					{:else}
						<p class="text-muted-foreground text-sm italic">
							A committee has been selected. Waiting for voting…
						</p>
					{/if}
				{:else if gameStore.project.phase === 'voting'}
					<p class="text-muted-foreground text-sm italic">Committee is voting on the project…</p>
				{:else if gameStore.project.phase === 'committee-selection'}
					<p class="text-muted-foreground text-sm italic">Moderator is selecting the committee…</p>
				{/if}
			</div>
		{/if}
	</div>
{:else}
	<div class="flex min-h-[200px] items-center justify-center">
		<Loader2 class="text-brand-gold-dark h-8 w-8 animate-spin" />
	</div>
{/if}
