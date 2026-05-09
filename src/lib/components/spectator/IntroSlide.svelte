<script lang="ts">
	import { fade, fly } from 'svelte/transition';
	import type { RoleType, RoleAlignment } from '$lib/types/game';
	import goodPoliticianImg from '$lib/assets/GoodPolitician.png';
	import lawyerImg from '$lib/assets/Lawyer.png';
	import ombudspersonImg from '$lib/assets/Ombudsperson.png';
	import coaImg from '$lib/assets/COA.png';
	import citizenImg from '$lib/assets/Citizen.png';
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
	class="flex h-full w-full flex-col items-center justify-center gap-4 px-6 py-6 text-center"
>
	<p
		class="brand-label text-base tracking-[0.3em] sm:text-lg"
		style="color: {accentColor};"
	>
		{teamLabel}
	</p>

	<div class="flex min-h-0 flex-1 items-center justify-center">
		{#if roleImage}
			<img
				in:fly={{ y: 12, duration: 350 }}
				src={roleImage}
				alt={roleName}
				class="block h-auto w-auto max-h-[60vh] object-contain"
			/>
		{:else}
			<ShieldAlert class="h-48 w-48" style="color: {accentColor};" />
		{/if}
	</div>

	<h2 class="brand-display text-4xl sm:text-5xl" style="color: {accentColor};">
		{roleName}
	</h2>

	<p class="brand-label max-w-3xl text-base tracking-wide text-foreground sm:text-lg">
		{playerLine}
	</p>
</div>
