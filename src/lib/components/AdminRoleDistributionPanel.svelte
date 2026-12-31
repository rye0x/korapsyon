<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import MoreVertical from '@lucide/svelte/icons/more-vertical';

	interface Props {
		isTransferring: boolean;
		onMakePresident: (participantId: string) => void;
		onEndPresidency: () => void;
		onSendMessage: (participantId: string, participantName: string) => void;
		onJail: (participantId: string, participantName: string) => void;
		onOpenChangeRole: () => void;
		onTransferAdmin: (participantId: string) => void;
		onKick: (participantId: string) => void;
	}

	let {
		isTransferring,
		onMakePresident,
		onEndPresidency,
		onSendMessage,
		onJail,
		onOpenChangeRole,
		onTransferAdmin,
		onKick
	}: Props = $props();

	let openPopoverId = $state<string | null>(null);

	function withClose(fn: () => void) {
		openPopoverId = null;
		fn();
	}
</script>

{#snippet action(label: string, onclick: () => void, tone = '', disabled = false)}
	<button
		type="button"
		class="hover:bg-accent min-h-11 w-full rounded-md px-3 text-start disabled:opacity-50 {tone}"
		{disabled}
		onclick={() => withClose(onclick)}
	>
		{label}
	</button>
{/snippet}

<section class="panel p-4 sm:p-5">
	<h2 class="mb-2 text-2xl">Players and roles</h2>
	<ul class="grid gap-x-8 sm:grid-cols-2">
		{#each gameStore.playerRoles as { participantId, participantName, role } (participantId)}
			{@const ps = gameStore.playerStates[participantId]}
			{@const isPresident = participantId === gameStore.presidentId}
			<li class="border-border flex min-h-14 items-center justify-between gap-2 border-b py-1">
				<div class="min-w-0">
					<p class="brand-label truncate {ps?.status === 'eliminated' ? 'line-through' : ''}">
						{participantName}
					</p>
					<p class="text-sm {role.alignment === 'corrupt' ? 'text-corrupt' : 'text-muted-foreground'}">
						{role.name}{#if isPresident}, President{/if}{#if ps?.status === 'suspended'}, in jail for {ps.jailYearsRemaining}
							more{:else if ps?.status === 'eliminated'}, out{:else if ps?.strikes > 0}, 1 strike{/if}
					</p>
				</div>
				{#if ps?.status !== 'eliminated'}
					<Popover.Root
						bind:open={
							() => openPopoverId === participantId,
							(v) => (openPopoverId = v ? participantId : null)
						}
					>
						<Popover.Trigger
							class="hover:bg-accent flex size-11 shrink-0 items-center justify-center rounded-md"
							aria-label="Actions for {participantName}"
						>
							<MoreVertical class="size-5" />
						</Popover.Trigger>
						<Popover.Content class="border-outline w-56 border-2 p-1.5 shadow-none" align="end">
							{#if isPresident}
								{@render action('End presidency', onEndPresidency)}
							{:else}
								{@render action('Make President', () => onMakePresident(participantId))}
							{/if}
							{@render action('Send message', () => onSendMessage(participantId, participantName))}
							{@render action('Change role', onOpenChangeRole)}
							{@render action(
								'Make moderator',
								() => onTransferAdmin(participantId),
								'',
								isTransferring
							)}
							<hr class="my-1.5" />
							{@render action(
								ps?.strikes === 1 ? 'Eliminate (second strike)' : 'Send to jail',
								() => onJail(participantId, participantName),
								'text-corrupt'
							)}
							{@render action('Remove from room', () => onKick(participantId), 'text-corrupt')}
						</Popover.Content>
					</Popover.Root>
				{/if}
			</li>
		{/each}
	</ul>
</section>
