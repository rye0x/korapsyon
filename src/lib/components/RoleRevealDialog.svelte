<script lang="ts">
	import type { Role } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import RoleCard from './RoleCard.svelte';
	import Sparkles from '@lucide/svelte/icons/sparkles';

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
	<Dialog.Content class="max-w-md" showCloseButton={false}>
		<div class="flex flex-col items-center gap-6 py-4">
			<div class="flex flex-col items-center gap-2 text-center">
				<div
					class="flex h-12 w-12 items-center justify-center rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/12"
				>
					<Sparkles class="h-6 w-6 text-[color:var(--color-brand-gold-dark)]" />
				</div>
				<span class="brand-badge">Math · CXCVIII</span>
				<Dialog.Title class="brand-display text-3xl">Your Role Has Been Assigned</Dialog.Title>
				<Dialog.Description class="italic">
					Keep your role secret. Use your abilities wisely.
				</Dialog.Description>
			</div>

			{#if role}
				<RoleCard {role} class="w-full" />
			{/if}

			<div class="flex w-full flex-col gap-2">
				<Button onclick={handleClose} size="lg" class="brand-label w-full">
					I Understand My Role
				</Button>
				<p class="text-muted-foreground text-center text-xs italic">
					You can view your role again from the game menu.
				</p>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
