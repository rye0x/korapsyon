<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { spectatorStore } from '$lib/stores/spectator.svelte';
	import type { PlayerRole } from '$lib/types/game';
	import { tagalogYear, tagalogPhaseLabel, tagalogPhaseSublabel } from '$lib/i18n';
	import QRCode from '$lib/components/QRCode.svelte';
	import { browser } from '$app/environment';
	import { base } from '$app/paths';
	import type { ComponentProps } from 'svelte';
	import { fade } from 'svelte/transition';
	import SkyBackdrop from './SkyBackdrop.svelte';
	import TrackerBar from './TrackerBar.svelte';
	import CinematicBanner from './spectator/CinematicBanner.svelte';
	import IntroSlide from './spectator/IntroSlide.svelte';
	import Countdown from './spectator/Countdown.svelte';
	import ProjectOutcome from './spectator/ProjectOutcome.svelte';

	const players = $derived(
		roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator)
	);

	const playerCount = $derived(players.length);

	const joinUrl = $derived(
		browser && roomStore.code
			? `${window.location.origin}${base}/play?code=${roomStore.code}`
			: ''
	);

	const phaseLabel = $derived.by(() => {
		if (gameStore.phase === 'lobby') return 'Naghihintay magsimula ang laro…';
		if (gameStore.phase === 'role-reveal') return 'Pagpapakilala ng Tungkulin';
		if (gameStore.phase === 'day') return `Magandang Umaga, ${tagalogYear(gameStore.trackers.year)}`;
		if (gameStore.phase === 'night') return `Gabi ng Lagim, ${tagalogYear(gameStore.trackers.year)}`;
		if (gameStore.phase === 'ended') return 'Tapos na ang Laro';
		return gameStore.phase;
	});

	const isInGame = $derived(gameStore.phase !== 'lobby');
	const activeEvent = $derived(spectatorStore.activeEvent);
	const isTitle = $derived(
		activeEvent?.type === 'phase-banner' || activeEvent?.type === 'year-banner'
	);

	const isCinematicEvent = $derived(
		activeEvent?.type === 'governance' ||
		activeEvent?.type === 'decision' ||
		activeEvent?.type === 'political-move' ||
		activeEvent?.type === 'crisis' ||
		activeEvent?.type === 'protection' ||
		activeEvent?.type === 'kaban-collection' ||
		activeEvent?.type === 'discussion-open'
	);

	const isNight = $derived(gameStore.phase === 'night');

	const STATUS_ORDER = { active: 0, suspended: 1, eliminated: 2 } as const;

	function statusOf(pr: PlayerRole) {
		return gameStore.playerStates[pr.participantId]?.status ?? 'active';
	}

	function team(isCorrupt: boolean): PlayerRole[] {
		return gameStore.playerRoles
			.filter((pr) => (pr.role.alignment === 'corrupt') === isCorrupt)
			.sort((a, b) => STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)]);
	}

	const LOG_MAX = 4;
	const recentLog = $derived(gameStore.gameLog.slice(-LOG_MAX).reverse());
</script>

{#snippet roster(title: string, isCorrupt: boolean)}
	<section class="panel min-h-0 overflow-y-auto p-4">
		<h2 class="mb-2 text-xl {isCorrupt ? 'text-corrupt' : 'text-good'}">{title}</h2>
		<ul class="space-y-2 lg:space-y-[0.6vh]">
			{#each team(isCorrupt) as pr (pr.participantId)}
				{@const status = statusOf(pr)}
				<li>
					<span class="brand-label block leading-none {status === 'eliminated' ? 'line-through' : ''}">
						{pr.participantName}
					</span>
					<span class="text-muted-foreground text-sm leading-tight">
						{pr.role.name}{#if status === 'suspended'}, nakakulong{:else if status === 'eliminated'}, tanggal
							na{/if}
					</span>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

<div class="relative isolate flex min-h-dvh flex-col gap-3 p-3 sm:p-5 {isInGame ? 'lg:h-dvh' : ''}">
	<SkyBackdrop {isNight} />

	{#if isInGame}
		<header class="panel grid gap-x-8 gap-y-3 p-4 md:grid-cols-[auto_1fr_1fr] md:items-center">
			<div>
				<h1 class="text-2xl font-extrabold">{phaseLabel}</h1>
				<p class="text-kaban text-lg">
					Kaban ng Bayan <span class="figure text-3xl">{gameStore.trackers.kabanNgBayan}</span>
				</p>
			</div>
			<TrackerBar
				label="Gugulin ng Bayan"
				value={gameStore.trackers.publicSpending}
				target={gameStore.trackers.publicSpendingTarget}
				tone="good"
				large
			/>
			<TrackerBar
				label="Pondo ng Korapsyon"
				value={gameStore.trackers.corruptionFund}
				target={gameStore.trackers.corruptionFundTarget}
				tone="corrupt"
				large
			/>
		</header>

		<div
			class="grid min-h-0 flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-[13rem_minmax(0,1fr)_13rem] lg:grid-rows-[minmax(0,1fr)]"
		>
			<div
				class="flex min-h-80 flex-col sm:col-span-2 lg:order-2 lg:col-span-1 lg:min-h-0"
				aria-live="polite"
			>
				<!-- Phase and year titles stay short so the skyline shows below them. -->
				<div
					class="flex min-h-0 items-center-safe justify-center overflow-y-auto {activeEvent
						? 'panel'
						: ''} {isTitle ? 'mb-auto' : 'flex-1'}"
				>
					{#if !activeEvent}
						<p class="brand-label p-6 text-center text-3xl">Nagsisimula na ang laro</p>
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
					{:else if activeEvent.type === 'phase-banner'}
						<div class="p-6 text-center">
							<p class="text-6xl leading-none font-display font-extrabold tracking-tight sm:text-7xl">
								{tagalogPhaseLabel(activeEvent.phase)}
							</p>
							<p class="mt-4 text-2xl">
								{tagalogYear(activeEvent.year)}. {tagalogPhaseSublabel(activeEvent.phase)}
							</p>
						</div>
					{:else if activeEvent.type === 'year-banner'}
						<div class="p-6 text-center">
							<p class="text-7xl leading-none font-display font-extrabold tracking-tight sm:text-8xl">
								{tagalogYear(activeEvent.year)}
							</p>
							<p class="mt-4 text-2xl">Bagong kabanata ang nagsisimula</p>
						</div>
					{:else if isCinematicEvent}
						<CinematicBanner event={activeEvent as ComponentProps<typeof CinematicBanner>['event']} />
					{/if}
				</div>
				{#if recentLog.length > 0}
					<ol class="panel mt-3 px-4 py-2" aria-label="Talaan">
						{#each recentLog as entry, i (i)}
							<li class="truncate">Taon {entry.year}: {entry.message}</li>
						{/each}
					</ol>
				{/if}
			</div>
			<div class="grid min-h-0 lg:order-1">{@render roster('Mga Tapat', false)}</div>
			<div class="grid min-h-0 lg:order-3">{@render roster('Mga Tiwali', true)}</div>
		</div>
	{:else}
		<div class="m-auto grid w-full max-w-5xl gap-3 md:grid-cols-[auto_minmax(0,1fr)]">
			<section class="panel p-6 text-center">
				<h1 class="text-3xl">I-scan para sumali</h1>
				{#if joinUrl}
					<div class="mx-auto mt-4 w-fit rounded-md bg-white p-3">
						<QRCode value={joinUrl} size={300} />
					</div>
				{/if}
				<p class="mt-4">O ilagay ang code</p>
				<p class="figure text-6xl tracking-[0.06em]">{roomStore.code ?? ''}</p>
			</section>
			<section class="panel p-6">
				<h2 class="text-3xl">{playerCount} manlalaro</h2>
				<p class="mt-1">Naghihintay magsimula ang laro.</p>
				<ul class="mt-4 grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
					{#each players as p (p.id)}
						<li class="brand-label truncate text-2xl" in:fade={{ duration: 250 }}>{p.name}</li>
					{/each}
				</ul>
			</section>
		</div>
	{/if}
</div>

{#if activeEvent?.type === 'intro-slide'}
	<div transition:fade={{ duration: 250 }} class="bg-card fixed inset-0 z-50">
		<IntroSlide
			roleType={activeEvent.roleType}
			roleName={activeEvent.roleName}
			alignment={activeEvent.alignment}
			teamLabel={activeEvent.teamLabel}
			players={activeEvent.players}
		/>
	</div>
{/if}
