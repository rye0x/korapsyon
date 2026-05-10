<script lang="ts">
	import type { Role, RoleType } from '$lib/types/game';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Button } from '$lib/components/ui/button';
	import goodPoliticianImg from '$lib/assets/character/GoodPolitician.png';
	import badPoliticianImg from '$lib/assets/character/BadPolitician.png';
	import lawyerImg from '$lib/assets/character/Lawyer.png';
	import ombudspersonImg from '$lib/assets/character/Ombudsperson.png';
	import coaImg from '$lib/assets/character/COA.png';
	import citizenImg from '$lib/assets/character/Citizen.png';

	interface Props {
		open: boolean;
		role: Role | null;
		onClose: () => void;
	}

	let { open = $bindable(), role, onClose }: Props = $props();

	const roleImageMap: Partial<Record<RoleType, string>> = {
		'good-politician': goodPoliticianImg,
		'corrupt-politician': badPoliticianImg,
		lawyer: lawyerImg,
		ombudsperson: ombudspersonImg,
		coa: coaImg,
		citizen: citizenImg
	};

	const roleImage = $derived(role ? roleImageMap[role.type] : undefined);

	function handleClose() {
		open = false;
		onClose();
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content
		class="max-w-lg border-0 bg-transparent p-0 shadow-none sm:max-w-xl"
		showCloseButton={false}
	>
		<Dialog.Title class="sr-only">{role?.name ?? 'Role'}</Dialog.Title>

		<div class="flex flex-col items-center gap-4">
			{#if roleImage}
				<img
					src={roleImage}
					alt={role?.name ?? 'Role'}
					class="block h-auto w-full max-h-[80vh] object-contain"
				/>
			{/if}

			<Button onclick={handleClose} size="lg" class="brand-label w-full max-w-sm">
				I Understand My Role
			</Button>
		</div>
	</Dialog.Content>
</Dialog.Root>
