<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import Moon from '@lucide/svelte/icons/moon';

	interface Props {
		open: boolean;
		maxSteal: number;
		onSubmit: (approveSteal: boolean) => void;
		onClose: () => void;
	}

	let { open = $bindable(), maxSteal, onSubmit, onClose }: Props = $props();

	let approveSteal = $state<boolean | null>(null);

	function handleSubmit() {
		onSubmit(approveSteal === true);
	}

	$effect(() => {
		if (!open) {
			approveSteal = null;
		}
	});
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) onClose(); }}>
	<Dialog.Portal>
		<Dialog.Overlay />
		<Dialog.Content class="max-w-md">
			<Dialog.Header>
				<Dialog.Title class="flex items-center gap-2">
					<Moon class="h-5 w-5 text-brand-indigo" />
					Night Phase — Nakaw
				</Dialog.Title>
				<Dialog.Description>
					Decide whether to steal from the Kaban ng Bayan this year. Tell the moderator your choice verbally for Tokhang and Suhol.
				</Dialog.Description>
			</Dialog.Header>

			<div class="py-2">
				<div class="rounded-lg border p-3 space-y-2">
					<p class="text-sm font-medium">Nakaw — Steal from Kaban ng Bayan</p>
					<p class="text-xs text-muted-foreground">
						All free Corrupt Politicians must unanimously agree. If everyone approves, your group
						steals <strong>{maxSteal}</strong> (one per free Corrupt). A single "No" cancels the heist this year.
					</p>
					<div class="flex gap-2">
						<Button
							variant={approveSteal === true ? 'default' : 'outline'}
							size="sm"
							class={approveSteal === true ? 'bg-emerald-600 hover:bg-emerald-700 text-white flex-1' : 'flex-1'}
							onclick={() => { approveSteal = true; }}
						>
							Yes — Nakaw
						</Button>
						<Button
							variant={approveSteal === false ? 'default' : 'outline'}
							size="sm"
							class={approveSteal === false ? 'bg-brand-crimson hover:bg-brand-crimson text-white flex-1' : 'flex-1'}
							onclick={() => { approveSteal = false; }}
						>
							No — Skip
						</Button>
					</div>
				</div>
			</div>

			<Dialog.Footer>
				<Button variant="outline" onclick={onClose}>Skip</Button>
				<Button disabled={approveSteal === null} onclick={handleSubmit}>
					Submit
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
