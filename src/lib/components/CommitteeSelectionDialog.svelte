<script lang="ts">
	import type { ProjectCard, PlayerRole } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import Users from '@lucide/svelte/icons/users';
	import Check from '@lucide/svelte/icons/check';
	import Coins from '@lucide/svelte/icons/coins';
	import BadgeDollarSign from '@lucide/svelte/icons/badge-dollar-sign';

	interface Props {
		open: boolean;
		project: ProjectCard | null;
		players: PlayerRole[];
		presidentId: string | null;
		onConfirm: (memberIds: string[]) => void;
		onClose: () => void;
	}

	let { open = $bindable(), project, players, presidentId, onConfirm, onClose }: Props = $props();

	let selectedIds = $state<string[]>([]);

	const requiredSize = $derived(project?.committeeSize ?? 0);
	const canConfirm = $derived(selectedIds.length === requiredSize);

	function togglePlayer(id: string) {
		if (selectedIds.includes(id)) {
			selectedIds = selectedIds.filter((s) => s !== id);
		} else if (selectedIds.length < requiredSize) {
			selectedIds = [...selectedIds, id];
		}
	}

	function handleConfirm() {
		if (!canConfirm) return;
		open = false;
		onConfirm(selectedIds);
		selectedIds = [];
	}

	function handleClose() {
		open = false;
		selectedIds = [];
		onClose();
	}
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) handleClose(); }}>
	<Dialog.Content class="max-w-lg" showCloseButton={false}>
		<div class="flex flex-col gap-5 py-4">
			<div class="flex flex-col items-center gap-2 text-center">
				<div class="flex h-12 w-12 items-center justify-center rounded-full bg-brand-indigo/10">
					<Users class="h-6 w-6 text-brand-indigo" />
				</div>
				<Dialog.Title class="text-2xl">Select Committee</Dialog.Title>
				<Dialog.Description>
					Choose <strong>{requiredSize}</strong> member{requiredSize !== 1 ? 's' : ''} for the project committee.
				</Dialog.Description>
			</div>

			{#if project}
				<div class="rounded-lg border bg-muted/30 p-3 text-sm">
					<div class="font-medium mb-1">{project.name}</div>
					<div class="flex gap-4 text-muted-foreground">
						<span class="flex items-center gap-1">
							<Coins class="h-3.5 w-3.5" />
							Cost: {project.cost}
						</span>
						<span class="flex items-center gap-1">
							<BadgeDollarSign class="h-3.5 w-3.5" />
							Kickback: {project.kickback}
						</span>
						<span class="flex items-center gap-1">
							<Users class="h-3.5 w-3.5" />
							Size: {project.committeeSize}
						</span>
					</div>
				</div>
			{/if}

			<div class="space-y-1 max-h-64 overflow-y-auto">
				{#each players as player}
					{@const isSelected = selectedIds.includes(player.participantId)}
					{@const isPresident = player.participantId === presidentId}
					<button
						class="flex w-full items-center justify-between rounded-lg border p-3 text-sm transition-colors text-left
							{isSelected ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'}"
						onclick={() => togglePlayer(player.participantId)}
					>
						<div class="flex items-center gap-2">
							<span class="font-medium">{player.participantName}</span>
							{#if isPresident}
								<span class="rounded-full bg-brand-gold/10 px-1.5 py-0.5 text-[10px] font-medium text-brand-gold-dark">
									President
								</span>
							{/if}
						</div>
						{#if isSelected}
							<div class="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
								<Check class="h-3 w-3" />
							</div>
						{:else}
							<div class="h-5 w-5 rounded-full border-2 border-muted-foreground/30"></div>
						{/if}
					</button>
				{/each}
			</div>

			<div class="flex items-center justify-between text-sm text-muted-foreground">
				<span>Selected: {selectedIds.length} / {requiredSize}</span>
			</div>

			<div class="flex gap-2">
				<Button variant="outline" class="flex-1" onclick={handleClose}>
					Cancel
				</Button>
				<Button class="flex-1" disabled={!canConfirm} onclick={handleConfirm}>
					Confirm Committee
				</Button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
