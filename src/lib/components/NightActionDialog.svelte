<script lang="ts">
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import type { PlayerRole, PlayerGameState } from '$lib/types/game';
	import { BALANCE } from '$lib/types/game';
	import Moon from '@lucide/svelte/icons/moon';

	interface NightActionRequest {
		maxSteal: number;
		canSilenceCoa: boolean;
		canHitman: boolean;
		silenceCost: number;
		hitmanCost: number;
	}

	interface Props {
		open: boolean;
		request: NightActionRequest | null;
		playerRoles: PlayerRole[];
		playerStates: Record<string, PlayerGameState>;
		localId: string;
		corruptionFund: number;
		onSubmit: (approveSteal: boolean, hitmanTarget?: string, silenceCoa?: boolean) => void;
		onClose: () => void;
	}

	let {
		open = $bindable(),
		request,
		playerRoles,
		playerStates,
		localId,
		corruptionFund,
		onSubmit,
		onClose
	}: Props = $props();

	let approveSteal = $state<boolean | null>(null);
	let silenceCoa = $state(false);
	let hitmanTarget = $state('');

	const maxSteal = $derived(request?.maxSteal ?? 0);

	// Targets for Tokhang (exclude self, exclude already eliminated)
	const hitmanTargets = $derived(
		playerRoles.filter((pr) => {
			if (pr.participantId === localId) return false;
			const ps = playerStates[pr.participantId];
			return !ps || ps.status !== 'eliminated';
		})
	);

	function handleSubmit() {
		// Default to "No" on Nakaw if the Corrupt didn't pick — conservative.
		onSubmit(approveSteal === true, hitmanTarget || undefined, silenceCoa || undefined);
	}

	$effect(() => {
		if (!open) {
			approveSteal = null;
			silenceCoa = false;
			hitmanTarget = '';
		}
	});
</script>

<Dialog.Root bind:open onOpenChange={(v) => { if (!v) onClose(); }}>
	<Dialog.Portal>
		<Dialog.Overlay />
		<Dialog.Content class="max-w-md">
			<Dialog.Header>
				<Dialog.Title class="flex items-center gap-2">
					<Moon class="h-5 w-5 text-indigo-400" />
					Night Phase — Corruption Actions
				</Dialog.Title>
				<Dialog.Description>
					Choose your actions for this year. Corruption Fund: <strong>{corruptionFund}</strong>
				</Dialog.Description>
			</Dialog.Header>

			<div class="space-y-4 py-2">
				<!-- Nakaw (consensus steal) -->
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
							class={approveSteal === false ? 'bg-red-600 hover:bg-red-700 text-white flex-1' : 'flex-1'}
							onclick={() => { approveSteal = false; }}
						>
							No — Skip
						</Button>
					</div>
				</div>

				<!-- Suhol (Silence COA) -->
				{#if request?.canSilenceCoa}
					<label class="flex items-start gap-2 rounded-lg border p-3 cursor-pointer hover:bg-muted/50">
						<input type="checkbox" bind:checked={silenceCoa} class="rounded mt-0.5" />
						<div>
							<p class="text-sm font-medium">Suhol — Silence COA</p>
							<p class="text-xs text-muted-foreground">
								Costs {BALANCE.SILENCE_COA_COST} from Corruption Fund. COA still sees their audit
								but cannot speak during Discussion this round.
							</p>
						</div>
					</label>
				{/if}

				<!-- Tokhang (Hitman) -->
				{#if request?.canHitman}
					<div class="rounded-lg border border-red-500/20 p-3 space-y-2">
						<p class="text-sm font-medium text-red-500">Tokhang</p>
						<p class="text-xs text-muted-foreground">
							Costs {request?.hitmanCost} from Corruption Fund. Permanently eliminate a player
							(Lawyer Save may block).
						</p>
						<select
							class="w-full rounded-md border bg-background px-3 py-1.5 text-sm"
							bind:value={hitmanTarget}
						>
							<option value="">— No target —</option>
							{#each hitmanTargets as pr}
								<option value={pr.participantId}>{pr.participantName} ({pr.role.name})</option>
							{/each}
						</select>
					</div>
				{/if}
			</div>

			<Dialog.Footer>
				<Button variant="outline" onclick={onClose}>Skip</Button>
				<Button disabled={approveSteal === null} onclick={handleSubmit}>
					Submit Night Action
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
