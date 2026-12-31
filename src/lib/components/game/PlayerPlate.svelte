<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { RoleType } from '$lib/types/game';
	import { cardLayers, cardTheme } from '$lib/tcg';

	interface Props {
		name: string;
		/** Leave out wherever other players can see the screen. */
		role?: RoleType;
		/** Role name, seat status and so on. */
		note?: string;
		state?: 'active' | 'suspended' | 'eliminated' | 'offline';
		/** Buttons at the end of the plate. */
		children?: Snippet;
	}

	let { name, role, note, state = 'active', children }: Props = $props();
</script>

<div class="plate {role ? cardTheme(role) : ''} {state}">
	{#if role}
		<span class="art" aria-hidden="true"
			><img src={cardLayers(role).figure} alt="" loading="lazy" /></span
		>
	{/if}
	<div class="text">
		<span class="name">{name}</span>
		{#if note}<span class="note">{note}</span>{/if}
	</div>
	{@render children?.()}
</div>

<style>
	.plate {
		--tone: #26313a;
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: 3.25rem;
		padding-inline: 0.75rem 0.25rem;
		overflow: hidden;
		border-left: 4px solid var(--tone);
		border-radius: 0.3rem;
		background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 55%, #0b1015), #0f151a 72%);
	}

	.good {
		--tone: #2f62a8;
	}

	.corrupt {
		--tone: #b3181f;
	}

	.art {
		flex: none;
		align-self: end;
		width: 2.75rem;
		height: 2.9rem;
	}

	.art img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: 50% 100%;
	}

	.text {
		display: grid;
		flex: 1;
		min-width: 0;
		padding-block: 0.3rem;
	}

	.name {
		overflow: hidden;
		font-family: var(--font-display);
		font-size: 1.25rem;
		font-weight: 800;
		line-height: 1.05;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.note {
		overflow: hidden;
		color: rgb(233 226 211 / 0.78);
		font-size: 0.875rem;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.suspended .art,
	.eliminated .art,
	.eliminated .name {
		opacity: 0.5;
	}

	.suspended {
		background:
			repeating-linear-gradient(90deg, rgb(5 8 11 / 0.85) 0 5px, transparent 5px 24px),
			linear-gradient(90deg, color-mix(in srgb, var(--tone) 40%, #0b1015), #0f151a);
	}

	.eliminated {
		background: #0b1014;
	}

	.eliminated .name {
		text-decoration: line-through;
	}

	.offline .name {
		opacity: 0.6;
	}
</style>
