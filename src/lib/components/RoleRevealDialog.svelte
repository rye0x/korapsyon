<script lang="ts">
	import type { Role } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import { ROLE_ART } from '$lib/card-art';

	interface Props {
		open: boolean;
		role: Role | null;
		onClose: () => void;
	}

	let { open = $bindable(), role, onClose }: Props = $props();

	function handleClose() {
		open = false;
		onClose();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="w-auto max-w-none grid-cols-[auto] justify-items-center border-0 bg-transparent p-0 sm:max-w-none"
		showCloseButton={false}
	>
		<Dialog.Title class="sr-only">{role?.name ?? 'Your role'}</Dialog.Title>
		{#if role}
			<img
				src={ROLE_ART[role.type]}
				alt="{role.name}. {role.description}"
				width="900"
				height="1260"
				class="h-auto w-[min(100vw-2rem,(100dvh-8rem)*0.714)] max-w-none"
			/>
		{/if}
		<Button onclick={handleClose} size="lg" class="w-full">Hide my card</Button>
	</Dialog.Content>
</Dialog.Root>
