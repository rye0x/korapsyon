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
	import FundHud from './game/FundHud.svelte';
	import PlayerPlate from './game/PlayerPlate.svelte';
	import CinematicBanner from './spectator/CinematicBanner.svelte';
	import IntroSlide from './spectator/IntroSlide.svelte';
	import Countdown from './spectator/Countdown.svelte';
	import ProjectOutcome from './spectator/ProjectOutcome.svelte';

	const players = $derived(roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator));

	const playerCount = $derived(players.length);

	const joinUrl = $derived(
		browser && roomStore.code ? `${window.location.origin}${base}/play?code=${roomStore.code}` : ''
	);

	const phaseLabel = $derived.by(() => {
		if (gameStore.phase === 'lobby') return 'Naghihintay magsimula ang laro…';
		if (gameStore.phase === 'role-reveal') return 'Pagpapakilala ng Tungkulin';
		if (gameStore.phase === 'day')
			return `Magandang Umaga, ${tagalogYear(gameStore.trackers.year)}`;
		if (gameStore.phase === 'night')
			return `Gabi ng Lagim, ${tagalogYear(gameStore.trackers.year)}`;
		if (gameStore.phase === 'ended') return 'Tapos na ang Laro';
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

	const isNight = $derived(gameStore.phase !== 'day');

	const STATUS_ORDER = { active: 0, suspended: 1, eliminated: 2 } as const;

	function statusOf(pr: PlayerRole) {
		return gameStore.playerStates[pr.participantId]?.status ?? 'active';
	}

	function team(isCorrupt: boolean): PlayerRole[] {
		return gameStore.playerRoles
			.filter((pr) => (pr.role.alignment === 'corrupt') === isCorrupt)
			.sort((a, b) => STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)]);
	}

	const latestLog = $derived(gameStore.gameLog.at(-1));
</script>

{#snippet side(title: string, isCorrupt: boolean)}
	<section class="team" class:corrupt={isCorrupt}>
		<h2>{title}</h2>
		<ul>
			{#each team(isCorrupt) as pr (pr.participantId)}
				{@const status = statusOf(pr)}
				<li>
					<PlayerPlate
						name={pr.participantName}
						role={pr.role.type}
						state={status}
						note="{pr.role.name}{pr.participantId === gameStore.presidentId
							? ', Pangulo'
							: ''}{status === 'suspended'
							? ', nakakulong'
							: status === 'eliminated'
								? ', tanggal na'
								: ''}"
					/>
				</li>
			{/each}
		</ul>
	</section>
{/snippet}

<div class="tv" class:in-game={isInGame}>
	<SkyBackdrop {isNight} live />

	{#if isInGame}
		<h1 class="sr-only">{phaseLabel}</h1>
		<FundHud
			trackers={gameStore.trackers}
			title={gameStore.phase === 'role-reveal' ? 'Korapsyon' : tagalogYear(gameStore.trackers.year)}
			labels={{ good: 'Gugulin ng Bayan', corrupt: 'Pondo ng Korapsyon', kaban: 'Kaban ng Bayan' }}
			large
		/>

		<div class="arena">
			{@render side('Mga Tapat', false)}
			<div class="event" aria-live="polite">
				{#if !activeEvent}
					<p class="headline">Nagsisimula na ang laro</p>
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
					<p class="headline">{tagalogPhaseLabel(activeEvent.phase)}</p>
					<p class="sub">
						{tagalogYear(activeEvent.year)}. {tagalogPhaseSublabel(activeEvent.phase)}
					</p>
				{:else if activeEvent.type === 'year-banner'}
					<p class="headline">{tagalogYear(activeEvent.year)}</p>
					<p class="sub">Bagong kabanata ang nagsisimula</p>
				{:else if isCinematicEvent}
					<CinematicBanner event={activeEvent as ComponentProps<typeof CinematicBanner>['event']} />
				{/if}
			</div>
			{@render side('Mga Tiwali', true)}
		</div>

		{#if latestLog}<p class="ticker">Taon {latestLog.year}: {latestLog.message}</p>{/if}
	{:else}
		<div class="join">
			<section class="code">
				<h1>I-scan para sumali</h1>
				{#if joinUrl}<div class="qr"><QRCode value={joinUrl} size={340} /></div>{/if}
				<p>O ilagay ang code</p>
				<p class="letters">{roomStore.code ?? ''}</p>
			</section>
			<section>
				<h2>{playerCount} manlalaro</h2>
				<ul class="arrivals">
					{#each players as p (p.id)}
						<li in:fade={{ duration: 250 }}><PlayerPlate name={p.name} /></li>
					{/each}
				</ul>
				<p>Naghihintay magsimula ang laro.</p>
			</section>
		</div>
	{/if}
</div>

{#if activeEvent?.type === 'intro-slide'}
	<div transition:fade={{ duration: 250 }} class="fixed inset-0 z-50 bg-card">
		<IntroSlide
			roleType={activeEvent.roleType}
			roleName={activeEvent.roleName}
			alignment={activeEvent.alignment}
			teamLabel={activeEvent.teamLabel}
			players={activeEvent.players}
		/>
	</div>
{/if}

<style>
	.tv {
		position: relative;
		isolation: isolate;
		display: grid;
		gap: clamp(0.75rem, 2vh, 1.5rem);
		min-height: 100dvh;
		padding: clamp(0.9rem, 2.4vh, 2rem) clamp(1rem, 2.4vw, 2.75rem);
	}

	.in-game {
		grid-template-rows: auto minmax(0, 1fr) auto;
	}

	/* The two sides face each other across whatever just happened. */
	.arena {
		display: grid;
		grid-template-columns: minmax(12rem, 17rem) minmax(0, 1fr) minmax(12rem, 17rem);
		gap: clamp(1rem, 2.5vw, 2.5rem);
		min-height: 0;
	}

	.team {
		display: flex;
		flex-direction: column;
		min-height: 0;
	}

	.team h2 {
		margin-bottom: 0.5rem;
		color: #a9c9f2;
		font-size: 2rem;
		font-weight: 900;
		text-transform: uppercase;
	}

	.team.corrupt h2 {
		color: #ff8a85;
		text-align: end;
	}

	.team ul {
		display: grid;
		gap: 0.3rem;
		min-height: 0;
		overflow-y: auto;
		scrollbar-width: none;
	}

	.event {
		display: grid;
		align-content: safe center;
		overflow-y: auto;
		scrollbar-width: none;
		justify-items: center;
		min-height: 0;
		text-align: center;
		text-shadow: 0 2px 24px rgb(0 0 0 / 0.75);
	}

	.headline {
		font-family: var(--font-display);
		font-size: clamp(3.5rem, 8vw, 8.5rem);
		font-weight: 900;
		line-height: 0.88;
		text-transform: uppercase;
		text-wrap: balance;
		transform: skewX(-7deg);
	}

	.sub {
		margin-top: 1.25rem;
		font-size: clamp(1.25rem, 2vw, 2rem);
	}

	.ticker {
		padding: 0.5rem 1.25rem;
		overflow: hidden;
		border-radius: 0.3rem;
		background: rgb(8 11 14 / 0.88);
		font-size: 1.25rem;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.join {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: clamp(2rem, 6vw, 6rem);
		width: min(100%, 86rem);
		margin: auto;
	}

	.join h1,
	.join h2 {
		font-size: clamp(2.25rem, 4vw, 4rem);
		font-weight: 900;
		text-transform: uppercase;
	}

	.join p {
		font-size: 1.5rem;
	}

	.code {
		display: grid;
		justify-items: center;
		gap: 0.75rem;
	}

	.qr {
		padding: 1rem;
		border-radius: 0.5rem;
		background: #fff;
	}

	.join .letters {
		font-family: var(--font-display);
		font-size: clamp(4rem, 7vw, 7rem);
		font-weight: 900;
		letter-spacing: 0.06em;
		line-height: 0.9;
	}

	.arrivals {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
		gap: 0.5rem;
		margin-block: 1rem;
	}

	@media (min-width: 1000px) {
		.in-game {
			height: 100dvh;
		}
	}

	@media (max-width: 999px) {
		.arena,
		.join {
			grid-template-columns: minmax(0, 1fr);
		}

		.event {
			order: -1;
			min-height: 45svh;
		}

		.team.corrupt h2 {
			text-align: start;
		}
	}
</style>
