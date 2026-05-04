import type { ExportedGameState } from '$lib/types/game';

interface GameSnapshot {
	id: string;
	takenAt: number;
	label: string;
	state: ExportedGameState;
}

const MAX_SNAPSHOTS = 10;
const UNDO_WINDOW_MS = 30_000;

function createSnapshotStore() {
	let snapshots = $state<GameSnapshot[]>([]);

	function takeSnapshot(gameState: ExportedGameState, label: string): string {
		const snapshot: GameSnapshot = {
			id: crypto.randomUUID(),
			takenAt: Date.now(),
			label,
			state: JSON.parse(JSON.stringify(gameState)) as ExportedGameState
		};
		snapshots = [snapshot, ...snapshots].slice(0, MAX_SNAPSHOTS);
		return snapshot.id;
	}

	function popLatest(): GameSnapshot | null {
		if (snapshots.length === 0) return null;
		const [latest, ...rest] = snapshots;
		snapshots = rest;
		return latest;
	}

	function getCanUndo(): boolean {
		const latest = snapshots[0];
		if (!latest) return false;
		return Date.now() - latest.takenAt <= UNDO_WINDOW_MS;
	}

	function clear(): void {
		snapshots = [];
	}

	return {
		get snapshots() { return snapshots; },
		get canUndo() { return getCanUndo(); },
		get latestLabel() { return snapshots[0]?.label ?? null; },
		takeSnapshot,
		popLatest,
		clear
	};
}

export const snapshotStore = createSnapshotStore();
