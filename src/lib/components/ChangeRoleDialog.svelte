<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import type { PlayerRole } from '$lib/types/game';
	import type { RoleType } from '$lib/types/game';

	interface Props {
		open: boolean;
		playerRoles: PlayerRole[];
		onChangeRole: (participantId: string, newRole: RoleType) => void;
		onClose: () => void;
	}

	let { open = $bindable(), playerRoles, onChangeRole, onClose }: Props = $props();

	const ALL_ROLES: { value: RoleType; label: string }[] = [
		{ value: 'good-politician', label: 'Good Politician' },
		{ value: 'corrupt-politician', label: 'Corrupt Politician' },
		{ value: 'lawyer', label: 'Lawyer' },
		{ value: 'ombudsperson', label: 'Ombudsperson' },
		{ value: 'coa', label: 'COA' },
		{ value: 'citizen', label: 'Citizen' }
	];

	let selectedPlayer = $state('');
	let selectedRole = $state<RoleType>('citizen');

	function handleApply() {
		if (!selectedPlayer) return;
		onChangeRole(selectedPlayer, selectedRole);
		selectedPlayer = '';
	}

	$effect(() => {
		if (!open) {
			selectedPlayer = '';
			selectedRole = 'citizen';
		}
	});
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) onClose(); }}>
		<Dialog.Content class="max-w-sm">
			<Dialog.Header>
				<Dialog.Title>Change a role</Dialog.Title>
				<Dialog.Description>
					For testing only. The player sees their new card right away.
				</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-3 py-2">
				<div class="space-y-1">
					<label class="brand-label" for="change-player">Player</label>
					<select
						id="change-player"
						class="field"
						bind:value={selectedPlayer}
					>
						<option value="">Choose a player</option>
						{#each playerRoles as pr (pr.participantId)}
							<option value={pr.participantId}>
								{pr.participantName} ({pr.role.name})
							</option>
						{/each}
					</select>
				</div>

				<div class="space-y-1">
					<label class="brand-label" for="change-role">New role</label>
					<select
						id="change-role"
						class="field"
						bind:value={selectedRole}
					>
						{#each ALL_ROLES as r (r.value)}
							<option value={r.value}>{r.label}</option>
						{/each}
					</select>
				</div>
			</div>

			<Dialog.Footer>
				<Button variant="outline" onclick={onClose}>Cancel</Button>
				<Button
					disabled={!selectedPlayer}
					onclick={handleApply}
				>
					Change role
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
</Dialog.Root>
