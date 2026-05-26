<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import { fade } from 'svelte/transition';

	import { SMALL_PROJECTS, LARGE_PROJECTS } from '$lib/stores/project-data';

	import sHealthKits from '$lib/assets/smallproject/S_Health_Barangay Health Kits.png';
	import sAgriCrop from '$lib/assets/smallproject/S_Agri_Crop Insurance.png';
	import sEducGadget from '$lib/assets/smallproject/S_Educ_Digital Gadget Procurement.png';
	import sInfraDrainage from '$lib/assets/smallproject/S_Infras_Drainage System.png';
	import sEducLibrary from '$lib/assets/smallproject/S_Educ_E-Library.png';
	import sAgriFert from '$lib/assets/smallproject/S_Agri_Fertilizer Subsidy.png';
	import sHealthEquip from '$lib/assets/smallproject/S_Health_Hospital Equipment Upgrade.png';
	import sEducSupplies from '$lib/assets/smallproject/S_Educ_School Supplies Distribution.png';
	import sInfraSidewalk from '$lib/assets/smallproject/S_Infras_Sidewalk Improvement.png';
	import sInfraLight from '$lib/assets/smallproject/S_Infras_Streetlight Installation.png';
	import sHealthVacc from '$lib/assets/smallproject/S_Health_Vaccination Drive.png';

	import bAgriModern from '$lib/assets/bigproject/B_Agri_Agricultural Modernization Program.png';
	import bAgriRoads from '$lib/assets/bigproject/B_Agri_Farm-To-Market Roads.png';
	import bHealthER from '$lib/assets/bigproject/B_Health_Emergency Response System.png';
	import bInfraFlood from '$lib/assets/bigproject/B_Infras_Flood Control System.png';
	import bInfraIrrigation from '$lib/assets/bigproject/B_Infras_National Irrigation System.png';
	import bHealthHospital from '$lib/assets/bigproject/B_Health_Public Hospital Expansion.png';
	import bInfraRailway from '$lib/assets/bigproject/B_Infras_Railway Feasibility Study.png';
	import bHealthMedical from '$lib/assets/bigproject/B_Health_Regional Medical Center.png';
	import bEducRenov from '$lib/assets/bigproject/B_Educ_School Renovation.png';
	import bEducDorm from '$lib/assets/bigproject/B_Educ_State University Dormitory.png';
	import bEducTraining from '$lib/assets/bigproject/B_Educ_Teacher Training Program.png';

	const PROJECT_IMAGES: Record<string, string> = {
		'Barangay Health Kits': sHealthKits,
		'Crop Insurance': sAgriCrop,
		'Digital Gadget Procurement': sEducGadget,
		'Drainage System': sInfraDrainage,
		'E-Library': sEducLibrary,
		'Fertilizer Subsidy': sAgriFert,
		'Hospital Equipment Upgrade': sHealthEquip,
		'School Supplies Distribution': sEducSupplies,
		'Sidewalk Improvement': sInfraSidewalk,
		'Streetlight Installation': sInfraLight,
		'Vaccination Drive': sHealthVacc,
		'Agricultural Modernization Program': bAgriModern,
		'Emergency Response System': bHealthER,
		'Farm-To-Market Roads': bAgriRoads,
		'Flood Control System': bInfraFlood,
		'National Irrigation System': bInfraIrrigation,
		'Public Hospital Expansion': bHealthHospital,
		'Railway Feasibility Study': bInfraRailway,
		'Regional Medical Center': bHealthMedical,
		'School Renovation': bEducRenov,
		'State University Dormitory': bEducDorm,
		'Teacher Training Program': bEducTraining
	};

	interface Props {
		open: boolean;
		onSelect: (projectId: string) => void;
	}

	let { open = $bindable(), onSelect }: Props = $props();

	let view = $state<'picker' | 'small' | 'large'>('picker');
	let slideIndex = $state(0);
	let touchStartX: number | null = null;

	const projects = $derived(
		view === 'small'
			? SMALL_PROJECTS.filter((p) => PROJECT_IMAGES[p.name])
			: view === 'large'
				? LARGE_PROJECTS.filter((p) => PROJECT_IMAGES[p.name])
				: []
	);
	const currentProject = $derived(projects[slideIndex] ?? null);
	const currentImage = $derived(currentProject ? PROJECT_IMAGES[currentProject.name] : null);

	$effect(() => {
		if (!open) {
			view = 'picker';
			slideIndex = 0;
		}
	});

	function openSize(size: 'small' | 'large') {
		view = size;
		slideIndex = 0;
	}

	function backToPicker(e?: MouseEvent) {
		e?.stopPropagation();
		view = 'picker';
		slideIndex = 0;
	}

	function prev() {
		if (projects.length === 0) return;
		slideIndex = (slideIndex - 1 + projects.length) % projects.length;
	}

	function next() {
		if (projects.length === 0) return;
		slideIndex = (slideIndex + 1) % projects.length;
	}

	function confirmSelect() {
		if (!currentProject) return;
		open = false;
		onSelect(currentProject.id);
	}

	function handleTouchStart(e: TouchEvent) {
		touchStartX = e.touches[0].clientX;
	}

	function handleTouchEnd(e: TouchEvent) {
		if (touchStartX === null) return;
		const dx = e.changedTouches[0].clientX - touchStartX;
		touchStartX = null;
		if (Math.abs(dx) < 40) return;
		if (dx > 0) prev();
		else next();
	}

	function handleKey(e: KeyboardEvent) {
		if (!open || view === 'picker') return;
		if (e.key === 'ArrowLeft') {
			e.preventDefault();
			prev();
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			next();
		}
	}
</script>

<svelte:window onkeydown={handleKey} />

<Dialog.Root bind:open>
	<Dialog.Content
		showCloseButton={false}
		class="project-select-dialog fixed inset-0 top-0 left-0 grid h-[100dvh] max-h-none w-screen max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-0 p-0 shadow-none"
	>
		{#if view === 'picker'}
			<div class="picker">
				<button
					type="button"
					class="fs-back picker-back"
					aria-label="Close project selection"
					onpointerdown={(e) => e.stopPropagation()}
					onclick={() => { open = false; }}
				>
					<ArrowLeftIcon class="size-5" />
				</button>
				<div class="picker-head">
					<Dialog.Title class="picker-title">Select a Project</Dialog.Title>
					<Dialog.Description class="picker-desc">
						As President, choose a project size.
					</Dialog.Description>
				</div>

				<div class="picker-actions">
					<button
						type="button"
						class="size-btn small"
						onclick={() => openSize('small')}
					>
						<span class="size-btn-label">Small Project</span>
						<span class="size-btn-sub">Lower cost · smaller committee</span>
					</button>

					<button
						type="button"
						class="size-btn large"
						onclick={() => openSize('large')}
					>
						<span class="size-btn-label">Large Project</span>
						<span class="size-btn-sub">Higher impact · larger committee</span>
					</button>
				</div>
			</div>
		{:else if currentProject}
			<div class="slide">
				<button
					type="button"
					class="fs-back"
					aria-label="Back to project size selection"
					onpointerdown={(e) => e.stopPropagation()}
					onclick={backToPicker}
				>
					<ArrowLeftIcon class="size-5" />
				</button>
				<span class="slide-counter">
					{slideIndex + 1} / {projects.length}
				</span>

				<Dialog.Title class="sr-only">
					{view === 'small' ? 'Small' : 'Large'} projects
				</Dialog.Title>
				<Dialog.Description class="sr-only">
					Slideshow of {view === 'small' ? 'small' : 'large'} projects.
				</Dialog.Description>

				<div
					class="card-frame"
					ontouchstart={handleTouchStart}
					ontouchend={handleTouchEnd}
				>
					{#if projects.length > 1}
						<button
							type="button"
							class="nav-arrow nav-prev"
							aria-label="Previous project"
							onclick={prev}
						>
							<ChevronLeftIcon class="size-5" />
						</button>
						<button
							type="button"
							class="nav-arrow nav-next"
							aria-label="Next project"
							onclick={next}
						>
							<ChevronRightIcon class="size-5" />
						</button>
					{/if}

					<div class="card-img-wrap">
						{#key currentProject.id}
							<img
								in:fade={{ duration: 220 }}
								src={currentImage}
								alt={currentProject.name}
								class="card-img"
							/>
						{/key}
					</div>
				</div>

				<div class="select-bar">
					<Button class="select-btn" onclick={confirmSelect}>Select This Project</Button>
				</div>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>

<style>
	:global(.project-select-dialog) {
		background: var(--color-brand-parchment, #f5f1e4) !important;
		color: var(--color-brand-navy);
	}

	.picker {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 2rem;
		padding: clamp(2rem, 6vw, 3rem) clamp(1.25rem, 4vw, 2rem);
		height: 100%;
	}

	.picker-back {
		background: rgba(0, 0, 0, 0.08);
		color: var(--color-brand-navy);
		box-shadow: none;
	}

	.picker-back:hover,
	.picker-back:focus-visible {
		background: rgba(0, 0, 0, 0.18);
	}

	.picker-head {
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 0.5rem;
		text-align: center;
	}

	.picker-title {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.35em;
		font-size: clamp(0.95rem, 1.6vw, 1.2rem);
		color: var(--color-brand-gold);
		margin: 0;
	}

	.picker-desc {
		font-size: 0.85rem;
		color: rgba(0, 0, 0, 0.65);
		margin: 0;
	}

	.picker-actions {
		display: flex;
		flex-direction: column;
		gap: 0.85rem;
	}

	.size-btn {
		all: unset;
		cursor: pointer;
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
		gap: 0.25rem;
		padding: 1.5rem 1rem;
		border-radius: 1rem;
		border: 1px solid rgba(0, 0, 0, 0.15);
		background: rgba(255, 255, 255, 0.65);
		transition:
			transform 200ms ease,
			border-color 200ms ease,
			box-shadow 200ms ease,
			background 200ms ease;
	}

	.size-btn:hover,
	.size-btn:focus-visible {
		transform: translateY(-1px);
		box-shadow: 0 10px 22px rgba(0, 0, 0, 0.12);
		background: rgba(255, 255, 255, 0.9);
	}

	.size-btn.small:hover,
	.size-btn.small:focus-visible {
		border-color: #5b8c3a;
	}

	.size-btn.large:hover,
	.size-btn.large:focus-visible {
		border-color: var(--color-brand-gold);
	}

	.size-btn-label {
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.3em;
		font-size: 0.95rem;
		color: var(--color-brand-navy);
	}

	.size-btn-sub {
		font-size: 0.75rem;
		color: rgba(0, 0, 0, 0.55);
	}

	.slide {
		position: relative;
		width: 100%;
		height: 100%;
		display: flex;
		flex-direction: column;
		overflow: hidden;
		background: var(--color-brand-parchment, #f5f1e4);
	}

	.slide-counter {
		position: absolute;
		top: clamp(0.85rem, 2.5vw, 1.1rem);
		right: clamp(0.85rem, 2vw, 1.25rem);
		z-index: 20;
		font-family: var(--font-label);
		text-transform: uppercase;
		letter-spacing: 0.25em;
		font-size: 0.75rem;
		color: var(--color-brand-parchment);
		padding: 0.25rem 0.6rem;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.55);
		backdrop-filter: blur(6px);
	}

	.fs-back {
		position: absolute;
		top: clamp(0.6rem, 2vw, 0.9rem);
		left: clamp(0.6rem, 2vw, 0.9rem);
		z-index: 20;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 2.75rem;
		height: 2.75rem;
		border: none;
		padding: 0;
		margin: 0;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.6);
		backdrop-filter: blur(6px);
		color: var(--color-brand-parchment);
		box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
		cursor: pointer;
		touch-action: manipulation;
		-webkit-tap-highlight-color: transparent;
		transition:
			transform 200ms ease,
			background 200ms ease;
	}

	.fs-back:hover,
	.fs-back:focus-visible {
		transform: translateY(-1px);
		background: rgba(0, 0, 0, 0.8);
	}

	.fs-back:active {
		transform: scale(0.95);
	}

	.card-frame {
		position: relative;
		flex: 1 1 auto;
		min-height: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		touch-action: pan-y;
	}

	.card-img-wrap {
		position: relative;
		width: 100%;
		height: 100%;
		display: flex;
		align-items: center;
		justify-content: center;
	}

	.card-img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: center;
		display: block;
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
		width: 2.4rem;
		height: 2.4rem;
		border-radius: 999px;
		background: rgba(0, 0, 0, 0.55);
		backdrop-filter: blur(6px);
		color: var(--color-brand-parchment);
		box-shadow: 0 6px 18px rgba(0, 0, 0, 0.35);
		cursor: pointer;
		transition:
			transform 200ms ease,
			box-shadow 200ms ease,
			background 200ms ease;
	}

	.nav-prev {
		left: clamp(0.5rem, 2vw, 0.85rem);
	}

	.nav-next {
		right: clamp(0.5rem, 2vw, 0.85rem);
	}

	.nav-arrow:hover,
	.nav-arrow:focus-visible {
		transform: translateY(-50%) scale(1.05);
		background: var(--color-brand-navy);
	}

	.select-bar {
		position: relative;
		z-index: 4;
		flex: 0 0 auto;
		padding: 0.75rem clamp(1rem, 3vw, 1.5rem) clamp(1rem, 3vw, 1.5rem);
		background: var(--color-brand-parchment, #f5f1e4);
		border-top: 1px solid rgba(0, 0, 0, 0.08);
	}

	:global(.select-btn) {
		width: 100%;
	}
</style>
