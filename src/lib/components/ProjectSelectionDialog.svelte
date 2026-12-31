<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { projectArt } from '$lib/card-art';
	import type { ProjectCard, ProjectSize } from '$lib/types/game';

	import { SMALL_PROJECTS, LARGE_PROJECTS } from '$lib/stores/project-data';

	interface Props {
		open: boolean;
		onSelect: (projectId: string) => void;
	}

	let { open = $bindable(), onSelect }: Props = $props();

	const SIZES = [
		{ value: 'small', label: 'Small' },
		{ value: 'large', label: 'Big' }
	] as const;

	let size = $state<ProjectSize>('small');
	let selected = $state<ProjectCard | null>(null);

	const projects = $derived(
		(size === 'small' ? SMALL_PROJECTS : LARGE_PROJECTS).filter((p) => projectArt(p.name))
	);

	$effect(() => {
		if (!open) selected = null;
	});

	function chooseSize(next: ProjectSize) {
		size = next;
		selected = null;
	}

	function confirmSelect() {
		if (!selected) return;
		open = false;
		onSelect(selected.id);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="top-0 left-0 h-dvh max-h-none max-w-none translate-x-0 translate-y-0 grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden rounded-none border-0 p-0 sm:max-w-none sm:p-0"
	>
		<header class="mx-auto w-full max-w-6xl px-4 pt-4 pb-3 sm:px-6">
			<Dialog.Title class="pe-10 text-4xl font-black uppercase">Choose a project</Dialog.Title>
			<Dialog.Description class="mt-1 text-base text-card-foreground">
				Cost adds to Public Spending. Kickback feeds the Corruption Fund.
			</Dialog.Description>
			<div class="mt-3 grid max-w-md grid-cols-2 gap-2">
				{#each SIZES as option (option.value)}
					<Button
						variant={size === option.value ? 'secondary' : 'outline'}
						aria-pressed={size === option.value}
						onclick={() => chooseSize(option.value)}
					>
						{option.label} projects
					</Button>
				{/each}
			</div>
		</header>

		<div class="overflow-y-auto overscroll-contain">
			<ul class="card-grid mx-auto max-w-6xl p-4 sm:px-6" style:--card-min="11rem">
				{#each projects as project (project.id)}
					{@const isSelected = selected?.id === project.id}
					<li>
						<button
							type="button"
							class="art-card pick"
							aria-pressed={isSelected}
							aria-label="{project.name}. Cost {project.cost}, kickback {project.kickback}, committee of {project.committeeSize}."
							onclick={() => (selected = project)}
						>
							<img
								src={projectArt(project.name)?.image}
								alt=""
								width="900"
								height="1260"
								loading="lazy"
							/>
						</button>
					</li>
				{/each}
			</ul>
		</div>

		<footer
			class="border-t-2 border-outline px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
		>
			<Button
				size="lg"
				class="mx-auto flex w-full max-w-md"
				disabled={!selected}
				onclick={confirmSelect}
			>
				<span class="truncate">{selected ? `Propose ${selected.name}` : 'Pick a card first'}</span>
			</Button>
		</footer>
	</Dialog.Content>
</Dialog.Root>

<style>
	/* The card says it all, so choosing one only lifts it and gives it a rim. */
	.pick {
		border-radius: 5%;
		transition:
			transform 200ms var(--ease-out-strong),
			box-shadow 150ms ease;
	}

	.pick[aria-pressed='true'] {
		box-shadow:
			0 0 0 4px var(--bone),
			0 18px 36px rgb(0 0 0 / 0.55);
		transform: scale(1.03);
	}
</style>
