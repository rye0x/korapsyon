<script lang="ts">
	import type { ProjectCard } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import Briefcase from '@lucide/svelte/icons/briefcase';
	import Users from '@lucide/svelte/icons/users';
	import Coins from '@lucide/svelte/icons/coins';
	import BadgeDollarSign from '@lucide/svelte/icons/badge-dollar-sign';

	interface Props {
		open: boolean;
		smallProject: ProjectCard | null;
		largeProject: ProjectCard | null;
		onSelect: (projectId: string) => void;
	}

	let { open = $bindable(), smallProject, largeProject, onSelect }: Props = $props();

	function handleSelect(projectId: string) {
		open = false;
		onSelect(projectId);
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-2xl" showCloseButton={false}>
		<div class="flex flex-col gap-6 py-4">
			<div class="flex flex-col items-center gap-2 text-center">
				<div class="flex h-12 w-12 items-center justify-center rounded-full bg-brand-gold/10">
					<Briefcase class="h-6 w-6 text-brand-gold-dark" />
				</div>
				<Dialog.Title class="text-2xl">Select a Project</Dialog.Title>
				<Dialog.Description>
					As President, choose one of the two projects below. Consider the cost, committee size, and risk.
				</Dialog.Description>
			</div>

			<div class="grid gap-4 sm:grid-cols-2">
				{#if smallProject}
					<Card.Root class="cursor-pointer transition-all hover:border-emerald-500/50 hover:shadow-md">
						<Card.Header class="pb-3">
							<div class="flex items-center gap-2">
								<span class="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-500">
									Small
								</span>
							</div>
							<Card.Title class="text-lg">{smallProject.name}</Card.Title>
						</Card.Header>
						<Card.Content class="space-y-3">
							<div class="flex items-center justify-between text-sm">
								<span class="flex items-center gap-1.5 text-muted-foreground">
									<Coins class="h-4 w-4" />
									Cost / Value
								</span>
								<span class="font-semibold">{smallProject.cost}</span>
							</div>
							<div class="flex items-center justify-between text-sm">
								<span class="flex items-center gap-1.5 text-muted-foreground">
									<BadgeDollarSign class="h-4 w-4" />
									Kickback
								</span>
								<span class="font-semibold text-brand-crimson">{smallProject.kickback}</span>
							</div>
							<div class="flex items-center justify-between text-sm">
								<span class="flex items-center gap-1.5 text-muted-foreground">
									<Users class="h-4 w-4" />
									Committee Size
								</span>
								<span class="font-semibold">{smallProject.committeeSize}</span>
							</div>
							<Button
								class="w-full mt-2"
								variant="outline"
								onclick={() => handleSelect(smallProject.id)}
							>
								Select Small Project
							</Button>
						</Card.Content>
					</Card.Root>
				{/if}

				{#if largeProject}
					<Card.Root class="cursor-pointer transition-all hover:border-brand-gold/50 hover:shadow-md">
						<Card.Header class="pb-3">
							<div class="flex items-center gap-2">
								<span class="rounded-full bg-brand-gold/10 px-2.5 py-0.5 text-xs font-medium text-brand-gold-dark">
									Large
								</span>
							</div>
							<Card.Title class="text-lg">{largeProject.name}</Card.Title>
						</Card.Header>
						<Card.Content class="space-y-3">
							<div class="flex items-center justify-between text-sm">
								<span class="flex items-center gap-1.5 text-muted-foreground">
									<Coins class="h-4 w-4" />
									Cost / Value
								</span>
								<span class="font-semibold">{largeProject.cost}</span>
							</div>
							<div class="flex items-center justify-between text-sm">
								<span class="flex items-center gap-1.5 text-muted-foreground">
									<BadgeDollarSign class="h-4 w-4" />
									Kickback
								</span>
								<span class="font-semibold text-brand-crimson">{largeProject.kickback}</span>
							</div>
							<div class="flex items-center justify-between text-sm">
								<span class="flex items-center gap-1.5 text-muted-foreground">
									<Users class="h-4 w-4" />
									Committee Size
								</span>
								<span class="font-semibold">{largeProject.committeeSize}</span>
							</div>
							<Button
								class="w-full mt-2"
								onclick={() => handleSelect(largeProject.id)}
							>
								Select Large Project
							</Button>
						</Card.Content>
					</Card.Root>
				{/if}
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
