<script lang="ts">
	import type { ProjectCard, VoteChoice } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { projectArt } from '$lib/card-art';

	interface Props {
		open: boolean;
		project: ProjectCard | null;
		onVote: (vote: VoteChoice) => void;
	}

	let { open = $bindable(), project, onVote }: Props = $props();

	function handleVote(vote: VoteChoice) {
		open = false;
		onVote(vote);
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
					class="h-auto w-28 shrink-0 self-start"
				/>
				<div>
					<Dialog.Title>{project.name}</Dialog.Title>
					<Dialog.Description class="text-card-foreground mt-2 text-base">
						You are on the committee. Should this project go ahead?
					</Dialog.Description>
					<p class="mt-3">
						Cost {project.cost}<br />Kickback {project.kickback}<br />Committee of {project.committeeSize}
					</p>
				</div>
			</div>
		{/if}
		<div class="grid grid-cols-2 gap-3">
			<Button
				size="lg"
				class="bg-good text-card hover:bg-good/85 h-18 text-xl"
				onclick={() => handleVote('support')}
			>
				Support
			</Button>
			<Button size="lg" variant="destructive" class="h-18 text-xl" onclick={() => handleVote('oppose')}>
				Oppose
			</Button>
		</div>
		<p class="text-center">Your vote is secret from the table. One oppose vote stops the project.</p>
	</Dialog.Content>
</Dialog.Root>
