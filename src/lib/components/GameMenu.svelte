<script lang="ts">
	import { goto } from '$app/navigation';
	import { base, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { onMount, tick } from 'svelte';
	import Settings from '@lucide/svelte/icons/settings';
	import Volume2 from '@lucide/svelte/icons/volume-2';
	import VolumeX from '@lucide/svelte/icons/volume-x';
	import Info from '@lucide/svelte/icons/info';
	import TitleBackdrop from './TitleBackdrop.svelte';
	import StartScreen from './StartScreen.svelte';
	import RoomEntryDialog, { type EntryMode } from './RoomEntryDialog.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import { settings } from '$lib/settings.svelte';
	import { gamepad } from '$lib/gamepad.svelte';
	import { playHover, playSelect, preloadAudio } from '$lib/sounds';
	import joinArt from '$lib/assets/tiles/join.webp';
	import createArt from '$lib/assets/tiles/create.webp';
	import spectateArt from '$lib/assets/tiles/spectate.webp';
	import rejoinArt from '$lib/assets/tiles/rejoin.webp';
	import charactersArt from '$lib/assets/tiles/characters.webp';
	import projectsArt from '$lib/assets/tiles/projects.webp';
	import rulesArt from '$lib/assets/tiles/rules.webp';

	interface Props {
		/** Show the press-any-key screen first. The /play link skips it. */
		intro?: boolean;
	}

	let { intro = true }: Props = $props();

	/** One panel of the main menu, laid out like the menu of a fighting game. */
	interface Panel {
		key: string;
		label: string;
		/** Full name for screen readers when the short label needs more context. */
		name?: string;
		/** Shown in the strip at the bottom while the panel is focused. */
		description: string;
		art: string;
		/** Panel colour, taken from the card art: red, ivory, blue, wood and slate. */
		tone: 'red' | 'ivory' | 'blue' | 'wood' | 'slate' | 'ink';
		/** Grid area name, see the CSS. */
		area: string;
		href?: string;
		run?: () => void;
	}

	const VERSION = 'v1.3';
	const RULES_URL = 'https://docs.playkorapsyon.com';

	let entryOpen = $state(false);
	let entryMode = $state<EntryMode>('join');
	let entryCode = $state('');
	let started = $state(false);
	let focused = $state(0);
	let gridEl = $state<HTMLElement>();

	// A game this device was part of survives a closed tab. Offer the way back first.
	const activeSession = $derived(roomStore.getStoredSession());

	function openEntry(mode: EntryMode): void {
		entryMode = mode;
		entryOpen = true;
	}

	function rejoin(): void {
		if (!activeSession) return;
		playSelect();
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(`${base}/room/${activeSession.code}`);
	}

	const panels: Panel[] = [
		{
			key: 'join',
			label: 'Join',
			name: 'Join room',
			description:
				'Join a room with the 6-character code from your moderator. Everyone gets a secret role.',
			art: joinArt,
			tone: 'red',
			area: 'join',
			run: () => openEntry('join')
		},
		{
			key: 'create',
			label: 'Host',
			name: 'Create room',
			description:
				'Create a room and run the game as the moderator for 13 to 16 players. You see every card.',
			art: createArt,
			tone: 'ivory',
			area: 'host',
			run: () => openEntry('create')
		},
		{
			key: 'spectate',
			label: 'Watch on TV',
			name: 'Watch on a TV',
			description:
				'A big-screen view for an audience. It shows every role and vote, so keep it out of the players’ sight.',
			art: spectateArt,
			tone: 'blue',
			area: 'tv',
			run: () => openEntry('spectate')
		},
		{
			key: 'rules',
			label: 'How to play',
			description: 'The rules, every role and how each side wins.',
			art: rulesArt,
			tone: 'slate',
			area: 'rules',
			href: RULES_URL
		},
		{
			key: 'characters',
			label: 'Characters',
			description: 'Seven roles, and only some of them are on your side.',
			art: charactersArt,
			tone: 'wood',
			area: 'chars',
			href: resolve('/characters')
		},
		{
			key: 'projects',
			label: 'Projects',
			description: 'Twenty-two public projects to fund, or to skim from.',
			art: projectsArt,
			tone: 'ink',
			area: 'projects',
			href: resolve('/projects')
		}
	];

	const current = $derived(panels[focused]);
	const blocked = $derived(entryOpen || (intro && !started));
	const entered = $derived(!intro || started);

	function panelEls(): HTMLElement[] {
		return gridEl ? [...gridEl.querySelectorAll<HTMLElement>('[data-panel]')] : [];
	}

	function focusPanel(index: number, sound = true): void {
		if (index !== focused && sound) playHover();
		focused = index;
		panelEls()[index]?.focus({ preventScroll: true });
	}

	/** Moves to the nearest panel in a direction, so the arrows follow the layout. */
	function moveFocus(dx: number, dy: number): void {
		const els = panelEls();
		const from = els[focused]?.getBoundingClientRect();
		if (!from) return;
		const fx = from.left + from.width / 2;
		const fy = from.top + from.height / 2;
		let best = -1;
		let bestScore = Infinity;
		els.forEach((el, i) => {
			if (i === focused) return;
			const r = el.getBoundingClientRect();
			const along = dx !== 0 ? (r.left + r.width / 2 - fx) * dx : (r.top + r.height / 2 - fy) * dy;
			if (along <= 8) return;
			// Overlapping panels on the cross axis win over ones that are merely closer.
			const overlap =
				dx !== 0
					? Math.max(0, Math.min(r.bottom, from.bottom) - Math.max(r.top, from.top))
					: Math.max(0, Math.min(r.right, from.right) - Math.max(r.left, from.left));
			const across =
				dx !== 0 ? Math.abs(r.top + r.height / 2 - fy) : Math.abs(r.left + r.width / 2 - fx);
			const score = along + across * 0.5 - overlap * 2;
			if (score < bestScore) {
				bestScore = score;
				best = i;
			}
		});
		if (best >= 0) focusPanel(best);
	}

	function activate(panel: Panel): void {
		playSelect();
		if (panel.run) panel.run();
		else if (panel.href === RULES_URL) location.assign(RULES_URL);
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		else if (panel.href) goto(panel.href);
	}

	const ARROWS: Record<string, [number, number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1]
	};

	function handleKeydown(e: KeyboardEvent): void {
		if (blocked || e.altKey || e.ctrlKey || e.metaKey) return;
		const arrow = ARROWS[e.key];
		if (!arrow) return;
		e.preventDefault();
		moveFocus(...arrow);
	}

	function handlePointerEnter(e: PointerEvent, index: number): void {
		if (e.pointerType === 'mouse' && !blocked) focusPanel(index);
	}

	function toggleSound(): void {
		settings.sound = !settings.sound;
		if (settings.sound) playSelect();
	}

	$effect(() =>
		gamepad.on((button) => {
			if (blocked) return;
			if (button === 'right') moveFocus(1, 0);
			else if (button === 'left') moveFocus(-1, 0);
			else if (button === 'up') moveFocus(0, -1);
			else if (button === 'down') moveFocus(0, 1);
			else if (button === 'a') activate(current);
		})
	);

	// Focus the first panel once the start screen is gone, on devices with a keyboard.
	$effect(() => {
		if (entered && matchMedia('(hover: hover)').matches)
			tick().then(() => focusPanel(focused, false));
	});

	onMount(() => {
		preloadAudio();
		const code = page.url.searchParams.get('code');
		if (code) {
			entryCode = code;
			openEntry('join');
		}
	});
</script>

<svelte:head>
	<title>Korapsyon</title>
	<meta
		name="description"
		content="A party game of politics and secrets for 13 to 16 players, set in a fictional Philippine government."
	/>
</svelte:head>

<svelte:window onkeydown={handleKeydown} />

<main class="menu" class:concealed={!entered} class:entered>
	<div class="scene"><TitleBackdrop title /></div>

	<header class="top">
		<!-- The visible title is the 3D lettering in the scene. -->
		<h1 class="sr-only">Korapsyon</h1>
		<div class="system">
			<button
				type="button"
				class="round"
				onclick={toggleSound}
				aria-label={settings.sound ? 'Mute sounds' : 'Turn sounds on'}
				aria-pressed={!settings.sound}
				title={settings.sound ? 'Mute' : 'Sound on'}
			>
				{#if settings.sound}<Volume2 class="size-5" />{:else}<VolumeX class="size-5" />{/if}
			</button>
			<a
				class="round"
				href={resolve('/settings')}
				aria-label="Settings"
				title="Settings"
				onclick={playSelect}
			>
				<Settings class="size-5" />
			</a>
			<a
				class="round"
				href={resolve('/about')}
				aria-label="Credits"
				title="Credits"
				onclick={playSelect}
			>
				<Info class="size-5" />
			</a>
		</div>
	</header>

	<div class="board">
		{#if activeSession}
			<button type="button" class="continue" onclick={rejoin}>
				<img src={rejoinArt} alt="" />
				<span class="continue-label">Rejoin room {activeSession.code}</span>
				<span class="continue-note">Your game is still going</span>
			</button>
		{/if}

		<nav class="grid" bind:this={gridEl} aria-label="Main menu">
			{#each panels as panel, i (panel.key)}
				<svelte:element
					this={panel.href ? 'a' : 'button'}
					href={panel.href}
					type={panel.href ? undefined : 'button'}
					data-panel
					aria-label={panel.name}
					class="panel tone-{panel.tone}"
					class:focused={i === focused}
					class:big={panel.area === 'join' || panel.area === 'host'}
					style:grid-area={panel.area}
					style:--i={i}
					tabindex={i === focused ? 0 : -1}
					onfocus={() => (focused = i)}
					onpointerenter={(e: PointerEvent) => handlePointerEnter(e, i)}
					onclick={(e: MouseEvent) => {
						focused = i;
						if (panel.run) {
							e.preventDefault();
							activate(panel);
						} else playSelect();
					}}
				>
					<span class="art" aria-hidden="true"><img src={panel.art} alt="" decoding="async" /></span
					>
					<span class="shine" aria-hidden="true"></span>
					<span class="label">{panel.label}</span>
				</svelte:element>
			{/each}
		</nav>
	</div>

	<footer class="strip">
		<p class="description">{current.description}</p>
		<div class="hints" aria-hidden="true">
			{#if gamepad.connected}
				<span><kbd class="pad">A</kbd> Select</span>
			{:else}
				<span><kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd> Move</span>
				<span><kbd>Enter</kbd> Select</span>
			{/if}
			<span class="version">{VERSION}</span>
		</div>
	</footer>
</main>

{#if intro}<StartScreen bind:started />{/if}

<RoomEntryDialog bind:open={entryOpen} mode={entryMode} code={entryCode} />

<style>
	.menu {
		--edge: clamp(1rem, 3.5vw, 3.5rem);
		--slant: -7deg;
		--spring: cubic-bezier(0.34, 1.4, 0.64, 1);
		position: relative;
		isolation: isolate;
		display: grid;
		grid-template-rows: auto 1fr auto;
		min-height: 100svh;
		overflow: hidden;
		background: #05080a;
		color: var(--bone);
	}

	.top,
	.board,
	.strip {
		transition: opacity 400ms ease;
	}

	.concealed :is(.top, .board, .strip) {
		opacity: 0;
		pointer-events: none;
	}

	.scene {
		position: absolute;
		inset: 0;
		z-index: -1;
	}

	/* Darken the bottom half so the panels sit on the river, not on the palace. */
	.scene::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(0deg, rgb(3 5 7 / 0.85), rgb(3 5 7 / 0.35) 50%, transparent 62%);
		pointer-events: none;
	}

	/* System buttons ------------------------------------------------ */
	.top {
		display: flex;
		align-items: flex-start;
		justify-content: flex-end;
		gap: 1rem;
		padding: max(1.25rem, env(safe-area-inset-top)) var(--edge) 0;
	}

	.system {
		display: flex;
		gap: 0.5rem;
	}

	.round {
		display: grid;
		place-items: center;
		width: 2.75rem;
		height: 2.75rem;
		border: 1px solid rgb(233 226 211 / 0.25);
		border-radius: 50%;
		background: rgb(5 8 10 / 0.45);
		color: var(--bone);
		transition:
			background-color 150ms ease,
			transform 160ms var(--ease-out-strong);
	}

	.round:active {
		transform: scale(0.94);
	}

	@media (hover: hover) and (pointer: fine) {
		.round:hover {
			background: rgb(233 226 211 / 0.16);
		}
	}

	/* The board of panels ------------------------------------------------------ */
	.board {
		align-self: end;
		display: grid;
		gap: 0.75rem;
		width: min(100%, 86rem);
		margin-inline: auto;
		padding: 1rem calc(var(--edge) + 1.5rem) 1.25rem;
	}

	.grid {
		display: grid;
		grid-template-columns: 1.45fr 1.1fr 1fr 1fr;
		grid-template-rows: repeat(2, minmax(8.5rem, 17vh));
		grid-template-areas:
			'join host tv rules'
			'join host chars projects';
		gap: 0.75rem;
	}

	.panel {
		--tone: #222;
		--tone-deep: #0a0a0a;
		--ink: var(--bone);
		position: relative;
		display: flex;
		align-items: flex-end;
		overflow: hidden;
		padding: 0.9rem 1.1rem;
		border-radius: 0.35rem;
		background: linear-gradient(160deg, var(--tone), var(--tone-deep));
		color: var(--ink);
		text-align: start;
		text-decoration: none;
		transform: skewX(var(--slant));
		box-shadow: 0 14px 30px rgb(0 0 0 / 0.5);
		transition:
			transform 260ms var(--spring),
			filter 200ms ease,
			box-shadow 200ms ease;
	}

	.tone-red {
		--tone: #c41a22;
		--tone-deep: #5e070c;
	}

	.tone-ivory {
		--tone: #efe7d6;
		--tone-deep: #b9ac92;
		--ink: #15181b;
	}

	.tone-blue {
		--tone: #3a6aa6;
		--tone-deep: #172e50;
	}

	.tone-wood {
		--tone: #946036;
		--tone-deep: #3e2410;
	}

	.tone-slate {
		--tone: #5b6b75;
		--tone-deep: #232c33;
	}

	.tone-ink {
		--tone: #3f6e5a;
		--tone-deep: #17302a;
	}

	/* Card art, tinted into the panel's colour and faded toward the label. */
	.art {
		position: absolute;
		inset: -10% -10% -10% 25%;
		transform: skewX(calc(var(--slant) * -1));
		mask-image: linear-gradient(100deg, transparent 0%, #000 45%);
		/* White art keeps the panel colour; the figures print over it like ink. */
		mix-blend-mode: multiply;
		transition: transform 400ms var(--ease-out-strong);
	}

	.art img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}

	.label {
		position: relative;
		font-family: var(--font-display);
		font-size: clamp(1.5rem, 2.2vw, 2.25rem);
		font-weight: 900;
		letter-spacing: 0.02em;
		line-height: 0.9;
		text-transform: uppercase;
		text-shadow: 0 2px 12px rgb(0 0 0 / 0.35);
	}

	.tone-ivory .label {
		text-shadow: none;
	}

	.big .label {
		font-size: clamp(2.5rem, 4.6vw, 4.75rem);
	}

	/* A bright sweep crosses the panel the moment it is focused. */
	.shine {
		position: absolute;
		inset: 0;
		background: linear-gradient(
			110deg,
			transparent 30%,
			rgb(255 255 255 / 0.28) 48%,
			transparent 66%
		);
		transform: translateX(-120%);
		pointer-events: none;
	}

	.panel.focused .shine {
		transform: translateX(120%);
		transition: transform 650ms var(--ease-out-strong);
	}

	/* Focus: the chosen panel lifts and gets a white rim; the rest step back. */
	.grid:has(.focused) .panel:not(.focused) {
		filter: brightness(0.82) saturate(0.85);
	}

	.panel.focused {
		z-index: 1;
		transform: skewX(var(--slant)) translateY(-6px) scale(1.035);
		box-shadow:
			0 0 0 3px var(--bone),
			0 0 0 6px rgb(0 0 0 / 0.55),
			0 22px 44px rgb(0 0 0 / 0.6);
	}

	.tone-ivory.focused {
		box-shadow:
			0 0 0 3px var(--blood),
			0 0 0 6px rgb(0 0 0 / 0.55),
			0 22px 44px rgb(0 0 0 / 0.6);
	}

	.panel.focused .art {
		transform: skewX(calc(var(--slant) * -1)) scale(1.06);
	}

	.panel:focus-visible {
		outline: none;
	}

	.panel:active {
		transform: skewX(var(--slant)) scale(0.98);
		transition-duration: 120ms;
	}

	/* Rejoin sits above the board, like Continue in a game. */
	.continue {
		position: relative;
		display: grid;
		grid-template-columns: auto 1fr;
		grid-template-rows: auto auto;
		column-gap: 1rem;
		align-items: center;
		justify-self: start;
		min-height: 3.75rem;
		padding: 0.5rem 1.5rem 0.5rem 0.5rem;
		border-radius: 0.35rem;
		background: var(--bone);
		color: #15181b;
		text-align: start;
		transform: skewX(var(--slant));
		box-shadow: 0 0 0 3px var(--blood);
		transition: transform 160ms var(--ease-out-strong);
	}

	.continue:active {
		transform: skewX(var(--slant)) scale(0.97);
	}

	.continue img {
		grid-row: span 2;
		width: 2.75rem;
		height: 2.75rem;
		border-radius: 0.25rem;
		object-fit: cover;
	}

	.continue-label {
		font-family: var(--font-display);
		font-size: 1.5rem;
		font-weight: 900;
		line-height: 1;
		text-transform: uppercase;
	}

	.continue-note {
		font-size: 0.875rem;
	}

	/* Entrance: once, right after the start screen. The big panels lead. */
	.entered .panel {
		animation: deal 560ms var(--ease-out-strong) backwards;
		animation-delay: calc(var(--i) * 45ms + 60ms);
	}

	@keyframes deal {
		from {
			opacity: 0;
			transform: skewX(var(--slant)) translateY(40px);
		}
	}

	/* Description strip --------------------------------------------------------- */
	.strip {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 2rem;
		min-height: 3.5rem;
		padding: 0.6rem var(--edge) max(0.6rem, env(safe-area-inset-bottom));
		border-top: 1px solid rgb(233 226 211 / 0.14);
		background: rgb(3 5 7 / 0.82);
	}

	.description {
		margin: 0;
		max-width: 70ch;
		font-size: 1rem;
		color: rgb(233 226 211 / 0.88);
	}

	.hints {
		display: none;
		flex: none;
		align-items: center;
		gap: 1.25rem;
		color: rgb(233 226 211 / 0.72);
		font-size: 0.875rem;
	}

	@media (hover: hover) and (pointer: fine) {
		.hints {
			display: flex;
		}
	}

	.hints span {
		display: inline-flex;
		align-items: center;
		gap: 0.3rem;
	}

	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 1.6rem;
		height: 1.6rem;
		padding: 0 0.4rem;
		border: 1px solid rgb(233 226 211 / 0.35);
		border-radius: 0.3rem;
		color: var(--bone);
		font-family: var(--font-body);
		font-size: 0.75rem;
	}

	kbd.pad {
		padding: 0;
		border-radius: 50%;
	}

	.version {
		color: rgb(233 226 211 / 0.45);
	}

	/* Phones: a stacked board under the title and the palace, no description strip. */
	@media (max-width: 720px) {
		.menu {
			--slant: -5deg;
			overflow-y: auto;
			overflow-x: hidden;
		}

		.system {
			gap: 0.35rem;
		}

		.round {
			width: 2.5rem;
			height: 2.5rem;
		}

		.board {
			padding-inline: calc(var(--edge) + 0.75rem);
			padding-bottom: max(1.25rem, env(safe-area-inset-bottom));
		}

		.grid {
			grid-template-columns: 1fr 1fr;
			grid-template-rows: 8.5rem repeat(3, 5.75rem);
			grid-template-areas:
				'join join'
				'host tv'
				'host rules'
				'chars projects';
			gap: 0.6rem;
		}

		.label {
			font-size: 1.375rem;
			line-height: 1;
		}

		.strip {
			display: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.entered .panel {
			animation-name: fade;
		}

		.panel.focused .shine {
			transition: none;
		}
	}

	:global(html[data-motion='reduce']) .entered .panel {
		animation-name: fade;
	}

	@keyframes fade {
		from {
			opacity: 0;
		}
	}
</style>
