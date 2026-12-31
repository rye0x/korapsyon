<script lang="ts">
	import { fade } from 'svelte/transition';
	import { ROLE_ART } from '$lib/card-art';
	import type { RoleType, RoleAlignment } from '$lib/types/game';

	interface Props {
		roleType: RoleType;
		roleName: string;
		alignment: RoleAlignment;
		teamLabel: string;
		players: string[];
	}

	let { roleType, roleName, alignment, teamLabel, players }: Props = $props();
</script>

<div
	in:fade={{ duration: 250 }}
	class="grid h-full w-full grid-rows-[auto_minmax(0,1fr)_auto] justify-items-center gap-4 p-6 text-center"
>
	<h1
		class="text-4xl font-extrabold sm:text-6xl {alignment === 'corrupt' ? 'text-corrupt' : 'text-good'}"
	>
		{teamLabel}
	</h1>
	<img src={ROLE_ART[roleType]} alt={roleName} width="900" height="1260" class="h-full w-auto object-contain" />
	<p class="brand-label max-w-6xl text-2xl text-balance sm:text-4xl">{players.join(', ')}</p>
</div>
