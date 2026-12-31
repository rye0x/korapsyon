<script lang="ts">
	import type { ProjectCard, CommitteeVote } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { projectArt } from '$lib/card-art';

	interface Props {
		open: boolean;
		project: ProjectCard | null;
		result: 'success' | 'failure' | null;
		votes: CommitteeVote[];
		isAdmin: boolean;
		onClose: () => void;
	}

	let { open = $bindable(), project, result, votes, isAdmin, onClose }: Props = $props();

	const isPassed = $derived(result === 'success');
	const supportCount = $derived(votes.filter((v) => v.vote === 'support').length);
	const opposeCount = $derived(votes.filter((v) => v.vote === 'oppose').length);

	function handleClose() {
		open = false;
		onClose();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content showCloseButton={false}>
		{#if project}
			<div class="flex gap-4">
				<img
					src={projectArt(project.name)?.image}
					alt=""
					width="800"
					height="1372"
					class="h-auto w-28 shrink-0 self-start {isPassed ? '' : 'grayscale'}"
				/>
				<div>
					<Dialog.Title class="text-4xl {isPassed ? 'text-good' : 'text-corrupt'}">
						{isPassed ? 'Passed' : 'Failed'}
					</Dialog.Title>
					<Dialog.Description class="text-card-foreground mt-1 text-lg">
						{project.name}
					</Dialog.Description>
					<p class="mt-3">{supportCount} support, {opposeCount} oppose</p>
					<p>
						{isPassed
							? `Adds ${project.cost} to Public Spending if a Good Politician was on the committee.`
							: 'Nothing is added to Public Spending.'}
					</p>
				</div>
			</div>
		{/if}
		{#if isAdmin}
			<ul class="divide-border divide-y">
				{#each votes as v (v.participantId)}
					<li class="flex justify-between gap-3 py-1.5">
						<span>{v.participantName}</span>
						<span class={v.vote === 'support' ? 'text-good' : 'text-corrupt'}>
							{v.vote === 'support' ? 'Support' : 'Oppose'}
						</span>
					</li>
				{/each}
			</ul>
		{/if}
		<Button onclick={handleClose} size="lg">Continue</Button>
	</Dialog.Content>
</Dialog.Root>
