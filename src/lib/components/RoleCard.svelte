<script lang="ts">
	import type { Role, RoleType } from '$lib/types/game';
	import { cn } from '$lib/utils';
	import * as Card from '$lib/components/ui/card';
	import ShieldAlert from '@lucide/svelte/icons/shield-alert';
	import goodPoliticianImg from '$lib/assets/character/GoodPolitician.png';
	import badPoliticianImg from '$lib/assets/character/BadPolitician.png';
	import lawyerImg from '$lib/assets/character/Lawyer.png';
	import ombudspersonImg from '$lib/assets/character/Ombudsperson.png';
	import coaImg from '$lib/assets/character/COA.png';
	import citizenImg from '$lib/assets/character/Citizen.png';

	interface Props {
		role: Role;
		compact?: boolean;
		class?: string;
	}

	let { role, compact = false, class: className }: Props = $props();

	const roleImageMap: Partial<Record<RoleType, string>> = {
		'good-politician': goodPoliticianImg,
		'corrupt-politician': badPoliticianImg,
		lawyer: lawyerImg,
		ombudsperson: ombudspersonImg,
		coa: coaImg,
		citizen: citizenImg
	};

	const roleImage = $derived(roleImageMap[role.type]);

	// Brand-aligned semantics: emerald (good), crimson (corrupt), indigo (neutral)
	const alignmentConfig = $derived(
		{
			good: {
				border: 'border-emerald-700/30',
				badge: 'bg-emerald-700/12 text-emerald-700',
				icon: 'text-emerald-700',
				glow: 'shadow-emerald-700/15',
				portraitBg:
					'bg-[radial-gradient(ellipse_at_center,rgba(4,120,87,0.18),rgba(245,241,228,0.4)_70%)]'
			},
			corrupt: {
				border: 'border-[color:var(--color-brand-crimson)]/35',
				badge:
					'bg-[color:var(--color-brand-crimson)]/12 text-[color:var(--color-brand-crimson)]',
				icon: 'text-[color:var(--color-brand-crimson)]',
				glow: 'shadow-[color:var(--color-brand-crimson)]/15',
				portraitBg:
					'bg-[radial-gradient(ellipse_at_center,rgba(107,42,34,0.22),rgba(245,241,228,0.4)_70%)]'
			},
			neutral: {
				border: 'border-[color:var(--color-brand-indigo)]/35',
				badge: 'bg-[color:var(--color-brand-indigo)]/12 text-[color:var(--color-brand-indigo)]',
				icon: 'text-[color:var(--color-brand-indigo)]',
				glow: 'shadow-[color:var(--color-brand-indigo)]/15',
				portraitBg:
					'bg-[radial-gradient(ellipse_at_center,rgba(44,50,112,0.18),rgba(245,241,228,0.4)_70%)]'
			}
		}[role.alignment]
	);

	const alignmentLabel = $derived(
		{
			good: 'Good',
			corrupt: 'Corrupt',
			neutral: 'Neutral'
		}[role.alignment]
	);
</script>

<Card.Root
	class={cn(
		'relative overflow-hidden transition-all duration-300',
		alignmentConfig.border,
		'hover:shadow-lg',
		alignmentConfig.glow,
		compact ? 'p-0' : '',
		className
	)}
>
	<div class="relative z-10">
		{#if !compact}
			<!-- Portrait card: image + name + alignment only. No description/abilities here. -->
			<div
				class={cn(
					'relative flex w-full items-center justify-center overflow-hidden border-b',
					alignmentConfig.border,
					alignmentConfig.portraitBg
				)}
			>
				<div class="aspect-[4/3] w-full max-h-72 sm:max-h-80">
					{#if roleImage}
						<img
							src={roleImage}
							alt={role.name}
							class="h-full w-full object-contain p-4"
							loading="lazy"
						/>
					{:else}
						<div class="flex h-full w-full items-center justify-center">
							<ShieldAlert class={cn('h-24 w-24', alignmentConfig.icon)} />
						</div>
					{/if}
				</div>

				<span
					class={cn(
						'brand-label absolute top-3 right-3 inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem] backdrop-blur',
						alignmentConfig.badge
					)}
				>
					{alignmentLabel}
				</span>
			</div>

			<Card.Header class="py-3">
				<Card.Title class="brand-display text-center text-2xl">{role.name}</Card.Title>
			</Card.Header>
		{:else}
			<div class="flex items-center gap-3 p-4">
				<div
					class={cn(
						'flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-background/80',
						alignmentConfig.border
					)}
				>
					{#if roleImage}
						<img
							src={roleImage}
							alt={role.name}
							class="h-full w-full object-cover"
							loading="lazy"
						/>
					{:else}
						<ShieldAlert class={cn('h-5 w-5', alignmentConfig.icon)} />
					{/if}
				</div>
				<div>
					<p class="brand-display text-base">{role.name}</p>
					<span
						class={cn(
							'brand-label inline-flex items-center rounded-full px-2 py-0.5 text-[0.65rem]',
							alignmentConfig.badge
						)}
					>
						{alignmentLabel}
					</span>
				</div>
			</div>
		{/if}
	</div>
</Card.Root>
