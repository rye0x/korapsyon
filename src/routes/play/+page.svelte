<script lang="ts">
	import RoomLobby from '$lib/components/RoomLobby.svelte';
	import HeroLayout from '$lib/components/HeroLayout.svelte';
	import { Toaster } from '$lib/components/ui/sonner';
</script>

<Toaster position="top-center" />

<HeroLayout>
	<RoomLobby />
</HeroLayout>
