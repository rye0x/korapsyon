<script lang="ts">
	import type { ProjectCard, VoteChoice } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import Coins from '@lucide/svelte/icons/coins';
	import BadgeDollarSign from '@lucide/svelte/icons/badge-dollar-sign';
	import Users from '@lucide/svelte/icons/users';
	import ThumbsUp from '@lucide/svelte/icons/thumbs-up';
	import ThumbsDown from '@lucide/svelte/icons/thumbs-down';
	import Vote from '@lucide/svelte/icons/vote';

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
	<Dialog.Content class="max-w-md" showCloseButton={false}>
		<div class="flex flex-col gap-6 py-4">
			<div class="flex flex-col items-center gap-2 text-center">
				<div class="flex h-12 w-12 items-center justify-center rounded-full bg-purple-500/10">
					<Vote class="h-6 w-6 text-purple-500" />
				</div>
				<Dialog.Title class="text-2xl">Committee Vote</Dialog.Title>
				<Dialog.Description>
					You are on the project committee. Cast your secret vote.
				</Dialog.Description>
			</div>

			{#if project}
				<div class="rounded-lg border bg-muted/30 p-4 space-y-2">
					<div class="font-semibold text-lg">{project.name}</div>
					<div class="text-xs rounded-full inline-block px-2 py-0.5 font-medium
						{project.size === 'small' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-brand-gold/10 text-brand-gold-dark'}">
						{project.size === 'small' ? 'Small Project' : 'Large Project'}
					</div>
					<div class="grid grid-cols-3 gap-3 pt-2 text-sm">
						<div class="flex flex-col items-center gap-1 rounded-lg bg-background p-2">
							<Coins class="h-4 w-4 text-muted-foreground" />
							<span class="text-xs text-muted-foreground">Cost</span>
							<span class="font-bold">{project.cost}</span>
						</div>
						<div class="flex flex-col items-center gap-1 rounded-lg bg-background p-2">
							<BadgeDollarSign class="h-4 w-4 text-muted-foreground" />
							<span class="text-xs text-muted-foreground">Kickback</span>
							<span class="font-bold text-brand-crimson">{project.kickback}</span>
						</div>
						<div class="flex flex-col items-center gap-1 rounded-lg bg-background p-2">
							<Users class="h-4 w-4 text-muted-foreground" />
							<span class="text-xs text-muted-foreground">Committee</span>
							<span class="font-bold">{project.committeeSize}</span>
						</div>
					</div>
				</div>
			{/if}

			<div class="grid grid-cols-2 gap-3">
				<Button
					size="lg"
					class="flex-col gap-2 h-auto py-4 bg-emerald-600 hover:bg-emerald-700 text-white"
					onclick={() => handleVote('support')}
				>
					<ThumbsUp class="h-6 w-6" />
					<span class="font-semibold">Support</span>
				</Button>
				<Button
					size="lg"
					variant="destructive"
					class="flex-col gap-2 h-auto py-4"
					onclick={() => handleVote('oppose')}
				>
					<ThumbsDown class="h-6 w-6" />
					<span class="font-semibold">Oppose</span>
				</Button>
			</div>

			<p class="text-center text-xs text-muted-foreground">
				Your vote is secret. The moderator will tally all votes.
			</p>
		</div>
	</Dialog.Content>
</Dialog.Root>
