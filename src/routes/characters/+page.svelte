<script lang="ts">
	import { onMount } from 'svelte';
	import * as Dialog from '$lib/components/ui/dialog';
	import PageHeader from '$lib/components/PageHeader.svelte';
	import { PRESIDENT_ART, ROLE_ART } from '$lib/card-art';
	import { ROLES, PRESIDENT_INFO } from '$lib/stores/game-data';
	import type { RoleAlignment, RoleType } from '$lib/types/game';
	import { attachScopedUiSounds } from '$lib/sounds';
	import { tilt } from '$lib/actions/tilt';

	interface Character {
		name: string;
		description: string;
		abilities: string[];
		side: string;
		image: string;
	}

	const SIDE: Record<RoleAlignment, string> = {
		good: 'Good side',
		corrupt: 'Corrupt side',
		neutral: 'Neutral'
	};

	const CHARACTERS: Character[] = [
		...(Object.keys(ROLE_ART) as RoleType[]).map((type) => ({
			name: ROLES[type].name,
			description: ROLES[type].description,
			abilities: ROLES[type].abilities,
			side: SIDE[ROLES[type].alignment],
			image: ROLE_ART[type]
		})),
		{
			name: PRESIDENT_INFO.name,
			description: PRESIDENT_INFO.description,
			abilities: PRESIDENT_INFO.abilities,
			side: 'Elected from the table',
			image: PRESIDENT_ART
		}
	];

	let containerEl: HTMLElement;
	let selected = $state<Character>(CHARACTERS[0]);
	let isOpen = $state(false);

	function openCharacter(character: Character) {
		selected = character;
		isOpen = true;
	}

	onMount(() => attachScopedUiSounds(containerEl));
</script>

<svelte:head>
	<title>Characters | Korapsyon</title>
	<meta name="description" content="Roles, abilities, and alignments in Korapsyon." />
</svelte:head>

<main bind:this={containerEl} class="page">
	<PageHeader
		title="Characters"
		intro="Everyone gets one role in secret. The President is elected during the game."
	/>

	<ul class="card-grid" style:--card-min="16rem">
		{#each CHARACTERS as character (character.name)}
			<li>
				<button type="button" class="art-card" onclick={() => openCharacter(character)}>
					<span class="card-face" use:tilt
						><img src={character.image} alt="" width="900" height="1260" /></span
					>
					<span class="name">{character.name}</span>
					<span class="note">{character.side}</span>
				</button>
			</li>
		{/each}
	</ul>
</main>

<Dialog.Root bind:open={isOpen}>
	<Dialog.Content class="sm:max-w-3xl">
		<div class="grid gap-5 sm:grid-cols-[minmax(0,18rem)_1fr] sm:gap-7">
			<span class="card-face mx-auto w-full max-w-60 sm:max-w-none" use:tilt>
				<img
					src={selected.image}
					alt="{selected.name} card"
					width="900"
					height="1260"
					class="h-auto w-full"
				/>
			</span>
			<div>
				<Dialog.Title class="pe-8 text-3xl">{selected.name}</Dialog.Title>
				<p class="mt-1 text-muted-foreground">{selected.side}</p>
				<Dialog.Description class="mt-4 text-base text-card-foreground">
					{selected.description}
				</Dialog.Description>
				<h3 class="mt-5 mb-2 text-lg">Abilities</h3>
				<ul class="list-disc space-y-1.5 ps-5">
					{#each selected.abilities as ability (ability)}
						<li>{ability}</li>
					{/each}
				</ul>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>
