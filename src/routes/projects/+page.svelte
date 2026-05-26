<script lang="ts">
	import { onMount } from 'svelte';
	import { fly, fade } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { attachScopedUiSounds } from '$lib/sounds';
	import bgImage from '$lib/assets/newbg.png';
	import logoImg from '$lib/assets/logo.png';

	import healthMain from '$lib/assets/mainproject/Health.png';
	import agriMain from '$lib/assets/mainproject/Agriculture.png';
	import infraMain from '$lib/assets/mainproject/Infrastructure.png';
	import educMain from '$lib/assets/mainproject/Education.png';

	import bAgriRoads from '$lib/assets/bigproject/B_Agri_Farm-To-Market Roads.png';
	import bAgriModern from '$lib/assets/bigproject/B_Agri_Agricultural Modernization Program.png';
	import bEducTraining from '$lib/assets/bigproject/B_Educ_Teacher Training Program.png';
	import bEducRenov from '$lib/assets/bigproject/B_Educ_School Renovation.png';
	import bHealthER from '$lib/assets/bigproject/B_Health_Emergency Response System.png';
	import bInfraFlood from '$lib/assets/bigproject/B_Infras_Flood Control System.png';

	import sAgriFert from '$lib/assets/smallproject/S_Agri_Fertilizer Subsidy.png';
	import sHealthEquip from '$lib/assets/smallproject/S_Health_Hospital Equipment Upgrade.png';
	import sHealthVacc from '$lib/assets/smallproject/S_Health_Vaccination Drive.png';
	import sInfraSidewalk from '$lib/assets/smallproject/S_Infras_Sidewalk Improvement.png';
	import sInfraLight from '$lib/assets/smallproject/S_Infras_Streetlight Installation.png';

	type CategoryKey = 'agriculture' | 'education' | 'health' | 'infrastructure';
	type ProjectScale = 'big' | 'small';

	interface ProjectEntry {
		key: string;
		name: string;
		image: string;
		scale: ProjectScale;
	}

	interface CategoryEntry {
		key: CategoryKey;
		name: string;
		image: string;
		accent: string;
		projects: ProjectEntry[];
	}

	const CATEGORIES: CategoryEntry[] = [
		{
			key: 'agriculture',
			name: 'Agriculture',
			image: agriMain,
			accent: '#5b8c3a',
			projects: [
				{ key: 'b-agri-roads', name: 'Farm-To-Market Roads', image: bAgriRoads, scale: 'big' },
				{ key: 'b-agri-modern', name: 'Agricultural Modernization Program', image: bAgriModern, scale: 'big' },
				{ key: 's-agri-fert', name: 'Fertilizer Subsidy', image: sAgriFert, scale: 'small' }
			]
		},
		{
			key: 'education',
			name: 'Education',
			image: educMain,
			accent: 'var(--color-brand-indigo)',
			projects: [
				{ key: 'b-educ-training', name: 'Teacher Training Program', image: bEducTraining, scale: 'big' },
				{ key: 'b-educ-renov', name: 'School Renovation', image: bEducRenov, scale: 'big' }
			]
		},
		{
			key: 'health',
			name: 'Health',
			image: healthMain,
			accent: 'var(--color-brand-crimson)',
			projects: [
				{ key: 'b-health-er', name: 'Emergency Response System', image: bHealthER, scale: 'big' },
				{ key: 's-health-equip', name: 'Hospital Equipment Upgrade', image: sHealthEquip, scale: 'small' },
				{ key: 's-health-vacc', name: 'Vaccination Drive', image: sHealthVacc, scale: 'small' }
			]
		},
		{
			key: 'infrastructure',
			name: 'Infrastructure',
			image: infraMain,
			accent: 'var(--color-brand-gold)',
			projects: [
				{ key: 'b-infra-flood', name: 'Flood Control System', image: bInfraFlood, scale: 'big' },
				{ key: 's-infra-sidewalk', name: 'Sidewalk Improvement', image: sInfraSidewalk, scale: 'small' },
				{ key: 's-infra-light', name: 'Streetlight Installation', image: sInfraLight, scale: 'small' }
			]
		}
	];

	const CATEGORY_BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c])) as Record<
		CategoryKey,
		CategoryEntry
	>;

	let containerEl: HTMLElement;
	let selected = $state<CategoryKey | null>(null);
	let slideIndex = $state(0);
	let isLoading = $state(true);
	let categoryIndex = $state(0);

	function prevCategory() {
		categoryIndex = (categoryIndex - 1 + CATEGORIES.length) % CATEGORIES.length;
	}

	function nextCategory() {
		categoryIndex = (categoryIndex + 1) % CATEGORIES.length;
	}

	const open = $derived(selected !== null);
	const selectedCategory = $derived(selected ? CATEGORY_BY_KEY[selected] : null);
	const projectCount = $derived(selectedCategory ? selectedCategory.projects.length : 0);
	const currentProject = $derived(
		selectedCategory ? selectedCategory.projects[slideIndex] : null
	);

	function openCategory(key: CategoryKey) {
		selected = key;
		slideIndex = 0;
	}

	function closeDialog() {
		selected = null;
		slideIndex = 0;
	}

	function handleOpenChange(value: boolean) {
		if (!value) closeDialog();
	}

	function prevSlide() {
		if (projectCount === 0) return;
		slideIndex = (slideIndex - 1 + projectCount) % projectCount;
	}

	function nextSlide() {
		if (projectCount === 0) return;
		slideIndex = (slideIndex + 1) % projectCount;
	}

	function goTo(i: number) {
		slideIndex = i;
	}

	function handleSlideKey(e: KeyboardEvent) {
		if (open) {
			if (e.key === 'ArrowLeft') {
				e.preventDefault();
				prevSlide();
			} else if (e.key === 'ArrowRight') {
				e.preventDefault();
				nextSlide();
			}
			return;
		}
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			prevCategory();
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			nextCategory();
		}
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

		const sources = [bgImage, logoImg, ...CATEGORIES.map((c) => c.image)];

		Promise.all(sources.map(preloadImage)).then(() => {
			isLoading = false;
		});

		return detach;
	});
</script>

<svelte:head>
	<title>Projects · Korapsyon</title>
	<meta name="description" content="Projects and initiatives across Korapsyon categories." />
</svelte:head>

<svelte:window onkeydown={handleSlideKey} />

{#if isLoading}
	<div class="loading-screen" out:fade={{ duration: 450 }} aria-busy="true" aria-live="polite">
		<div class="loading-inner">
			<img src={logoImg} alt="Korapsyon" class="loading-logo" />
			<div class="loading-bar" aria-hidden="true">
				<span class="loading-bar-fill"></span>
			</div>
			<span class="loading-label">Loading projects…</span>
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
			<h1 class="hero-title">Projects</h1>
			<span class="rule-glyph">✦</span>
			<span class="rule-line"></span>
		</div>
	</section>

	<section class="grid-wrap">
		<p class="card-hint" in:fade={{ duration: 400, delay: 200 }}>Click a card to view details</p>
		<section class="grid">
			<button type="button" class="slide-arrow slide-prev" aria-label="Previous category" onclick={prevCategory}>
				<ChevronLeftIcon class="size-5" />
			</button>
			<button type="button" class="slide-arrow slide-next" aria-label="Next category" onclick={nextCategory}>
				<ChevronRightIcon class="size-5" />
			</button>

			<div class="slide-track" style="--idx: {categoryIndex};">
				{#each CATEGORIES as category, i (category.key)}
					<button
						type="button"
						class="card"
						style="--accent: {category.accent};"
						onclick={() => openCategory(category.key)}
						aria-label="Open {category.name} projects"
						aria-hidden={i !== categoryIndex ? 'true' : undefined}
						tabindex={i !== categoryIndex ? -1 : 0}
						in:fly={{ y: 24, duration: 500, delay: 120 + i * 80, easing: cubicOut }}
					>
						<div class="card-image">
							<img src={category.image} alt={category.name} loading="lazy" />
						</div>
						<div class="card-foot">
							<span class="card-name">{category.name}</span>
						</div>
					</button>
				{/each}
			</div>
		</section>

		<div class="slide-dots" role="tablist" aria-label="Categories">
			{#each CATEGORIES as category, i (category.key)}
				<button
					type="button"
					class="slide-dot"
					class:active={i === categoryIndex}
					aria-label={category.name}
					aria-selected={i === categoryIndex}
					role="tab"
					onclick={() => (categoryIndex = i)}
				></button>
			{/each}
		</div>
	</section>
</main>

<Dialog.Root bind:open={() => open, handleOpenChange}>
	<Dialog.Content
		showCloseButton={false}
		class="project-dialog fixed inset-0 top-0 left-0 grid h-[100dvh] w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 p-0 shadow-none md:inset-auto md:top-1/2 md:left-1/2 md:h-[min(44rem,90dvh)] md:w-[28rem] md:max-w-[92vw] md:translate-x-[-50%] md:translate-y-[-50%] md:rounded-2xl md:border md:shadow-2xl"
	>
		{#if selectedCategory && currentProject}
			<div class="slide-dialog" style="--accent: {selectedCategory.accent};">
				<button type="button" class="fs-back" aria-label="Close" onclick={closeDialog}>
					<ArrowLeftIcon class="size-5" />
				</button>

				<Dialog.Title class="sr-only">{selectedCategory.name} projects</Dialog.Title>
				<Dialog.Description class="sr-only">
					Slideshow of {selectedCategory.name} projects.
				</Dialog.Description>

				<div class="slide-hero">
					{#key currentProject.key}
						<img
							in:fade={{ duration: 240 }}
							src={currentProject.image}
							alt={currentProject.name}
						/>
					{/key}
				</div>

				{#if projectCount > 1}
					<button type="button" class="nav-arrow nav-prev" aria-label="Previous project" onclick={prevSlide}>
						<ChevronLeftIcon class="size-5" />
					</button>
					<button type="button" class="nav-arrow nav-next" aria-label="Next project" onclick={nextSlide}>
						<ChevronRightIcon class="size-5" />
					</button>
				{/if}

				<div class="slide-bottom">

					{#if projectCount > 1}
						<div class="dots" role="tablist" aria-label="Project slides">
							{#each selectedCategory.projects as p, i (p.key)}
								<button
									type="button"
									class="dot"
									class:active={i === slideIndex}
									aria-label="Go to {p.name}"
									aria-selected={i === slideIndex}
									role="tab"
									onclick={() => goTo(i)}
								></button>
							{/each}
						</div>
					{/if}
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
			filter: grayscale(1) brightness(0.55) contrast(0.95);
		}
	}

	.card-foot {
		display: flex;
		flex-direction: column;
		justify-content: center;
		align-items: center;
		text-align: center;
		padding: 0.5rem 0.25rem;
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

	:global(.project-dialog) {
		background: var(--color-brand-parchment, #f5f1e4) !important;
		color: var(--color-brand-navy);
	}

	.slide-dialog {
		position: relative;
		width: 100%;
		height: 100%;
		overflow: hidden;
		background: var(--accent);
	}

	.slide-hero {
		position: absolute;
		inset: 0;
		z-index: 1;
	}

	.slide-hero img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
	}

	.nav-arrow {
		all: unset;
		position: absolute;
		top: 50%;
		transform: translateY(-50%);
		z-index: 3;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.6rem;
		height: 2.6rem;
		border-radius: 999px;
		background: var(--color-brand-parchment);
		color: var(--color-brand-navy);
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
		cursor: pointer;
		transition: transform 200ms ease, box-shadow 200ms ease;
	}

	.nav-prev {
		left: clamp(0.6rem, 2vw, 1rem);
	}

	.nav-next {
		right: clamp(0.6rem, 2vw, 1rem);
	}

	.nav-arrow:hover,
	.nav-arrow:focus-visible {
		transform: translateY(-50%) scale(1.05);
		box-shadow: 0 10px 22px rgba(0, 0, 0, 0.36);
	}

	.slide-bottom {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 3;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding: clamp(2.5rem, 7vw, 3.5rem) clamp(1rem, 3vw, 1.75rem) clamp(1rem, 3vw, 1.75rem);
		background: linear-gradient(
			to top,
			rgba(0, 0, 0, 0.7) 0%,
			rgba(0, 0, 0, 0.35) 60%,
			transparent 100%
		);
	}

	.dots {
		display: flex;
		gap: 0.4rem;
		align-items: center;
	}

	.dot {
		all: unset;
		cursor: pointer;
		width: 0.55rem;
		height: 0.55rem;
		border-radius: 999px;
		background: rgba(255, 250, 238, 0.4);
		transition: background 200ms ease, transform 200ms ease, width 200ms ease;
	}

	.dot:hover,
	.dot:focus-visible {
		background: rgba(255, 250, 238, 0.7);
	}

	.dot.active {
		background: var(--color-brand-parchment);
		width: 1.4rem;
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
			grid-template-columns: repeat(4, minmax(0, 1fr));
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

		.slide-arrow,
		.slide-dots {
			display: none;
		}
	}
</style>
