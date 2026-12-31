<script lang="ts">
	import type { Participant } from '$lib/stores/room.svelte';
	import { Button } from '$lib/components/ui/button';
	import UserX from '@lucide/svelte/icons/user-x';
	import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';

	interface Props {
		participants: Participant[];
		localParticipantId?: string;
		isAdmin?: boolean;
		presidentId?: string | null;
		onKick?: (participantId: string) => void;
		onTransferAdmin?: (participantId: string) => void;
	}

	let {
		participants,
		localParticipantId,
		isAdmin = false,
		presidentId = null,
		onKick,
		onTransferAdmin
	}: Props = $props();

	const playerCount = $derived(participants.filter((p) => !p.isAdmin && !p.isSpectator).length);

	const sortedParticipants = $derived(
		[...participants].sort((a, b) => {
			if (a.isAdmin && !b.isAdmin) return -1;
			if (!a.isAdmin && b.isAdmin) return 1;
			if (a.isSpectator && !b.isSpectator) return 1;
			if (!a.isSpectator && b.isSpectator) return -1;
			return a.joinedAt - b.joinedAt;
		})
	);
</script>

<section class="panel p-4 sm:p-5">
	<h2 class="mb-3 text-2xl">Players ({playerCount})</h2>
	{#if participants.length === 0}
		<p class="text-muted-foreground">No one has joined yet.</p>
	{:else}
		<ul class="divide-border divide-y">
			{#each sortedParticipants as participant (participant.id)}
				{@const isOffline = participant.online === false}
				<li class="flex min-h-12 items-center gap-3 py-1.5">
					<span
						class="size-2.5 shrink-0 rounded-full {isOffline
							? 'border-kaban border-2'
							: 'bg-success'}"
						aria-hidden="true"
					></span>
					<div class="min-w-0 flex-1">
						<p class="truncate leading-tight">
							<span class="brand-label">{participant.name}</span>
							{#if participant.id === localParticipantId}(you){/if}
						</p>
						{#if isOffline}
							<p class="text-kaban text-sm">Reconnecting…</p>
						{:else if participant.isAdmin}
							<p class="text-muted-foreground text-sm">Moderator</p>
						{:else if participant.isSpectator}
							<p class="text-muted-foreground text-sm">Spectator</p>
						{:else if participant.id === presidentId}
							<p class="text-kaban text-sm">President</p>
						{/if}
					</div>
					{#if isAdmin && participant.id !== localParticipantId && !participant.isAdmin}
						{#if onTransferAdmin && !participant.isSpectator}
							<Button
								variant="ghost"
								size="icon"
								aria-label="Make {participant.name} the moderator"
								title="Make moderator"
								onclick={() => onTransferAdmin(participant.id)}
							>
								<ArrowRightLeft />
							</Button>
						{/if}
						{#if onKick}
							<Button
								variant="ghost"
								size="icon"
								aria-label="Remove {participant.name}"
								title="Remove from room"
								onclick={() => onKick(participant.id)}
							>
								<UserX />
							</Button>
						{/if}
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</section>
