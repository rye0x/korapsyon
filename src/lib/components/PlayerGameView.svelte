<script lang="ts">
	import { gameStore, PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import TrackerStrip from '$lib/components/TrackerStrip.svelte';
	import { Button } from '$lib/components/ui/button';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import FileText from '@lucide/svelte/icons/file-text';

	interface Props {
		onResumeProjectSelection?: () => void;
		onOpenCoaInbox?: () => void;
	}

	let { onResumeProjectSelection, onOpenCoaInbox }: Props = $props();

	let roleExpanded = $state(false);
	let presidentExpanded = $state(false);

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
		<div class="border-border/60 bg-card text-card-foreground rounded-xl border shadow-card overflow-hidden">
			<button
				type="button"
				class="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left active:bg-muted/50 transition-colors"
				onclick={() => (roleExpanded = !roleExpanded)}
				aria-expanded={roleExpanded}
			>
				<div class="flex items-center gap-2 min-w-0">
					<h3 class="brand-display text-base truncate">{localRole.name}</h3>
					<span
						class="brand-label shrink-0 text-[0.6rem] rounded-full px-1.5 py-0.5 {localRole.alignment ===
						'good'
							? 'bg-emerald-500/15 text-emerald-600'
							: localRole.alignment === 'corrupt'
								? 'bg-brand-crimson/15 text-brand-crimson'
								: 'bg-muted text-muted-foreground'}"
					>
						{localRole.alignment === 'good'
							? 'Good'
							: localRole.alignment === 'corrupt'
								? 'Corrupt'
								: 'Neutral'}
					</span>
				</div>
				<div class="flex items-center gap-1.5 shrink-0">
					<span class="brand-label text-muted-foreground text-[0.6rem]">
						{roleExpanded ? 'Hide' : 'View Details'}
					</span>
					<ChevronDown
						class="h-4 w-4 text-muted-foreground transition-transform {roleExpanded
							? 'rotate-180'
							: ''}"
					/>
				</div>
			</button>
			{#if roleExpanded}
				<div class="space-y-3 px-4 pb-4 border-t border-border/40 pt-3">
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
			{/if}
		</div>

		<TrackerStrip
			trackers={gameStore.trackers}
			showPublic={isGoodPolitician}
			showCorrupt={isCorrupt}
			label={isGoodPolitician ? 'Your Progress' : isCorrupt ? 'Corruption Fund' : ''}
		/>

		{#if isCoa}
			{@const reportCount = gameStore.coaInbox.length}
			<div
				class="rounded-xl border border-[color:var(--color-brand-indigo)]/30 bg-[color:var(--color-brand-indigo)]/8 p-3"
			>
				<div class="flex items-center justify-between gap-3">
					<div class="flex items-center gap-2 min-w-0">
						<FileText class="h-4 w-4 shrink-0 text-[color:var(--color-brand-indigo)]" />
						<div class="min-w-0">
							<p class="brand-label text-[color:var(--color-brand-indigo)] text-xs">Audit Logs</p>
							<p class="text-muted-foreground text-[0.7rem] italic truncate">
								{reportCount > 0
									? `${reportCount} report${reportCount === 1 ? '' : 's'} received`
									: 'No reports yet'}
							</p>
						</div>
					</div>
					<Button
						size="sm"
						variant="outline"
						class="shrink-0 gap-1.5 border-[color:var(--color-brand-indigo)]/40 text-[color:var(--color-brand-indigo)]"
						disabled={reportCount === 0}
						onclick={() => onOpenCoaInbox?.()}
					>
						<FileText class="h-4 w-4" />
						View Audit Logs
					</Button>
				</div>
			</div>
		{/if}

		{#if isLocalPresident}
			<!-- Presidential powers (text only). Portrait reserved for the View Role dialog. -->
			<div
				class="border-[color:var(--color-brand-gold)]/30 bg-card text-card-foreground rounded-xl border shadow-card overflow-hidden"
			>
				<button
					type="button"
					class="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left active:bg-muted/50 transition-colors"
					onclick={() => (presidentExpanded = !presidentExpanded)}
					aria-expanded={presidentExpanded}
				>
					<div class="flex items-center gap-2 min-w-0">
						<h3 class="brand-display text-base truncate">{PRESIDENT_INFO.name}</h3>
						<span
							class="brand-label shrink-0 text-[0.6rem] rounded-full px-1.5 py-0.5 bg-brand-gold/15 text-[color:var(--color-brand-gold-dark)]"
						>
							In Office
						</span>
					</div>
					<div class="flex items-center gap-1.5 shrink-0">
						<span class="brand-label text-muted-foreground text-[0.6rem]">
							{presidentExpanded ? 'Hide' : 'View Details'}
						</span>
						<ChevronDown
							class="h-4 w-4 text-muted-foreground transition-transform {presidentExpanded
								? 'rotate-180'
								: ''}"
						/>
					</div>
				</button>
				{#if presidentExpanded}
					<div class="space-y-3 px-4 pb-4 border-t border-border/40 pt-3">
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
					{#if onResumeProjectSelection}
						<Button
							size="sm"
							class="w-full gap-2"
							onclick={onResumeProjectSelection}
						>
							<Briefcase class="h-4 w-4" />
							Show Project Selection
						</Button>
					{/if}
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
