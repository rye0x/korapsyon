<script lang="ts" module>
	export type EntryMode = 'create' | 'join' | 'spectate';
</script>

<script lang="ts">
	import { goto } from '$app/navigation';
	import { base } from '$app/paths';
	import { roomStore } from '$lib/stores/room.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import { playGavel } from '$lib/sounds';

	interface Props {
		open?: boolean;
		mode?: EntryMode;
		/** Prefills the room code, for links like /play?code=ABC123. */
		code?: string;
	}

	let { open = $bindable(false), mode = 'join', code = '' }: Props = $props();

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
			title: 'Watch on a TV',
			description:
				'For an audience only: it shows every role and vote. Each room has one spectator seat.',
			submit: 'Watch',
			nameId: 'spectate-name',
			codeId: 'spectate-code'
		}
	} as const;

	let participantName = $state(roomStore.getStoredName() || '');
	let roomCode = $state('');
	let error = $state('');
	let isLoading = $state(false);

	const entry = $derived(ENTRY[mode]);

	// Each time the dialog opens it starts clean, with the code from the link if any.
	$effect(() => {
		if (!open) return;
		error = '';
		if (code) roomCode = code.toUpperCase().trim();
	});

	function validate(value: string): string {
		if (!participantName.trim()) return 'Please enter your name';
		if (mode === 'create') return '';
		if (!value) return 'Please enter a room code';
		if (value.length !== 6) return 'Room code must be 6 characters';
		return '';
	}

	/** Returns the code of the room that was entered. */
	async function enterRoom(name: string, value: string): Promise<string> {
		if (mode === 'create') return roomStore.createRoom(name);
		if (mode === 'join') await roomStore.joinRoom(value, name);
		else await roomStore.joinAsSpectator(value, name);
		return value;
	}

	async function handleSubmit(e: SubmitEvent) {
		e.preventDefault();
		if (isLoading) return;
		const value = roomCode.toUpperCase().trim();
		error = validate(value);
		if (error) return;

		isLoading = true;
		try {
			const enteredCode = await enterRoom(participantName.trim(), value);
			playGavel();
			open = false;
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			await goto(`${base}/room/${enteredCode}`);
		} catch (err) {
			error = err instanceof Error ? err.message : 'Could not enter the room. Try again.';
		} finally {
			isLoading = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content>
		<Dialog.Header class="pe-10 text-start">
			<Dialog.Title class="font-display text-3xl font-extrabold uppercase"
				>{entry.title}</Dialog.Title
			>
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
						class="field figure text-3xl tracking-[0.2em] uppercase"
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
