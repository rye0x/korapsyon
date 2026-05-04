<script lang="ts">
	import type { Participant } from '$lib/stores/room.svelte';
	import * as Card from '$lib/components/ui/card';
	import { Button } from '$lib/components/ui/button';
	import Crown from '@lucide/svelte/icons/crown';
	import User from '@lucide/svelte/icons/user';
	import Users from '@lucide/svelte/icons/users';
	import UserX from '@lucide/svelte/icons/user-x';
	import Star from '@lucide/svelte/icons/star';
	import Eye from '@lucide/svelte/icons/eye';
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

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2 text-lg">
			<Users class="h-5 w-5" />
			Players ({playerCount})
		</Card.Title>
	</Card.Header>
	<Card.Content>
		{#if participants.length === 0}
			<div class="flex flex-col items-center justify-center py-8 text-center">
				<User class="mb-2 h-8 w-8 text-muted-foreground/50" />
				<p class="text-sm text-muted-foreground">No participants yet</p>
			</div>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each sortedParticipants as participant (participant.id)}
					<li
						class="flex items-center gap-3 rounded-lg border bg-card p-3 transition-colors
							{participant.id === localParticipantId ? 'border-primary/50 bg-primary/5' : ''}
							{participant.id === presidentId ? 'border-amber-500/50 bg-amber-500/5' : ''}
							{participant.isSpectator ? 'border-violet-500/30 bg-violet-500/5' : ''}"
					>
						<div class="relative">
							<div
								class="flex h-9 w-9 items-center justify-center rounded-full
									{participant.isAdmin
										? 'bg-amber-500/10 text-amber-500'
										: participant.isSpectator
											? 'bg-violet-500/10 text-violet-500'
											: participant.id === presidentId
												? 'bg-amber-500/10 text-amber-500'
												: 'bg-muted text-muted-foreground'}"
							>
								{#if participant.isAdmin}
									<Crown class="h-4 w-4" />
								{:else if participant.isSpectator}
									<Eye class="h-4 w-4" />
								{:else if participant.id === presidentId}
									<Star class="h-4 w-4" />
								{:else}
									<User class="h-4 w-4" />
								{/if}
							</div>
							<span
								class="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card bg-green-500"
								title="Online"
							></span>
						</div>
						<div class="flex flex-1 flex-col">
							<span class="font-medium">
								{participant.name}
								{#if participant.id === localParticipantId}
									<span class="text-xs text-muted-foreground">(You)</span>
								{/if}
							</span>
							<span class="text-xs text-muted-foreground">
								{#if participant.isAdmin}
									Administrator
								{:else if participant.isSpectator}
									Spectator
								{:else if participant.id === presidentId}
									President
								{:else}
									Player
								{/if}
							</span>
						</div>
						{#if isAdmin && participant.id !== localParticipantId && !participant.isAdmin}
							{#if onTransferAdmin && !participant.isSpectator}
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="shrink-0 text-muted-foreground hover:text-blue-500"
									title="Transfer admin role"
									onclick={() => onTransferAdmin(participant.id)}
								>
									<ArrowRightLeft class="h-4 w-4" />
								</Button>
							{/if}
							{#if onKick}
								<Button
									type="button"
									variant="ghost"
									size="icon"
									class="shrink-0 text-muted-foreground hover:text-destructive"
									title="Remove from room"
									onclick={() => onKick(participant.id)}
								>
									<UserX class="h-4 w-4" />
								</Button>
							{/if}
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</Card.Content>
</Card.Root>
