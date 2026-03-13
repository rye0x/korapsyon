<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { browser } from '$app/environment';
	import { roomStore } from '$lib/stores/room.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import ParticipantsList from '$lib/components/ParticipantsList.svelte';
	import RoomCodeDisplay from '$lib/components/RoomCodeDisplay.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Crown from '@lucide/svelte/icons/crown';
	import Gamepad2 from '@lucide/svelte/icons/gamepad-2';

	const code = $derived(page.params.code);

	$effect(() => {
		if (browser && !roomStore.isConnected) {
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			void goto(`${base}/`);
		}
	});

	function handleLeaveRoom() {
		roomStore.leaveRoom();
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		void goto(`${base}/`);
	}
</script>

<Toaster position="top-center" />

<div class="min-h-screen bg-background">
	<header class="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
		<div class="container mx-auto flex h-14 items-center justify-between px-4">
			<div class="flex items-center gap-3">
				<Button variant="ghost" size="icon" href="/" onclick={handleLeaveRoom}>
					<ArrowLeft class="h-5 w-5" />
				</Button>
				<div class="flex items-center gap-2">
					<span class="font-mono text-sm font-medium text-muted-foreground">Room:</span>
					<span class="font-mono text-sm font-bold">{code}</span>
					{#if roomStore.isAdmin}
						<span class="flex items-center gap-1 rounded-full bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-500">
							<Crown class="h-3 w-3" />
							Admin
						</span>
					{/if}
				</div>
			</div>
			<Button variant="outline" size="sm" class="gap-2" onclick={handleLeaveRoom}>
				<LogOut class="h-4 w-4" />
				Leave
			</Button>
		</div>
	</header>

	<main class="container mx-auto px-4 py-6">
		<div class="grid gap-6 lg:grid-cols-3">
			<div class="lg:col-span-2">
				<Card.Root class="h-full">
					<Card.Header>
						<Card.Title class="flex items-center gap-2">
							<Gamepad2 class="h-5 w-5" />
							Game Session
						</Card.Title>
						<Card.Description>
							{#if roomStore.isAdmin}
								You are the administrator of this session. Share the room code with participants.
							{:else}
								You have joined the session. Waiting for the administrator to start.
							{/if}
						</Card.Description>
					</Card.Header>
					<Card.Content>
						<div class="flex min-h-[300px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-muted-foreground/25 bg-muted/30 p-8 text-center">
							<Gamepad2 class="mb-4 h-12 w-12 text-muted-foreground/50" />
							<h3 class="mb-2 text-lg font-medium text-muted-foreground">
								Game Monitoring Area
							</h3>
							<p class="max-w-sm text-sm text-muted-foreground/75">
								This area will display game state, controls, and monitoring information once the game integration is configured.
							</p>
						</div>
					</Card.Content>
				</Card.Root>
			</div>

			<div class="flex flex-col gap-6">
				{#if roomStore.isAdmin}
					<RoomCodeDisplay code={code} />
				{/if}

				<ParticipantsList
					participants={roomStore.participants}
					localParticipantId={roomStore.localParticipant?.id}
				/>
			</div>
		</div>
	</main>
</div>
