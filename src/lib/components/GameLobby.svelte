<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore, MIN_PLAYERS, MAX_PLAYERS } from '$lib/stores/game.svelte';
	import { getRoleDistribution } from '$lib/types/game';
	import type { RoleType } from '$lib/types/game';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import LobbyRoleAssignment from '$lib/components/LobbyRoleAssignment.svelte';
	import { cn } from '$lib/utils';
	import { dev } from '$app/environment';
	import Play from '@lucide/svelte/icons/play';
	import Users from '@lucide/svelte/icons/users';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import AlertCircle from '@lucide/svelte/icons/alert-circle';
	import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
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

	const progressPercentage = $derived(
		Math.min(100, (playerCount / MIN_PLAYERS) * 100)
	);

	const statusMessage = $derived(() => {
		if (playerCount < MIN_PLAYERS) {
			return `Need ${playersNeeded} more player${playersNeeded !== 1 ? 's' : ''} to start`;
		}
		if (playerCount > MAX_PLAYERS) {
			return `Too many players (max ${MAX_PLAYERS})`;
		}
		return 'Ready to start!';
	});

	const statusColor = $derived(() => {
		if (playerCount < MIN_PLAYERS) return 'text-[color:var(--color-brand-gold-dark)]';
		if (playerCount > MAX_PLAYERS) return 'text-destructive';
		return 'text-emerald-600';
	});
</script>

<Card.Root class="shadow-card">
	<Card.Header>
		<Card.Title class="brand-display flex items-center gap-2 text-2xl">
			<Users class="text-brand-gold-dark h-5 w-5" />
			Game Lobby
		</Card.Title>
		<Card.Description class="italic">
			{#if isAdmin}
				Wait for players to join, then start the game when ready.
			{:else}
				Waiting for the moderator to start the game.
			{/if}
		</Card.Description>
	</Card.Header>
	<Card.Content class="space-y-4">
		<div class="space-y-2">
			<div class="flex items-center justify-between text-sm">
				<span class="brand-label text-muted-foreground text-xs">Players</span>
				<span class="brand-label text-foreground text-xs">
					{playerCount} / {MIN_PLAYERS}–{MAX_PLAYERS}
				</span>
			</div>
			<div class="bg-muted h-2 w-full overflow-hidden rounded-full">
				<div
					class={cn(
						'h-full transition-all duration-500',
						canStart
							? 'bg-emerald-600'
							: playerCount > MAX_PLAYERS
								? 'bg-destructive'
								: 'bg-[color:var(--color-brand-gold)]'
					)}
					style="width: {progressPercentage}%"
				></div>
			</div>
			<div class="flex items-center gap-2 text-sm {statusColor()}">
				{#if canStart}
					<CheckCircle2 class="h-4 w-4" />
				{:else}
					<AlertCircle class="h-4 w-4" />
				{/if}
				<span class="italic">{statusMessage()}</span>
			</div>
		</div>

		{#if isAdmin}
			<!-- Role assignment mode toggle (admin only) -->
			<div class="grid grid-cols-2 gap-2">
				<button
					type="button"
					class="rounded-lg border p-2 text-sm transition-colors {roleMode === 'random'
						? 'border-[color:var(--color-brand-gold)]/60 bg-[color:var(--color-brand-gold)]/8 font-medium'
						: 'text-muted-foreground hover:bg-muted/50'}"
					onclick={() => (roleMode = 'random')}
				>
					Random
				</button>
				<button
					type="button"
					class="rounded-lg border p-2 text-sm transition-colors {roleMode === 'manual'
						? 'border-[color:var(--color-brand-gold)]/60 bg-[color:var(--color-brand-gold)]/8 font-medium'
						: 'text-muted-foreground hover:bg-muted/50'}"
					onclick={() => (roleMode = 'manual')}
				>
					Admin pick
				</button>
			</div>
		{/if}

		{#if isAdmin && roleMode === 'manual'}
			<LobbyRoleAssignment {players} bind:assignments {required} {counts} />
			{#if anyOffline}
				<p class="text-brand-crimson flex items-center gap-1.5 text-xs">
					<AlertCircle class="h-3.5 w-3.5" />
					All players must be online to start in Admin-pick mode.
				</p>
			{:else if !countsMatch}
				<p class="text-muted-foreground text-xs italic">
					Adjust roles until every count matches the required distribution.
				</p>
			{/if}
		{:else}
			<div class="bg-muted/40 border-border/60 rounded-lg border p-3">
				<h4 class="brand-label text-foreground mb-2 text-xs">Role Distribution</h4>
				<div class="text-muted-foreground grid grid-cols-2 gap-2 text-xs">
					<div class="flex justify-between">
						<span>Good Politicians</span>
						<span class="font-medium text-emerald-600">{required['good-politician']}</span>
					</div>
					<div class="flex justify-between">
						<span>Corrupt Politicians</span>
						<span class="font-medium text-[color:var(--color-brand-crimson)]">{required['corrupt-politician']}</span>
					</div>
					<div class="flex justify-between">
						<span>Lawyer</span>
						<span class="font-medium text-emerald-600">{required.lawyer}</span>
					</div>
					<div class="flex justify-between">
						<span>Ombudsperson</span>
						<span class="font-medium text-emerald-600">{required.ombudsperson}</span>
					</div>
					<div class="flex justify-between">
						<span>COA</span>
						<span class="font-medium text-emerald-600">{required.coa}</span>
					</div>
					<div class="flex justify-between">
						<span>Citizens</span>
						<span class="font-medium text-[color:var(--color-brand-indigo)]">{required.citizen}</span>
					</div>
				</div>
			</div>
		{/if}

		{#if dev && isAdmin}
			<div class="flex gap-2">
				<Button
					variant="outline"
					size="sm"
					class="flex-1 gap-1 border-dashed text-xs"
					onclick={() => roomStore.populateFakePlayers(MIN_PLAYERS)}
				>
					<UserPlus class="h-3 w-3" />
					Fill {MIN_PLAYERS} Players
				</Button>
				<Button
					variant="outline"
					size="sm"
					class="flex-1 gap-1 border-dashed text-xs"
					onclick={() => roomStore.clearFakePlayers()}
				>
					<UserMinus class="h-3 w-3" />
					Clear Fake
				</Button>
			</div>
		{/if}

		{#if isAdmin}
			<Button
				onclick={handleStart}
				disabled={!canStart || isStarting || (roleMode === 'manual' && !manualValid)}
				size="lg"
				class="brand-label w-full gap-2"
			>
				{#if isStarting}
					<Loader2 class="h-5 w-5 animate-spin" />
					Starting…
				{:else}
					<Play class="h-5 w-5" />
					Start Game
				{/if}
			</Button>
		{:else}
			<div class="text-muted-foreground flex items-center justify-center gap-2 rounded-lg border border-dashed p-4 text-sm italic">
				<Loader2 class="h-4 w-4 animate-spin" />
				Waiting for moderator to start…
			</div>
			{#if canOfferClaim}
				<div class="space-y-2">
					<p class="text-muted-foreground text-center text-xs italic">
						The host seems to be away.
					</p>
					<Button
						variant="outline"
						size="sm"
						class="w-full gap-2"
						onclick={handleClaimAdmin}
						disabled={claiming}
					>
						{#if claiming}
							<Loader2 class="h-4 w-4 animate-spin" />
							Taking over…
						{:else}
							<UserPlus class="h-4 w-4" />
							Take over as host
						{/if}
					</Button>
				</div>
			{/if}
		{/if}
	</Card.Content>
</Card.Root>
