<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { spectatorStore } from '$lib/stores/spectator.svelte';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import type { PlayerRole, GameEvent } from '$lib/types/game';
	import type { ComponentProps } from 'svelte';
	import { scale, fade } from 'svelte/transition';
	import CinematicBanner from './spectator/CinematicBanner.svelte';
	import IntroSlide from './spectator/IntroSlide.svelte';
	import Countdown from './spectator/Countdown.svelte';
	import ProjectOutcome from './spectator/ProjectOutcome.svelte';
	import DiscussionPrompt from './spectator/DiscussionPrompt.svelte';
	import Eye from '@lucide/svelte/icons/eye';
	import Users from '@lucide/svelte/icons/users';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import Coins from '@lucide/svelte/icons/coins';
	import ShieldAlert from '@lucide/svelte/icons/shield-alert';
	import ScrollText from '@lucide/svelte/icons/scroll-text';
	import Skull from '@lucide/svelte/icons/skull';
	import Sword from '@lucide/svelte/icons/sword';
	import Star from '@lucide/svelte/icons/star';

	const players = $derived(
		roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator)
	);

	const playerCount = $derived(players.length);

	const phaseLabel = $derived(() => {
		if (gameStore.phase === 'lobby') return 'Waiting for game to start…';
		if (gameStore.phase === 'role-reveal') return 'Role Reveal';
		if (gameStore.phase === 'day') return `Day Phase — Year ${gameStore.trackers.year}`;
		if (gameStore.phase === 'night') return `Night Phase — Year ${gameStore.trackers.year}`;
		if (gameStore.phase === 'ended') return 'Game Over';
		return gameStore.phase;
	});

	const isInGame = $derived(gameStore.phase !== 'lobby');
	const activeEvent = $derived(spectatorStore.activeEvent);

	const isCinematicEvent = $derived(
		activeEvent?.type === 'governance' ||
		activeEvent?.type === 'decision' ||
		activeEvent?.type === 'political-move' ||
		activeEvent?.type === 'crisis' ||
		activeEvent?.type === 'protection' ||
		activeEvent?.type === 'kaban-collection' ||
		activeEvent?.type === 'discussion-open'
	);

	// --- Player panels ---
	const goodPlayers = $derived(
		gameStore.playerRoles.filter((pr) => pr.role.alignment !== 'corrupt')
	);
	const badPlayers = $derived(
		gameStore.playerRoles.filter((pr) => pr.role.alignment === 'corrupt')
	);

	function statusOrder(pr: PlayerRole): number {
		const s = gameStore.playerStates[pr.participantId]?.status ?? 'active';
		return s === 'active' ? 0 : s === 'suspended' ? 1 : 2;
	}

	const sortedGood = $derived([...goodPlayers].sort((a, b) => statusOrder(a) - statusOrder(b)));
	const sortedBad  = $derived([...badPlayers].sort((a, b) => statusOrder(a) - statusOrder(b)));

	function playerClasses(pr: PlayerRole): string {
		const status = gameStore.playerStates[pr.participantId]?.status ?? 'active';
		if (status === 'eliminated') return 'opacity-30 line-through';
		if (status === 'suspended')  return 'opacity-50';
		return '';
	}

	function statusBadge(pr: PlayerRole): string {
		const status = gameStore.playerStates[pr.participantId]?.status ?? 'active';
		if (status === 'suspended')  return 'Suspended';
		if (status === 'eliminated') return 'Eliminated';
		return '';
	}

	// --- Project log icons ---
	const LOG_MAX = 12;
	const recentLog = $derived([...gameStore.gameLog].reverse().slice(0, LOG_MAX));

	function logIcon(cat: GameEvent['category']): string {
		switch (cat) {
			case 'project': return '📋';
			case 'steal':   return '💰';
			case 'jail':    return '⛓️';
			case 'ability': return '⚡';
			case 'year':    return '📅';
			case 'win':     return '🏆';
			default:        return '•';
		}
	}

	// --- Progress bar helper ---
	function pct(val: number, target: number): number {
		if (target <= 0) return 0;
		return Math.min(100, Math.round((val / target) * 100));
	}
</script>

<div class="flex min-h-screen flex-col bg-background text-foreground">

	<!-- ── Info bar ── -->
	<div class="flex items-center justify-between border-b bg-background/80 backdrop-blur-sm px-5 py-2 z-10">
		<div class="flex items-center gap-2 text-sm text-muted-foreground">
			<Eye class="h-4 w-4" />
			<span class="font-mono font-bold">{roomStore.code ?? '—'}</span>
			<span class="opacity-40">·</span>
			<span>{phaseLabel()}</span>
		</div>
		<div class="flex items-center gap-2 text-xs text-muted-foreground">
			<Users class="h-3 w-3" />
			<span>{playerCount} players</span>
		</div>
	</div>

	{#if isInGame}
		<!-- ── Tracker cards ── -->
		<div class="grid grid-cols-3 gap-3 px-4 pt-3 pb-2">

			<!-- Public Spending Threshold -->
			<div class="rounded-xl border border-emerald-500/30 bg-[#0a1a10]/40 p-3 space-y-1.5">
				<div class="flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase text-emerald-400">
					<TrendingUp class="h-3.5 w-3.5" />
					Public Spending Threshold
				</div>
				<div class="flex items-end justify-between">
					<span class="text-3xl font-black text-emerald-300 leading-none">
						{gameStore.trackers.publicSpending}
					</span>
					<span class="text-sm text-emerald-600 font-mono">/ {gameStore.trackers.publicSpendingTarget}</span>
				</div>
				<div class="h-2 rounded-full bg-[#0a1a10] overflow-hidden">
					<div
						class="h-full rounded-full bg-emerald-400 transition-all duration-700"
						style="width:{pct(gameStore.trackers.publicSpending, gameStore.trackers.publicSpendingTarget)}%"
					></div>
				</div>
				<p class="text-[10px] text-emerald-700">Good wins when full</p>
			</div>

			<!-- Kaban ng Bayan -->
			<div class="rounded-xl border border-brand-gold/30 bg-[#1f1908]/40 p-3 space-y-1.5">
				<div class="flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase text-brand-gold-dark">
					<Coins class="h-3.5 w-3.5" />
					Kaban ng Bayan
				</div>
				<div class="flex items-end justify-between">
					<span class="text-3xl font-black text-brand-gold-dark leading-none">
						{gameStore.trackers.kabanNgBayan}
					</span>
					<span class="text-xs text-brand-gold-dark">treasury</span>
				</div>
				<div class="h-2 rounded-full bg-[#1f1908]/60 overflow-hidden">
					<!-- Visual indicator: non-zero = has funds -->
					<div
						class="h-full rounded-full bg-brand-gold transition-all duration-700"
						style="width:{gameStore.trackers.kabanNgBayan > 0 ? Math.min(100, gameStore.trackers.kabanNgBayan * 10) : 0}%"
					></div>
				</div>
				<p class="text-[10px] text-brand-gold-dark">National treasury fund</p>
			</div>

			<!-- Corruption Fund -->
			<div class="rounded-xl border border-brand-crimson/30 bg-[#1a0a08]/40 p-3 space-y-1.5">
				<div class="flex items-center gap-1.5 text-xs font-semibold tracking-widest uppercase text-brand-crimson">
					<ShieldAlert class="h-3.5 w-3.5" />
					Corruption Fund
				</div>
				<div class="flex items-end justify-between">
					<span class="text-3xl font-black text-brand-crimson leading-none">
						{gameStore.trackers.corruptionFund}
					</span>
					<span class="text-sm text-brand-crimson font-mono">/ {gameStore.trackers.corruptionFundTarget}</span>
				</div>
				<div class="h-2 rounded-full bg-[#1a0a08] overflow-hidden">
					<div
						class="h-full rounded-full bg-brand-crimson transition-all duration-700"
						style="width:{pct(gameStore.trackers.corruptionFund, gameStore.trackers.corruptionFundTarget)}%"
					></div>
				</div>
				<p class="text-[10px] text-brand-crimson">Corrupt wins when full</p>
			</div>
		</div>

		<!-- ── Main area: players + event + log ── -->
		<div class="flex flex-1 min-h-0 gap-3 px-4 pb-3 overflow-hidden">

			<!-- Good players column -->
			<div class="w-52 shrink-0 flex flex-col gap-2">
				<div class="flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase text-emerald-400 mb-1">
					<Star class="h-3 w-3 fill-emerald-400" />
					Good
				</div>
				<div class="flex flex-col gap-1.5 overflow-y-auto flex-1">
					{#each sortedGood as pr (pr.participantId)}
						{@const badge = statusBadge(pr)}
						<div
							class="rounded-lg border px-3 py-2 transition-all
								{gameStore.playerStates[pr.participantId]?.status === 'eliminated'
									? 'border-slate-700/30 bg-slate-900/20'
									: gameStore.playerStates[pr.participantId]?.status === 'suspended'
									? 'border-brand-gold/30 bg-[#1f1908]/20'
									: 'border-emerald-500/20 bg-[#0a1a10]/20'}"
						>
							<p class="text-sm font-semibold leading-tight {playerClasses(pr)} text-foreground">
								{pr.participantName}
							</p>
							<p class="text-[11px] text-emerald-600 mt-0.5">{pr.role.name}</p>
							{#if badge}
								<span class="text-[10px] font-medium text-brand-gold-dark mt-0.5 block">{badge}</span>
							{/if}
						</div>
					{/each}
					{#if sortedGood.length === 0}
						<p class="text-xs text-muted-foreground/40 italic">No good players</p>
					{/if}
				</div>
			</div>

			<!-- Center: event area + project log -->
			<div class="flex-1 flex flex-col gap-2 min-w-0">

				<!-- Event / announcement area -->
				<div class="flex-1 flex items-center justify-center rounded-xl border border-border/30 bg-muted/10 overflow-hidden min-h-0">
					{#if !activeEvent}
						<div class="text-center space-y-3 p-6">
							<div class="mx-auto h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center">
								<Eye class="h-8 w-8 text-primary" />
							</div>
							<h1 class="text-2xl font-bold">Spectator</h1>
							<p class="text-sm text-muted-foreground max-w-xs">
								Game events will appear here as they happen.
							</p>
						</div>
					{:else if activeEvent.type === 'intro-slide'}
						<IntroSlide
							slideIndex={activeEvent.slideIndex}
							teamLabel={activeEvent.teamLabel}
							players={activeEvent.players}
						/>
					{:else if activeEvent.type === 'countdown'}
						<Countdown count={activeEvent.count} />
					{:else if activeEvent.type === 'project-outcome'}
						<ProjectOutcome
							projectName={activeEvent.projectName}
							result={activeEvent.result}
							cost={activeEvent.cost}
							kickback={activeEvent.kickback}
							votes={activeEvent.votes}
						/>
					{:else if activeEvent.type === 'discussion-open'}
						<DiscussionPrompt />
					{:else if activeEvent.type === 'phase-banner'}
						<div class="text-center space-y-4">
							<p class="text-xs tracking-[0.3em] uppercase text-muted-foreground">Year {activeEvent.year}</p>
							<h1 class="text-6xl font-black {activeEvent.phase === 'day' ? 'text-brand-gold-dark' : 'text-brand-indigo'}">
								{activeEvent.phase === 'day' ? 'DAY PHASE' : 'NIGHT PHASE'}
							</h1>
							<p class="text-sm text-muted-foreground">
								{activeEvent.phase === 'day' ? 'The session is in order' : 'The shadows stir'}
							</p>
						</div>
					{:else if activeEvent.type === 'year-banner'}
						<div class="text-center space-y-3">
							<p class="text-xs tracking-[0.3em] uppercase text-muted-foreground">A new chapter begins</p>
							<h1 class="text-7xl font-black text-primary">YEAR {activeEvent.year}</h1>
						</div>
					{:else if isCinematicEvent}
						<CinematicBanner event={activeEvent as ComponentProps<typeof CinematicBanner>['event']} />
					{/if}
				</div>

				<!-- Project log -->
				<div class="rounded-xl border border-border/30 bg-muted/10 p-3" style="max-height:160px">
					<div class="flex items-center gap-1.5 text-xs font-bold tracking-widest uppercase text-muted-foreground mb-2">
						<ScrollText class="h-3 w-3" />
						Project Log
					</div>
					{#if recentLog.length === 0}
						<p class="text-xs text-muted-foreground/40 italic">No events yet.</p>
					{:else}
						<div class="space-y-0.5 overflow-y-auto" style="max-height:108px">
							{#each recentLog as entry (entry.timestamp)}
								<div class="flex items-start gap-2 text-[11px] leading-snug">
									<span class="shrink-0 w-5 text-center">{logIcon(entry.category)}</span>
									<span class="text-muted-foreground/60 shrink-0">Yr {entry.year}</span>
									<span class="text-foreground/80">{entry.message}</span>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<!-- Bad / corrupt players column -->
			<div class="w-52 shrink-0 flex flex-col gap-2">
				<div class="flex items-center justify-end gap-1.5 text-xs font-bold tracking-widest uppercase text-brand-crimson mb-1">
					Corrupt
					<Skull class="h-3 w-3" />
				</div>
				<div class="flex flex-col gap-1.5 overflow-y-auto flex-1">
					{#each sortedBad as pr (pr.participantId)}
						{@const badge = statusBadge(pr)}
						<div
							class="rounded-lg border px-3 py-2 transition-all text-right
								{gameStore.playerStates[pr.participantId]?.status === 'eliminated'
									? 'border-slate-700/30 bg-slate-900/20'
									: gameStore.playerStates[pr.participantId]?.status === 'suspended'
									? 'border-brand-gold/30 bg-[#1f1908]/20'
									: 'border-brand-crimson/20 bg-[#1a0a08]/20'}"
						>
							<p class="text-sm font-semibold leading-tight {playerClasses(pr)} text-foreground">
								{pr.participantName}
							</p>
							<p class="text-[11px] text-brand-crimson mt-0.5">{pr.role.name}</p>
							{#if badge}
								<span class="text-[10px] font-medium text-brand-gold-dark mt-0.5 block">{badge}</span>
							{/if}
						</div>
					{/each}
					{#if sortedBad.length === 0}
						<p class="text-xs text-muted-foreground/40 italic text-right">No corrupt players</p>
					{/if}
				</div>
			</div>
		</div>

	{:else}
		<!-- Pre-game lobby view -->
		<div class="flex flex-1 items-center justify-center">
			<div class="text-center space-y-4 max-w-sm p-8">
				<div class="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
					<Eye class="h-10 w-10 text-primary" />
				</div>
				<h1 class="text-3xl font-bold">Spectator</h1>
				<p class="text-sm text-muted-foreground">
					You are observing this session. Game events will appear here as they happen.
				</p>
				{#if playerCount > 0}
					<p class="text-xs text-muted-foreground/60 italic">
						{playerCount} player{playerCount !== 1 ? 's' : ''} in the lobby
					</p>
				{/if}
			</div>
		</div>
	{/if}
</div>
