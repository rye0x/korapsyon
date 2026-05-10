<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import { ROLES, PRESIDENT_INFO } from '$lib/stores/game-data';
	import type { RoleType } from '$lib/types/game';
	import { attachScopedUiSounds } from '$lib/sounds';
	import bgImage from '$lib/assets/newbg.png';
	import goodPoliticianImg from '$lib/assets/GoodPolitician.png';
	import badPoliticianImg from '$lib/assets/BadPolitician.png';
	import lawyerImg from '$lib/assets/Lawyer.png';
	import ombudspersonImg from '$lib/assets/Ombudsperson.png';
	import coaImg from '$lib/assets/COA.png';
	import citizenImg from '$lib/assets/Citizen.png';
	import presidentImg from '$lib/assets/President.png';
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
	let isLoading = $state(true);
	const open = $derived(selected !== null);
	const selectedCharacter = $derived(selected ? CHARACTER_BY_KEY[selected] : null);
	const selectedAccent = $derived(selectedCharacter ? toneColor(selectedCharacter.tone) : '');

	function handleOpenChange(value: boolean) {
		if (!value) selected = null;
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

		const sources = [
			bgImage,
			logoImg,
			...CHARACTERS.map((c) => c.image)
		];

		const minDelay = new Promise<void>((resolve) => setTimeout(resolve, 600));
		Promise.all([Promise.all(sources.map(preloadImage)), minDelay]).then(() => {
			isLoading = false;
		});

		return detach;
	});
</script>

<svelte:head>
	<title>Characters · Korapsyon</title>
	<meta name="description" content="Roles, abilities, and alignments in Korapsyon." />
</svelte:head>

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

	<section class="grid">
		{#each CHARACTERS as character, i (character.key)}
			{@const accent = toneColor(character.tone)}
			<button
				type="button"
				class="card"
				style="--accent: {accent};"
				onclick={() => (selected = character.key)}
				aria-label="Open {character.name}"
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
	</section>
</main>

<Dialog.Root bind:open={() => open, handleOpenChange}>
	<Dialog.Content
		class="role-dialog max-w-[calc(100%-1.5rem)] sm:max-w-3xl lg:max-w-5xl border-[color:var(--accent,var(--color-brand-gold))]/40"
	>
		{#if selectedCharacter}
			<div class="dialog-grid" style="--accent: {selectedAccent};">
				<div class="dialog-image">
					<img src={selectedCharacter.image} alt={selectedCharacter.name} />
				</div>
				<div class="dialog-info">
					<Dialog.Header class="space-y-2">
						<span class="dialog-alignment">
							{selectedCharacter.toneLabel}
						</span>
						<Dialog.Title class="dialog-title brand-display">
							{selectedCharacter.name}
						</Dialog.Title>
					</Dialog.Header>
					<Dialog.Description class="dialog-description">
						{selectedCharacter.description}
					</Dialog.Description>
					<ul class="dialog-abilities">
						{#each selectedCharacter.abilities as ability, j (j)}
							<li>{ability}</li>
						{/each}
					</ul>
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
		min-height: 100vh;
		background-color: #0a0b16;
		background-size: cover;
		background-position: center;
		background-repeat: no-repeat;
		background-attachment: fixed;
		overflow-x: hidden;
		isolation: isolate;
		display: flex;
		flex-direction: column;
		gap: 0;
		padding: 0 clamp(1rem, 3vw, 2.5rem) clamp(1rem, 2.5vw, 1.75rem);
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

	.grid {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: 1fr;
		gap: 0.75rem;
		width: 100%;
		max-width: 100%;
		margin: 0;
		align-items: stretch;
	}

	.card {
		all: unset;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		min-height: 0;
		transition: transform 320ms cubic-bezier(0.2, 0.8, 0.2, 1);
	}

	.card-image {
		position: relative;
		flex: 1 1 auto;
		display: block;
		overflow: hidden;
		min-height: 0;
		height: 18rem;
	}

	.card-image img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: top center;
		filter: grayscale(1) brightness(0.5) contrast(0.95);
		transition:
			filter 360ms ease,
			transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1);
		will-change: filter, transform;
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
	}

	.card-name {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.7rem;
		color: rgba(255, 250, 238, 0.55);
		transition: color 320ms ease;
		text-shadow: 0 1px 4px rgba(0, 0, 0, 0.65);
		line-height: 1.2;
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

	:global(.role-dialog) {
		background: var(--color-brand-parchment, #f5f1e4) !important;
		color: var(--color-brand-navy);
		border-width: 1px;
		box-shadow:
			0 30px 80px -20px rgba(0, 0, 0, 0.45),
			0 0 0 1px color-mix(in srgb, var(--accent, var(--color-brand-gold)) 30%, transparent);
	}

	.dialog-grid {
		display: grid;
		grid-template-columns: 1fr;
		gap: 1.5rem;
		align-items: stretch;
	}

	.dialog-image {
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0.5rem;
		border-radius: 1rem;
		background: radial-gradient(
			ellipse at center,
			color-mix(in srgb, var(--accent) 18%, transparent),
			transparent 70%
		);
	}

	.dialog-image img {
		width: 100%;
		max-width: 20rem;
		height: auto;
		max-height: 60vh;
		object-fit: contain;
		filter: drop-shadow(0 12px 32px rgba(0, 0, 0, 0.25));
	}

	.dialog-info {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		min-width: 0;
	}

	.dialog-alignment {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.8rem;
		color: var(--accent);
	}

	:global(.role-dialog .dialog-title) {
		font-size: clamp(2rem, 4vw, 3rem);
		line-height: 1.05;
		color: var(--accent);
		text-shadow: none;
	}

	:global(.role-dialog .dialog-description) {
		font-family: var(--font-body);
		font-size: 1rem;
		line-height: 1.6;
		color: var(--color-brand-navy);
	}

	.dialog-abilities {
		list-style: disc;
		padding-left: 1.25rem;
		display: flex;
		flex-direction: column;
		gap: 0.4rem;
		font-family: var(--font-body);
		font-size: 0.95rem;
		line-height: 1.55;
		color: var(--color-brand-navy);
		margin: 0;
	}

	@media (min-width: 768px) {
		main {
			height: 100vh;
			overflow: hidden;
		}

		.grid {
			grid-template-columns: repeat(7, minmax(0, 1fr));
			gap: 0;
			flex: 0 1 auto;
			max-height: 78vh;
			height: 78vh;
			min-height: 0;
		}

		.card-image {
			height: auto;
		}

		.card-name {
			font-size: 0.8rem;
		}

		.dialog-grid {
			grid-template-columns: minmax(14rem, 22rem) 1fr;
			gap: 2rem;
		}

		.dialog-image img {
			max-width: 22rem;
			max-height: 70vh;
		}
	}
</style>
