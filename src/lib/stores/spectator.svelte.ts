import type { SpectatorEvent } from '$lib/services/peer-types';

function createSpectatorStore() {
	let activeEvent = $state<SpectatorEvent | null>(null);

	function enqueue(event: SpectatorEvent): void {
		activeEvent = event;
	}

	function clear(): void {
		activeEvent = null;
	}

	return {
		get activeEvent() { return activeEvent; },
		enqueue,
		clear
	};
}

export const spectatorStore = createSpectatorStore();
