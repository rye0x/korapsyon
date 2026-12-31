<script lang="ts">
	import type { ProjectCard, PlayerRole } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';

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
	<Dialog.Content showCloseButton={false} class="grid-rows-[auto_minmax(0,1fr)_auto]">
		<div>
			<Dialog.Title>Choose the committee</Dialog.Title>
			<Dialog.Description class="text-card-foreground mt-1 text-base">
				{project?.name} needs {requiredSize} member{requiredSize === 1 ? '' : 's'}.
				<span class="figure">{selectedIds.length} of {requiredSize}</span> chosen.
			</Dialog.Description>
		</div>
		<ul class="divide-border min-h-0 divide-y overflow-y-auto overscroll-contain">
			{#each players as player (player.participantId)}
				{@const isSelected = selectedIds.includes(player.participantId)}
				<li>
					<label
						class="flex min-h-12 cursor-pointer items-center gap-3 px-1 has-disabled:cursor-default has-disabled:opacity-50"
					>
						<input
							type="checkbox"
							class="accent-primary size-5"
							checked={isSelected}
							disabled={!isSelected && canConfirm}
							onchange={() => togglePlayer(player.participantId)}
						/>
						<span>
							{player.participantName}{#if player.participantId === presidentId}, President{/if}
						</span>
					</label>
				</li>
			{/each}
		</ul>
		<div class="grid grid-cols-2 gap-2">
			<Button variant="outline" onclick={handleClose}>Cancel</Button>
			<Button disabled={!canConfirm} onclick={handleConfirm}>Confirm</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
