<script lang="ts">
	import { onMount } from 'svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { CATEGORY_ART, projectArt, type ProjectCategory } from '$lib/card-art';
	import { SMALL_PROJECTS, LARGE_PROJECTS } from '$lib/stores/project-data';
	import type { ProjectCard } from '$lib/types/game';
	import { attachScopedUiSounds } from '$lib/sounds';
	import { tilt } from '$lib/actions/tilt';

	interface IllustratedProject extends ProjectCard {
		category: ProjectCategory;
		image: string;
	}

	const CATEGORY_NAMES: Record<ProjectCategory, string> = {
		agriculture: 'Agriculture',
		education: 'Education',
		health: 'Health',
		infrastructure: 'Infrastructure'
	};

	const PROJECTS: IllustratedProject[] = [...SMALL_PROJECTS, ...LARGE_PROJECTS].flatMap(
		(project) => {
			const art = projectArt(project.name);
			return art ? [{ ...project, ...art }] : [];
		}
	);

	const SECTORS = (Object.keys(CATEGORY_ART) as ProjectCategory[]).map((key) => ({
		key,
		name: CATEGORY_NAMES[key],
		projects: PROJECTS.filter((p) => p.category === key)
	}));

	let containerEl: HTMLElement;
	let selected = $state<IllustratedProject>(PROJECTS[0]);
	let isOpen = $state(false);

	function openProject(project: IllustratedProject) {
		selected = project;
		isOpen = true;
	}

	onMount(() => attachScopedUiSounds(containerEl));
</script>

<svelte:head>
	<title>Projects | Korapsyon</title>
	<meta name="description" content="The public projects a President can propose in Korapsyon." />
</svelte:head>

<main bind:this={containerEl} class="page">
	<PageHeader
		title="Projects"
		intro="The President picks a project and a committee votes on it in secret. One oppose vote is enough to stop it."
	/>

	{#each SECTORS as sector (sector.key)}
		<section class="mb-12">
			<div class="mb-4 flex items-center gap-3">
				<img
					src={CATEGORY_ART[sector.key]}
					alt=""
					width="800"
					height="1371"
					loading="lazy"
					class="h-auto w-12"
				/>
				<h2 class="text-3xl">{sector.name}</h2>
			</div>
			<ul class="card-grid" style:--card-min="10.5rem">
				{#each sector.projects as project (project.id)}
					<li>
						<button type="button" class="art-card" onclick={() => openProject(project)}>
							<span class="card-face" use:tilt
								><img src={project.image} alt="" width="800" height="1372" loading="lazy" /></span
							>
							<span class="name">{project.name}</span>
							<span class="note">{project.size === 'small' ? 'Small' : 'Big'} project</span>
						</button>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</main>

<Dialog.Root bind:open={isOpen}>
	<Dialog.Content class="sm:max-w-2xl">
		<div class="grid gap-5 sm:grid-cols-[minmax(0,16rem)_1fr] sm:gap-7">
			<span class="card-face mx-auto w-full max-w-52 sm:max-w-none" use:tilt>
				<img
					src={selected.image}
					alt="{selected.name} card"
					width="800"
					height="1372"
					class="h-auto w-full"
				/>
			</span>
			<div>
				<Dialog.Title class="pe-8 text-3xl">{selected.name}</Dialog.Title>
				<Dialog.Description class="mt-1 text-base">
					{selected.size === 'small' ? 'Small' : 'Big'} project,
					{CATEGORY_NAMES[selected.category].toLowerCase()}
				</Dialog.Description>
				<dl class="mt-5 grid gap-4">
					<div>
						<dt class="brand-label">Cost: {selected.cost} million</dt>
						<dd>
							Added to Public Spending if the project passes with a good politician on the
							committee.
						</dd>
					</div>
					<div>
						<dt class="brand-label">Committee: {selected.committeeSize}</dt>
						<dd>Players who vote in secret on the project.</dd>
					</div>
					<div>
						<dt class="brand-label">Kickback: {selected.kickback} million</dt>
						<dd>
							Goes to the Corruption Fund if the project passes with a corrupt politician on the
							committee.
						</dd>
					</div>
				</dl>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
