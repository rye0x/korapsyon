<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import type { RoleType, RoleAlignment } from '$lib/types/game';
	import goodPoliticianImg from '$lib/assets/character/GoodPolitician.png';
	import badPoliticianImg from '$lib/assets/character/BadPolitician.png';
	import lawyerImg from '$lib/assets/character/Lawyer.png';
	import ombudspersonImg from '$lib/assets/character/Ombudsperson.png';
	import coaImg from '$lib/assets/character/COA.png';
	import citizenImg from '$lib/assets/character/Citizen.png';
	import ShieldAlert from '@lucide/svelte/icons/shield-alert';

	interface Props {
		roleType: RoleType;
		roleName: string;
		alignment: RoleAlignment;
		teamLabel: string;
		players: string[];
	}

	let { roleType, roleName, alignment, teamLabel, players }: Props = $props();

	const roleImageMap: Partial<Record<RoleType, string>> = {
		'good-politician': goodPoliticianImg,
		'corrupt-politician': badPoliticianImg,
		lawyer: lawyerImg,
		ombudsperson: ombudspersonImg,
		coa: coaImg,
		citizen: citizenImg
	};

	const roleImage = $derived(roleImageMap[roleType]);

	const accentColor = $derived(
		alignment === 'corrupt'
			? 'var(--color-brand-crimson)'
			: 'var(--color-brand-indigo)'
	);

	const playerLine = $derived(players.join(', '));
</script>

<div
	in:fade={{ duration: 300 }}
	class="flex h-full w-full flex-col items-center justify-center px-6 py-3 text-center"
>
	<p
		class="brand-label mb-3 text-3xl tracking-[0.3em] sm:text-5xl"
		style="color: {accentColor};"
	>
		{teamLabel}
	</p>

	<div class="flex min-h-0 flex-1 items-end justify-center">
		{#if roleImage}
			<img
				in:fly={{ y: 12, duration: 350 }}
				src={roleImage}
				alt={roleName}
				class="block h-auto w-auto max-h-[75vh] object-contain"
				style="margin-bottom: 2px;"
			/>
		{:else}
			<ShieldAlert class="h-48 w-48" style="color: {accentColor};" />
		{/if}
	</div>

	<p
		class="brand-label max-w-6xl text-2xl tracking-wide text-balance text-foreground sm:text-4xl md:text-5xl"
	>
		{playerLine}
	</p>
</div>
