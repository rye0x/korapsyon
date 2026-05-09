<script lang="ts">
	import type { Role } from '$lib/types/game';
	import { cn } from '$lib/utils';
	import * as Card from '$lib/components/ui/card';
	import Shield from '@lucide/svelte/icons/shield';
	import ShieldAlert from '@lucide/svelte/icons/shield-alert';
	import User from '@lucide/svelte/icons/user';
	import Scale from '@lucide/svelte/icons/scale';
	import Search from '@lucide/svelte/icons/search';
	import FileSearch from '@lucide/svelte/icons/file-search';
	import Users from '@lucide/svelte/icons/users';

	interface Props {
		role: Role;
		showAbilities?: boolean;
		compact?: boolean;
		class?: string;
	}

	let { role, showAbilities = true, compact = false, class: className }: Props = $props();

	// Brand-aligned semantics: emerald (good), crimson (corrupt), indigo (neutral)
	const alignmentConfig = $derived(
		{
			good: {
				gradient: 'from-emerald-700/15 via-emerald-700/5 to-transparent',
				border: 'border-emerald-700/30',
				badge: 'bg-emerald-700/12 text-emerald-700',
				icon: 'text-emerald-700',
				glow: 'shadow-emerald-700/15'
			},
			corrupt: {
				gradient:
					'from-[color:var(--color-brand-crimson)]/20 via-[color:var(--color-brand-crimson)]/8 to-transparent',
				border: 'border-[color:var(--color-brand-crimson)]/35',
				badge:
					'bg-[color:var(--color-brand-crimson)]/12 text-[color:var(--color-brand-crimson)]',
				icon: 'text-[color:var(--color-brand-crimson)]',
				glow: 'shadow-[color:var(--color-brand-crimson)]/15'
			},
			neutral: {
				gradient:
					'from-[color:var(--color-brand-indigo)]/18 via-[color:var(--color-brand-indigo)]/8 to-transparent',
				border: 'border-[color:var(--color-brand-indigo)]/35',
				badge: 'bg-[color:var(--color-brand-indigo)]/12 text-[color:var(--color-brand-indigo)]',
				icon: 'text-[color:var(--color-brand-indigo)]',
				glow: 'shadow-[color:var(--color-brand-indigo)]/15'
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
	<div
		class={cn(
			'absolute inset-0 bg-gradient-to-br opacity-50',
			alignmentConfig.gradient
		)}
	></div>

	<div class="relative z-10">
		{#if !compact}
			<Card.Header class="pb-2">
				<div class="flex items-start justify-between">
					<div class="flex items-center gap-3">
						<div
							class={cn(
								'flex h-12 w-12 items-center justify-center rounded-full bg-background/80 backdrop-blur',
								alignmentConfig.border
							)}
						>
							{#if role.type === 'good-politician'}
								<Shield class={cn('h-6 w-6', alignmentConfig.icon)} />
							{:else if role.type === 'corrupt-politician'}
								<ShieldAlert class={cn('h-6 w-6', alignmentConfig.icon)} />
							{:else if role.type === 'lawyer'}
								<Scale class={cn('h-6 w-6', alignmentConfig.icon)} />
							{:else if role.type === 'ombudsperson'}
								<Search class={cn('h-6 w-6', alignmentConfig.icon)} />
							{:else if role.type === 'coa'}
								<FileSearch class={cn('h-6 w-6', alignmentConfig.icon)} />
							{:else if role.type === 'citizen'}
								<Users class={cn('h-6 w-6', alignmentConfig.icon)} />
							{:else}
								<User class={cn('h-6 w-6', alignmentConfig.icon)} />
							{/if}
						</div>
						<div>
							<Card.Title class="brand-display text-2xl">{role.name}</Card.Title>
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
				</div>
			</Card.Header>
		{:else}
			<div class="flex items-center gap-3 p-4">
				<div
					class={cn(
						'flex h-10 w-10 items-center justify-center rounded-full bg-background/80',
						alignmentConfig.border
					)}
				>
					{#if role.type === 'good-politician'}
						<Shield class={cn('h-5 w-5', alignmentConfig.icon)} />
					{:else if role.type === 'corrupt-politician'}
						<ShieldAlert class={cn('h-5 w-5', alignmentConfig.icon)} />
					{:else if role.type === 'lawyer'}
						<Scale class={cn('h-5 w-5', alignmentConfig.icon)} />
					{:else if role.type === 'ombudsperson'}
						<Search class={cn('h-5 w-5', alignmentConfig.icon)} />
					{:else if role.type === 'coa'}
						<FileSearch class={cn('h-5 w-5', alignmentConfig.icon)} />
					{:else if role.type === 'citizen'}
						<Users class={cn('h-5 w-5', alignmentConfig.icon)} />
					{:else}
						<User class={cn('h-5 w-5', alignmentConfig.icon)} />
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

		{#if !compact}
			<Card.Content class="space-y-4">
				<p class="text-foreground/80 text-sm leading-relaxed italic">
					{role.description}
				</p>

				{#if showAbilities && role.abilities.length > 0}
					<div class="space-y-2">
						<h4 class="brand-label text-foreground text-xs">Abilities</h4>
						<ul class="space-y-1.5">
							{#each role.abilities as ability}
								<li class="flex items-start gap-2 text-sm text-muted-foreground">
									<span class={cn('mt-1.5 h-1.5 w-1.5 rounded-full flex-shrink-0', alignmentConfig.badge.replace('text-', 'bg-').split(' ')[0])}></span>
									<span>{ability}</span>
								</li>
							{/each}
						</ul>
					</div>
				{/if}
			</Card.Content>
		{/if}
	</div>
</Card.Root>
