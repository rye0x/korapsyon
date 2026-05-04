<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { spectatorStore } from '$lib/stores/spectator.svelte';
	import type { SpectatorEvent } from '$lib/services/peer-types';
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

	// Stable hash → deterministic position/animation per participant id
	function hashId(s: string): number {
		let h = 0;
		for (let i = 0; i < s.length; i++) {
			h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
		}
		return Math.abs(h);
	}

	const BUBBLE_COLORS = [
		'bg-violet-500/15 border-violet-400/30 text-violet-300',
		'bg-sky-500/15 border-sky-400/30 text-sky-300',
		'bg-emerald-500/15 border-emerald-400/30 text-emerald-300',
		'bg-amber-500/15 border-amber-400/30 text-amber-300',
		'bg-rose-500/15 border-rose-400/30 text-rose-300',
		'bg-indigo-500/15 border-indigo-400/30 text-indigo-300',
		'bg-teal-500/15 border-teal-400/30 text-teal-300',
		'bg-fuchsia-500/15 border-fuchsia-400/30 text-fuchsia-300',
	];

	function bubbleProps(id: string) {
		const h = hashId(id);
		const left = 5 + (h % 82);          // 5–87 % from left
		const top = 10 + ((h >> 7) % 72);   // 10–82 % from top
		const dur = 5 + ((h >> 14) % 5);    // 5–9 s float cycle
		const delay = -((h >> 10) % (dur * 1000)); // negative = pre-running
		const color = BUBBLE_COLORS[h % BUBBLE_COLORS.length];
		return { left, top, dur, delay, color };
	}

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
</script>

<div class="relative flex min-h-screen flex-col items-center bg-background">
	<!-- Passive info bar -->
	<div class="w-full border-b bg-background/80 backdrop-blur-sm px-6 py-3 flex items-center justify-between z-10">
		<div class="flex items-center gap-2 text-sm text-muted-foreground">
			<Eye class="h-4 w-4" />
			<span class="font-mono font-bold">{roomStore.code ?? '—'}</span>
			<span class="opacity-40">·</span>
			<span>{phaseLabel()}</span>
		</div>
		<div class="flex items-center gap-4 text-xs text-muted-foreground">
			{#if isInGame}
				<span class="flex items-center gap-1 text-amber-600">
					<Coins class="h-3 w-3" />
					{gameStore.trackers.kabanNgBayan}
				</span>
				<span class="flex items-center gap-1 text-emerald-600">
					<TrendingUp class="h-3 w-3" />
					{gameStore.trackers.publicSpending}/{gameStore.trackers.publicSpendingTarget}
				</span>
				<span class="text-red-500">
					{gameStore.trackers.corruptionFund}/{gameStore.trackers.corruptionFundTarget}
				</span>
			{/if}
			<span class="flex items-center gap-1">
				<Users class="h-3 w-3" />
				{playerCount}
			</span>
		</div>
	</div>

	<!-- Event / idle area -->
	<div class="relative flex flex-1 w-full items-center justify-center overflow-hidden p-8">

		<!-- Floating player bubbles — visible when idle -->
		{#if !activeEvent}
			{#each players as p (p.id)}
				{@const bp = bubbleProps(p.id)}
				<div
					in:scale={{ duration: 400, start: 0 }}
					out:scale={{ duration: 300, start: 0 }}
					class="player-bubble absolute flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium backdrop-blur-sm select-none pointer-events-none
						{bp.color}"
					style="left:{bp.left}%;top:{bp.top}%;animation-duration:{bp.dur}s;animation-delay:{bp.delay}ms"
				>
					<span class="h-1.5 w-1.5 rounded-full bg-current opacity-60 shrink-0"></span>
					{p.name}
				</div>
			{/each}
		{/if}

		<!-- Centre content -->
		{#if !activeEvent}
			<div class="relative z-10 text-center space-y-4 max-w-sm">
				<div class="mx-auto h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center">
					<Eye class="h-10 w-10 text-primary" />
				</div>
				<h1 class="text-3xl font-bold">Spectator</h1>
				<p class="text-sm text-muted-foreground">
					You are observing this session. Game events will appear here as they happen.
				</p>
				{#if playerCount > 0 && !isInGame}
					<p class="text-xs text-muted-foreground/60 italic">
						{playerCount} player{playerCount !== 1 ? 's' : ''} in the lobby
					</p>
				{/if}
				{#if isInGame}
					<div class="rounded-lg border bg-background/60 backdrop-blur-sm p-4 text-left space-y-2">
						<p class="text-xs font-medium text-muted-foreground">Year {gameStore.trackers.year}</p>
						<div class="flex items-center justify-between text-xs">
							<span class="text-amber-600">Kaban ng Bayan</span>
							<span class="font-mono font-bold text-amber-600">{gameStore.trackers.kabanNgBayan}</span>
						</div>
						<div class="flex items-center justify-between text-xs">
							<span class="text-emerald-600">Public Spending</span>
							<span class="font-mono text-emerald-600">
								{gameStore.trackers.publicSpending}/{gameStore.trackers.publicSpendingTarget}
							</span>
						</div>
						<div class="flex items-center justify-between text-xs">
							<span class="text-red-500">Corruption Fund</span>
							<span class="font-mono text-red-500">
								{gameStore.trackers.corruptionFund}/{gameStore.trackers.corruptionFundTarget}
							</span>
						</div>
					</div>
				{/if}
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
				<h1 class="text-6xl font-black {activeEvent.phase === 'day' ? 'text-amber-300' : 'text-indigo-300'}">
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
</div>

<style>
	@keyframes float-bubble {
		0%   { transform: translateY(0px) translateX(0px); }
		25%  { transform: translateY(-12px) translateX(6px); }
		50%  { transform: translateY(-6px) translateX(-4px); }
		75%  { transform: translateY(-16px) translateX(3px); }
		100% { transform: translateY(0px) translateX(0px); }
	}

	.player-bubble {
		animation-name: float-bubble;
		animation-timing-function: ease-in-out;
		animation-iteration-count: infinite;
		animation-fill-mode: both;
	}
</style>
