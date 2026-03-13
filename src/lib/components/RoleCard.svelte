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

	const alignmentConfig = $derived(
		{
			good: {
				gradient: 'from-emerald-500/20 via-emerald-500/10 to-transparent',
				border: 'border-emerald-500/30',
				badge: 'bg-emerald-500/20 text-emerald-400',
				icon: 'text-emerald-400',
				glow: 'shadow-emerald-500/20'
			},
			corrupt: {
				gradient: 'from-red-500/20 via-red-500/10 to-transparent',
				border: 'border-red-500/30',
				badge: 'bg-red-500/20 text-red-400',
				icon: 'text-red-400',
				glow: 'shadow-red-500/20'
			},
			neutral: {
				gradient: 'from-blue-500/20 via-blue-500/10 to-transparent',
				border: 'border-blue-500/30',
				badge: 'bg-blue-500/20 text-blue-400',
				icon: 'text-blue-400',
				glow: 'shadow-blue-500/20'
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
							<Card.Title class="text-xl">{role.name}</Card.Title>
							<span
								class={cn(
									'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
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
					<p class="font-semibold">{role.name}</p>
					<span
						class={cn(
							'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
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
				<p class="text-sm text-muted-foreground leading-relaxed">
					{role.description}
				</p>

				{#if showAbilities && role.abilities.length > 0}
					<div class="space-y-2">
						<h4 class="text-sm font-semibold text-foreground">Abilities</h4>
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
