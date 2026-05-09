<script lang="ts">
	import type { ProjectCard, CommitteeVote } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import CheckCircle2 from '@lucide/svelte/icons/check-circle-2';
	import XCircle from '@lucide/svelte/icons/x-circle';
	import Coins from '@lucide/svelte/icons/coins';

	interface Props {
		open: boolean;
		project: ProjectCard | null;
		result: 'success' | 'failure' | null;
		votes: CommitteeVote[];
		isAdmin: boolean;
		onClose: () => void;
	}

	let { open = $bindable(), project, result, votes, isAdmin, onClose }: Props = $props();

	const supportCount = $derived(votes.filter((v) => v.vote === 'support').length);
	const opposeCount = $derived(votes.filter((v) => v.vote === 'oppose').length);

	function handleClose() {
		open = false;
		onClose();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-w-md" showCloseButton={false}>
		<div class="flex flex-col items-center gap-6 py-4">
			{#if result === 'success'}
				<div class="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10">
					<CheckCircle2 class="h-8 w-8 text-emerald-500" />
				</div>
				<div class="text-center">
					<Dialog.Title class="text-2xl text-emerald-500">Project Succeeded!</Dialog.Title>
					<Dialog.Description>
						{supportCount} Support · {opposeCount} Oppose
					</Dialog.Description>
				</div>
			{:else}
				<div class="flex h-16 w-16 items-center justify-center rounded-full bg-brand-crimson/10">
					<XCircle class="h-8 w-8 text-brand-crimson" />
				</div>
				<div class="text-center">
					<Dialog.Title class="text-2xl text-brand-crimson">Project Failed</Dialog.Title>
					<Dialog.Description>
						{supportCount} Support · {opposeCount} Oppose
					</Dialog.Description>
				</div>
			{/if}

			{#if project}
				<div class="w-full rounded-lg border bg-muted/30 p-4 space-y-3">
					<div class="font-semibold">{project.name}</div>
					<div class="flex items-center gap-1.5 text-sm text-muted-foreground">
						<Coins class="h-4 w-4" />
						{#if result === 'success'}
							<span>+{project.cost} to Approved Public Spending</span>
						{:else}
							<span>No changes to spending</span>
						{/if}
					</div>

					<div class="pt-2 border-t">
						<div class="flex justify-between text-sm mb-2">
							<span class="text-muted-foreground">Vote Tally</span>
							<span class="font-medium">
								<span class="text-emerald-500">{supportCount} Support</span>
								{' / '}
								<span class="text-brand-crimson">{opposeCount} Oppose</span>
							</span>
						</div>

						{#if isAdmin}
							<div class="space-y-1">
								{#each votes as v}
									<div class="flex items-center justify-between text-xs rounded-md bg-background px-2 py-1.5">
										<span>{v.participantName}</span>
										<span class="font-medium {v.vote === 'support' ? 'text-emerald-500' : 'text-brand-crimson'}">
											{v.vote === 'support' ? 'Support' : 'Oppose'}
										</span>
									</div>
								{/each}
							</div>
						{/if}
					</div>
				</div>
			{/if}

			<Button onclick={handleClose} size="lg" class="w-full">
				Continue
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
