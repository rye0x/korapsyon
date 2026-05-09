<script lang="ts">
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { roomStore } from '$lib/stores/room.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as Dialog from '$lib/components/ui/dialog';
	import Users from '@lucide/svelte/icons/users';
	import Plus from '@lucide/svelte/icons/plus';
	import LogIn from '@lucide/svelte/icons/log-in';
	import Eye from '@lucide/svelte/icons/eye';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import { onMount } from 'svelte';
	import { attachScopedUiSounds } from '$lib/sounds';

	let containerEl: HTMLElement;
	let showCreateDialog = $state(false);
	let showJoinDialog = $state(false);
	let showSpectateDialog = $state(false);
	let participantName = $state(roomStore.getStoredName() || '');
	let roomCode = $state('');
	let error = $state('');
	let isLoading = $state(false);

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
		roomCode = '';
		isLoading = false;
	}
</script>

<div bind:this={containerEl} class="bg-background text-foreground min-h-screen">
<div class="flex min-h-screen items-center justify-center p-4">
	<Card.Root class="border-border/60 w-full max-w-md shadow-card">
		<Card.Header class="text-center">
			<div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[color:var(--color-brand-gold)]/40 bg-[color:var(--color-brand-gold)]/10">
				<Users class="text-brand-gold-dark h-8 w-8" />
			</div>
			<span class="brand-badge mx-auto mb-2">Math · CXCVIII</span>
			<Card.Title class="brand-display text-3xl">Game Session</Card.Title>
			<Card.Description class="font-[var(--font-body)] text-base italic">
				Create a new room or join an existing session to monitor and coordinate gameplay.
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-3">
			<Button
				size="lg"
				class="brand-label w-full gap-2"
				onclick={() => {
					resetDialogState();
					showCreateDialog = true;
				}}
			>
				<Plus class="h-5 w-5" />
				Create Room
			</Button>
			<Button
				variant="outline"
				size="lg"
				class="brand-label w-full gap-2"
				onclick={() => {
					resetDialogState();
					showJoinDialog = true;
				}}
			>
				<LogIn class="h-5 w-5" />
				Join Room
			</Button>
			<Button
				variant="outline"
				size="lg"
				class="brand-label w-full gap-2 border-[color:var(--color-brand-crimson)]/40 text-[color:var(--color-brand-crimson)] hover:bg-[color:var(--color-brand-crimson)]/5"
				onclick={() => {
					resetDialogState();
					showSpectateDialog = true;
				}}
			>
				<Eye class="h-5 w-5" />
				Watch as Spectator
			</Button>
			<Button
				variant="ghost"
				size="lg"
				class="brand-label w-full gap-2"
				onclick={() => {
					resetDialogState();
					showJoinDialog = true;
				}}
				href="/"
			>
				← Back to Menu
			</Button>
		</Card.Content>
		<Card.Footer class="justify-center">
			<p class="text-muted-foreground text-center text-xs italic">
				Rooms are temporary and will expire when all participants leave.
			</p>
		</Card.Footer>
	</Card.Root>
</div>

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
