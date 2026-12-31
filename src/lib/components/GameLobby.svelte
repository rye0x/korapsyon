<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore, MIN_PLAYERS, MAX_PLAYERS } from '$lib/stores/game.svelte';
	import { getRoleDistribution } from '$lib/types/game';
	import type { RoleType } from '$lib/types/game';
	import { Button } from '$lib/components/ui/button';
	import LobbyRoleAssignment from '$lib/components/LobbyRoleAssignment.svelte';
	import { dev } from '$app/environment';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import UserPlus from '@lucide/svelte/icons/user-plus';
	import UserMinus from '@lucide/svelte/icons/user-minus';

	interface Props {
		onStartGame: (roleAssignments?: Array<{ participantId: string; roleType: RoleType }>) => void;
	}

	let { onStartGame }: Props = $props();

	const playerCount = $derived(gameStore.playerCount);
	const playersNeeded = $derived(gameStore.playersNeeded);
	const canStart = $derived(gameStore.canStart);
	const isStarting = $derived(gameStore.isStarting);
	const isAdmin = $derived(roomStore.isAdmin);
	const localIsSpectator = $derived(roomStore.localParticipant?.isSpectator ?? false);
	/** No admin in the list, or admin is offline. Either is a candidate for
	 *  a non-spectator player to claim the host seat. */
	const adminAbsent = $derived(
		!roomStore.participants.some((p) => p.isAdmin && p.online !== false)
	);
	const canOfferClaim = $derived(!isAdmin && !localIsSpectator && adminAbsent);
	let claiming = $state(false);

	async function handleClaimAdmin(): Promise<void> {
		if (claiming) return;
		claiming = true;
		try {
			roomStore.claimAdmin();
		} finally {
			// Re-enable shortly after — the server response (admin-changed or error)
			// arrives on its own; this just debounces double-clicks. If it succeeds,
			// the button stops rendering because `isAdmin` flips.
			setTimeout(() => (claiming = false), 1500);
		}
	}

	// --- Role assignment mode (admin only) ---
	let roleMode = $state<'random' | 'manual'>('random');
	let assignments = $state<Record<string, RoleType>>({});

	const players = $derived(
		roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator)
	);
	const anyOffline = $derived(players.some((p) => p.online === false));
	const required = $derived(getRoleDistribution(playerCount));

	const counts = $derived.by(() => {
		const c: Record<RoleType, number> = {
			'good-politician': 0,
			'corrupt-politician': 0,
			lawyer: 0,
			ombudsperson: 0,
			coa: 0,
			citizen: 0
		};
		for (const p of players) {
			const r = assignments[p.id];
			if (r) c[r] += 1;
		}
		return c;
	});

	const countsMatch = $derived(
		(Object.keys(required) as RoleType[]).every((r) => counts[r] === required[r])
	);
	const allAssigned = $derived(players.every((p) => assignments[p.id] != null));
	const manualValid = $derived(allAssigned && countsMatch && !anyOffline);

	/** Seed a valid default assignment (special roles first, rest citizens) so the
	 *  admin starts from a balanced layout and only tweaks who gets what. */
	function seedAssignments(): void {
		const pool: RoleType[] = [];
		for (const role of Object.keys(required) as RoleType[]) {
			for (let i = 0; i < required[role]; i++) pool.push(role);
		}
		const next: Record<string, RoleType> = {};
		players.forEach((p, i) => {
			next[p.id] = pool[i] ?? 'citizen';
		});
		assignments = next;
	}

	/** Keep the assignment map in step with the roster without discarding the
	 *  admin's edits: drop players who left, give any new player a default. */
	function reconcileAssignments(): void {
		const next: Record<string, RoleType> = {};
		for (const p of players) next[p.id] = assignments[p.id] ?? 'citizen';
		assignments = next;
	}

	function handleStart(): void {
		if (roleMode === 'manual') {
			onStartGame(players.map((p) => ({ participantId: p.id, roleType: assignments[p.id] })));
		} else {
			onStartGame();
		}
	}

	$effect(() => {
		if (roleMode !== 'manual') return;
		// First entry into manual mode → seed a balanced default. Later roster
		// changes → reconcile but preserve existing picks.
		if (Object.keys(assignments).length === 0) seedAssignments();
		else if (players.some((p) => assignments[p.id] == null) ||
			Object.keys(assignments).length !== players.length) reconcileAssignments();
	});

	const statusMessage = $derived.by(() => {
		if (playerCount < MIN_PLAYERS) {
			return `Need ${playersNeeded} more player${playersNeeded === 1 ? '' : 's'} to start`;
		}
		if (playerCount > MAX_PLAYERS) return `Too many players. The limit is ${MAX_PLAYERS}.`;
		return 'Ready to start';
	});

	const ROLE_ROWS: Array<{ role: RoleType; label: string }> = [
		{ role: 'good-politician', label: 'Good Politicians' },
		{ role: 'corrupt-politician', label: 'Corrupt Politicians' },
		{ role: 'lawyer', label: 'Lawyer' },
		{ role: 'ombudsperson', label: 'Ombudsperson' },
		{ role: 'coa', label: 'COA' },
		{ role: 'citizen', label: 'Citizens' }
	];

	const ROLE_MODES = [
		{ value: 'random', label: 'Random' },
		{ value: 'manual', label: 'Moderator picks' }
	] as const;
</script>

<section class="panel space-y-5 p-4 sm:p-5">
	<div>
		<h2 class="text-2xl">{isAdmin ? 'Start the game' : "You're in"}</h2>
		<p class="mt-1 {canStart ? 'text-success' : ''}" role="status">
			<span class="figure text-xl">{playerCount}</span>
			joined. {statusMessage}{#if !isAdmin && canStart}. Waiting for the moderator{/if}.
		</p>
		<!-- One seat per required player, so an empty chair is easy to count. -->
		<div class="mt-3 flex gap-1" aria-hidden="true">
			{#each { length: Math.max(MIN_PLAYERS, Math.min(playerCount, MAX_PLAYERS)) }, i (i)}
				<span
					class="border-outline h-6 flex-1 rounded-sm border-2 transition-colors duration-200 {i <
					playerCount
						? 'bg-primary'
						: ''}"
				></span>
			{/each}
		</div>
	</div>

	{#if isAdmin}
		<fieldset>
			<legend class="brand-label mb-2">Who assigns the roles?</legend>
			<div class="grid grid-cols-2 gap-2">
				{#each ROLE_MODES as option (option.value)}
					<Button
						variant={roleMode === option.value ? 'secondary' : 'outline'}
						aria-pressed={roleMode === option.value}
						onclick={() => (roleMode = option.value)}
					>
						{option.label}
					</Button>
				{/each}
			</div>
		</fieldset>
	{/if}

	{#if isAdmin && roleMode === 'manual'}
		<LobbyRoleAssignment {players} bind:assignments {required} {counts} />
		{#if anyOffline}
			<p class="text-corrupt">Everyone must be online before you can start with picked roles.</p>
		{:else if !countsMatch}
			<p>Adjust the roles until every count matches.</p>
		{/if}
	{:else}
		<div>
			<h3 class="mb-2 text-lg">Roles in this game</h3>
			<dl class="grid gap-x-8 gap-y-1 sm:grid-cols-2">
				{#each ROLE_ROWS as row (row.role)}
					<div class="flex justify-between gap-3">
						<dt>{row.label}</dt>
						<dd class="figure self-center">{required[row.role]}</dd>
					</div>
				{/each}
			</dl>
		</div>
	{/if}

	{#if dev && isAdmin}
		<div class="flex gap-2">
			<Button variant="ghost" size="sm" onclick={() => roomStore.populateFakePlayers(MIN_PLAYERS)}>
				<UserPlus /> Fill {MIN_PLAYERS} Players
			</Button>
			<Button variant="ghost" size="sm" onclick={() => roomStore.clearFakePlayers()}>
				<UserMinus /> Clear Fake
			</Button>
		</div>
	{/if}

	{#if isAdmin}
		<Button
			onclick={handleStart}
			disabled={!canStart || isStarting || (roleMode === 'manual' && !manualValid)}
			size="lg"
			class="w-full"
		>
			{#if isStarting}
				<Loader2 class="animate-spin" /> Starting…
			{:else}
				Start game
			{/if}
		</Button>
	{:else if canOfferClaim}
		<div>
			<p class="mb-2">The moderator seems to be away.</p>
			<Button variant="outline" class="w-full" onclick={handleClaimAdmin} disabled={claiming}>
				{#if claiming}<Loader2 class="animate-spin" /> Taking over…{:else}Take over as moderator{/if}
			</Button>
		</div>
	{/if}
</section>
