<script lang="ts">
	import { gameStore } from '$lib/stores/game.svelte';
	import * as Popover from '$lib/components/ui/popover';
	import Star from '@lucide/svelte/icons/star';
	import StarOff from '@lucide/svelte/icons/star-off';
	import Shield from '@lucide/svelte/icons/shield';
	import UserX from '@lucide/svelte/icons/user-x';
	import MessageSquare from '@lucide/svelte/icons/message-square';
	import MoreVertical from '@lucide/svelte/icons/more-vertical';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import ArrowRightLeft from '@lucide/svelte/icons/arrow-right-left';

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

<div class="space-y-2">
	<h4 class="font-medium">Role Distribution</h4>
	<div class="grid gap-2 sm:grid-cols-2">
		{#each gameStore.playerRoles as playerRole}
			{@const ps = gameStore.playerStates[playerRole.participantId]}
			<div class="flex items-center justify-between rounded-lg border p-3 text-sm
				{playerRole.participantId === gameStore.presidentId ? 'border-brand-gold/50 bg-brand-gold/5' : ''}
				{ps?.status === 'suspended' ? 'opacity-60 border-brand-gold' : ''}
				{ps?.status === 'eliminated' ? 'opacity-40 border-brand-crimson bg-brand-crimson/5' : ''}
			">
				<div class="flex items-center gap-2 min-w-0">
					{#if playerRole.participantId === gameStore.presidentId}
						<Star class="h-3.5 w-3.5 shrink-0 text-brand-gold-dark" />
					{/if}
					{#if ps?.status === 'suspended'}
						<Shield class="h-3.5 w-3.5 shrink-0 text-brand-gold-dark" />
					{/if}
					{#if ps?.status === 'eliminated'}
						<UserX class="h-3.5 w-3.5 shrink-0 text-brand-crimson" />
					{/if}
					<span class="font-medium truncate">{playerRole.participantName}</span>
					{#if ps?.strikes > 0}
						<span class="shrink-0 text-xs text-brand-gold-dark">★{ps.strikes}</span>
					{/if}
				</div>
				<div class="flex items-center gap-1.5 shrink-0">
					<span class="text-muted-foreground text-xs">{playerRole.role.name}</span>
					{#if ps?.status === 'suspended'}
						<span class="text-xs text-brand-gold-dark">(Jail {ps.jailYearsRemaining}yr)</span>
					{:else if ps?.status === 'eliminated'}
						<span class="text-xs text-brand-crimson">(Out)</span>
					{/if}
					{#if ps?.status !== 'eliminated'}
						<Popover.Root bind:open={
							() => openPopoverId === playerRole.participantId,
							(v) => openPopoverId = v ? playerRole.participantId : null
						}>
							<Popover.Trigger>
								<button
									class="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
									title="Player actions"
								>
									<MoreVertical class="h-4 w-4" />
								</button>
							</Popover.Trigger>
							<Popover.Content class="w-48 p-1" align="end">
								<div class="flex flex-col gap-0.5">
									{#if playerRole.participantId === gameStore.presidentId}
										<button
											class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
											onclick={() => withClose(onEndPresidency)}
										>
											<StarOff class="h-4 w-4 text-brand-gold-dark" />
											End Presidency
										</button>
									{:else}
										<button
											class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
											onclick={() => withClose(() => onMakePresident(playerRole.participantId))}
										>
											<Star class="h-4 w-4 text-brand-gold-dark" />
											Make President
										</button>
									{/if}
									<button
										class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-muted transition-colors text-left"
										onclick={() => withClose(() => onSendMessage(playerRole.participantId, playerRole.participantName))}
									>
										<MessageSquare class="h-4 w-4 text-brand-indigo" />
										Send Message
									</button>
									<button
										class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-brand-gold/10 text-brand-gold-dark transition-colors text-left"
										onclick={() => withClose(() => onJail(playerRole.participantId, playerRole.participantName))}
									>
										<Shield class="h-4 w-4" />
										{ps?.strikes === 1 ? 'Eliminate (Strike 2)' : 'Jail (Strike 1)'}
									</button>
									<button
										class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-brand-gold/10 text-brand-gold-dark transition-colors text-left"
										onclick={() => withClose(onOpenChangeRole)}
									>
										<FlaskConical class="h-4 w-4" />
										Change Role
									</button>
									<button
										class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-brand-indigo/10 text-brand-indigo transition-colors text-left"
										onclick={() => withClose(() => onTransferAdmin(playerRole.participantId))}
										disabled={isTransferring}
									>
										<ArrowRightLeft class="h-4 w-4" />
										Transfer Admin
									</button>
									<div class="my-0.5 h-px bg-border"></div>
									<button
										class="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm hover:bg-destructive/10 text-destructive transition-colors text-left"
										onclick={() => withClose(() => onKick(playerRole.participantId))}
									>
										<UserX class="h-4 w-4" />
										Kick Player
									</button>
								</div>
							</Popover.Content>
						</Popover.Root>
					{/if}
				</div>
			</div>
		{/each}
	</div>
</div>
