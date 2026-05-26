<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import HeroLayout from './HeroLayout.svelte';
	import HeroMenu, { type HeroMenuItem } from './HeroMenu.svelte';

	const items: HeroMenuItem[] = [
		{ key: 'play', label: 'Play', onSelect: () => goto(resolve('/play')) },
		{ key: 'characters', label: 'Characters', onSelect: () => goto(resolve('/characters')) },
		{ key: 'projects', label: 'Projects', onSelect: () => goto(resolve('/projects')) },
		{
			key: 'how-to-play',
			label: 'How to Play',
			onSelect: () => {
				window.location.href = 'https://docs.playkorapsyon.com';
			}
		},
		{ key: 'about', label: 'Credits', onSelect: () => goto(resolve('/about')) }
	];
</script>

<HeroLayout>
	<HeroMenu {items} />
</HeroLayout>
