<script lang="ts">
	import { goto } from '$app/navigation';
	import { base, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { roomStore } from '$lib/stores/room.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import Eye from '@lucide/svelte/icons/eye';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import { onMount } from 'svelte';
	import { attachScopedUiSounds } from '$lib/sounds';
	import HeroMenu, { type HeroMenuItem } from './HeroMenu.svelte';

	let containerEl: HTMLElement;
	let showCreateDialog = $state(false);
	let showJoinDialog = $state(false);
	let showSpectateDialog = $state(false);
	let participantName = $state(roomStore.getStoredName() || '');
	let roomCode = $state('');
	let error = $state('');
	let isLoading = $state(false);

	const isAnyDialogOpen = $derived(showCreateDialog || showJoinDialog || showSpectateDialog);

	// A persisted session means an in-progress game this device was part of (it
	// survives a browser/app kill via localStorage). Offer a one-tap way back so a
	// player whose phone died can rejoin instead of re-entering the code.
	const activeSession = $derived(roomStore.getStoredSession());

	function rejoinActiveGame() {
		const code = activeSession?.code;
		if (!code) return;
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(`${base}/room/${code}`);
	}

	function openCreate() {
		resetDialogState();
		showCreateDialog = true;
	}
	function openJoin() {
		resetDialogState();
		showJoinDialog = true;
	}
	function openSpectate() {
		resetDialogState();
		showSpectateDialog = true;
	}
	function backToMenu() {
		goto(resolve('/'));
	}

	const items: HeroMenuItem[] = [
		{ key: 'create', label: 'Create room', onSelect: openCreate },
		{ key: 'join', label: 'Join room', onSelect: openJoin },
		{ key: 'spectate', label: 'Watch as spectator', onSelect: openSpectate },
		{ key: 'back', label: 'Back to menu', onSelect: backToMenu }
	];

	onMount(() => {
		const codeParam = page.url.searchParams.get('code');
		if (codeParam) {
			roomCode = codeParam.toUpperCase().trim();
			showJoinDialog = true;
		}
		return attachScopedUiSounds(containerEl);
	});

	async function handleCreateRoom() {
		if (!participantName.trim()) {
			error = 'Please enter your name';
			return;
		}

		error = '';
		isLoading = true;

		try {
			const code = await roomStore.createRoom(participantName.trim());
			showCreateDialog = false;
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(`${base}/room/${code}`);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to create room';
		} finally {
			isLoading = false;
		}
	}

	async function handleJoinRoom() {
		if (!participantName.trim()) {
			error = 'Please enter your name';
			return;
		}

		if (!roomCode.trim()) {
			error = 'Please enter a room code';
			return;
		}

		const normalizedCode = roomCode.toUpperCase().trim();

		if (normalizedCode.length !== 6) {
			error = 'Room code must be 6 characters';
			return;
		}

		error = '';
		isLoading = true;

		try {
			await roomStore.joinRoom(normalizedCode, participantName.trim());
			showJoinDialog = false;
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(`${base}/room/${normalizedCode}`);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to join room';
		} finally {
			isLoading = false;
		}
	}

	async function handleJoinAsSpectator() {
		if (!participantName.trim()) {
			error = 'Please enter your name';
			return;
		}
		if (!roomCode.trim()) {
			error = 'Please enter a room code';
			return;
		}

		const normalizedCode = roomCode.toUpperCase().trim();
		if (normalizedCode.length !== 6) {
			error = 'Room code must be 6 characters';
			return;
		}

		error = '';
		isLoading = true;

		try {
			await roomStore.joinAsSpectator(normalizedCode, participantName.trim());
			showSpectateDialog = false;
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(`${base}/room/${normalizedCode}`);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Failed to join as spectator';
		} finally {
			isLoading = false;
		}
	}

	function resetDialogState() {
		error = '';
		isLoading = false;
	}
</script>

<div bind:this={containerEl} class="contents">
	{#if activeSession}
		<div class="mb-3 flex flex-col items-center gap-2">
			<Button onclick={rejoinActiveGame} class="brand-label gap-2">
				Rejoin game · {activeSession.code}
			</Button>
			<p class="text-muted-foreground text-xs italic">You have an active game — tap to return.</p>
		</div>
	{/if}

	<HeroMenu {items} blockKeys={isAnyDialogOpen} />

	<Dialog.Root bind:open={showCreateDialog}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Create a New Room</Dialog.Title>
				<Dialog.Description>
					Enter your name to create a room. You'll be the administrator of this session.
				</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-4 py-4">
				<div class="flex flex-col gap-2">
					<label for="create-name" class="text-sm font-medium">Your Name</label>
					<input
						id="create-name"
						type="text"
						bind:value={participantName}
						placeholder="Enter your name"
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
						onkeydown={(e) => e.key === 'Enter' && handleCreateRoom()}
					/>
				</div>
				{#if error}
					<p class="text-sm text-destructive">{error}</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (showCreateDialog = false)} disabled={isLoading}>
					Cancel
				</Button>
				<Button onclick={handleCreateRoom} disabled={isLoading}>
					{#if isLoading}
						<Loader2 class="h-4 w-4 animate-spin" />
						Connecting...
					{:else}
						Create Room
					{/if}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={showJoinDialog}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Join a Room</Dialog.Title>
				<Dialog.Description>
					Enter the room code shared by the administrator to join the session.
				</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-4 py-4">
				<div class="flex flex-col gap-2">
					<label for="join-name" class="text-sm font-medium">Your Name</label>
					<input
						id="join-name"
						type="text"
						bind:value={participantName}
						placeholder="Enter your name"
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<label for="room-code" class="text-sm font-medium">Room Code</label>
					<input
						id="room-code"
						type="text"
						bind:value={roomCode}
						placeholder="e.g., ABC123"
						maxlength={6}
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono uppercase tracking-widest ring-offset-background placeholder:text-muted-foreground placeholder:font-sans placeholder:tracking-normal placeholder:normal-case focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
						onkeydown={(e) => e.key === 'Enter' && handleJoinRoom()}
					/>
				</div>
				{#if error}
					<p class="text-sm text-destructive">{error}</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (showJoinDialog = false)} disabled={isLoading}>
					Cancel
				</Button>
				<Button onclick={handleJoinRoom} disabled={isLoading}>
					{#if isLoading}
						<Loader2 class="h-4 w-4 animate-spin" />
						Connecting...
					{:else}
						Join Room
					{/if}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>

	<Dialog.Root bind:open={showSpectateDialog}>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Watch as Spectator</Dialog.Title>
				<Dialog.Description>
					Enter your name and the room code to observe the game. Only 1 spectator is allowed per room.
				</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-4 py-4">
				<div class="flex flex-col gap-2">
					<label for="spectate-name" class="text-sm font-medium">Your Name</label>
					<input
						id="spectate-name"
						type="text"
						bind:value={participantName}
						placeholder="Enter your name"
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
					/>
				</div>
				<div class="flex flex-col gap-2">
					<label for="spectate-code" class="text-sm font-medium">Room Code</label>
					<input
						id="spectate-code"
						type="text"
						bind:value={roomCode}
						placeholder="e.g., ABC123"
						maxlength={6}
						class="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm font-mono uppercase tracking-widest ring-offset-background placeholder:text-muted-foreground placeholder:font-sans placeholder:tracking-normal placeholder:normal-case focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
						onkeydown={(e) => e.key === 'Enter' && handleJoinAsSpectator()}
					/>
				</div>
				{#if error}
					<p class="text-sm text-destructive">{error}</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button variant="outline" onclick={() => (showSpectateDialog = false)} disabled={isLoading}>
					Cancel
				</Button>
				<Button
					class="gap-2 bg-[color:var(--color-brand-crimson)] text-[color:var(--color-brand-parchment)] hover:bg-[color:var(--color-brand-crimson)]/90"
					onclick={handleJoinAsSpectator}
					disabled={isLoading}
				>
					{#if isLoading}
						<Loader2 class="h-4 w-4 animate-spin" />
						Connecting...
					{:else}
						<Eye class="h-4 w-4" />
						Watch
					{/if}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
</div>
