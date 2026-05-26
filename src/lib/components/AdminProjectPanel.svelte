<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { Button } from '$lib/components/ui/button';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Undo2 from '@lucide/svelte/icons/undo-2';

	interface Props {
		onInitiateProject: () => void;
		onSelectForPresident: (projectId: string) => void;
		onOpenCommitteeSelection: () => void;
		onInitiateVoting: () => void;
		onResendProjectSelection: () => void;
		onUndoProjectSelection: () => void;
	}

	let {
		onInitiateProject,
		onSelectForPresident,
		onOpenCommitteeSelection,
		onInitiateVoting,
		onResendProjectSelection,
		onUndoProjectSelection
	}: Props = $props();
</script>

<div class="rounded-lg border p-4 space-y-3">
	<h4 class="font-medium flex items-center gap-2">
		<Briefcase class="h-4 w-4" />
		Project Management
	</h4>
	{#if gameStore.project.phase === 'idle'}
		<Button class="w-full gap-2" onclick={onInitiateProject} disabled={!gameStore.presidentId}>
			<Briefcase class="h-4 w-4" />
			Start Project Selection
		</Button>
		{#if !gameStore.presidentId}
			<p class="text-xs text-muted-foreground text-center">Assign a President first to start a project.</p>
		{/if}
	{:else if gameStore.project.phase === 'president-selecting'}
		<div class="space-y-2">
			<Button
				variant="outline"
				size="sm"
				class="w-full gap-2"
				onclick={onResendProjectSelection}
			>
				<RotateCcw class="h-4 w-4" />
				Re-show Selection to President
			</Button>
			<p class="text-xs text-muted-foreground">President is choosing. Override by selecting a project below:</p>
			{#each [gameStore.project.smallProject, gameStore.project.largeProject].filter(Boolean) as card (card!.id)}
				<div class="rounded-lg border p-3 space-y-1 text-sm">
					<div class="flex items-center justify-between gap-2">
						<span class="font-medium">{card!.name}</span>
						<span class="text-xs text-muted-foreground capitalize">{card!.size}</span>
					</div>
					<div class="text-xs text-muted-foreground flex flex-wrap gap-x-3">
						<span>Cost: {card!.cost}</span>
						<span>Kickback: {card!.kickback}</span>
						<span>Committee: {card!.committeeSize}</span>
					</div>
					<Button
						variant="outline" size="sm"
						class="w-full mt-1"
						onclick={() => onSelectForPresident(card!.id)}
					>
						Select for President
					</Button>
				</div>
			{/each}
		</div>
	{:else if gameStore.project.phase === 'committee-selection'}
		<div class="space-y-2">
			<div class="rounded-lg bg-muted/50 p-3 text-sm">
				<span class="font-medium">{gameStore.project.selectedProject?.name}</span>
				<span class="text-muted-foreground"> — Committee size: {gameStore.project.selectedProject?.committeeSize}</span>
			</div>
			<Button class="w-full gap-2" onclick={onOpenCommitteeSelection}>
				<Briefcase class="h-4 w-4" />
				Select Committee Members
			</Button>
			<Button variant="outline" size="sm" class="w-full gap-2" onclick={onUndoProjectSelection}>
				<Undo2 class="h-4 w-4" />
				Undo · Let President Re-select
			</Button>
		</div>
	{:else if gameStore.project.phase === 'committee-alerted'}
		<div class="space-y-2">
			<div class="rounded-lg bg-muted/50 p-3 text-sm">
				<span class="font-medium">{gameStore.project.selectedProject?.name}</span>
				<span class="text-muted-foreground"> — Committee alerted ({gameStore.project.committeeIds.length} members)</span>
			</div>
			<Button class="w-full gap-2" onclick={onInitiateVoting}>
				<Briefcase class="h-4 w-4" />
				Start Voting
			</Button>
			<Button variant="outline" size="sm" class="w-full gap-2" onclick={onUndoProjectSelection}>
				<Undo2 class="h-4 w-4" />
				Undo · Let President Re-select
			</Button>
		</div>
	{:else if gameStore.project.phase === 'voting'}
		<div class="space-y-2">
			<div class="rounded-lg bg-muted/50 p-3 text-sm">
				<span class="font-medium">{gameStore.project.selectedProject?.name}</span>
			</div>
			<div class="flex items-center gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
				<Loader2 class="h-4 w-4 animate-spin" />
				Votes: {gameStore.project.votes.length} / {gameStore.project.committeeIds.length}
			</div>
		</div>
	{:else if gameStore.project.phase === 'resolved'}
		<div class="rounded-lg p-3 text-sm text-center {gameStore.project.result === 'success' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-brand-crimson/10 text-brand-crimson'}">
			<span class="font-semibold">
				{gameStore.project.selectedProject?.name}: {gameStore.project.result === 'success' ? 'Succeeded' : 'Failed'}
			</span>
		</div>
	{/if}
</div>
