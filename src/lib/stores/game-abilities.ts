import type {
	GameState,
	PlayerGameState,
	PlayerRole,
	WinResult,
	CoaReport,
	AuditEntry
} from '$lib/types/game';
import { computeAbilityCosts, BALANCE } from '$lib/types/game';
import type { SpectatorEvent } from '$lib/services/peer-types';
import { wsClient as peerService } from '$lib/services/ws-client.svelte';
import { roomStore } from '$lib/stores/room.svelte';

export interface AbilityDeps {
	saveGameSession: () => void;
	broadcastTrackerUpdate: () => void;
	triggerWinIfMet: () => WinResult | null;
	spendCorruptionFund: (amount: number) => boolean;
	spendPublicSpending: (amount: number) => boolean;
	emitSpectator: (event: SpectatorEvent) => void;
}

export function createAbilityActions(state: GameState, deps: AbilityDeps) {
	const { saveGameSession, broadcastTrackerUpdate, triggerWinIfMet, spendCorruptionFund, spendPublicSpending, emitSpectator } = deps;

	// Ephemeral Nakaw consensus votes — not persisted, cleared each year
	const pendingStealVotes = new Map<string, boolean>();

	function getFreeCorrupt(): PlayerRole[] {
		return state.playerRoles.filter((pr) => {
			if (pr.role.type !== 'corrupt-politician') return false;
			const ps = state.playerStates[pr.participantId];
			return !ps || ps.status === 'active';
		});
	}

	// --- Nakaw (steal) consensus ---

	function recordStealVote(participantId: string, approve: boolean): 'approved' | 'rejected' | null {
		if (!roomStore.isAdmin) return null;
		pendingStealVotes.set(participantId, approve);

		const freeCorrupt = getFreeCorrupt();
		if (freeCorrupt.length === 0) return null;

		for (const pr of freeCorrupt) {
			if (!pendingStealVotes.has(pr.participantId)) return null;
		}

		const allApproved = freeCorrupt.every((pr) => pendingStealVotes.get(pr.participantId) === true);
		pendingStealVotes.clear();

		if (!allApproved) return 'rejected';

		const amount = Math.min(freeCorrupt.length, state.trackers.kabanNgBayan);
		state.stealThisYear = amount;
		state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - amount);
		state.trackers.corruptionFund += amount;

		saveGameSession();
		triggerWinIfMet();
		broadcastTrackerUpdate();
		return 'approved';
	}

	function submitNightAction(approveSteal: boolean): void {
		const localId = roomStore.localParticipant?.id;
		const localName = roomStore.localParticipant?.name;
		if (!localId || !localName) return;

		state.showNightAction = false;

		peerService.broadcast({
			type: 'night-action-submitted',
			payload: { participantId: localId, participantName: localName, approveSteal },
			timestamp: Date.now()
		});
	}

	function closeNightAction(): void {
		state.showNightAction = false;
	}

	// --- Abilities: Hitman (Tokhang), Silence COA (Suhol) ---

	function applyHitman(targetId: string): boolean {
		if (!roomStore.isAdmin) return false;

		const ps = state.playerStates[targetId];
		if (!ps || ps.status === 'eliminated') return false;
		if (state.lawyerProtectedId === targetId) return false;

		const { HITMAN_COST } = computeAbilityCosts(
			state.trackers.publicSpendingTarget,
			state.trackers.corruptionFundTarget
		);
		if (!spendCorruptionFund(HITMAN_COST)) return false;

		ps.status = 'eliminated';
		ps.strikes = 2;

		saveGameSession();

		peerService.broadcast({
			type: 'player-jailed',
			payload: { participantId: targetId, playerStates: state.playerStates, reason: 'hitman' },
			timestamp: Date.now()
		});

		triggerWinIfMet();
		emitSpectator({ type: 'crisis', message: 'May mahalagang opisyal na bigla na lang nawala… kahit saan, may biglaang nawawala sa bayan.' });
		return true;
	}

	function applySilenceCoa(): boolean {
		if (!roomStore.isAdmin) return false;
		if (!spendCorruptionFund(BALANCE.SILENCE_COA_COST)) return false;

		state.coaSilencedThisYear = true;

		// Suhol reduces steal by up to the cost paid, refunding to Kaban ng Bayan
		if (state.stealThisYear > 0) {
			const reduction = Math.min(state.stealThisYear, BALANCE.SILENCE_COA_COST);
			state.stealThisYear -= reduction;
			state.trackers.kabanNgBayan += reduction;
			broadcastTrackerUpdate();
		}

		saveGameSession();

		const coaPlayer = state.playerRoles.find((pr) => pr.role.type === 'coa');
		if (coaPlayer) {
			const participant = roomStore.participants.find((p) => p.id === coaPlayer.participantId);
			if (participant?.peerId) {
				const conn = peerService.getConnection(participant.peerId);
				if (conn) {
					peerService.sendMessageToConn(conn, {
						type: 'coa-silenced',
						payload: { year: state.trackers.year },
						timestamp: Date.now()
					});
				}
			}
		}
		return true;
	}

	// --- Jail system ---

	function jailPlayer(participantId: string): boolean {
		if (!roomStore.isAdmin) return false;

		const ps = state.playerStates[participantId];
		if (!ps || ps.status === 'eliminated') return false;

		ps.strikes += 1;

		if (ps.strikes === 1) {
			ps.status = 'suspended';
			ps.jailYearsRemaining = BALANCE.JAIL_SUSPENSION_YEARS;
		} else {
			ps.status = 'eliminated';
			ps.jailYearsRemaining = 0;
		}

		saveGameSession();

		peerService.broadcast({
			type: 'player-jailed',
			payload: { participantId, playerStates: state.playerStates, reason: 'jail' },
			timestamp: Date.now()
		});

		triggerWinIfMet();
		emitSpectator({ type: 'crisis', message: 'May na-suspende sa puwesto! Pamasyal muna sa palengke, balikan na lang ang opisina mamaya.' });
		return true;
	}

	function receivePlayerJailed(_participantId: string, playerStates: Record<string, PlayerGameState>): void {
		state.playerStates = playerStates;
		saveGameSession();
	}

	function executeAutoJail(targetId: string): boolean {
		if (!roomStore.isAdmin) return false;

		const ps = state.playerStates[targetId];
		if (!ps || ps.status === 'eliminated') return false;

		const { AUTO_JAIL_COST } = computeAbilityCosts(
			state.trackers.publicSpendingTarget,
			state.trackers.corruptionFundTarget
		);
		if (!spendPublicSpending(AUTO_JAIL_COST)) return false;
		return jailPlayer(targetId);
	}

	// --- Kaban ng Bayan announcement ---

	function announceKaban(): void {
		if (!roomStore.isAdmin) return;
		peerService.broadcast({
			type: 'kaban-announcement',
			payload: { kabanNgBayan: state.trackers.kabanNgBayan },
			timestamp: Date.now()
		});
	}

	// --- COA audit ---

	function sendAuditToCoa(): boolean {
		if (!roomStore.isAdmin) return false;

		const coaPlayer = state.playerRoles.find((pr) => pr.role.type === 'coa');
		if (!coaPlayer) return false;

		const participant = roomStore.participants.find((p) => p.id === coaPlayer.participantId);
		if (!participant?.peerId) return false;

		const conn = peerService.getConnection(participant.peerId);
		if (!conn) return false;

		const lastProject = state.project.selectedProject;

		let kickbackOccurred = false;
		if (lastProject && state.project.result === 'success') {
			for (const vote of state.project.votes) {
				const playerRole = state.playerRoles.find((pr) => pr.participantId === vote.participantId);
				if (playerRole?.role.type === 'corrupt-politician') {
					kickbackOccurred = true;
					break;
				}
			}
		}

		const report: CoaReport = {
			year: state.trackers.year,
			projectName: lastProject?.name ?? 'No project last year',
			kickbackOccurred,
			silenced: state.coaSilencedThisYear
		};

		const auditEntry: AuditEntry = {
			year: state.trackers.year,
			projectName: lastProject?.name ?? 'No project last year',
			kickbackOccurred
		};
		state.audits = [...state.audits, auditEntry];

		peerService.sendMessageToConn(conn, {
			type: 'coa-audit',
			payload: { report },
			timestamp: Date.now()
		});

		saveGameSession();
		return true;
	}

	function receiveCoaSilenced(): void {
		state.coaSilencedThisYear = true;
		saveGameSession();
	}

	function receiveCoaAudit(report: CoaReport): void {
		state.coaInbox = [...state.coaInbox, report];
		state.showCoaInbox = true;
		saveGameSession();
	}

	function closeCoaInbox(): void {
		state.showCoaInbox = false;
	}

	// --- Nakaw (admin-only, replaces player-driven consensus) ---

	function executeNakaw(confirmed: boolean): void {
		if (!roomStore.isAdmin) return;
		if (!confirmed) return;

		const freeCorrupt = getFreeCorrupt();
		if (freeCorrupt.length === 0) return;

		const amount = Math.min(freeCorrupt.length, state.trackers.kabanNgBayan);
		state.stealThisYear = amount;
		if (amount > 0) {
			state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - amount);
			state.trackers.corruptionFund += amount;
		}

		saveGameSession();
		broadcastTrackerUpdate();
		triggerWinIfMet();
		emitSpectator({ type: 'political-move', message: 'May lihim na kamay sa Kaban ng Bayan… parang ipis — walang nakakakita pero alam mong meron.' });
	}

	function clearStealVotes(): void {
		pendingStealVotes.clear();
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
