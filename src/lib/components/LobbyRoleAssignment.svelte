<script lang="ts">
	import type { Participant } from '$lib/stores/room.svelte';
	import type { RoleType } from '$lib/types/game';

	interface Props {
		players: Participant[];
		/** Map of participantId → assigned role. Two-way bound with the parent. */
		assignments: Record<string, RoleType>;
		/** Required count per role for this player count. */
		required: Record<RoleType, number>;
		/** Current count per role across `assignments` (computed by the parent). */
		counts: Record<RoleType, number>;
	}

	let { players, assignments = $bindable(), required, counts }: Props = $props();

	const ROLE_OPTIONS: { value: RoleType; label: string }[] = [
		{ value: 'good-politician', label: 'Good Politician' },
		{ value: 'corrupt-politician', label: 'Corrupt Politician' },
		{ value: 'lawyer', label: 'Lawyer' },
		{ value: 'ombudsperson', label: 'Ombudsperson' },
		{ value: 'coa', label: 'COA' },
		{ value: 'citizen', label: 'Citizen' }
	];

	function setRole(id: string, role: RoleType): void {
		assignments = { ...assignments, [id]: role };
	}
</script>

<div class="space-y-3">
	<!-- Live tally vs the required distribution -->
	<div class="bg-muted/40 border-border/60 rounded-lg border p-3">
		<h4 class="brand-label text-foreground mb-2 text-xs">Role Tally</h4>
		<div class="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
			{#each ROLE_OPTIONS as opt (opt.value)}
				{@const ok = counts[opt.value] === required[opt.value]}
				<div class="flex justify-between">
					<span class="text-muted-foreground">{opt.label}</span>
					<span class="font-medium {ok ? 'text-emerald-600' : 'text-brand-crimson'}">
						{counts[opt.value]} / {required[opt.value]}
					</span>
				</div>
			{/each}
		</div>
	</div>

	<!-- Per-player role pickers -->
	<div class="space-y-2">
		{#each players as player (player.id)}
			{@const isOffline = player.online === false}
			<div class="flex items-center justify-between gap-2 rounded-lg border p-2">
				<span class="text-sm truncate flex items-center gap-1.5">
					{player.name}
					{#if isOffline}
						<span class="text-[0.6rem] text-amber-600 brand-label">(reconnecting)</span>
					{/if}
				</span>
				<select
					class="border-input bg-background h-8 shrink-0 rounded-md border px-2 text-xs"
					value={assignments[player.id] ?? 'citizen'}
					onchange={(e) => setRole(player.id, e.currentTarget.value as RoleType)}
				>
					{#each ROLE_OPTIONS as opt (opt.value)}
						<option value={opt.value}>{opt.label}</option>
					{/each}
				</select>
			</div>
		{/each}
	</div>
</div>
