/**
 * Ability flow — Phase 2: server-authoritative.
 *
 * Admin actions (jail, auto-jail, hitman, silence coa, nakaw, send audit) all
 * become wsClient.sendGameCommand(...). Players submit night actions via
 * commands too. Receivers mirror server broadcasts into local state.
 */
import type {
	GameState,
	PlayerGameState,
	WinResult,
	CoaReport
} from '$lib/types/game';
import { wsClient } from '$lib/services/ws-client.svelte';
import { roomStore } from '$lib/stores/room.svelte';
import type { SpectatorEvent } from '$lib/services/peer-types';

export interface AbilityDeps {
	saveGameSession: () => void;
	broadcastTrackerUpdate: () => void;
	triggerWinIfMet: () => WinResult | null;
	spendCorruptionFund: (amount: number) => boolean;
	spendPublicSpending: (amount: number) => boolean;
	emitSpectator: (event: SpectatorEvent) => void;
}

export function createAbilityActions(state: GameState, _deps: AbilityDeps) {
	// --- Nakaw / night action (player-submitted) ---

	function submitNightAction(_approveSteal: boolean): void {
		state.showNightAction = false;
		// Phase 2: the unanimous-vote flow is removed — admin presses
		// "execute nakaw" directly. This is kept as a no-op for back-compat
		// in case any UI still wires to it.
	}

	function recordStealVote(_participantId: string, _approve: boolean): 'approved' | 'rejected' | null {
		// No-op in Phase 2.
		return null;
	}

	function closeNightAction(): void {
		state.showNightAction = false;
	}

	// --- Admin abilities ---

	function applyHitman(targetId: string): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-hitman', targetId });
		return true;
	}

	function applySilenceCoa(): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-silence-coa' });
		return true;
	}

	function jailPlayer(targetId: string): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-jail-player', targetId });
		return true;
	}

	function executeAutoJail(targetId: string): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-auto-jail', targetId });
		return true;
	}

	function announceKaban(): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-announce-kaban' });
	}

	function sendAuditToCoa(): boolean {
		if (!roomStore.isAdmin) return false;
		wsClient.sendGameCommand({ kind: 'admin-send-coa-audit' });
		return true;
	}

	function executeNakaw(confirmed: boolean): void {
		if (!roomStore.isAdmin || !confirmed) return;
		wsClient.sendGameCommand({ kind: 'admin-execute-nakaw' });
	}

	function clearStealVotes(): void {
		// No-op in Phase 2 — server owns the steal flow.
	}

	// --- Receivers ---

	function receivePlayerJailed(
		_participantId: string,
		playerStates: Record<string, PlayerGameState>
	): void {
		state.playerStates = playerStates;
	}

	function receiveCoaSilenced(): void {
		state.coaSilencedThisYear = true;
	}

	function receiveCoaAudit(report: CoaReport): void {
		state.coaInbox = [...state.coaInbox, report];
		state.showCoaInbox = true;
	}

	function closeCoaInbox(): void {
		state.showCoaInbox = false;
	}

	return {
		clearStealVotes,
		recordStealVote,
		submitNightAction,
		closeNightAction,
		executeNakaw,
		applyHitman,
		applySilenceCoa,
		jailPlayer,
		receivePlayerJailed,
		executeAutoJail,
		announceKaban,
		sendAuditToCoa,
		receiveCoaSilenced,
		receiveCoaAudit,
		closeCoaInbox
	};
}
