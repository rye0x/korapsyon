<script lang="ts">
	import { gameStore, PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import TrackerStrip from '$lib/components/TrackerStrip.svelte';
	import { Button } from '$lib/components/ui/button';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	interface Props {
		onResumeProjectSelection?: () => void;
		onOpenCoaInbox?: () => void;
	}

	let { onResumeProjectSelection, onOpenCoaInbox }: Props = $props();


	const PHASE_LABEL: Partial<Record<typeof gameStore.phase, string>> = {
		'role-reveal': 'Look at your card',
		day: 'Day',
		night: 'Night',
		voting: 'Voting',
		ended: 'Game over'
	};

	const localId = $derived(roomStore.localParticipant?.id ?? '');
	const localRole = $derived(gameStore.localRole);
	const isCorrupt = $derived(localRole?.type === 'corrupt-politician');
	const isCoa = $derived(localRole?.type === 'coa');
	const isGoodPolitician = $derived(localRole?.type === 'good-politician');
	const isLocalPresident = $derived(
		gameStore.presidentId != null && gameStore.presidentId === localId
	);

	const project = $derived(gameStore.project);
	const isOnCommittee = $derived(project.committeeIds.includes(localId));

	/** One line on what the table is waiting for. */
	const projectStatus = $derived.by(() => {
		const name = project.selectedProject?.name;
		switch (project.phase) {
			case 'president-selecting':
				return isLocalPresident
					? 'You are choosing a project.'
					: 'The President is choosing a project.';
			case 'committee-selection':
				return `The moderator is setting up the committee for ${name}.`;
			case 'committee-alerted':
				return isOnCommittee
					? `You are on the committee for ${name}. Voting starts soon.`
					: `The committee for ${name} is set. Voting starts soon.`;
			case 'voting':
				return `The committee is voting on ${name}.`;
			case 'resolved':
				return `${name} ${project.result === 'success' ? 'passed' : 'failed'}.`;
			default:
				return null;
		}
	});
</script>

{#snippet roleDetails(name: string, description: string, abilities: string[])}
	<details class="panel group">
		<summary class="flex min-h-13 cursor-pointer items-center justify-between gap-3 px-4 py-2">
			<span class="brand-display text-xl">{name}</span>
			<span class="text-sm underline underline-offset-4">
				<span class="group-open:hidden">Show details</span>
				<span class="hidden group-open:inline">Hide details</span>
			</span>
		</summary>
		<div class="border-border space-y-3 border-t px-4 py-4">
			<p>{description}</p>
			{#if abilities.length > 0}
				<ul class="list-disc space-y-1.5 ps-5">
					{#each abilities as ability (ability)}
						<li>{ability}</li>
					{/each}
				</ul>
			{/if}
		</div>
	</details>
{/snippet}

{#if localRole}
	<div class="space-y-4">
		<div>
			<h1 class="text-5xl font-extrabold tracking-tight">
				{PHASE_LABEL[gameStore.phase] ?? 'Game'}
			</h1>
			<p class="mt-1 text-lg" role="status">
				{projectStatus ?? 'Listen to the moderator for what happens next.'}
			</p>
			{#if project.phase === 'president-selecting' && isLocalPresident && onResumeProjectSelection}
				<Button size="lg" class="mt-3 w-full" onclick={onResumeProjectSelection}>
					Choose a project
				</Button>
			{/if}
		</div>

		<TrackerStrip
			trackers={gameStore.trackers}
			showPublic={isGoodPolitician}
			showCorrupt={isCorrupt}
		/>

		{#if isCoa}
			{@const reportCount = gameStore.coaInbox.length}
			<div class="panel flex items-center justify-between gap-3 p-4">
				<div>
					<h2 class="text-xl">Audit reports</h2>
					<p>{reportCount > 0 ? `${reportCount} received` : 'None yet'}</p>
				</div>
				<Button variant="outline" disabled={reportCount === 0} onclick={() => onOpenCoaInbox?.()}>
					Read
				</Button>
			</div>
		{/if}

		<!-- Text only and closed by default: neighbours can see this screen. -->
		{@render roleDetails(localRole.name, localRole.description, localRole.abilities)}
		{#if isLocalPresident}
			{@render roleDetails(
				`${PRESIDENT_INFO.name} (in office)`,
				PRESIDENT_INFO.description,
				PRESIDENT_INFO.abilities
			)}
		{/if}
	</div>
{:else}
	<div class="flex min-h-50 items-center justify-center" role="status" aria-label="Loading">
		<Loader2 class="size-8 animate-spin" />
	</div>
{/if}
