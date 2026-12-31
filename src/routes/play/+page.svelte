<script lang="ts">
	import GameMenu from '$lib/components/GameMenu.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
</script>

<Toaster position="top-center" />

<GameMenu intro={false} />
