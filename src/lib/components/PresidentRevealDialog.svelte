<script lang="ts">
	import { PRESIDENT_INFO } from '$lib/stores/game.svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { PRESIDENT_ART } from '$lib/card-art';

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
	<Dialog.Content showCloseButton={false} class="sm:max-w-2xl">
		<div class="grid gap-5 sm:grid-cols-[minmax(0,15rem)_1fr]">
			<img
				src={PRESIDENT_ART}
				alt=""
				width="900"
				height="1260"
				class="mx-auto h-auto w-full max-w-52 sm:max-w-none"
			/>
			<div>
				<Dialog.Title class="text-3xl">You are the President</Dialog.Title>
				<Dialog.Description class="text-card-foreground mt-2 text-base">
					{PRESIDENT_INFO.description}
				</Dialog.Description>
				<ul class="mt-4 list-disc space-y-1.5 ps-5">
					{#each PRESIDENT_INFO.abilities as ability (ability)}
						<li>{ability}</li>
					{/each}
				</ul>
			</div>
		</div>
		<Button onclick={handleClose} size="lg">Take office</Button>
	</Dialog.Content>
</Dialog.Root>
