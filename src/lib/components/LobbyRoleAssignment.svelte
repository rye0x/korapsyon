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

<div class="space-y-4">
	<dl class="grid gap-x-8 gap-y-1 sm:grid-cols-2">
		{#each ROLE_OPTIONS as opt (opt.value)}
			{@const isMatched = counts[opt.value] === required[opt.value]}
			<div class="flex justify-between gap-3 {isMatched ? '' : 'text-corrupt'}">
				<dt>{opt.label}</dt>
				<dd class="figure self-center">{counts[opt.value]} of {required[opt.value]}</dd>
			</div>
		{/each}
	</dl>

	<ul class="divide-border divide-y">
		{#each players as player (player.id)}
			<li class="flex items-center justify-between gap-3 py-1.5">
				<label for="role-{player.id}" class="min-w-0 truncate">
					{player.name}
					{#if player.online === false}<span class="text-kaban text-sm">(reconnecting)</span>{/if}
				</label>
				<select
					id="role-{player.id}"
					class="field w-44 shrink-0"
					value={assignments[player.id] ?? 'citizen'}
					onchange={(e) => setRole(player.id, e.currentTarget.value as RoleType)}
				>
					{#each ROLE_OPTIONS as opt (opt.value)}
						<option value={opt.value}>{opt.label}</option>
					{/each}
				</select>
			</li>
		{/each}
	</ul>
</div>
