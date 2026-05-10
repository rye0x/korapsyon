<script lang="ts">
	import { roomStore } from '$lib/stores/room.svelte';
	import { gameStore } from '$lib/stores/game.svelte';
	import { spectatorStore } from '$lib/stores/spectator.svelte';
	import type { SpectatorEvent } from '$lib/services/peer-types';
	import type { PlayerRole, GameEvent } from '$lib/types/game';
	import { tagalogYear, tagalogPhaseLabel, tagalogPhaseSublabel } from '$lib/i18n';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import QRCode from '$lib/components/QRCode.svelte';
	import QrCode from '@lucide/svelte/icons/qr-code';
	import { browser } from '$app/environment';
	import { base } from '$app/paths';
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

	let showQrDialog = $state(false);

	const joinUrl = $derived(
		browser && roomStore.code
			? `${window.location.origin}${base}/play?code=${roomStore.code}`
			: ''
	);

	const BRAND_NAME_PALETTE = [
		'var(--color-brand-navy)',
		'var(--color-brand-indigo)',
		'var(--color-brand-crimson)',
		'var(--color-brand-muted-ink)',
		'#404895',
		'#6e5417'
	];

	function colorForId(id: string): string {
		let hash = 0;
		for (let i = 0; i < id.length; i++) {
			hash = (hash * 31 + id.charCodeAt(i)) | 0;
		}
		return BRAND_NAME_PALETTE[Math.abs(hash) % BRAND_NAME_PALETTE.length];
	}

	function floatPos(i: number, total: number): { x: number; y: number } {
		if (total <= 0) return { x: 50, y: 50 };
		const angle = (i / total) * Math.PI * 2 - Math.PI / 2;
		const radius = total <= 4 ? 28 : total <= 8 ? 32 : 36;
		return {
			x: 50 + Math.cos(angle) * radius,
			y: 50 + Math.sin(angle) * radius * 0.8
		};
	}

	const phaseLabel = $derived(() => {
		if (gameStore.phase === 'lobby') return 'Naghihintay magsimula ang laro…';
		if (gameStore.phase === 'role-reveal') return 'Pagpapakilala ng Tungkulin';
		if (gameStore.phase === 'day') return `Magandang Umaga — ${tagalogYear(gameStore.trackers.year)}`;
		if (gameStore.phase === 'night') return `Gabi ng Lagim — ${tagalogYear(gameStore.trackers.year)}`;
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
			<span>{playerCount} manlalaro</span>
		</div>
	</div>

	{#if isInGame}
		<!-- ── Tracker cards ── -->
		<div class="grid grid-cols-3 gap-2 px-3 pt-2 pb-1.5">

			<!-- Public Spending Threshold -->
			<div class="rounded-lg border border-emerald-700/25 bg-card p-2 space-y-1 shadow-card">
				<div class="brand-label flex items-center gap-1.5 text-[0.6rem] text-emerald-700">
					<TrendingUp class="h-3 w-3" />
					Gugulin ng Bayan
				</div>
				<div class="flex items-end justify-between leading-none">
					<span class="font-mono text-2xl font-bold text-emerald-700">
						{gameStore.trackers.publicSpending}
					</span>
					<span class="font-mono text-xs text-emerald-700/70">/ {gameStore.trackers.publicSpendingTarget}</span>
				</div>
				<div class="h-1.5 rounded-full bg-muted overflow-hidden">
					<div
						class="h-full rounded-full bg-emerald-600 transition-all duration-700"
						style="width:{pct(gameStore.trackers.publicSpending, gameStore.trackers.publicSpendingTarget)}%"
					></div>
				</div>
			</div>

			<!-- Kaban ng Bayan -->
			<div class="rounded-lg border border-[color:var(--color-brand-gold-dark)]/35 bg-card p-2 space-y-1 shadow-card">
				<div class="brand-label flex items-center gap-1.5 text-[0.6rem] text-[color:var(--color-brand-gold-dark)]">
					<Coins class="h-3 w-3" />
					Kaban ng Bayan
				</div>
				<div class="flex items-end justify-between leading-none">
					<span class="font-mono text-2xl font-bold text-[color:var(--color-brand-gold-dark)]">
						{gameStore.trackers.kabanNgBayan}
					</span>
					<span class="text-[0.65rem] text-[color:var(--color-brand-gold-dark)]/70">yaman ng bayan</span>
				</div>
				<div class="h-1.5 rounded-full bg-muted overflow-hidden">
					<div
						class="h-full rounded-full bg-[color:var(--color-brand-gold-dark)] transition-all duration-700"
						style="width:{gameStore.trackers.kabanNgBayan > 0 ? Math.min(100, gameStore.trackers.kabanNgBayan * 10) : 0}%"
					></div>
				</div>
			</div>

			<!-- Corruption Fund -->
			<div class="rounded-lg border border-[color:var(--color-brand-crimson)]/30 bg-card p-2 space-y-1 shadow-card">
				<div class="brand-label flex items-center gap-1.5 text-[0.6rem] text-[color:var(--color-brand-crimson)]">
					<ShieldAlert class="h-3 w-3" />
					Pondo ng Korapsyon
				</div>
				<div class="flex items-end justify-between leading-none">
					<span class="font-mono text-2xl font-bold text-[color:var(--color-brand-crimson)]">
						{gameStore.trackers.corruptionFund}
					</span>
					<span class="font-mono text-xs text-[color:var(--color-brand-crimson)]/70">/ {gameStore.trackers.corruptionFundTarget}</span>
				</div>
				<div class="h-1.5 rounded-full bg-muted overflow-hidden">
					<div
						class="h-full rounded-full bg-[color:var(--color-brand-crimson)] transition-all duration-700"
						style="width:{pct(gameStore.trackers.corruptionFund, gameStore.trackers.corruptionFundTarget)}%"
					></div>
				</div>
			</div>
		</div>

		<!-- ── Main area: players + event + log ── -->
		<div class="flex flex-1 min-h-0 gap-2 px-3 pb-2 overflow-hidden">

			<!-- Good players column -->
			<div class="w-44 shrink-0 flex flex-col gap-1.5">
				<div class="brand-label flex items-center gap-1.5 text-[0.65rem] text-emerald-700">
					<Star class="h-3 w-3 fill-emerald-700" />
					Mga Tapat
				</div>
				<div class="flex flex-col gap-1 overflow-y-auto flex-1">
					{#each sortedGood as pr (pr.participantId)}
						{@const badge = statusBadge(pr)}
						<div
							class="rounded-md border bg-card px-2.5 py-1.5 shadow-card transition-all
								{gameStore.playerStates[pr.participantId]?.status === 'eliminated'
									? 'border-border/40 opacity-60'
									: gameStore.playerStates[pr.participantId]?.status === 'suspended'
									? 'border-[color:var(--color-brand-gold-dark)]/40'
									: 'border-emerald-700/25'}"
						>
							<p class="text-sm font-semibold leading-tight {playerClasses(pr)} text-foreground">
								{pr.participantName}
							</p>
							<p class="text-[10px] text-emerald-700 mt-0.5">{pr.role.name}</p>
							{#if badge}
								<span class="brand-label text-[9px] text-[color:var(--color-brand-gold-dark)] mt-0.5 block">{badge}</span>
							{/if}
						</div>
					{/each}
					{#if sortedGood.length === 0}
						<p class="text-[11px] text-muted-foreground/60 italic">Walang tapat</p>
					{/if}
				</div>
			</div>

			<!-- Center: event area + project log -->
			<div class="flex-1 flex flex-col gap-2 min-w-0">

				<!-- Event / announcement area -->
				<div class="flex-1 flex items-center justify-center rounded-lg border border-border/60 bg-card overflow-hidden min-h-0 shadow-card">
					{#if !activeEvent}
						<div class="text-center space-y-4 p-8">
							<div class="mx-auto h-20 w-20 rounded-full bg-primary/15 flex items-center justify-center">
								<Eye class="h-10 w-10 text-[color:var(--color-brand-navy)]" />
							</div>
							<h1 class="brand-display text-4xl sm:text-5xl">Tagamasid</h1>
							<p class="text-base text-muted-foreground max-w-md sm:text-lg">
								Lalabas dito ang mga pangyayari habang naglalaro.
							</p>
						</div>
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
							<p class="brand-label text-base tracking-[0.32em] text-muted-foreground sm:text-xl">{tagalogYear(activeEvent.year)}</p>
							<h1 class="brand-display text-6xl uppercase leading-none sm:text-7xl md:text-8xl {activeEvent.phase === 'day' ? 'text-[color:var(--color-brand-gold-dark)]' : 'text-[color:var(--color-brand-indigo)]'}">
								{tagalogPhaseLabel(activeEvent.phase)}
							</h1>
							<p class="text-lg italic text-muted-foreground sm:text-2xl">
								{tagalogPhaseSublabel(activeEvent.phase)}
							</p>
						</div>
					{:else if activeEvent.type === 'year-banner'}
						<div class="text-center space-y-3">
							<p class="brand-label text-base tracking-[0.32em] text-muted-foreground sm:text-xl">Bagong kabanata ang nagsisimula</p>
							<h1 class="brand-display text-7xl uppercase leading-none text-[color:var(--color-brand-gold-dark)] sm:text-8xl md:text-9xl">{tagalogYear(activeEvent.year)}</h1>
						</div>
					{:else if isCinematicEvent}
						<CinematicBanner event={activeEvent as ComponentProps<typeof CinematicBanner>['event']} />
					{/if}
				</div>

				<!-- Project log -->
				<div class="rounded-lg border border-border/60 bg-card p-2.5 shadow-card" style="max-height:140px">
					<div class="brand-label flex items-center gap-1.5 text-[0.6rem] text-muted-foreground mb-1.5">
						<ScrollText class="h-3 w-3" />
						Talaan ng Proyekto
					</div>
					{#if recentLog.length === 0}
						<p class="text-[11px] text-muted-foreground/60 italic">Wala pang nangyayari.</p>
					{:else}
						<div class="space-y-0.5 overflow-y-auto" style="max-height:96px">
							{#each recentLog as entry (entry.timestamp)}
								<div class="flex items-start gap-2 text-[11px] leading-snug">
									<span class="shrink-0 w-5 text-center">{logIcon(entry.category)}</span>
									<span class="text-muted-foreground shrink-0 font-mono">Tn {entry.year}</span>
									<span class="text-foreground/85">{entry.message}</span>
								</div>
							{/each}
						</div>
					{/if}
				</div>
			</div>

			<!-- Bad / corrupt players column -->
			<div class="w-44 shrink-0 flex flex-col gap-1.5">
				<div class="brand-label flex items-center justify-end gap-1.5 text-[0.65rem] text-[color:var(--color-brand-crimson)]">
					Mga Tiwali
					<Skull class="h-3 w-3" />
				</div>
				<div class="flex flex-col gap-1 overflow-y-auto flex-1">
					{#each sortedBad as pr (pr.participantId)}
						{@const badge = statusBadge(pr)}
						<div
							class="rounded-md border bg-card px-2.5 py-1.5 shadow-card text-right transition-all
								{gameStore.playerStates[pr.participantId]?.status === 'eliminated'
									? 'border-border/40 opacity-60'
									: gameStore.playerStates[pr.participantId]?.status === 'suspended'
									? 'border-[color:var(--color-brand-gold-dark)]/40'
									: 'border-[color:var(--color-brand-crimson)]/30'}"
						>
							<p class="text-sm font-semibold leading-tight {playerClasses(pr)} text-foreground">
								{pr.participantName}
							</p>
							<p class="text-[10px] text-[color:var(--color-brand-crimson)] mt-0.5">{pr.role.name}</p>
							{#if badge}
								<span class="brand-label text-[9px] text-[color:var(--color-brand-gold-dark)] mt-0.5 block">{badge}</span>
							{/if}
						</div>
					{/each}
					{#if sortedBad.length === 0}
						<p class="text-[11px] text-muted-foreground/60 italic text-right">Walang tiwali</p>
					{/if}
				</div>
			</div>
		</div>

	{:else}
		<!-- Pre-game lobby view -->
		<div class="relative flex flex-1 items-center justify-center overflow-hidden">
			{#if players.length > 0}
				<div class="pointer-events-none absolute inset-0 z-0">
					{#each players as p, i (p.id)}
						{@const pos = floatPos(i, players.length)}
						<span
							class="floating-name brand-label absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-base uppercase sm:text-lg"
							style="color: {colorForId(p.id)}; left: {pos.x}%; top: {pos.y}%; animation-delay: {(i * 0.35).toFixed(2)}s; animation-duration: {(5 + (i % 4) * 0.6).toFixed(2)}s;"
						>
							{p.name}
						</span>
					{/each}
				</div>
			{/if}

			<div class="relative z-10 max-w-sm space-y-4 p-8 text-center">
				<div class="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
					<Eye class="h-10 w-10 text-primary" />
				</div>
				<h1 class="brand-display text-3xl">Tagamasid</h1>
				<p class="text-sm text-muted-foreground">
					Pinapanood mo ang sesyong ito. Lalabas dito ang mga pangyayari habang naglalaro.
				</p>
				{#if playerCount > 0}
					<p class="text-xs italic text-muted-foreground/60">
						{playerCount} manlalaro sa lobby
					</p>
				{/if}

				{#if roomStore.code}
					<Button
						variant="outline"
						class="mt-2 gap-2 border-[color:var(--color-brand-gold-dark)]/40 text-[color:var(--color-brand-gold-dark)]"
						onclick={() => (showQrDialog = true)}
					>
						<QrCode class="h-4 w-4" />
						Ipakita ang QR Code
					</Button>
				{/if}
			</div>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={showQrDialog}>
	<Dialog.Content
		class="flex flex-col items-center gap-6 p-10 sm:max-w-xl"
		interactOutsideBehavior="close"
	>
		<Dialog.Header class="items-center text-center">
			<Dialog.Title class="brand-display text-3xl">I-scan upang Sumali</Dialog.Title>
			<Dialog.Description class="text-base">
				Itutok ang camera sa QR code upang sumali sa room
				<span class="font-mono font-bold tracking-widest text-foreground">{roomStore.code ?? ''}</span>
			</Dialog.Description>
		</Dialog.Header>

		{#if joinUrl}
			<div class="rounded-3xl border-8 border-primary/20 bg-white p-6 shadow-xl">
				<QRCode value={joinUrl} size={320} />
			</div>
		{/if}

		<p class="text-center text-sm text-muted-foreground">
			Ipapasok mo ang iyong pangalan pagkatapos i-scan.
		</p>
	</Dialog.Content>
</Dialog.Root>

{#if activeEvent?.type === 'intro-slide'}
	<div
		transition:fade={{ duration: 250 }}
		class="fixed inset-0 z-50 flex items-center justify-center bg-background/95 backdrop-blur-sm"
	>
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
	@keyframes spectator-float {
		0%, 100% { transform: translate(-50%, -50%) translateY(0); opacity: 0.7; }
		50%      { transform: translate(-50%, -50%) translateY(-14px); opacity: 1; }
	}
	.floating-name {
		animation: spectator-float 5s ease-in-out infinite;
		letter-spacing: var(--tracking-brand-wide, 0.1em);
	}
	@media (prefers-reduced-motion: reduce) {
		.floating-name { animation: none; }
	}
</style>
