<script lang="ts">
	import CardCollection, { type CollectionCard } from '$lib/components/CardCollection.svelte';
	import { projectArt, type ProjectCategory } from '$lib/card-art';
	import { SMALL_PROJECTS, LARGE_PROJECTS } from '$lib/stores/project-data';

	/** One set, kept together by sector. The printed numbers follow this order. */
	const SECTORS: ProjectCategory[] = ['agriculture', 'education', 'health', 'infrastructure'];

	const cards: CollectionCard[] = [...SMALL_PROJECTS, ...LARGE_PROJECTS]
		.flatMap((project) => {
			const art = projectArt(project.name);
			return art ? [{ project, art }] : [];
		})
		.sort((a, b) => SECTORS.indexOf(a.art.category) - SECTORS.indexOf(b.art.category))
		.map(({ project, art }) => ({
			id: art.id,
			name: project.name,
			rules: [
				project.size === 'small' ? 'Small project.' : 'Big project.',
				`Cost ${project.cost} million, committee of ${project.committeeSize}, kickback ${project.kickback} million.`,
				'The cost goes to Public Spending if it passes with a good politician on the committee.',
				'The kickback goes to the Corruption Fund if it passes with a corrupt politician on the committee.'
			].join(' '),
			holo: project.size !== 'small'
		}));
</script>

<svelte:head>
	<title>Projects | Korapsyon</title>
	<meta name="description" content="The public projects a President can propose in Korapsyon." />
</svelte:head>

<CardCollection
	title="Projects"
	intro="The President picks a project and a committee votes on it in secret. One oppose vote is enough to stop it."
	pack="projects"
	{cards}
/>
