<script lang="ts">
	import { goto } from '$app/navigation';
	import { base, resolve } from '$app/paths';
	import { page } from '$app/state';
	import { roomStore } from '$lib/stores/room.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import { onMount } from 'svelte';
	import HeroLayout from './HeroLayout.svelte';
	import HeroMenu, { type HeroMenuItem } from './HeroMenu.svelte';

	type EntryMode = 'create' | 'join' | 'spectate';

	/** Field ids are used by the end-to-end tests. */
	const ENTRY = {
		create: {
			title: 'Create a room',
			description: 'You will be the moderator. You run the game and do not get a role.',
			submit: 'Create room',
			nameId: 'create-name',
			codeId: null
		},
		join: {
			title: 'Join a room',
			description: 'Ask the moderator for the 6-character room code.',
			submit: 'Join room',
			nameId: 'join-name',
			codeId: 'room-code'
		},
		spectate: {
			title: 'Watch as spectator',
			description: 'Put the game on a TV or projector. Each room has one spectator seat.',
			submit: 'Watch',
			nameId: 'spectate-name',
			codeId: 'spectate-code'
		}
	} as const;

	let mode = $state<EntryMode>('create');
	let isDialogOpen = $state(false);
	let participantName = $state(roomStore.getStoredName() || '');
	let roomCode = $state('');
	let error = $state('');
	let isLoading = $state(false);

	const entry = $derived(ENTRY[mode]);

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

	function openEntry(next: EntryMode) {
		mode = next;
		error = '';
		isDialogOpen = true;
	}

	let focused = $state(0);

	const items: HeroMenuItem[] = $derived([
		...(activeSession
			? [
					{
						key: 'rejoin',
						label: `Rejoin room ${activeSession.code}`,
						description: 'Your game is still going. Jump back in where you left off.',
						onSelect: rejoinActiveGame
					}
				]
			: []),
		{
			key: 'join',
			label: 'Join room',
			description: 'Ask the moderator for the 6-character room code.',
			onSelect: () => openEntry('join')
		},
		{
			key: 'create',
			label: 'Create room',
			description: 'Run the game as the moderator. You get no role, and you see every card.',
			onSelect: () => openEntry('create')
		},
		{
			key: 'spectate',
			label: 'Watch on a TV',
			description: 'Put the game on a TV or projector so the whole table can follow it.',
			onSelect: () => openEntry('spectate')
		}
	]);

	onMount(() => {
		const codeParam = page.url.searchParams.get('code');
		if (codeParam) {
			roomCode = codeParam.toUpperCase().trim();
			openEntry('join');
		}
	});

	function validate(code: string): string {
		if (!participantName.trim()) return 'Please enter your name';
		if (mode === 'create') return '';
		if (!code) return 'Please enter a room code';
		if (code.length !== 6) return 'Room code must be 6 characters';
		return '';
	}

	/** Returns the code of the room that was entered. */
	async function enterRoom(name: string, code: string): Promise<string> {
		if (mode === 'create') return roomStore.createRoom(name);
		if (mode === 'join') await roomStore.joinRoom(code, name);
		else await roomStore.joinAsSpectator(code, name);
		return code;
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (isLoading) return;
		const code = roomCode.toUpperCase().trim();
		error = validate(code);
		if (error) return;

		isLoading = true;
		try {
			const enteredCode = await enterRoom(participantName.trim(), code);
			isDialogOpen = false;
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(`${base}/room/${enteredCode}`);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not enter the room. Try again.';
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>Play | Korapsyon</title>
</svelte:head>

<HeroLayout title="Play" back={resolve('/')}>
	<HeroMenu {items} bind:focused blockKeys={isDialogOpen} autofocus label="Play" />
</HeroLayout>

<Dialog.Root bind:open={isDialogOpen}>
	<Dialog.Content>
		<Dialog.Header class="pe-10 text-start">
			<Dialog.Title>{entry.title}</Dialog.Title>
			<Dialog.Description>{entry.description}</Dialog.Description>
		</Dialog.Header>
		<form class="grid gap-4" onsubmit={handleSubmit} novalidate>
			<div class="grid gap-1.5">
				<label for={entry.nameId} class="brand-label">Your name</label>
				<input
					id={entry.nameId}
					type="text"
					class="field"
					bind:value={participantName}
					autocomplete="nickname"
					maxlength={32}
					aria-invalid={error.includes('name')}
					aria-describedby="entry-error"
				/>
			</div>
			{#if entry.codeId}
				<div class="grid gap-1.5">
					<label for={entry.codeId} class="brand-label">Room code</label>
					<input
						id={entry.codeId}
						type="text"
						class="field figure text-2xl tracking-[0.15em] uppercase"
						bind:value={roomCode}
						maxlength={6}
						autocomplete="off"
						autocapitalize="characters"
						autocorrect="off"
						spellcheck="false"
						enterkeyhint="go"
						aria-invalid={error.toLowerCase().includes('code')}
						aria-describedby="entry-error"
					/>
				</div>
			{/if}
			<p id="entry-error" class="text-corrupt empty:hidden" role="alert">{error}</p>
			<Button type="submit" size="lg" disabled={isLoading}>
				{#if isLoading}
					<Loader2 class="animate-spin" />
					Connecting…
				{:else}
					{entry.submit}
				{/if}
			</Button>
		</form>
	</Dialog.Content>
</Dialog.Root>
