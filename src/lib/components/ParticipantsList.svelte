<script lang="ts">
	import type { Participant } from '$lib/stores/room.svelte';
	import * as Card from '$lib/components/ui/card';
	import Crown from '@lucide/svelte/icons/crown';
	import User from '@lucide/svelte/icons/user';

	interface Props {
		participants: Participant[];
		localParticipantId?: string;
	}

	let { participants, localParticipantId }: Props = $props();

	const sortedParticipants = $derived(
		[...participants].sort((a, b) => {
			if (a.isAdmin && !b.isAdmin) return -1;
			if (!a.isAdmin && b.isAdmin) return 1;
			return a.joinedAt - b.joinedAt;
		})
	);
</script>

<Card.Root>
	<Card.Header>
		<Card.Title class="flex items-center gap-2 text-lg">
			<User class="h-5 w-5" />
			Participants ({participants.length})
		</Card.Title>
	</Card.Header>
	<Card.Content>
		<ul class="flex flex-col gap-2">
			{#each sortedParticipants as participant (participant.id)}
				<li
					class="flex items-center gap-3 rounded-lg border bg-card p-3 transition-colors {participant.id ===
					localParticipantId
						? 'border-primary/50 bg-primary/5'
						: ''}"
				>
					<div
						class="flex h-9 w-9 items-center justify-center rounded-full {participant.isAdmin
							? 'bg-amber-500/10 text-amber-500'
							: 'bg-muted text-muted-foreground'}"
					>
						{#if participant.isAdmin}
							<Crown class="h-4 w-4" />
						{:else}
							<User class="h-4 w-4" />
						{/if}
					</div>
					<div class="flex flex-1 flex-col">
						<span class="font-medium">
							{participant.name}
							{#if participant.id === localParticipantId}
								<span class="text-xs text-muted-foreground">(You)</span>
							{/if}
						</span>
						<span class="text-xs text-muted-foreground">
							{participant.isAdmin ? 'Administrator' : 'Participant'}
						</span>
					</div>
				</li>
			{/each}
		</ul>
	</Card.Content>
</Card.Root>
