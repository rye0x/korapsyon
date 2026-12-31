/**
 * Game store — Phase 2: server-authoritative.
 *
 * State mutations come from server broadcasts (wired in routes/room/[code]/+page.svelte).
 * Admin actions are thin shims that send `game-command` envelopes to the server.
 *
 * The store no longer schedules its own banners or computes win conditions —
 * the server emits the matching peer messages and the client just reflects them.
 */
import { browser } from '$app/environment';
import { wsClient } from '$lib/services/ws-client.svelte';
import { roomStore } from '$lib/stores/room.svelte';
import type {
	Role,
	RoleType,
	PlayerRole,
	GamePhase,
	AdminMessage,
	ProjectCard,
	ProjectState,
	ProjectPhase,
	CommitteeVote,
	VoteChoice,
	PlayerGameState,
	Trackers,
	AuditEntry,
	CoaReport,
	WinResult,
	GameState,
	ExportedGameState,
	GameEvent
} from '$lib/types/game';
import { computeAbilityCosts } from '$lib/types/game';
import type { Participant } from '$lib/types/game';
import {
	MIN_PLAYERS as _MIN_PLAYERS,
	MAX_PLAYERS as _MAX_PLAYERS,
	FIXED_ROLES_COUNT as _FIXED_ROLES_COUNT,
	DEFAULT_PROJECT_STATE,
	DEFAULT_TRACKERS,
	ROLES as _ROLES,
	PRESIDENT_INFO as _PRESIDENT_INFO
} from './game-data';
import { createProjectActions } from './game-project';
import { createAbilityActions } from './game-abilities';

export type {
	Role,
	RoleType,
	PlayerRole,
	GamePhase,
	AdminMessage,
	ProjectCard,
	ProjectState,
	ProjectPhase,
	CommitteeVote,
	VoteChoice,
	PlayerGameState,
	Trackers,
	AuditEntry,
	CoaReport,
	WinResult,
	GameState
};

export const ROLES = _ROLES;
export const PRESIDENT_INFO = _PRESIDENT_INFO;
export const MIN_PLAYERS = _MIN_PLAYERS;
export const MAX_PLAYERS = _MAX_PLAYERS;
export const FIXED_ROLES_COUNT = _FIXED_ROLES_COUNT;

const GAME_SESSION_KEY = 'game_session';

interface StoredGameSession {
	roomCode: string;
	phase: GamePhase;
	localRole: Role | null;
	round: number;
	presidentId: string | null;
	presidentTermStartYear: number | null;
	playerRoles: PlayerRole[];
	project: ProjectState;
	trackers: Trackers;
	playerStates: Record<string, PlayerGameState>;
	audits: AuditEntry[];
	coaInbox: CoaReport[];
	stealThisYear: number;
	coaSilencedThisYear: boolean;
	winCondition: WinResult | null;
}

function createInitialState(): GameState {
	return {
		phase: 'lobby',
		playerRoles: [],
		localRole: null,
		round: 0,
		isStarting: false,
		showRoleReveal: false,
		presidentId: null,
		presidentTermStartYear: null,
		showPresidentReveal: false,
		incomingMessage: null,
		project: { ...DEFAULT_PROJECT_STATE },
		trackers: { ...DEFAULT_TRACKERS },
		playerStates: {},
		audits: [],
		coaInbox: [],
		stealThisYear: 0,
		coaSilencedThisYear: false,
		lawyerProtectedId: null,
		gameLog: [],
		winCondition: null,
		showNightAction: false,
		showCoaInbox: false,
		cinematicOverlay: null
	};
}

function createGameStore() {
	const state = $state<GameState>(createInitialState());

	function resetGameState(): void {
		Object.assign(state, createInitialState());
	}

	// --- Local session persistence (UI only; the server is the real source) ---

	function saveGameSession(): void {
		if (browser && state.phase !== 'lobby' && roomStore.code) {
			const session: StoredGameSession = {
				roomCode: roomStore.code,
				phase: state.phase,
				localRole: state.localRole,
				round: state.round,
				presidentId: state.presidentId,
				presidentTermStartYear: state.presidentTermStartYear,
				playerRoles: state.playerRoles,
				project: state.project,
				trackers: state.trackers,
				playerStates: state.playerStates,
				audits: state.audits,
				coaInbox: state.coaInbox,
				stealThisYear: state.stealThisYear,
				coaSilencedThisYear: state.coaSilencedThisYear,
				winCondition: state.winCondition
			};
			sessionStorage.setItem(GAME_SESSION_KEY, JSON.stringify(session));
		}
	}

	function loadGameSession(): StoredGameSession | null {
		if (!browser) return null;
		const stored = sessionStorage.getItem(GAME_SESSION_KEY);
		if (!stored) return null;
		try {
			return JSON.parse(stored) as StoredGameSession;
		} catch {
			return null;
		}
	}

	function clearGameSession(): void {
		if (browser) sessionStorage.removeItem(GAME_SESSION_KEY);
	}

	function restoreGameSession(): boolean {
		const session = loadGameSession();
		if (session && session.roomCode && session.roomCode !== roomStore.code) {
			clearGameSession();
			resetGameState();
			return false;
		}
		if (session && session.phase !== 'lobby') {
			state.phase = session.phase;
			state.localRole = session.localRole;
			state.round = session.round;
			state.presidentId = session.presidentId ?? null;
			state.presidentTermStartYear = session.presidentTermStartYear ?? null;
			state.playerRoles = session.playerRoles ?? [];
			state.project = session.project ?? { ...DEFAULT_PROJECT_STATE };
			state.trackers = session.trackers ?? { ...DEFAULT_TRACKERS };
			state.playerStates = session.playerStates ?? {};
			state.audits = session.audits ?? [];
			state.coaInbox = session.coaInbox ?? [];
			state.stealThisYear = session.stealThisYear ?? 0;
			state.coaSilencedThisYear = session.coaSilencedThisYear ?? false;
			state.winCondition = session.winCondition ?? null;
			return true;
		}
		return false;
	}

	// --- Helpers ---

	function getPlayersExcludingAdmin(): Participant[] {
		return roomStore.participants.filter((p) => !p.isAdmin && !p.isSpectator);
	}

	function getPlayerCount(): number {
		return getPlayersExcludingAdmin().length;
	}

	function canStartGame(): boolean {
		const playerCount = getPlayerCount();
		return playerCount >= MIN_PLAYERS && playerCount <= MAX_PLAYERS;
	}

	function getPlayersNeeded(): number {
		const playerCount = getPlayerCount();
		if (playerCount >= MIN_PLAYERS) return 0;
		return MIN_PLAYERS - playerCount;
	}

	function getActivePlayers(): PlayerRole[] {
		return state.playerRoles.filter((pr) => {
			const ps = state.playerStates[pr.participantId];
			return !ps || ps.status === 'active';
		});
	}

	function getFreeCorruptCount(): number {
		return state.playerRoles.filter((pr) => {
			const ps = state.playerStates[pr.participantId];
			return pr.role.type === 'corrupt-politician' && (!ps || ps.status === 'active');
		}).length;
	}

	// --- No-ops kept for compat — server handles real broadcast ---

	function broadcastTrackerUpdate(): void {
		/* server-authoritative now */
	}

	function emitSpectatorNoop(): void {
		/* server-authoritative now */
	}

	function triggerWinIfMet(): WinResult | null {
		return null;
	}

	// --- Sub-modules ---

	const project = createProjectActions(state, {
		saveGameSession,
		broadcastTrackerUpdate,
		triggerWinIfMet,
		emitSpectator: emitSpectatorNoop
	});
	const abilities = createAbilityActions(state, {
		saveGameSession,
		broadcastTrackerUpdate,
		triggerWinIfMet,
		spendCorruptionFund: () => false,
		spendPublicSpending: () => false,
		emitSpectator: emitSpectatorNoop
	});

	// --- Admin actions (forwarded to server) ---

	function startGame(
		roleAssignments?: Array<{ participantId: string; roleType: RoleType }>
	): boolean {
		if (!roomStore.isAdmin || !canStartGame()) return false;
		state.isStarting = true;
		wsClient.sendGameCommand({ kind: 'admin-start-game', roleAssignments });
		// Server validates and broadcasts game-start; isStarting clears on receive.
		return true;
	}

	function setPresident(participantId: string): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-set-president', participantId });
	}

	function endPresidency(): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-end-presidency' });
	}

	function sendAdminMessage(toParticipantId: string, toName: string, message: string): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({
			kind: 'admin-send-message',
			toParticipantId,
			toName,
			message
		});
	}

	function advanceYear(): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-advance-year' });
	}

	function enterDayPhase(): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-enter-phase', phase: 'day' });
	}

	function enterNightPhase(): void {
		if (!roomStore.isAdmin) return;
		wsClient.sendGameCommand({ kind: 'admin-enter-phase', phase: 'night' });
	}

	function changePlayerRole(participantId: string, newRoleType: RoleType): boolean {
		if (!roomStore.isAdmin) return false;
		if (wsClient.status !== 'connected') return false;
		wsClient.sendGameCommand({ kind: 'admin-change-role', participantId, newRoleType });
		// The server tells only the affected player, so keep the moderator's list in step.
		state.playerRoles = state.playerRoles.map((pr) =>
			pr.participantId === participantId ? { ...pr, role: ROLES[newRoleType] } : pr
		);
		return true;
	}

	// --- Receivers (called from routes/room/[code] when server broadcasts arrive) ---

	function receiveGameStart(roleAssignments: PlayerRole[]): void {
		state.playerRoles = roleAssignments;
		state.phase = 'role-reveal';
		state.round = 1;
		state.isStarting = false;
		const localParticipantId = roomStore.localParticipant?.id;
		if (localParticipantId) {
			const myRole = roleAssignments.find((r) => r.participantId === localParticipantId);
			if (myRole) {
				state.localRole = myRole.role;
				state.showRoleReveal = true;
			}
		}
		saveGameSession();
	}

	function receiveRoleAssignment(playerRole: PlayerRole): void {
		const localParticipantId = roomStore.localParticipant?.id;
		if (playerRole && playerRole.participantId === localParticipantId) {
			state.localRole = playerRole.role;
			state.showRoleReveal = true;
			state.phase = 'role-reveal';
			saveGameSession();
		}
	}

	function closeRoleReveal(): void {
		state.showRoleReveal = false;
	}

	function setPhase(phase: GamePhase): void {
		state.phase = phase;
		saveGameSession();
	}

	function receivePresidentUpdate(presidentId: string | null): void {
		const localId = roomStore.localParticipant?.id;
		state.presidentId = presidentId;
		state.showPresidentReveal = presidentId != null && presidentId === localId;
		saveGameSession();
	}

	function closePresidentReveal(): void {
		state.showPresidentReveal = false;
	}

	function receiveAdminMessage(msg: AdminMessage): void {
		state.incomingMessage = msg;
	}

	function dismissIncomingMessage(): void {
		state.incomingMessage = null;
	}

	function receiveTrackerUpdate(payload: Partial<Trackers>): void {
		if (payload.publicSpending !== undefined) state.trackers.publicSpending = payload.publicSpending;
		if (payload.publicSpendingTarget !== undefined)
			state.trackers.publicSpendingTarget = payload.publicSpendingTarget;
		if (payload.corruptionFund !== undefined) state.trackers.corruptionFund = payload.corruptionFund;
		if (payload.corruptionFundTarget !== undefined)
			state.trackers.corruptionFundTarget = payload.corruptionFundTarget;
		if (payload.kabanNgBayan !== undefined) state.trackers.kabanNgBayan = payload.kabanNgBayan;
		if (payload.year !== undefined) state.trackers.year = payload.year;
		saveGameSession();
	}

	function receiveYearAdvanced(
		year: number,
		kabanNgBayan: number,
		playerStates: Record<string, PlayerGameState>
	): void {
		state.trackers.year = year;
		state.round = year;
		state.trackers.kabanNgBayan = kabanNgBayan;
		state.playerStates = playerStates;
		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		saveGameSession();
	}

	function receiveWinCondition(result: WinResult): void {
		state.winCondition = result;
		saveGameSession();
	}

	function receiveRoleChanged(newRole: Role): void {
		state.localRole = newRole;
		state.showRoleReveal = true;
		const localId = roomStore.localParticipant?.id;
		if (localId) {
			const idx = state.playerRoles.findIndex((pr) => pr.participantId === localId);
			if (idx !== -1) {
				state.playerRoles[idx] = { ...state.playerRoles[idx], role: newRole };
			}
		}
		saveGameSession();
	}

	function endGame(): void {
		if (roomStore.isAdmin) {
			wsClient.sendGameCommand({ kind: 'admin-end-game' });
		}
		const fresh = createInitialState();
		Object.assign(state, fresh);
		clearGameSession();
	}

	// --- Admin transfer state import (kept for back-compat with route handler) ---

	function exportGameState(): ExportedGameState {
		return {
			phase: state.phase,
			playerRoles: [...state.playerRoles],
			round: state.round,
			presidentId: state.presidentId,
			presidentTermStartYear: state.presidentTermStartYear,
			project: { ...state.project },
			trackers: { ...state.trackers },
			playerStates: { ...state.playerStates },
			audits: [...state.audits],
			stealThisYear: state.stealThisYear,
			coaSilencedThisYear: state.coaSilencedThisYear,
			lawyerProtectedId: state.lawyerProtectedId,
			gameLog: [...state.gameLog],
			winCondition: state.winCondition
		};
	}

	function importGameState(imported: ExportedGameState): void {
		state.phase = imported.phase;
		state.playerRoles = imported.playerRoles;
		state.round = imported.round;
		state.presidentId = imported.presidentId;
		state.presidentTermStartYear = imported.presidentTermStartYear;
		state.project = imported.project;
		state.trackers = imported.trackers;
		state.playerStates = imported.playerStates;
		state.audits = imported.audits;
		state.coaInbox = [];
		state.stealThisYear = imported.stealThisYear;
		state.coaSilencedThisYear = imported.coaSilencedThisYear;
		state.lawyerProtectedId = imported.lawyerProtectedId ?? null;
		state.gameLog = imported.gameLog ?? [];
		state.winCondition = imported.winCondition;
		state.localRole = null;
		state.showRoleReveal = false;
		state.showNightAction = false;
		state.showCoaInbox = false;
		state.incomingMessage = null;
		saveGameSession();
	}

	function applyTransferAsOldAdmin(gameStateSnapshot: ExportedGameState, newLocalRole: Role | null): void {
		state.phase = gameStateSnapshot.phase;
		state.playerRoles = gameStateSnapshot.playerRoles;
		state.round = gameStateSnapshot.round;
		state.presidentId = gameStateSnapshot.presidentId;
		state.presidentTermStartYear = gameStateSnapshot.presidentTermStartYear;
		state.project = gameStateSnapshot.project;
		state.trackers = gameStateSnapshot.trackers;
		state.playerStates = gameStateSnapshot.playerStates;
		state.audits = [];
		state.coaInbox = [];
		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		state.winCondition = gameStateSnapshot.winCondition;
		state.localRole = newLocalRole;
		state.showRoleReveal = !!newLocalRole;
		state.showNightAction = false;
		state.showCoaInbox = false;
		state.incomingMessage = null;
		saveGameSession();
	}

	function getLocalPlayerRole(): Role | null {
		if (state.localRole) return state.localRole;
		const localParticipantId = roomStore.localParticipant?.id;
		if (!localParticipantId) return null;
		const playerRole = state.playerRoles.find((r) => r.participantId === localParticipantId);
		return playerRole?.role ?? null;
	}

	function getPresidentName(): string | null {
		if (!state.presidentId) return null;
		const player = state.playerRoles.find((r) => r.participantId === state.presidentId);
		return player?.participantName ?? null;
	}

	function logAction(message: string, category: GameEvent['category']): void {
		state.gameLog = [
			...state.gameLog,
			{ year: state.trackers.year, timestamp: Date.now(), message, category }
		];
		saveGameSession();
	}

	let lastSpectatorEvent: unknown = null;
	function getLastSpectatorEvent(): unknown {
		return lastSpectatorEvent;
	}
	function setLastSpectatorEvent(ev: unknown): void {
		lastSpectatorEvent = ev;
	}

	// --- Cinematic overlay state (driven by server broadcasts in the route handler) ---

	function setCinematicOverlay(overlay: GameState['cinematicOverlay']): void {
		state.cinematicOverlay = overlay;
	}

	return {
		get state() { return state; },
		get phase() { return state.phase; },
		get playerRoles() { return state.playerRoles; },
		get localRole() { return state.localRole; },
		get round() { return state.round; },
		get isStarting() { return state.isStarting; },
		get showRoleReveal() { return state.showRoleReveal; },
		get playerCount() { return getPlayerCount(); },
		get playersNeeded() { return getPlayersNeeded(); },
		get canStart() { return canStartGame(); },
		get presidentId() { return state.presidentId; },
		get presidentName() { return getPresidentName(); },
		get incomingMessage() { return state.incomingMessage; },
		get showPresidentReveal() { return state.showPresidentReveal; },
		get project() { return state.project; },
		get trackers() { return state.trackers; },
		get playerStates() { return state.playerStates; },
		get audits() { return state.audits; },
		get gameLog() { return state.gameLog; },
		get coaInbox() { return state.coaInbox; },
		get winCondition() { return state.winCondition; },
		get showNightAction() { return state.showNightAction; },
		get showCoaInbox() { return state.showCoaInbox; },
		get cinematicOverlay() { return state.cinematicOverlay; },
		get freeCorruptCount() { return getFreeCorruptCount(); },
		get coaSilencedThisYear() { return state.coaSilencedThisYear; },
		get hitmanCost() {
			return computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget)
				.HITMAN_COST;
		},
		get autoJailCost() {
			return computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget)
				.AUTO_JAIL_COST;
		},
		getPlayersExcludingAdmin,
		getLocalPlayerRole,
		getActivePlayers,
		getFreeCorruptCount,
		startGame,
		receiveGameStart,
		receiveRoleAssignment,
		closeRoleReveal,
		setPhase,
		setPresident,
		endPresidency,
		receivePresidentUpdate,
		closePresidentReveal,
		sendAdminMessage,
		receiveAdminMessage,
		dismissIncomingMessage,
		endGame,
		restoreGameSession,
		clearGameSession,
		resetGameState,
		setLocalRole(role: Role) {
			state.localRole = role;
			state.showRoleReveal = true;
			saveGameSession();
		},
		exportGameState,
		importGameState,
		applyTransferAsOldAdmin,
		getLastSpectatorEvent,
		setLastSpectatorEvent,
		setCinematicOverlay,
		logAction,
		advanceYear,
		enterDayPhase,
		enterNightPhase,
		receiveYearAdvanced,
		receiveTrackerUpdate,
		receiveWinCondition,
		changePlayerRole,
		receiveRoleChanged,
		...project,
		...abilities
	};
}

export const gameStore = createGameStore();
