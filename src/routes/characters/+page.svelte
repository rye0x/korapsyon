<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import * as Tabs from '$lib/components/ui/tabs';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { ROLES, PRESIDENT_INFO } from '$lib/stores/game-data';
	import type { RoleType } from '$lib/types/game';
	import { attachScopedUiSounds } from '$lib/sounds';
	import bgImage from '$lib/assets/newbg.png';
	import goodPoliticianImg from '$lib/assets/character/GoodPolitician.png';
	import badPoliticianImg from '$lib/assets/character/BadPolitician.png';
	import lawyerImg from '$lib/assets/character/Lawyer.png';
	import ombudspersonImg from '$lib/assets/character/Ombudsperson.png';
	import coaImg from '$lib/assets/character/COA.png';
	import citizenImg from '$lib/assets/character/Citizen.png';
	import presidentImg from '$lib/assets/character/President.png';
	import logoImg from '$lib/assets/logo.png';

	type CharacterKey = RoleType | 'president';
	type CharacterTone = 'good' | 'corrupt' | 'neutral' | 'leader';

	interface CharacterEntry {
		key: CharacterKey;
		name: string;
		description: string;
		abilities: string[];
		tone: CharacterTone;
		toneLabel: string;
		image: string;
	}

	function toneFromAlignment(alignment: 'good' | 'corrupt' | 'neutral'): CharacterTone {
		return alignment;
	}

	const TONE_LABEL: Record<CharacterTone, string> = {
		good: 'Good',
		corrupt: 'Corrupt',
		neutral: 'Neutral',
		leader: 'Leader'
	};

	function toneColor(tone: CharacterTone): string {
		if (tone === 'corrupt') return 'var(--color-brand-crimson)';
		if (tone === 'good') return 'var(--color-brand-indigo)';
		if (tone === 'leader') return 'var(--color-brand-gold)';
		return 'var(--color-brand-gold-dark)';
	}

	const ROLE_IMAGES: Record<CharacterKey, string> = {
		'good-politician': goodPoliticianImg,
		'corrupt-politician': badPoliticianImg,
		lawyer: lawyerImg,
		ombudsperson: ombudspersonImg,
		coa: coaImg,
		citizen: citizenImg,
		president: presidentImg
	};

	const CHARACTERS: CharacterEntry[] = [
		...(['good-politician', 'corrupt-politician', 'lawyer', 'ombudsperson', 'coa', 'citizen'] as RoleType[]).map(
			(type): CharacterEntry => ({
				key: type,
				name: ROLES[type].name,
				description: ROLES[type].description,
				abilities: ROLES[type].abilities,
				tone: toneFromAlignment(ROLES[type].alignment),
				toneLabel: TONE_LABEL[toneFromAlignment(ROLES[type].alignment)],
				image: ROLE_IMAGES[type]
			})
		),
		{
			key: 'president',
			name: PRESIDENT_INFO.name,
			description: PRESIDENT_INFO.description,
			abilities: PRESIDENT_INFO.abilities,
			tone: 'leader',
			toneLabel: TONE_LABEL.leader,
			image: presidentImg
		}
	];

	const CHARACTER_BY_KEY = $derived(
		Object.fromEntries(CHARACTERS.map((c) => [c.key, c])) as Record<CharacterKey, CharacterEntry>
	);

	let containerEl: HTMLElement;
	let selected = $state<CharacterKey | null>(null);
	let infoOpen = $state(false);
	let activeTab = $state<'overview' | 'abilities'>('overview');
	let isLoading = $state(true);
	let charIndex = $state(0);
	const open = $derived(selected !== null);

	function prevChar() {
		charIndex = (charIndex - 1 + CHARACTERS.length) % CHARACTERS.length;
	}

	function nextChar() {
		charIndex = (charIndex + 1) % CHARACTERS.length;
	}

	function handleMainKey(e: KeyboardEvent) {
		if (open || infoOpen) return;
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			prevChar();
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			nextChar();
		}
	}
	const selectedCharacter = $derived(selected ? CHARACTER_BY_KEY[selected] : null);
	const selectedAccent = $derived(selectedCharacter ? toneColor(selectedCharacter.tone) : '');

	function handleOpenChange(value: boolean) {
		if (!value) {
			selected = null;
			infoOpen = false;
			activeTab = 'overview';
		}
	}

	function handleInfoOpenChange(value: boolean) {
		infoOpen = value;
		if (value) activeTab = 'overview';
	}

	function closeDialog() {
		selected = null;
		infoOpen = false;
	}

	function closeInfo() {
		infoOpen = false;
	}

	function openInfo() {
		activeTab = 'overview';
		infoOpen = true;
	}

	function preloadImage(src: string): Promise<void> {
		return new Promise((resolve) => {
			const img = new Image();
			img.onload = () => resolve();
			img.onerror = () => resolve();
			img.src = src;
		});
	}

	onMount(() => {
		const detach = attachScopedUiSounds(containerEl);

		const sources = [bgImage, logoImg, ...CHARACTERS.map((c) => c.image)];

		Promise.all(sources.map(preloadImage)).then(() => {
			isLoading = false;
		});

		return detach;
	});
</script>

<svelte:head>
	<title>Characters · Korapsyon</title>
	<meta name="description" content="Roles, abilities, and alignments in Korapsyon." />
</svelte:head>

<svelte:window onkeydown={handleMainKey} />

{#if isLoading}
	<div class="loading-screen" out:fade={{ duration: 450 }} aria-busy="true" aria-live="polite">
		<div class="loading-inner">
			<img src={logoImg} alt="Korapsyon" class="loading-logo" />
			<div class="loading-bar" aria-hidden="true">
				<span class="loading-bar-fill"></span>
			</div>
			<span class="loading-label">Loading characters…</span>
		</div>
	</div>
{/if}

<main bind:this={containerEl} style="background-image: url({bgImage});" aria-hidden={isLoading}>
	<div class="vignette"></div>

	<div class="page-actions">
		<Button href="/" variant="ghost" size="sm" class="brand-label about-btn">← Back</Button>
		<Button href="/play/" variant="secondary" size="sm" class="brand-label">Start a session</Button>
	</div>

	<section class="hero">
		<div class="rule rule-top" in:fly={{ y: 8, duration: 500, easing: cubicOut }}>
			<span class="rule-line"></span>
			<span class="rule-glyph">✦</span>
			<h1 class="hero-title">Characters</h1>
			<span class="rule-glyph">✦</span>
			<span class="rule-line"></span>
		</div>
	</section>

	<section class="grid-wrap">
		<p class="card-hint" in:fade={{ duration: 400, delay: 200 }}>Click a card to view details</p>
		<section class="grid">
			<button type="button" class="slide-arrow slide-prev" aria-label="Previous character" onclick={prevChar}>
				<ChevronLeftIcon class="size-5" />
			</button>
			<button type="button" class="slide-arrow slide-next" aria-label="Next character" onclick={nextChar}>
				<ChevronRightIcon class="size-5" />
			</button>

			<div class="slide-track" style="--idx: {charIndex};">
				{#each CHARACTERS as character, i (character.key)}
					{@const accent = toneColor(character.tone)}
					<button
						type="button"
						class="card"
						style="--accent: {accent};"
						onclick={() => (selected = character.key)}
						aria-label="Open {character.name}"
						aria-hidden={i !== charIndex ? 'true' : undefined}
						tabindex={i !== charIndex ? -1 : 0}
						in:fly={{ y: 24, duration: 500, delay: 120 + i * 60, easing: cubicOut }}
					>
						<div class="card-image">
							<img src={character.image} alt={character.name} loading="lazy" />
						</div>
						<div class="card-foot">
							<span class="card-name">{character.key === 'coa' ? 'COA' : character.name}</span>
						</div>
					</button>
				{/each}
			</div>
		</section>

		<div class="slide-dots" role="tablist" aria-label="Characters">
			{#each CHARACTERS as character, i (character.key)}
				<button
					type="button"
					class="slide-dot"
					class:active={i === charIndex}
					aria-label={character.name}
					aria-selected={i === charIndex}
					role="tab"
					onclick={() => (charIndex = i)}
				></button>
			{/each}
		</div>
	</section>
</main>

<Dialog.Root bind:open={() => open, handleOpenChange}>
	<Dialog.Content
		showCloseButton={false}
		class="role-dialog fixed inset-0 top-0 left-0 grid h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 p-0 shadow-none md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(44rem,90dvh)] md:w-[26rem] md:max-w-[92vw] md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-2xl md:border md:shadow-2xl"
	>
		{#if selectedCharacter}
			<div class="img-dialog" style="--accent: {selectedAccent};">
				<button type="button" class="fs-back" aria-label="Close" onclick={closeDialog}>
					<ArrowLeftIcon class="size-5" />
				</button>

				<div class="img-hero">
					<img src={selectedCharacter.image} alt={selectedCharacter.name} />
				</div>

				<div class="img-bottom">
					<div class="fs-hero-tag">
						<span class="fs-hero-tag-label">Alignment</span>
						<span class="fs-hero-tag-value">{selectedCharacter.toneLabel}</span>
					</div>
					<button type="button" class="info-cta" onclick={openInfo}>
						<span>View Details</span>
						<ChevronRightIcon class="size-4" />
					</button>
				</div>

				<Dialog.Title class="sr-only">{selectedCharacter.name}</Dialog.Title>
				<Dialog.Description class="sr-only">
					{selectedCharacter.description}
				</Dialog.Description>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<Dialog.Root bind:open={() => infoOpen, handleInfoOpenChange}>
	<Dialog.Content
		showCloseButton={false}
		class="role-info-dialog fixed inset-0 top-0 left-0 grid h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 p-0 shadow-none md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(44rem,90dvh)] md:w-[26rem] md:max-w-[92vw] md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-2xl md:border md:shadow-2xl"
	>
		{#if selectedCharacter}
			<div class="info-dialog" style="--accent: {selectedAccent};">
				<button type="button" class="fs-back fs-back-light" aria-label="Close details" onclick={closeInfo}>
					<ArrowLeftIcon class="size-5" />
				</button>

				<div class="info-content">
					<Dialog.Title class="sr-only">{selectedCharacter.name} details</Dialog.Title>
					<Dialog.Description class="sr-only">
						{selectedCharacter.description}
					</Dialog.Description>

					<header class="info-header">
						<span class="fs-role-label">Role</span>
						<h2 class="fs-role-name brand-display">
							{selectedCharacter.key === 'coa' ? 'COA' : selectedCharacter.name}
						</h2>
					</header>

					<Tabs.Root bind:value={activeTab} class="fs-tabs">
						<Tabs.List class="fs-tabs-list">
							<Tabs.Trigger value="overview" class="fs-tab">Overview</Tabs.Trigger>
							<Tabs.Trigger value="abilities" class="fs-tab">Abilities</Tabs.Trigger>
						</Tabs.List>

						<Tabs.Content value="overview" class="fs-tab-panel">
							<p class="fs-role-desc">{selectedCharacter.description}</p>
						</Tabs.Content>

						<Tabs.Content value="abilities" class="fs-tab-panel">
							<ul class="fs-abilities">
								{#each selectedCharacter.abilities as ability, j (j)}
									<li class="fs-ability">
										<span class="fs-ability-num">{j + 1}</span>
										<span class="fs-ability-text">{ability}</span>
									</li>
								{/each}
							</ul>
						</Tabs.Content>
					</Tabs.Root>
				</div>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<style>
	.loading-screen {
		position: fixed;
		inset: 0;
		z-index: 100;
		display: flex;
		align-items: center;
		justify-content: center;
		background: radial-gradient(ellipse at center, #11132a 0%, #06070f 70%);
	}

	.loading-inner {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 1.25rem;
		padding: 1.5rem;
	}

	.loading-logo {
		width: clamp(8rem, 18vw, 12rem);
		height: auto;
		filter: drop-shadow(0 8px 24px rgba(0, 0, 0, 0.55));
		animation: logo-pulse 1.8s ease-in-out infinite;
	}

	.loading-bar {
		position: relative;
		width: clamp(10rem, 24vw, 16rem);
		height: 2px;
		background: rgba(255, 215, 107, 0.18);
		overflow: hidden;
		border-radius: 999px;
	}

	.loading-bar-fill {
		position: absolute;
		top: 0;
		left: -40%;
		width: 40%;
		height: 100%;
		background: linear-gradient(
			90deg,
			transparent,
			var(--color-brand-gold, #f5c842),
			transparent
		);
		animation: loading-slide 1.4s ease-in-out infinite;
	}

	.loading-label {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.4em;
		font-size: 0.7rem;
		color: rgba(255, 250, 238, 0.7);
	}

	@keyframes logo-pulse {
		0%,
		100% {
			transform: scale(1);
			opacity: 0.92;
		}
		50% {
			transform: scale(1.04);
			opacity: 1;
		}
	}

	@keyframes loading-slide {
		0% {
			left: -40%;
		}
		100% {
			left: 100%;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.loading-logo,
		.loading-bar-fill {
			animation: none;
		}
	}

	main {
		position: relative;
		height: 100dvh;
		min-height: 100dvh;
		background-color: #0a0b16;
		background-size: cover;
		background-position: center;
		background-repeat: no-repeat;
		background-attachment: fixed;
		overflow: hidden;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		gap: 0;
		padding: 0 clamp(0.75rem, 3vw, 2.5rem) clamp(0.5rem, 1.5vw, 1.75rem);
	}

	.vignette {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background-color: rgba(10, 11, 22, 0.55);
		z-index: 0;
	}

	.page-actions {
		position: relative;
		z-index: 5;
		display: flex;
		gap: 0.6rem;
		justify-content: flex-end;
		width: 100%;
		padding: 0.75rem 0 0;
	}

	.hero {
		position: relative;
		z-index: 1;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		padding: 0.5rem 0 0.85rem;
	}

	.hero-title {
		font-family: var(--font-label);
		font-weight: 500;
		text-transform: uppercase;
		letter-spacing: 0.45em;
		font-size: clamp(0.95rem, 1.6vw, 1.35rem);
		line-height: 1;
		color: var(--color-brand-gold);
		margin: 0;
		padding: 0 0.4em 0 0.6em;
		text-shadow: 0 1px 6px rgba(0, 0, 0, 0.75);
		white-space: nowrap;
	}

	.rule {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		color: #f5c842;
	}

	.rule-top {
		width: min(40rem, 92%);
	}

	.rule-line {
		flex: 1;
		height: 1px;
		background-color: rgba(255, 215, 107, 0.55);
	}

	.rule-glyph {
		font-size: 0.7rem;
		opacity: 0.85;
	}

	.grid-wrap {
		position: relative;
		z-index: 1;
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
		flex: 1 1 auto;
		min-height: 0;
	}

	.card-hint {
		margin: 0;
		text-align: center;
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.6rem;
		color: rgba(255, 250, 238, 0.55);
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
	}

	.grid {
		position: relative;
		z-index: 1;
		width: 100%;
		max-width: 100%;
		margin: 0;
		overflow: hidden;
		flex: 1 1 auto;
		min-height: 0;
	}

	.slide-track {
		display: flex;
		flex-direction: row;
		flex-wrap: nowrap;
		width: 100%;
		max-width: 100%;
		min-width: 0;
		height: 100%;
		transition: transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1);
		transform: translateX(calc(-100% * var(--idx, 0)));
	}

	.slide-arrow {
		all: unset;
		position: absolute;
		top: 50%;
		transform: translateY(-50%);
		z-index: 4;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.6rem;
		height: 2.6rem;
		border-radius: 999px;
		background: rgba(10, 11, 22, 0.6);
		color: var(--color-brand-parchment);
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
		cursor: pointer;
		backdrop-filter: blur(4px);
		transition: transform 200ms ease, background 200ms ease;
	}

	.slide-arrow:hover,
	.slide-arrow:focus-visible {
		background: rgba(10, 11, 22, 0.85);
	}

	.slide-arrow:active {
		transform: translateY(-50%) scale(0.95);
	}

	.slide-prev {
		left: 0;
	}

	.slide-next {
		right: 0;
	}

	.slide-dots {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.3rem;
		padding: 0;
		flex-wrap: wrap;
	}

	.slide-dot {
		all: unset;
		cursor: pointer;
		width: 0.35rem;
		height: 0.35rem;
		border-radius: 999px;
		background: rgba(255, 250, 238, 0.35);
		transition: background 200ms ease, width 200ms ease;
	}

	.slide-dot:hover,
	.slide-dot:focus-visible {
		background: rgba(255, 250, 238, 0.7);
	}

	.slide-dot.active {
		background: var(--color-brand-gold);
		width: 0.85rem;
	}

	.card {
		all: unset;
		cursor: pointer;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		flex: 0 0 100%;
		min-width: 0;
		width: 100%;
		max-width: 100%;
		height: 100%;
		min-height: 0;
		overflow: hidden;
		transition: transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.card-image {
		position: relative;
		flex: 1 1 0;
		overflow: hidden;
		min-height: 0;
		min-width: 0;
		width: 100%;
		max-width: 100%;
	}

	.card-image img {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: center;
		filter: none;
		transition:
			filter 360ms ease,
			transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1);
		will-change: filter, transform;
	}

	@media (min-width: 768px) {
		.card-image img {
			object-fit: cover;
			object-position: top center;
			filter: grayscale(1) brightness(0.5) contrast(0.95);
		}
	}

	.card-foot {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		text-align: center;
		padding: 0.5rem 0.25rem 0.5rem;
		flex: 0 0 auto;
		min-height: 3rem;
		width: 100%;
		max-width: 100%;
		min-width: 0;
		box-sizing: border-box;
	}

	.card-name {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.8rem;
		color: var(--color-brand-gold);
		transition: color 320ms ease;
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
		line-height: 1.2;
		overflow-wrap: anywhere;
		max-width: 100%;
	}

	@media (min-width: 768px) {
		.card-name {
			color: rgba(255, 250, 238, 0.55);
		}
	}

	.card:hover .card-image img,
	.card:focus-visible .card-image img {
		filter: grayscale(0) brightness(1) contrast(1);
		transform: scale(1.02);
	}

	.card:hover .card-name,
	.card:focus-visible .card-name {
		color: var(--accent);
	}

	.card:active {
		transform: scale(0.99);
	}

	.card:focus-visible {
		outline: none;
	}

	:global(.role-dialog),
	:global(.role-info-dialog) {
		background: var(--color-brand-parchment, #f5f1e4) !important;
		color: var(--color-brand-navy);
	}

	.img-dialog {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		background: var(--accent);
	}

	.img-hero {
		position: absolute;
		inset: 0;
		z-index: 1;
	}

	.img-hero img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center 18%;
	}

	.img-bottom {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 3;
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 1rem;
		padding: clamp(2rem, 6vw, 3rem) clamp(1rem, 3vw, 1.75rem) clamp(1rem, 3vw, 1.75rem);
		background: linear-gradient(
			to top,
			rgba(0, 0, 0, 0.55) 0%,
			rgba(0, 0, 0, 0.25) 60%,
			transparent 100%
		);
	}

	.info-cta {
		all: unset;
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		padding: 0.6rem 1rem;
		border-radius: 999px;
		background: var(--color-brand-parchment);
		color: var(--color-brand-navy);
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.16em;
		font-size: 0.72rem;
		font-weight: 600;
		cursor: pointer;
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
		transition: transform 200ms ease, box-shadow 200ms ease;
	}

	.info-cta:hover,
	.info-cta:focus-visible {
		transform: translateY(-1px);
		box-shadow: 0 10px 24px rgba(0, 0, 0, 0.36);
	}

	.fs-back {
		all: unset;
		position: absolute;
		top: clamp(0.85rem, 2vw, 1.25rem);
		left: clamp(0.85rem, 2vw, 1.25rem);
		z-index: 4;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.6rem;
		height: 2.6rem;
		border-radius: 0.85rem;
		background: var(--color-brand-parchment);
		color: var(--color-brand-navy);
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
		cursor: pointer;
		transition: transform 200ms ease, box-shadow 200ms ease;
	}

	.fs-back:hover,
	.fs-back:focus-visible {
		transform: translateY(-1px);
		box-shadow: 0 10px 22px rgba(0, 0, 0, 0.32);
	}

	.fs-back-light {
		background: color-mix(in srgb, var(--color-brand-navy) 8%, transparent);
		box-shadow: none;
	}

	.fs-back-light:hover,
	.fs-back-light:focus-visible {
		background: color-mix(in srgb, var(--color-brand-navy) 12%, transparent);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
	}

	.fs-hero-tag {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		color: var(--color-brand-parchment);
		text-shadow: 0 2px 8px rgba(0, 0, 0, 0.4);
	}

	.fs-hero-tag-label {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.7rem;
		opacity: 0.85;
	}

	.fs-hero-tag-value {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.18em;
		font-size: 1.1rem;
		font-weight: 600;
	}

	.info-dialog {
		position: relative;
		width: 100%;
		height: 100%;
		background: var(--color-brand-parchment);
		overflow: hidden;
	}

	.info-content {
		height: 100%;
		overflow-y: auto;
		padding: clamp(3.5rem, 8vw, 4.5rem) clamp(1.25rem, 4vw, 2rem) clamp(1.5rem, 4vw, 2rem);
		scrollbar-width: none;
		-ms-overflow-style: none;
	}

	.info-content::-webkit-scrollbar {
		display: none;
	}

	.info-header {
		margin-bottom: clamp(0.75rem, 2vw, 1.25rem);
	}

	:global(.fs-tabs-list) {
		display: inline-flex;
		gap: 0.4rem;
		padding: 0.3rem;
		border-radius: 999px;
		background: color-mix(in srgb, var(--color-brand-navy) 8%, transparent);
		margin-bottom: clamp(1rem, 2.5vw, 1.5rem);
	}

	:global(.fs-tab) {
		all: unset;
		cursor: pointer;
		padding: 0.45rem 1.1rem;
		border-radius: 999px;
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.18em;
		font-size: 0.72rem;
		color: var(--color-brand-muted-ink);
		transition: background 200ms ease, color 200ms ease;
	}

	:global(.fs-tab:hover) {
		color: var(--color-brand-navy);
	}

	:global(.fs-tab[data-state='active']) {
		background: var(--color-brand-navy);
		color: var(--color-brand-parchment);
	}

	:global(.fs-tab-panel) {
		outline: none;
	}

	.fs-role-label {
		display: block;
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.65rem;
		color: var(--color-brand-muted-ink);
		margin-bottom: 0.2rem;
	}

	.fs-role-name {
		font-size: clamp(1.4rem, 3.5vw, 2rem);
		line-height: 1.05;
		letter-spacing: 0.01em;
		color: var(--color-brand-navy);
		margin: 0 0 0.65rem;
		text-transform: uppercase;
	}

	.fs-role-desc {
		max-width: 60ch;
		font-family: var(--font-body);
		font-size: 0.85rem;
		line-height: 1.55;
		color: var(--color-brand-navy);
		margin: 0;
	}

	.fs-abilities {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.55rem;
		max-width: 70ch;
	}

	.fs-ability {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.65rem;
		align-items: start;
		padding: 0.65rem 0.8rem;
		border-radius: 0.7rem;
		background: color-mix(in srgb, var(--color-brand-navy) 4%, transparent);
		border: 1px solid color-mix(in srgb, var(--color-brand-navy) 10%, transparent);
	}

	.fs-ability-num {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 1.55rem;
		height: 1.55rem;
		border-radius: 999px;
		background: var(--accent);
		color: var(--color-brand-parchment);
		font-family: var(--font-label);
		font-weight: 600;
		font-size: 0.72rem;
	}

	.fs-ability-text {
		font-family: var(--font-body);
		font-size: 0.8rem;
		line-height: 1.5;
		color: var(--color-brand-navy);
	}

	@media (min-width: 768px) {
		main {
			height: 100vh;
			overflow: hidden;
		}

		.grid-wrap {
			flex: 0 1 auto;
			height: 78vh;
			max-height: 78vh;
			min-height: 0;
		}

		.grid {
			display: grid;
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 0;
			overflow: visible;
			height: 100%;
		}

		.slide-track {
			display: contents;
			transform: none;
		}

		.card {
			flex: initial;
			min-width: 0;
			width: auto;
		}

		.card-image {
			height: auto;
		}

		.card-name {
			font-size: 0.8rem;
		}

		.info-content {
			padding: clamp(3.5rem, 5vw, 4rem) clamp(1.5rem, 3vw, 2rem) clamp(1.5rem, 3vw, 2rem);
		}

		.slide-arrow,
		.slide-dots {
			display: none;
		}
	}
</style>
