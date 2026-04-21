import { browser } from '$app/environment';
import { peerService } from '$lib/services/peer.svelte';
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
	PlayerStatus,
	Trackers,
	AuditEntry,
	CoaReport,
	WinResult,
	GameState,
	ExportedGameState
} from '$lib/types/game';
import { computeTargets, computeAbilityCosts, BALANCE } from '$lib/types/game';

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

const DEFAULT_PROJECT_STATE: ProjectState = {
	phase: 'idle',
	smallProject: null,
	largeProject: null,
	selectedProject: null,
	committeeIds: [],
	votes: [],
	result: null
};

const DEFAULT_TRACKERS: Trackers = {
	publicSpending: 0,
	publicSpendingTarget: 24,
	corruptionFund: 0,
	corruptionFundTarget: 20,
	kabanNgBayan: 0,
	year: 1
};

// --- Project Card Pool ---

const SMALL_PROJECTS: ProjectCard[] = [
	{ id: 's1', name: 'Barangay Road Repair', size: 'small', cost: 2, kickback: 1, committeeSize: 1 },
	{ id: 's2', name: 'Public School Supplies', size: 'small', cost: 2, kickback: 1, committeeSize: 3 },
	{ id: 's3', name: 'Community Health Center', size: 'small', cost: 3, kickback: 1, committeeSize: 3 },
	{ id: 's4', name: 'Street Lighting Project', size: 'small', cost: 2, kickback: 2, committeeSize: 1 },
	{ id: 's5', name: 'Water System Upgrade', size: 'small', cost: 3, kickback: 2, committeeSize: 3 },
	{ id: 's6', name: 'Daycare Center Construction', size: 'small', cost: 3, kickback: 1, committeeSize: 1 },
	{ id: 's7', name: 'Flood Control Drainage', size: 'small', cost: 2, kickback: 2, committeeSize: 3 },
	{ id: 's8', name: 'Public Market Renovation', size: 'small', cost: 3, kickback: 2, committeeSize: 3 }
];

const LARGE_PROJECTS: ProjectCard[] = [
	{ id: 'l1', name: 'National Highway Extension', size: 'large', cost: 5, kickback: 4, committeeSize: 7 },
	{ id: 'l2', name: 'Provincial Hospital Expansion', size: 'large', cost: 4, kickback: 3, committeeSize: 5 },
	{ id: 'l3', name: 'Mass Transit System', size: 'large', cost: 6, kickback: 5, committeeSize: 7 },
	{ id: 'l4', name: 'Public University Campus', size: 'large', cost: 5, kickback: 3, committeeSize: 5 },
	{ id: 'l5', name: 'Irrigation Dam Project', size: 'large', cost: 4, kickback: 3, committeeSize: 5 },
	{ id: 'l6', name: 'Airport Terminal Upgrade', size: 'large', cost: 6, kickback: 5, committeeSize: 7 },
	{ id: 'l7', name: 'Seaport Modernization', size: 'large', cost: 5, kickback: 4, committeeSize: 7 },
	{ id: 'l8', name: 'Disaster Relief Housing', size: 'large', cost: 4, kickback: 3, committeeSize: 5 }
];

export const ROLES: Record<RoleType, Role> = {
	'good-politician': {
		type: 'good-politician',
		name: 'Good Politician',
		description:
			'You are a Good Politician. Your involvement in projects increases the Public Spending Threshold, helping the town reach its goal. You can be elected President and serve on project committees. You can also trigger Auto Jail on suspected corrupt players.',
		abilities: [
			`Auto Jail — Costs half of your Public Spending goal. Forces a jail vote on a target`,
			'Good Projects — Involvement in projects increases the Public Spending Threshold',
			'May be elected President; may serve on project committees',
			'Vote in jail votes (2 votes if you are President)',
			'President is the only one who can see the selected committee (not open to public)'
		],
		alignment: 'good'
	},
	'corrupt-politician': {
		type: 'corrupt-politician',
		name: 'Corrupt Politician',
		description:
			'You are a Corrupt Politician. You steal from the Kaban ng Bayan and take kickbacks into the Corruption Fund while avoiding jail.',
		abilities: [
			`Nakaw — During the Night phase all free Corrupt Politicians must unanimously agree to steal. If everyone approves, the group steals 1 per free Corrupt from the Kaban ng Bayan into the Corruption Fund. A single "No" cancels the heist for that year`,
			`Suhol — Costs ${BALANCE.SILENCE_COA_COST} from Corruption Fund. COA still receives their audit but cannot speak during Discussion that round`,
			`Tokhang — Costs half of your Corruption Fund goal. Permanently eliminate a player (Lawyer Save may block)`,
			'At setup: open eyes and identify other Corrupt Politicians',
			'On a successful project committee, the kickback is added to the Corruption Fund automatically'
		],
		alignment: 'corrupt'
	},
	lawyer: {
		type: 'lawyer',
		name: 'Lawyer',
		description:
			'You are the Lawyer. You can protect players from being jailed and save players from being eliminated. Your protection abilities are crucial for keeping key players in the game.',
		abilities: [
			'Protect — Choose a player to protect from jailing this round (free, 1×/Year)',
			'Save — Choose a player to save from Tokhang elimination (free, 1×/game)',
			'You may protect yourself',
			'When triggered, moderator announces that jailing/elimination was blocked'
		],
		alignment: 'good'
	},
	ombudsperson: {
		type: 'ombudsperson',
		name: 'Ombudsperson',
		description:
			'Investigate alignments privately, then decide what to share. Once per game you may force a public runoff on a suspect.',
		abilities: [
			'Hidden Phase: investigate one player — moderator privately reveals Good-aligned or Bad-aligned (for you only; result expires end of Year)',
			"Once per game during Discussion: Witness — publicly reveal this Year's investigation and trigger a runoff jail vote on that player only",
			'After Witness, the normal jail vote still happens; using Witness exposes you as Ombudsperson'
		],
		alignment: 'good'
	},
	coa: {
		type: 'coa',
		name: 'COA (Commission on Audit)',
		description:
			'You are the COA. You receive critical financial information that no one else has access to. Use this information wisely during Discussion to expose corruption.',
		abilities: [
			'Each year you receive an automated audit report showing:',
			'  1. Public Spending Threshold progress',
			'  2. Corruption Fund total',
			'  3. Kaban ng Bayan (treasury) amount',
			'  4. Whether a kickback occurred last project',
			'  5. Committee members and how they voted last project',
			`Suhol — Corrupt Politicians may pay ${BALANCE.SILENCE_COA_COST} from the Corruption Fund to silence you. You still receive the accurate audit, but you cannot speak during Discussion that round`
		],
		alignment: 'good'
	},
	citizen: {
		type: 'citizen',
		name: 'Citizen',
		description:
			'Good-aligned with no special abilities. You vote in jail votes and join Discussion. You are the bulk of the committee pool that lets Corrupt Politicians hide in larger committees.',
		abilities: [
			'Vote in jail votes and participate in Discussion',
			'No Hidden Phase powers',
			'The numbers in committees that obscure who backed corrupt projects'
		],
		alignment: 'good'
	}
};

export const PRESIDENT_INFO = {
	name: 'President',
	description:
		'You have been elected President. You are the only one who can see the selected committee — this information is not open to the public. Use your power wisely to guide projects and protect the nation.',
	abilities: [
		'Only the President can see the selected project committee members',
		'Committee composition is hidden from all other players',
		'Your jail vote counts as 2 votes',
		'You may serve on project committees',
		'Good Politicians involved in projects increase the Public Spending Threshold'
	]
};

export const MIN_PLAYERS = 13;
export const MAX_PLAYERS = 16;
export const FIXED_ROLES_COUNT = 8; // 2 Good + 3 Corrupt + 1 Lawyer + 1 Ombudsperson + 1 COA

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
		winCondition: null,
		showNightAction: false,
		showCoaInbox: false
	};
}

function createGameStore() {
	let state = $state<GameState>(createInitialState());

	// --- Ephemeral admin-only state for Nakaw (steal) consensus ---
	// Maps "year-<n>" → map of corruptId → approved?
	// Cleared when the year ends. Not persisted.
	const pendingStealVotes = new Map<string, boolean>();

	/** Wipes in-memory game state back to a fresh lobby. Paired with clearGameSession()
	 *  to guarantee no stale role/trackers/etc. leak across room memberships. */
	function resetGameState(): void {
		state = createInitialState();
		pendingStealVotes.clear();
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
		/** Refuse to restore game state that belongs to a different room —
		 *  stale state from a prior room must not leak into a fresh one. */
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
		return roomStore.participants.filter((p) => !p.isAdmin);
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

	function shuffleArray<T>(array: T[]): T[] {
		const shuffled = [...array];
		for (let i = shuffled.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
		}
		return shuffled;
	}

	function generateRoleAssignments(players: Participant[]): PlayerRole[] {
		const rolePool: RoleType[] = [
			'good-politician',
			'good-politician',
			'corrupt-politician',
			'corrupt-politician',
			'corrupt-politician',
			'lawyer',
			'ombudsperson',
			'coa'
		];

		const citizenCount = players.length - FIXED_ROLES_COUNT;
		for (let i = 0; i < citizenCount; i++) {
			rolePool.push('citizen');
		}

		const shuffledRoles = shuffleArray(rolePool);
		const shuffledPlayers = shuffleArray(players);

		return shuffledPlayers.map((player, index) => ({
			participantId: player.id,
			participantName: player.name,
			role: ROLES[shuffledRoles[index]]
		}));
	}

	/** Initialize PlayerGameState records for all players */
	function initPlayerStates(playerRoles: PlayerRole[]): Record<string, PlayerGameState> {
		const states: Record<string, PlayerGameState> = {};
		for (const pr of playerRoles) {
			states[pr.participantId] = {
				participantId: pr.participantId,
				status: 'active',
				strikes: 0,
				jailYearsRemaining: 0
			};
		}
		return states;
	}

	// --- Active player counts ---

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

	// --- Win condition checker ---

	function checkWinConditions(): WinResult | null {
		// Count eliminated Good Politicians
		const goodPoliticians = state.playerRoles.filter((pr) => pr.role.type === 'good-politician');
		const eliminatedGood = goodPoliticians.filter(
			(pr) => state.playerStates[pr.participantId]?.status === 'eliminated'
		).length;

		// Count eliminated Corrupt Politicians
		const corruptPoliticians = state.playerRoles.filter((pr) => pr.role.type === 'corrupt-politician');
		const eliminatedCorrupt = corruptPoliticians.filter(
			(pr) => state.playerStates[pr.participantId]?.status === 'eliminated'
		).length;

		// Good wins: dual elimination of both corrupt
		if (eliminatedCorrupt >= corruptPoliticians.length && corruptPoliticians.length > 0) {
			return { winner: 'good', reason: 'All Corrupt Politicians have been permanently eliminated.' };
		}

		// Good wins: public spending threshold reached
		if (state.trackers.publicSpending >= state.trackers.publicSpendingTarget) {
			return {
				winner: 'good',
				reason: `Public Spending reached ${state.trackers.publicSpending} / ${state.trackers.publicSpendingTarget}.`
			};
		}

		// Bad wins: good purge
		if (eliminatedGood >= goodPoliticians.length && goodPoliticians.length > 0) {
			return { winner: 'bad', reason: 'All Good Politicians have been permanently eliminated.' };
		}

		// Bad wins: corruption fund threshold
		if (state.trackers.corruptionFund >= state.trackers.corruptionFundTarget) {
			return {
				winner: 'bad',
				reason: `Corruption Fund reached ${state.trackers.corruptionFund} / ${state.trackers.corruptionFundTarget}.`
			};
		}

		return null;
	}

	function triggerWinIfMet(): WinResult | null {
		const result = checkWinConditions();
		if (result) {
			state.winCondition = result;
			peerService.broadcast({
				type: 'win-condition-triggered',
				payload: { result },
				timestamp: Date.now()
			});
		}
		return result;
	}

	// --- Tracker helpers ---

	/** Deduct from publicSpending (Good ability cost). Returns false if insufficient. */
	function spendPublicSpending(amount: number): boolean {
		if (state.trackers.publicSpending < amount) return false;
		state.trackers.publicSpending -= amount;
		broadcastTrackerUpdate();
		saveGameSession();
		return true;
	}

	/** Deduct from corruptionFund (Corrupt ability cost). Returns false if insufficient. */
	function spendCorruptionFund(amount: number): boolean {
		if (state.trackers.corruptionFund < amount) return false;
		state.trackers.corruptionFund -= amount;
		broadcastTrackerUpdate();
		saveGameSession();
		return true;
	}

	function broadcastTrackerUpdate(): void {
		// Broadcast filtered tracker info to each player by role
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
			// COA gets tracker info via coa-audit messages
		}
	}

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

		state.isStarting = false;
		saveGameSession();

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
		state.presidentId = participantId;
		state.presidentTermStartYear = state.trackers.year;
		saveGameSession();
		peerService.broadcast({
			type: 'president-update',
			payload: { presidentId: participantId },
			timestamp: Date.now()
		});
	}

	function endPresidency(): void {
		state.presidentId = null;
		state.presidentTermStartYear = null;
		saveGameSession();
		peerService.broadcast({
			type: 'president-update',
			payload: { presidentId: null },
			timestamp: Date.now()
		});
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

	/** Advance to next year: tax treasury, release suspended players, reset night state */
	function advanceYear(): void {
		if (!roomStore.isAdmin) return;

		state.trackers.year += 1;
		state.round += 1;

		// Presidential term: 2 years. Auto-end after the second year completes.
		if (
			state.presidentId != null &&
			state.presidentTermStartYear != null &&
			state.trackers.year - state.presidentTermStartYear >= 2
		) {
			endPresidency();
		}

		// Tax: +1 per active (not jailed / eliminated) player.
		// Jailed players lose all privileges, including contributing tax.
		const activeCount = getActivePlayers().length;
		state.trackers.kabanNgBayan += activeCount;

		// Release suspended players whose time is up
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

		// Reset night-phase trackers
		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		pendingStealVotes.clear();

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

		// Send night action request to free corrupt politicians
		const freeCorruptCount = getFreeCorruptCount();
		if (freeCorruptCount > 0) {
			for (const pr of state.playerRoles) {
				if (pr.role.type !== 'corrupt-politician') continue;
				const ps = state.playerStates[pr.participantId];
				if (ps?.status !== 'active') continue;

				const participant = roomStore.participants.find((p) => p.id === pr.participantId);
				if (!participant?.peerId) continue;
				const conn = peerService.getConnection(participant.peerId);
				if (!conn) continue;

				peerService.sendMessageToConn(conn, {
					type: 'night-action-request',
					payload: {
						maxSteal: freeCorruptCount,
						canSilenceCoa: state.trackers.corruptionFund >= BALANCE.SILENCE_COA_COST,
						canHitman: state.trackers.corruptionFund >= computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget).HITMAN_COST,
						silenceCost: BALANCE.SILENCE_COA_COST,
						hitmanCost: computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget).HITMAN_COST
					},
					timestamp: Date.now()
				});
			}
		}
	}

	function receiveYearAdvanced(year: number, kabanNgBayan: number, playerStates: Record<string, PlayerGameState>): void {
		state.trackers.year = year;
		state.round = year;
		state.trackers.kabanNgBayan = kabanNgBayan;
		state.playerStates = playerStates;
		state.stealThisYear = 0;
		state.coaSilencedThisYear = false;
		saveGameSession();

		// Show night action dialog to free corrupt politicians
		const localId = roomStore.localParticipant?.id;
		const localRole = state.playerRoles.find((pr) => pr.participantId === localId);
		if (localRole?.role.type === 'corrupt-politician') {
			const ps = state.playerStates[localId ?? ''];
			if (ps?.status === 'active') {
				state.showNightAction = true;
			}
		}
	}

	// --- Night phase: Nakaw (steal) with Corrupt consensus ---

	/**
	 * Admin-side: register a free Corrupt Politician's vote on whether to Nakaw this year.
	 * If all free Corrupt have voted:
	 *   - unanimous YES: apply the steal (kabanNgBayan → corruptionFund).
	 *   - any NO: no steal happens this year.
	 * Returns the consensus result once resolved, or null while still waiting.
	 */
	function recordStealVote(participantId: string, approve: boolean): 'approved' | 'rejected' | null {
		if (!roomStore.isAdmin) return null;
		pendingStealVotes.set(participantId, approve);

		const freeCorrupt = state.playerRoles.filter((pr) => {
			if (pr.role.type !== 'corrupt-politician') return false;
			const ps = state.playerStates[pr.participantId];
			return !ps || ps.status === 'active';
		});
		if (freeCorrupt.length === 0) return null;

		// Still waiting on someone?
		for (const pr of freeCorrupt) {
			if (!pendingStealVotes.has(pr.participantId)) return null;
		}

		// All free Corrupt have voted.
		const allApproved = freeCorrupt.every((pr) => pendingStealVotes.get(pr.participantId) === true);
		pendingStealVotes.clear();

		if (!allApproved) {
			// No steal this year — no state mutation needed.
			return 'rejected';
		}

		// Unanimous — steal exactly `freeCorrupt.length` (the max Nakaw).
		const amount = Math.min(freeCorrupt.length, state.trackers.kabanNgBayan);
		state.stealThisYear = amount;
		state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - amount);
		state.trackers.corruptionFund += amount;

		saveGameSession();
		triggerWinIfMet();
		broadcastTrackerUpdate();
		return 'approved';
	}

	/** Corrupt player submits their night action to admin. `approveSteal` joins the Nakaw consensus. */
	function submitNightAction(
		approveSteal: boolean,
		hitmanTarget?: string,
		silenceCoa?: boolean
	): void {
		const localId = roomStore.localParticipant?.id;
		const localName = roomStore.localParticipant?.name;
		if (!localId || !localName) return;

		state.showNightAction = false;

		peerService.broadcast({
			type: 'night-action-submitted',
			payload: { participantId: localId, participantName: localName, approveSteal, hitmanTarget, silenceCoa },
			timestamp: Date.now()
		});
	}

	function closeNightAction(): void {
		state.showNightAction = false;
	}

	// --- Night phase: Hitman ---

	/** Admin applies hitman ability — permanently eliminates a player (costs HITMAN_COST from corruptionFund) */
	function applyHitman(targetId: string): boolean {
		if (!roomStore.isAdmin) return false;
		const { HITMAN_COST } = computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget);
		if (!spendCorruptionFund(HITMAN_COST)) return false;

		const ps = state.playerStates[targetId];
		if (!ps || ps.status === 'eliminated') return false;

		ps.status = 'eliminated';
		ps.strikes = 2;

		saveGameSession();

		peerService.broadcast({
			type: 'player-jailed',
			payload: {
				participantId: targetId,
				playerStates: state.playerStates,
				reason: 'hitman'
			},
			timestamp: Date.now()
		});

		triggerWinIfMet();
		return true;
	}

	// --- Night phase: Silence COA ---

	/** Admin applies silence COA — COA is muted for the round. Charges corruptionFund. */
	function applySilenceCoa(): boolean {
		if (!roomStore.isAdmin) return false;
		if (!spendCorruptionFund(BALANCE.SILENCE_COA_COST)) return false;

		state.coaSilencedThisYear = true;
		saveGameSession();

		// Notify the COA player that they are silenced this round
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

	/** Admin jails a player. Returns false if player is already eliminated. */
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
			payload: {
				participantId,
				playerStates: state.playerStates,
				reason: 'jail'
			},
			timestamp: Date.now()
		});

		triggerWinIfMet();
		return true;
	}

	function receivePlayerJailed(participantId: string, playerStates: Record<string, PlayerGameState>): void {
		state.playerStates = playerStates;
		saveGameSession();
	}

	// --- Auto Jail (Good Politician ability) ---

	/** Good politician triggers Auto Jail — costs AUTO_JAIL_COST from publicSpending */
	function triggerAutoJail(targetId: string): boolean {
		const { AUTO_JAIL_COST } = computeAbilityCosts(state.trackers.publicSpendingTarget, state.trackers.corruptionFundTarget);
		if (!spendPublicSpending(AUTO_JAIL_COST)) return false;

		const localId = roomStore.localParticipant?.id;
		peerService.broadcast({
			type: 'auto-jail-triggered',
			payload: { targetId, triggeredBy: localId },
			timestamp: Date.now()
		});
		return true;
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

	/**
	 * Admin sends the automated audit report to the COA player.
	 * COA always receives the real, accurate report. If Suhol was paid this round,
	 * the report is flagged `silenced: true` so the COA UI shows a mute banner —
	 * they still see the numbers but cannot speak during Discussion.
	 */
	function sendAuditToCoa(): boolean {
		if (!roomStore.isAdmin) return false;

		const coaPlayer = state.playerRoles.find((pr) => pr.role.type === 'coa');
		if (!coaPlayer) return false;

		const participant = roomStore.participants.find((p) => p.id === coaPlayer.participantId);
		if (!participant?.peerId) return false;

		const conn = peerService.getConnection(participant.peerId);
		if (!conn) return false;

		const lastProject = state.project.selectedProject;

		// Determine if kickback occurred (corrupt voted support on a successful project)
		let kickbackOccurred = false;
		if (lastProject && state.project.result === 'success') {
			for (const vote of state.project.votes) {
				const playerRole = state.playerRoles.find((pr) => pr.participantId === vote.participantId);
				if (playerRole?.role.type === 'corrupt-politician' && vote.vote === 'support') {
					kickbackOccurred = true;
					break;
				}
			}
		}

		const committee = state.project.votes.map((v) => ({
			id: v.participantId,
			name: v.participantName,
			vote: v.vote
		}));

		const report: CoaReport = {
			year: state.trackers.year,
			projectName: lastProject?.name ?? 'No project last year',
			committee,
			kickbackOccurred,
			kabanNgBayan: state.trackers.kabanNgBayan,
			publicSpending: state.trackers.publicSpending,
			publicSpendingTarget: state.trackers.publicSpendingTarget,
			corruptionFund: state.trackers.corruptionFund,
			corruptionFundTarget: state.trackers.corruptionFundTarget,
			silenced: state.coaSilencedThisYear
		};

		const auditEntry: AuditEntry = {
			year: state.trackers.year,
			projectName: lastProject?.name ?? 'No project last year',
			committee,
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

	// --- Tracker updates received by players ---

	function receiveTrackerUpdate(payload: Partial<Trackers>): void {
		if (payload.publicSpending !== undefined) state.trackers.publicSpending = payload.publicSpending;
		if (payload.publicSpendingTarget !== undefined) state.trackers.publicSpendingTarget = payload.publicSpendingTarget;
		if (payload.corruptionFund !== undefined) state.trackers.corruptionFund = payload.corruptionFund;
		if (payload.corruptionFundTarget !== undefined) state.trackers.corruptionFundTarget = payload.corruptionFundTarget;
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
		state.winCondition = imported.winCondition;
		state.localRole = null;
		state.showRoleReveal = false;
		state.showNightAction = false;
		state.showCoaInbox = false;
		state.incomingMessage = null;
		saveGameSession();
	}

	/** Set the local player's role and game state for an incoming admin transfer. */
	function applyTransferAsOldAdmin(
		gameStateSnapshot: ExportedGameState,
		newLocalRole: Role | null
	): void {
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

	// --- Admin testing utility ---

	/** Admin-only: change a player's role in-place and notify that player. For local testing only. */
	function changePlayerRole(participantId: string, newRoleType: RoleType): boolean {
		if (!roomStore.isAdmin) return false;

		const idx = state.playerRoles.findIndex((pr) => pr.participantId === participantId);
		if (idx === -1) return false;

		const newRole = ROLES[newRoleType];
		state.playerRoles[idx] = { ...state.playerRoles[idx], role: newRole };

		// If this is the local participant (shouldn't be — admin has no role — but guard anyway)
		if (participantId === roomStore.localParticipant?.id) {
			state.localRole = newRole;
		}

		// Notify the player of their new role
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
		// Also update playerRoles array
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

	// --- Project System ---

	function randomPickOne<T>(arr: T[]): T {
		return arr[Math.floor(Math.random() * arr.length)];
	}

	/** Effective committee size clamped to active player count */
	function effectiveCommitteeSize(card: ProjectCard): number {
		const activePlayers = getActivePlayers().length;
		const maxAllowed = Math.max(1, activePlayers - 1); // leave at least 1 player out
		return Math.min(card.committeeSize, maxAllowed);
	}

	/** Admin initiates project selection — filters cards to fit active player count */
	function initiateProjectSelection(): boolean {
		if (!roomStore.isAdmin || !state.presidentId) return false;
		if (state.project.phase !== 'idle') return false;

		const activePlayers = getActivePlayers().length;

		// Filter cards whose committeeSize fits current active player count
		const availableSmall = SMALL_PROJECTS.filter((c) => c.committeeSize <= activePlayers - 1 || activePlayers <= 2);
		const availableLarge = LARGE_PROJECTS.filter((c) => c.committeeSize <= activePlayers - 1);

		const smallPool = availableSmall.length > 0 ? availableSmall : SMALL_PROJECTS;
		const largePool = availableLarge.length > 0 ? availableLarge : LARGE_PROJECTS;

		const small = randomPickOne(smallPool);
		const large = randomPickOne(largePool);

		// Attach effective committee sizes
		const smallWithEffective = { ...small, committeeSize: effectiveCommitteeSize(small) as 1 | 3 | 5 | 7 };
		const largeWithEffective = { ...large, committeeSize: effectiveCommitteeSize(large) as 1 | 3 | 5 | 7 };

		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject: smallWithEffective,
			largeProject: largeWithEffective
		};
		saveGameSession();

		const president = roomStore.participants.find((p) => p.id === state.presidentId);
		if (!president?.peerId) return false;

		const conn = peerService.getConnection(president.peerId);
		if (!conn) return false;

		peerService.sendMessageToConn(conn, {
			type: 'project-selection-request',
			payload: { smallProject: smallWithEffective, largeProject: largeWithEffective },
			timestamp: Date.now()
		});

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'president-selecting' as ProjectPhase },
			timestamp: Date.now()
		});

		return true;
	}

	function receiveProjectSelectionRequest(smallProject: ProjectCard, largeProject: ProjectCard): void {
		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject,
			largeProject
		};
		saveGameSession();
	}

	function selectProject(projectId: string): void {
		const chosen =
			state.project.smallProject?.id === projectId
				? state.project.smallProject
				: state.project.largeProject?.id === projectId
					? state.project.largeProject
					: null;

		if (!chosen) return;

		state.project.selectedProject = chosen;
		state.project.phase = 'committee-selection';
		saveGameSession();

		peerService.broadcast({
			type: 'project-selected',
			payload: { project: chosen },
			timestamp: Date.now()
		});
	}

	function receiveProjectSelected(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'committee-selection';
		saveGameSession();
	}

	function setCommittee(memberIds: string[]): boolean {
		if (!roomStore.isAdmin || !state.project.selectedProject) return false;
		const expected = state.project.selectedProject.committeeSize;
		if (memberIds.length !== expected) return false;

		state.project.committeeIds = memberIds;
		state.project.phase = 'committee-alerted';
		saveGameSession();

		for (const memberId of memberIds) {
			const participant = roomStore.participants.find((p) => p.id === memberId);
			if (!participant?.peerId) continue;

			const conn = peerService.getConnection(participant.peerId);
			if (!conn) continue;

			peerService.sendMessageToConn(conn, {
				type: 'committee-alert',
				payload: {
					project: state.project.selectedProject,
					committeeIds: memberIds
				},
				timestamp: Date.now()
			});
		}

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'committee-alerted' as ProjectPhase },
			timestamp: Date.now()
		});

		return true;
	}

	function receiveCommitteeAlert(project: ProjectCard, committeeIds: string[]): void {
		state.project.selectedProject = project;
		state.project.committeeIds = committeeIds;
		state.project.phase = 'committee-alerted';
		saveGameSession();
	}

	function initiateVoting(): boolean {
		if (!roomStore.isAdmin || state.project.phase !== 'committee-alerted') return false;

		state.project.phase = 'voting';
		state.project.votes = [];
		saveGameSession();

		for (const memberId of state.project.committeeIds) {
			const participant = roomStore.participants.find((p) => p.id === memberId);
			if (!participant?.peerId) continue;

			const conn = peerService.getConnection(participant.peerId);
			if (!conn) continue;

			peerService.sendMessageToConn(conn, {
				type: 'vote-request',
				payload: { project: state.project.selectedProject },
				timestamp: Date.now()
			});
		}

		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'voting' as ProjectPhase },
			timestamp: Date.now()
		});

		return true;
	}

	function receiveVoteRequest(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'voting';
		saveGameSession();
	}

	function submitVote(vote: VoteChoice): void {
		const localId = roomStore.localParticipant?.id;
		const localName = roomStore.localParticipant?.name;
		if (!localId || !localName) return;

		peerService.broadcast({
			type: 'vote-submitted',
			payload: {
				participantId: localId,
				participantName: localName,
				vote
			},
			timestamp: Date.now()
		});

		state.project.phase = 'idle';
		saveGameSession();
	}

	function receiveVoteSubmitted(vote: CommitteeVote): void {
		if (!state.project.committeeIds.includes(vote.participantId)) return;
		if (state.project.votes.find((v) => v.participantId === vote.participantId)) return;

		state.project.votes = [...state.project.votes, vote];

		if (state.project.votes.length === state.project.committeeIds.length) {
			resolveProject();
		}
	}

	function resolveProject(): void {
		const project = state.project.selectedProject;
		if (!project) return;

		const supportCount = state.project.votes.filter((v) => v.vote === 'support').length;
		const needed = Math.ceil(project.committeeSize / 2);
		const result = supportCount >= needed ? 'success' : 'failure';

		state.project.result = result;
		state.project.phase = 'resolved';

		// --- Auto-update thresholds ---
		if (result === 'success') {
			// Public Spending: add project cost if any Good Politician on committee voted Support
			const committeeGoodPoliticians = state.project.votes.filter((v) => {
				const pr = state.playerRoles.find((r) => r.participantId === v.participantId);
				return pr?.role.type === 'good-politician' && v.vote === 'support';
			});
			if (committeeGoodPoliticians.length > 0) {
				state.trackers.publicSpending += project.cost;
			}

			// Corruption Fund: add kickback if any Corrupt Politician voted Support
			const committeeCorrupt = state.project.votes.filter((v) => {
				const pr = state.playerRoles.find((r) => r.participantId === v.participantId);
				return pr?.role.type === 'corrupt-politician' && v.vote === 'support';
			});
			if (committeeCorrupt.length > 0) {
				state.trackers.corruptionFund += project.kickback;
			}

			// Kaban ng Bayan decreases by project cost
			state.trackers.kabanNgBayan = Math.max(0, state.trackers.kabanNgBayan - project.cost);
		}

		saveGameSession();
		broadcastTrackerUpdate();
		triggerWinIfMet();

		peerService.broadcast({
			type: 'project-resolved',
			payload: {
				project,
				result,
				votes: state.project.votes
			},
			timestamp: Date.now()
		});
	}

	function receiveProjectResolved(project: ProjectCard, result: 'success' | 'failure', votes: CommitteeVote[]): void {
		state.project.selectedProject = project;
		state.project.result = result;
		state.project.votes = votes;
		state.project.phase = 'resolved';
		saveGameSession();
	}

	function receiveProjectPhaseUpdate(phase: ProjectPhase): void {
		state.project.phase = phase;
	}

	function resetProject(): void {
		state.project = { ...DEFAULT_PROJECT_STATE };
		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'idle' as ProjectPhase },
			timestamp: Date.now()
		});
	}

	function receiveWinCondition(result: WinResult): void {
		state.winCondition = result;
		saveGameSession();
	}

	return {
		get state() {
			return state;
		},
		get phase() {
			return state.phase;
		},
		get playerRoles() {
			return state.playerRoles;
		},
		get localRole() {
			return state.localRole;
		},
		get round() {
			return state.round;
		},
		get isStarting() {
			return state.isStarting;
		},
		get showRoleReveal() {
			return state.showRoleReveal;
		},
		get playerCount() {
			return getPlayerCount();
		},
		get playersNeeded() {
			return getPlayersNeeded();
		},
		get canStart() {
			return canStartGame();
		},
		get presidentId() {
			return state.presidentId;
		},
		get presidentName() {
			return getPresidentName();
		},
		get incomingMessage() {
			return state.incomingMessage;
		},
		get showPresidentReveal() {
			return state.showPresidentReveal;
		},
		get project() {
			return state.project;
		},
		get trackers() {
			return state.trackers;
		},
		get playerStates() {
			return state.playerStates;
		},
		get audits() {
			return state.audits;
		},
		get coaInbox() {
			return state.coaInbox;
		},
		get winCondition() {
			return state.winCondition;
		},
		get showNightAction() {
			return state.showNightAction;
		},
		get showCoaInbox() {
			return state.showCoaInbox;
		},
		get freeCorruptCount() {
			return getFreeCorruptCount();
		},
		get coaSilencedThisYear() {
			return state.coaSilencedThisYear;
		},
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
		// Year / treasury
		advanceYear,
		receiveYearAdvanced,
		announceKaban,
		// Night phase
		recordStealVote,
		submitNightAction,
		closeNightAction,
		applyHitman,
		applySilenceCoa,
		// Jail
		jailPlayer,
		receivePlayerJailed,
		triggerAutoJail,
		// COA
		sendAuditToCoa,
		receiveCoaAudit,
		receiveCoaSilenced,
		closeCoaInbox,
		receiveTrackerUpdate,
		// Win condition
		receiveWinCondition,
		// Admin testing utilities
		changePlayerRole,
		receiveRoleChanged,
		// Project system
		initiateProjectSelection,
		receiveProjectSelectionRequest,
		selectProject,
		receiveProjectSelected,
		setCommittee,
		receiveCommitteeAlert,
		initiateVoting,
		receiveVoteRequest,
		submitVote,
		receiveVoteSubmitted,
		receiveProjectResolved,
		receiveProjectPhaseUpdate,
		resetProject
	};
}

export const gameStore = createGameStore();
