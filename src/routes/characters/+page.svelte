<script lang="ts">
	import CardCollection, { type CollectionCard } from '$lib/components/CardCollection.svelte';
	import { ROLE_ART } from '$lib/card-art';
	import { ROLES, PRESIDENT_INFO } from '$lib/stores/game-data';
	import type { RoleAlignment, RoleType } from '$lib/types/game';

	const SIDE: Record<RoleAlignment, string> = {
		good: 'Good side.',
		corrupt: 'Corrupt side.',
		neutral: 'Neutral.'
	};

	const cards: CollectionCard[] = [
		...(Object.keys(ROLE_ART) as RoleType[]).map((type) => ({
			id: type as string,
			...ROLES[type]
		})),
		{ id: 'president', ...PRESIDENT_INFO }
	].map(({ id, name, description, abilities, ...rest }) => ({
		id,
		name,
		rules: [
			'alignment' in rest ? SIDE[rest.alignment] : 'Elected from the table.',
			description,
			...abilities
		].join(' ')
	}));
</script>

<svelte:head>
	<title>Characters | Korapsyon</title>
	<meta name="description" content="Roles, abilities, and alignments in Korapsyon." />
</svelte:head>

<CardCollection
	title="Characters"
	intro="Everyone gets one role in secret. The President is elected during the game."
	pack="characters"
	{cards}
/>
