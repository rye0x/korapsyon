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

<Card.Root class="shadow-card">
	<Card.Header>
		<Card.Title class="brand-display flex items-center gap-2 text-xl">
			<Users class="text-brand-gold-dark h-5 w-5" />
			Players
			<span class="brand-label text-muted-foreground ml-1 text-xs">· {playerCount}</span>
		</Card.Title>
	</Card.Header>
	<Card.Content>
		{#if participants.length === 0}
			<div class="flex flex-col items-center justify-center py-8 text-center">
				<User class="text-muted-foreground/50 mb-2 h-8 w-8" />
				<p class="text-muted-foreground text-sm italic">No participants yet</p>
			</div>
		{:else}
			<ul class="flex flex-col gap-2">
				{#each sortedParticipants as participant (participant.id)}
					{@const isOffline = participant.online === false}
					<li
						class="bg-card flex items-center gap-3 rounded-lg border p-3 transition-colors
							{participant.id === localParticipantId
							? 'border-[color:var(--color-brand-gold)]/55 bg-[color:var(--color-brand-gold)]/8'
							: ''}
							{participant.id === presidentId
							? 'border-[color:var(--color-brand-gold)]/55 bg-[color:var(--color-brand-gold)]/8'
							: ''}
							{participant.isSpectator
							? 'border-[color:var(--color-brand-crimson)]/35 bg-[color:var(--color-brand-crimson)]/5'
							: ''}
							{isOffline ? 'opacity-55' : ''}"
					>
						<div class="relative">
							<div
								class="flex h-9 w-9 items-center justify-center rounded-full
									{participant.isAdmin
									? 'bg-[color:var(--color-brand-gold)]/12 text-[color:var(--color-brand-gold-dark)]'
									: participant.isSpectator
										? 'bg-[color:var(--color-brand-crimson)]/12 text-[color:var(--color-brand-crimson)]'
										: participant.id === presidentId
											? 'bg-[color:var(--color-brand-gold)]/12 text-[color:var(--color-brand-gold-dark)]'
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
								class="border-card absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 {isOffline
									? 'animate-pulse bg-amber-500'
									: 'bg-emerald-600'}"
								title={isOffline ? 'Reconnecting…' : 'Online'}
							></span>
						</div>
						<div class="flex flex-1 flex-col">
							<span class="text-foreground font-medium">
								{participant.name}
								{#if participant.id === localParticipantId}
									<span class="text-muted-foreground brand-label ml-1 text-[0.65rem]">You</span>
								{/if}
							</span>
							<span class="brand-label text-muted-foreground text-[0.65rem]">
								{#if isOffline}
									<span class="text-amber-600">Reconnecting…</span>
								{:else if participant.isAdmin}
									Moderator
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
									class="text-muted-foreground shrink-0 hover:text-[color:var(--color-brand-indigo)]"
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
