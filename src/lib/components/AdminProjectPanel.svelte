<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import { projectArt } from '$lib/card-art';
	import { Button } from '$lib/components/ui/button';

	interface Props {
		onInitiateProject: () => void;
		onSelectForPresident: (projectId: string) => void;
		onOpenCommitteeSelection: () => void;
		onInitiateVoting: () => void;
		onResendProjectSelection: () => void;
		onUndoProjectSelection: () => void;
		onCastVote: (participantId: string, vote: 'support' | 'oppose') => void;
	}

	let {
		onInitiateProject,
		onSelectForPresident,
		onOpenCommitteeSelection,
		onInitiateVoting,
		onResendProjectSelection,
		onUndoProjectSelection,
		onCastVote
	}: Props = $props();

	const project = $derived(gameStore.project);
	const selected = $derived(project.selectedProject);
	const overrideChoices = $derived(
		[project.smallProject, project.largeProject].filter((c) => c != null)
	);

	function nameFor(id: string): string {
		return roomStore.participants.find((p) => p.id === id)?.name ?? 'Unknown';
	}

	// Committee members who haven't voted yet — eligible for admin cast-on-behalf.
	const pendingVoters = $derived(
		gameStore.project.committeeIds.filter(
			(id) => !gameStore.project.votes.some((v) => v.participantId === id)
		)
	);
</script>

<section class="panel space-y-4 p-4 sm:p-5">
	<h2 class="text-2xl">Project</h2>

	{#if selected && project.phase !== 'president-selecting'}
		<div class="flex items-center gap-4">
			<img
				src={projectArt(selected.name)?.image}
				alt=""
				width="900"
				height="1260"
				class="h-auto w-16"
			/>
			<div>
				<h3 class="text-xl">{selected.name}</h3>
				<p>
					Cost {selected.cost}, kickback {selected.kickback}, committee of {selected.committeeSize}
				</p>
			</div>
		</div>
	{/if}

	{#if project.phase === 'idle'}
		{#if !gameStore.presidentId}
			<p>Make someone President first, from the player list.</p>
		{/if}
		<Button size="lg" class="w-full" onclick={onInitiateProject} disabled={!gameStore.presidentId}>
			Start project selection
		</Button>
	{:else if project.phase === 'president-selecting'}
		<p role="status">The President is choosing.</p>
		<Button variant="outline" class="w-full" onclick={onResendProjectSelection}>
			Show the choices to the President again
		</Button>
		{#if overrideChoices.length > 0}
			<h3 class="text-lg">Or choose for them</h3>
			<ul class="divide-border divide-y">
				{#each overrideChoices as card (card.id)}
					<li class="flex items-center justify-between gap-3 py-2">
						<div>
							<p class="brand-label">{card.name}</p>
							<p class="text-muted-foreground text-sm">
								Cost {card.cost}, kickback {card.kickback}, committee of {card.committeeSize}
							</p>
						</div>
						<Button variant="outline" onclick={() => onSelectForPresident(card.id)}>Choose</Button>
					</li>
				{/each}
			</ul>
		{/if}
	{:else if project.phase === 'committee-selection'}
		<Button size="lg" class="w-full" onclick={onOpenCommitteeSelection}>Choose the committee</Button>
	{:else if project.phase === 'committee-alerted'}
		<p>Committee: {project.committeeIds.map(nameFor).join(', ')}</p>
		<Button size="lg" class="w-full" onclick={onInitiateVoting}>Start voting</Button>
	{:else if project.phase === 'voting'}
		<p role="status">
			<span class="figure text-xl">{project.votes.length} of {project.committeeIds.length}</span> votes in
		</p>
		{#if pendingVoters.length > 0}
			<details>
				<summary class="cursor-pointer py-2 underline underline-offset-4">
					Vote for someone whose phone is not working
				</summary>
				<ul class="divide-border divide-y">
					{#each pendingVoters as id (id)}
						<li class="flex items-center justify-between gap-2 py-2">
							<span class="truncate">{nameFor(id)}</span>
							<span class="flex shrink-0 gap-2">
								<Button variant="outline" size="sm" onclick={() => onCastVote(id, 'support')}>
									Support
								</Button>
								<Button variant="outline" size="sm" onclick={() => onCastVote(id, 'oppose')}>
									Oppose
								</Button>
							</span>
						</li>
					{/each}
				</ul>
			</details>
		{/if}
	{:else if project.phase === 'resolved'}
		<p class="brand-label text-xl {project.result === 'success' ? 'text-good' : 'text-corrupt'}">
			{project.result === 'success' ? 'Passed' : 'Failed'}
		</p>
	{/if}

	{#if project.phase === 'committee-selection' || project.phase === 'committee-alerted'}
		<Button variant="ghost" class="w-full" onclick={onUndoProjectSelection}>
			Let the President choose again
		</Button>
	{/if}
</section>
