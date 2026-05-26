import { browser } from '$app/environment';
import { wsClient as peerService } from '$lib/services/ws-client.svelte';
import { roomStore } from '$lib/stores/room.svelte';
import type {
	Participant,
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
import { computeTargets, computeAbilityCosts } from '$lib/types/game';
import type { SpectatorEvent } from '$lib/services/peer-types';
import {
	MIN_PLAYERS as _MIN_PLAYERS,
	MAX_PLAYERS as _MAX_PLAYERS,
	FIXED_ROLES_COUNT as _FIXED_ROLES_COUNT,
	DEFAULT_PROJECT_STATE,
	DEFAULT_TRACKERS,
	ROLES as _ROLES,
	PRESIDENT_INFO as _PRESIDENT_INFO
} from './game-data';
import {
	generateRoleAssignments,
	initPlayerStates,
	checkWinConditions
} from './game-helpers';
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

// Re-export data that other files import from this module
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
	let state = $state<GameState>(createInitialState());

	function resetGameState(): void {
		state = createInitialState();
	}

	// --- Session persistence ---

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
		if (browser) {
			sessionStorage.removeItem(GAME_SESSION_KEY);
		}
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

	// --- Player helpers ---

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

	// --- Phase transitions with cinematic banners ---

	function enterDayPhase(): void {
		if (!roomStore.isAdmin) return;
		const year = state.trackers.year;
		state.cinematicOverlay = { type: 'phase-banner', phase: 'day', year };
		setTimeout(() => { state.cinematicOverlay = null; }, 5000);
		peerService.broadcast({ type: 'phase-banner', payload: { phase: 'day', year }, timestamp: Date.now() });
		emitSpectator({ type: 'phase-banner', phase: 'day', year });
		setTimeout(() => { state.phase = 'day'; saveGameSession(); }, 5000);
	}

	function enterNightPhase(): void {
		if (!roomStore.isAdmin) return;
		const year = state.trackers.year;
		state.cinematicOverlay = { type: 'phase-banner', phase: 'night', year };
		setTimeout(() => { state.cinematicOverlay = null; }, 5000);
		peerService.broadcast({ type: 'phase-banner', payload: { phase: 'night', year }, timestamp: Date.now() });
		emitSpectator({ type: 'phase-banner', phase: 'night', year });
		setTimeout(() => { state.phase = 'night'; saveGameSession(); }, 5000);
	}

	// --- Intro sequence ---

	function buildIntroSlides(roleAssignments: PlayerRole[]) {
		const ROLE_ORDER: RoleType[] = [
			'good-politician',
			'ombudsperson',
			'coa',
			'lawyer',
			'citizen',
			'corrupt-politician'
		];
		const grouped = new Map<RoleType, PlayerRole[]>();
		for (const pr of roleAssignments) {
			const list = grouped.get(pr.role.type) ?? [];
			list.push(pr);
			grouped.set(pr.role.type, list);
		}
		return ROLE_ORDER.flatMap((roleType) => {
			const members = grouped.get(roleType);
			if (!members || members.length === 0) return [];
			const role = members[0].role;
			const teamLabel = role.alignment === 'corrupt' ? 'Mga Tiwali' : 'Mga Tapat';
			return [{
				roleType,
				roleName: role.name,
				alignment: role.alignment,
				teamLabel,
				players: members.map((p) => p.participantName)
			}];
		});
	}

	function scheduleIntroSequence(roleAssignments: PlayerRole[]): void {
		const SLIDE_MS = 5000;
		const COUNT_MS = 1000;
		const slides = buildIntroSlides(roleAssignments);

		slides.forEach((slide, i) => {
			setTimeout(() => {
				emitSpectator({ type: 'intro-slide', ...slide });
			}, i * SLIDE_MS);
		});

		const countdownStart = slides.length * SLIDE_MS;
		([3, 2, 1] as const).forEach((count, i) => {
			setTimeout(() => {
				emitSpectator({ type: 'countdown', count });
				state.cinematicOverlay = { type: 'intro-countdown', count };
			}, countdownStart + i * COUNT_MS);
		});

		setTimeout(() => {
			state.cinematicOverlay = null;
			enterNightPhase();
		}, countdownStart + 3 * COUNT_MS);
	}

	// --- Win conditions ---

	function triggerWinIfMet(): WinResult | null {
		const result = checkWinConditions(state);
		if (result) {
			state.winCondition = result;
			peerService.broadcast({
				type: 'win-condition-triggered',
				payload: { result },
				timestamp: Date.now()
			});
			emitSpectator({ type: 'crisis', message: `Tapos na ang laro — ${result.reason}` });
		}
		return result;
	}

	// --- Tracker helpers ---

	function spendPublicSpending(amount: number): boolean {
		if (state.trackers.publicSpending < amount) return false;
		state.trackers.publicSpending -= amount;
		broadcastTrackerUpdate();
		saveGameSession();
		return true;
	}

	function spendCorruptionFund(amount: number): boolean {
		if (state.trackers.corruptionFund < amount) return false;
		state.trackers.corruptionFund -= amount;
		broadcastTrackerUpdate();
		saveGameSession();
		return true;
	}

	function broadcastTrackerUpdate(): void {
		for (const pr of state.playerRoles) {
			const participant = roomStore.participants.find((p) => p.id === pr.participantId);
			if (!participant?.peerId) continue;
			const conn = peerService.getConnection(participant.peerId);
			if (!conn) continue;

			if (pr.role.type === 'good-politician') {
				peerService.sendMessageToConn(conn, {
					type: 'tracker-update',
					payload: {
						publicSpending: state.trackers.publicSpending,
						publicSpendingTarget: state.trackers.publicSpendingTarget
					},
					timestamp: Date.now()
				});
			} else if (pr.role.type === 'corrupt-politician') {
				peerService.sendMessageToConn(conn, {
					type: 'tracker-update',
					payload: {
						corruptionFund: state.trackers.corruptionFund,
						corruptionFundTarget: state.trackers.corruptionFundTarget
					},
					timestamp: Date.now()
				});
			}
		}

		for (const participant of roomStore.participants) {
			if (!participant.isSpectator || !participant.peerId) continue;
			const conn = peerService.getConnection(participant.peerId);
			if (!conn) continue;
			peerService.sendMessageToConn(conn, {
				type: 'tracker-update',
				payload: {
					publicSpending: state.trackers.publicSpending,
					publicSpendingTarget: state.trackers.publicSpendingTarget,
					corruptionFund: state.trackers.corruptionFund,
					corruptionFundTarget: state.trackers.corruptionFundTarget,
					kabanNgBayan: state.trackers.kabanNgBayan,
					year: state.trackers.year
				},
				timestamp: Date.now()
			});
		}
	}

	function receiveTrackerUpdate(payload: Partial<Trackers>): void {
		if (payload.publicSpending !== undefined) state.trackers.publicSpending = payload.publicSpending;
		if (payload.publicSpendingTarget !== undefined) state.trackers.publicSpendingTarget = payload.publicSpendingTarget;
		if (payload.corruptionFund !== undefined) state.trackers.corruptionFund = payload.corruptionFund;
		if (payload.corruptionFundTarget !== undefined) state.trackers.corruptionFundTarget = payload.corruptionFundTarget;
		if (payload.kabanNgBayan !== undefined) state.trackers.kabanNgBayan = payload.kabanNgBayan;
		if (payload.year !== undefined) state.trackers.year = payload.year;
		saveGameSession();
	}

	// --- Spectator event emitter ---

	let lastSpectatorEvent: SpectatorEvent | null = null;

	function emitSpectator(event: SpectatorEvent): void {
		if (!roomStore.isAdmin) return;
		lastSpectatorEvent = event;
		const spectator = roomStore.participants.find((p) => p.isSpectator);
		if (!spectator?.peerId) return;
		const conn = peerService.getConnection(spectator.peerId);
		if (!conn) return;
		peerService.sendMessageToConn(conn, {
			type: 'spectator-event',
			payload: event,
			timestamp: Date.now()
		});
	}

	function getLastSpectatorEvent(): SpectatorEvent | null {
		return lastSpectatorEvent;
	}

	// --- Sub-modules (initialized after helpers are defined) ---

	const project = createProjectActions(state, { saveGameSession, broadcastTrackerUpdate, triggerWinIfMet, emitSpectator });
	const abilities = createAbilityActions(state, {
		saveGameSession,
		broadcastTrackerUpdate,
		triggerWinIfMet,
		spendCorruptionFund,
		spendPublicSpending,
		emitSpectator
	});

	// --- Game start ---

	function startGame(): boolean {
		if (!roomStore.isAdmin) return false;
		if (!canStartGame()) return false;

		state.isStarting = true;

		const players = getPlayersExcludingAdmin();
		const roleAssignments = generateRoleAssignments(players);
		const targets = computeTargets(players.length);

		state.playerRoles = roleAssignments;
		state.phase = 'role-reveal';
		state.round = 1;
		state.presidentId = null;
		state.presidentTermStartYear = null;
		state.playerStates = initPlayerStates(roleAssignments);
		state.trackers = {
			publicSpending: 0,
			publicSpendingTarget: targets.publicSpendingTarget,
			corruptionFund: 0,
			corruptionFundTarget: targets.corruptionFundTarget,
			kabanNgBayan: players.length,
			year: 1
		};
		state.audits = [];
		state.coaInbox = [];
		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		state.winCondition = null;

		peerService.broadcastGameStart(roleAssignments, roomStore.participants);
		broadcastTrackerUpdate();
		state.isStarting = false;
		saveGameSession();
		scheduleIntroSequence(roleAssignments);
		return true;
	}

	function receiveGameStart(roleAssignments: PlayerRole[]): void {
		state.playerRoles = roleAssignments;
		state.phase = 'role-reveal';
		state.round = 1;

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

	// --- President ---

	function setPresident(participantId: string): void {
		if (state.project.phase !== 'idle') {
			project.resetProject();
		}
		state.presidentId = participantId;
		state.presidentTermStartYear = state.trackers.year;
		saveGameSession();
		peerService.broadcast({
			type: 'president-update',
			payload: { presidentId: participantId },
			timestamp: Date.now()
		});
		const name = roomStore.participants.find((p) => p.id === participantId)?.name ?? participantId;
		emitSpectator({ type: 'governance', message: `Ang Pangulo ngayong taon — ${name}. Maligayang pagbati! Sana hindi nakaw ang upo.` });
	}

	function endPresidency(): void {
		if (state.project.phase !== 'idle') {
			project.resetProject();
		}
		state.presidentId = null;
		state.presidentTermStartYear = null;
		saveGameSession();
		peerService.broadcast({
			type: 'president-update',
			payload: { presidentId: null },
			timestamp: Date.now()
		});
		emitSpectator({ type: 'governance', message: 'Tapos na ang administrasyon. Susunod na po ang ating bagong tagapagligtas.' });
	}

	function receivePresidentUpdate(presidentId: string | null): void {
		const localId = roomStore.localParticipant?.id;
		const iAmPresident = presidentId != null && presidentId === localId;
		state.presidentId = presidentId;
		state.showPresidentReveal = iAmPresident;
		saveGameSession();
	}

	function closePresidentReveal(): void {
		state.showPresidentReveal = false;
	}

	// --- Admin messaging ---

	function sendAdminMessage(toParticipantId: string, toName: string, message: string): void {
		const target = roomStore.participants.find((p) => p.id === toParticipantId);
		if (!target?.peerId) {
			console.warn('sendAdminMessage: target has no peerId', toParticipantId);
			return;
		}
		const conn = peerService.getConnection(target.peerId);
		if (!conn) {
			console.warn('sendAdminMessage: no connection for peerId', target.peerId);
			return;
		}
		const adminMsg: AdminMessage = {
			from: 'Admin',
			to: toParticipantId,
			toName,
			message,
			timestamp: Date.now()
		};
		peerService.sendMessageToConn(conn, {
			type: 'admin-message',
			payload: { message: adminMsg },
			timestamp: Date.now()
		});
	}

	function receiveAdminMessage(msg: AdminMessage): void {
		state.incomingMessage = msg;
	}

	function dismissIncomingMessage(): void {
		state.incomingMessage = null;
	}

	// --- Year advancement ---

	function advanceYear(): void {
		if (!roomStore.isAdmin) return;

		const newYear = state.trackers.year + 1;
		emitSpectator({ type: 'year-banner', year: newYear });
		state.cinematicOverlay = { type: 'year-banner', year: newYear };
		setTimeout(() => { state.cinematicOverlay = null; }, 5000);

		state.trackers.year = newYear;
		state.round += 1;

		if (
			state.presidentId != null &&
			state.presidentTermStartYear != null &&
			state.trackers.year - state.presidentTermStartYear >= 2
		) {
			endPresidency();
		}

		const activeCount = getActivePlayers().length;
		state.trackers.kabanNgBayan += activeCount;

		for (const id of Object.keys(state.playerStates)) {
			const ps = state.playerStates[id];
			if (ps.status === 'suspended') {
				ps.jailYearsRemaining -= 1;
				if (ps.jailYearsRemaining <= 0) {
					ps.status = 'active';
					ps.jailYearsRemaining = 0;
				}
			}
		}

		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		abilities.clearStealVotes();

		saveGameSession();

		peerService.broadcast({
			type: 'year-advanced',
			payload: {
				year: state.trackers.year,
				kabanNgBayan: state.trackers.kabanNgBayan,
				playerStates: state.playerStates
			},
			timestamp: Date.now()
		});

		emitSpectator({ type: 'kaban-collection', activeCount });
	}

	function receiveYearAdvanced(year: number, kabanNgBayan: number, playerStates: Record<string, PlayerGameState>): void {
		state.trackers.year = year;
		state.round = year;
		state.trackers.kabanNgBayan = kabanNgBayan;
		state.playerStates = playerStates;
		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		saveGameSession();
	}

	// --- Win condition receiver ---

	function receiveWinCondition(result: WinResult): void {
		state.winCondition = result;
		saveGameSession();
	}

	// --- Game end ---

	function endGame(): void {
		const fresh = createInitialState();
		state.phase = fresh.phase;
		state.playerRoles = fresh.playerRoles;
		state.localRole = fresh.localRole;
		state.round = fresh.round;
		state.isStarting = fresh.isStarting;
		state.showRoleReveal = fresh.showRoleReveal;
		state.presidentId = fresh.presidentId;
		state.presidentTermStartYear = fresh.presidentTermStartYear;
		state.showPresidentReveal = fresh.showPresidentReveal;
		state.incomingMessage = fresh.incomingMessage;
		state.project = fresh.project;
		state.trackers = fresh.trackers;
		state.playerStates = fresh.playerStates;
		state.audits = fresh.audits;
		state.coaInbox = fresh.coaInbox;
		state.stealThisYear = fresh.stealThisYear;
		state.coaSilencedThisYear = fresh.coaSilencedThisYear;
		state.winCondition = fresh.winCondition;
		state.showNightAction = fresh.showNightAction;
		state.showCoaInbox = fresh.showCoaInbox;
		clearGameSession();
	}

	// --- Admin transfer ---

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

	// --- Role management (admin testing) ---

	function changePlayerRole(participantId: string, newRoleType: RoleType): boolean {
		if (!roomStore.isAdmin) return false;
		const idx = state.playerRoles.findIndex((pr) => pr.participantId === participantId);
		if (idx === -1) return false;

		const newRole = ROLES[newRoleType];
		state.playerRoles[idx] = { ...state.playerRoles[idx], role: newRole };

		if (participantId === roomStore.localParticipant?.id) {
			state.localRole = newRole;
		}

		const participant = roomStore.participants.find((p) => p.id === participantId);
		if (participant?.peerId) {
			const conn = peerService.getConnection(participant.peerId);
			if (conn) {
				peerService.sendMessageToConn(conn, {
					type: 'role-changed',
					payload: { role: newRole },
					timestamp: Date.now()
				});
			}
		}
		saveGameSession();
		return true;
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

	// --- Public API ---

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
			return computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget).HITMAN_COST;
		},
		get autoJailCost() {
			return computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget).AUTO_JAIL_COST;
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
		// Admin transfer
		exportGameState,
		importGameState,
		applyTransferAsOldAdmin,
		getLastSpectatorEvent,
		logAction,
		// Phase transitions
		enterDayPhase,
		enterNightPhase,
		// Year / treasury
		advanceYear,
		receiveYearAdvanced,
		receiveTrackerUpdate,
		// Win condition
		receiveWinCondition,
		// Admin testing
		changePlayerRole,
		receiveRoleChanged,
		// Project system (delegated)
		...project,
		// Night phase, abilities, jail, COA (delegated)
		...abilities
	};
}

export const gameStore = createGameStore();
