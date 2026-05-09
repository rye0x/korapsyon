<script lang="ts">
	import { PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import Star from '@lucide/svelte/icons/star';

	interface Props {
		open: boolean;
		onClose: () => void;
	}

	let { open = $bindable(), onClose }: Props = $props();

	function handleClose() {
		open = false;
		onClose();
	}
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) handleClose(); }}>
	<Dialog.Content class="max-w-md" showCloseButton={false}>
		<div class="flex flex-col items-center gap-6 py-4">
			<div class="flex flex-col items-center gap-2 text-center">
				<div class="flex h-14 w-14 items-center justify-center rounded-full bg-brand-gold/10">
					<Star class="h-7 w-7 text-brand-gold-dark" />
				</div>
				<Dialog.Title class="text-2xl">You Are Now the President</Dialog.Title>
				<Dialog.Description class="text-sm text-muted-foreground">
					You have been appointed as President by the moderator.
				</Dialog.Description>
			</div>

			<div class="w-full space-y-4 rounded-lg border border-brand-gold/30 bg-brand-gold/5 p-4">
				<p class="text-sm text-muted-foreground leading-relaxed">
					{PRESIDENT_INFO.description}
				</p>

				<div class="space-y-2">
					<h4 class="text-sm font-semibold">President Abilities</h4>
					<ul class="space-y-1.5">
						{#each PRESIDENT_INFO.abilities as ability}
							<li class="flex items-start gap-2 text-sm text-muted-foreground">
								<span class="mt-1.5 h-1.5 w-1.5 rounded-full bg-brand-gold shrink-0"></span>
								<span>{ability}</span>
							</li>
						{/each}
					</ul>
				</div>
			</div>

			<Button onclick={handleClose} size="lg" class="w-full">
				I Understand My Duties
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
