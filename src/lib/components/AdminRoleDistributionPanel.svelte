<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import { roomStore } from '$lib/stores/room.svelte';
	import PlayerPlate from '$lib/components/game/PlayerPlate.svelte';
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
		class="min-h-11 w-full rounded-md px-3 text-start hover:bg-accent disabled:opacity-50 {tone}"
		{disabled}
		onclick={() => withClose(onclick)}
	>
		{label}
	</button>
{/snippet}

<ul class="roster" aria-label="Players and roles">
	{#each gameStore.playerRoles as { participantId, participantName, role } (participantId)}
		{@const ps = gameStore.playerStates[participantId]}
		{@const isPresident = participantId === gameStore.presidentId}
		{@const isOffline =
			roomStore.participants.find((p) => p.id === participantId)?.online === false}
		<li>
			<PlayerPlate
				name={participantName}
				role={role.type}
				state={isOffline ? 'offline' : (ps?.status ?? 'active')}
				note={[
					role.name,
					isPresident ? 'President' : '',
					ps?.status === 'suspended' ? `in jail for ${ps.jailYearsRemaining} more` : '',
					ps?.status === 'eliminated' ? 'out' : '',
					ps?.status === 'active' && ps.strikes > 0 ? '1 strike' : '',
					isOffline ? 'reconnecting' : ''
				]
					.filter(Boolean)
					.join(', ')}
			>
				{#if ps?.status !== 'eliminated'}
					<Popover.Root
						bind:open={
							() => openPopoverId === participantId,
							(v) => (openPopoverId = v ? participantId : null)
						}
					>
						<Popover.Trigger
							class="flex size-11 shrink-0 items-center justify-center rounded-md hover:bg-accent"
							aria-label="Actions for {participantName}"
						>
							<MoreVertical class="size-5" />
						</Popover.Trigger>
						<Popover.Content class="w-56 border border-outline p-1.5 shadow-none" align="end">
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
			</PlayerPlate>
		</li>
	{/each}
</ul>

<style>
	.roster {
		display: grid;
		gap: 0.35rem;
	}
</style>
