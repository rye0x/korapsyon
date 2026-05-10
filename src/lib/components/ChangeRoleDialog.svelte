<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import type { PlayerRole } from '$lib/types/game';
	import type { RoleType } from '$lib/types/game';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';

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
	<Dialog.Portal>
		<Dialog.Overlay />
		<Dialog.Content class="max-w-sm">
			<Dialog.Header>
				<Dialog.Title class="flex items-center gap-2 text-brand-gold-dark">
					<FlaskConical class="h-5 w-5" />
					Change Player Role
					<span class="text-xs font-normal text-muted-foreground">(testing only)</span>
				</Dialog.Title>
				<Dialog.Description>
					Override a player's role for local testing. The player will see their new role card immediately.
				</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-3 py-2">
				<div class="space-y-1">
					<label class="text-xs font-medium text-muted-foreground" for="change-player">Player</label>
					<select
						id="change-player"
						class="w-full rounded-md border bg-background px-3 py-1.5 text-sm"
						bind:value={selectedPlayer}
					>
						<option value="">— Select player —</option>
						{#each playerRoles as pr}
							<option value={pr.participantId}>
								{pr.participantName} (currently: {pr.role.name})
							</option>
						{/each}
					</select>
				</div>

				<div class="space-y-1">
					<label class="text-xs font-medium text-muted-foreground" for="change-role">New Role</label>
					<select
						id="change-role"
						class="w-full rounded-md border bg-background px-3 py-1.5 text-sm"
						bind:value={selectedRole}
					>
						{#each ALL_ROLES as r}
							<option value={r.value}>{r.label}</option>
						{/each}
					</select>
				</div>
			</div>

			<Dialog.Footer>
				<Button variant="outline" onclick={onClose}>Cancel</Button>
				<Button
					class="bg-brand-gold hover:bg-brand-gold text-white"
					disabled={!selectedPlayer}
					onclick={handleApply}
				>
					Apply Role Change
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
