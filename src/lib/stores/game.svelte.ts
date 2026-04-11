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
	VoteChoice
} from '$lib/types/game';

export type { Role, RoleType, PlayerRole, GamePhase, AdminMessage, ProjectCard, ProjectState, ProjectPhase, CommitteeVote, VoteChoice };

export interface GameState {
	phase: GamePhase;
	playerRoles: PlayerRole[];
	localRole: Role | null;
	round: number;
	isStarting: boolean;
	showRoleReveal: boolean;
	presidentId: string | null;
	showPresidentReveal: boolean;
	incomingMessage: AdminMessage | null;
	project: ProjectState;
}

const DEFAULT_PROJECT_STATE: ProjectState = {
	phase: 'idle',
	smallProject: null,
	largeProject: null,
	selectedProject: null,
	committeeIds: [],
	votes: [],
	result: null
};

// --- Project Card Pool ---
// Based on docs/mechanics/projects.md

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
			'Auto Jail — Can vote to jail suspected corrupt politicians (3 Years Jail Time)',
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
			'You are a Corrupt Politician. There are 3 of you. You steal from the Kaban ng Bayan and take kickbacks into the Corruption Fund while avoiding jail. If all 3 Corrupt Politicians are permanently eliminated, Good wins immediately.',
		abilities: [
			'Silence COA — Costs 2 coins to silence the COA during the public phase',
			'Hitman — Costs 11 coins to permanently eliminate a player',
			'Stealing: Amount depends on how many free Corrupt Politicians steal (3 → split three ways, 2 → split two ways, 1 → take all)',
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
			'Protect — Choose a player to protect from jailing this round',
			'Save — Choose a player to save from elimination (Hitman)',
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
			'Once per game during Discussion: Witness — publicly reveal this Year\'s investigation and trigger a runoff jail vote on that player only',
			'After Witness, the normal jail vote still happens; using Witness exposes you as Ombudsperson'
		],
		alignment: 'good'
	},
	coa: {
		type: 'coa',
		name: 'COA (Commission on Audit)',
		description:
			'You are the COA. You receive critical financial information that no one else has access to. Use this information wisely during Discussion to expose corruption. Corrupt Politicians can silence you for 2 coins.',
		abilities: [
			'Information — You can see the following each round:',
			'  1. Public Spending Threshold',
			'  2. Kaban ng Bayan (national treasury amount)',
			'  3. Amount Stolen by corrupt politicians',
			'  4. If there is a kickback + committee members involved',
			'Can be silenced by Corrupt Politicians (costs them 2 coins)'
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
	phase: GamePhase;
	localRole: Role | null;
	round: number;
	presidentId: string | null;
	playerRoles: PlayerRole[];
	project: ProjectState;
}

function createGameStore() {
	let state = $state<GameState>({
		phase: 'lobby',
		playerRoles: [],
		localRole: null,
		round: 0,
		isStarting: false,
		showRoleReveal: false,
		presidentId: null,
		showPresidentReveal: false,
		incomingMessage: null,
		project: { ...DEFAULT_PROJECT_STATE }
	});

	function saveGameSession(): void {
		if (browser && state.phase !== 'lobby') {
			const session: StoredGameSession = {
				phase: state.phase,
				localRole: state.localRole,
				round: state.round,
				presidentId: state.presidentId,
				playerRoles: state.playerRoles,
				project: state.project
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
		if (session && session.phase !== 'lobby') {
			state.phase = session.phase;
			state.localRole = session.localRole;
			state.round = session.round;
			state.presidentId = session.presidentId ?? null;
			state.playerRoles = session.playerRoles ?? [];
			state.project = session.project ?? { ...DEFAULT_PROJECT_STATE };
			return true;
		}
		return false;
	}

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

	function startGame(): boolean {
		if (!roomStore.isAdmin) {
			return false;
		}

		if (!canStartGame()) {
			return false;
		}

		state.isStarting = true;

		const players = getPlayersExcludingAdmin();
		const roleAssignments = generateRoleAssignments(players);

		state.playerRoles = roleAssignments;
		state.phase = 'role-reveal';
		state.round = 1;
		state.presidentId = null;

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

	function setPresident(participantId: string): void {
		state.presidentId = participantId;
		saveGameSession();
		// Broadcast to all players
		peerService.broadcast({
			type: 'president-update',
			payload: { presidentId: participantId },
			timestamp: Date.now()
		});
	}

	function endPresidency(): void {
		state.presidentId = null;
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

	function endGame(): void {
		state = {
			phase: 'lobby',
			playerRoles: [],
			localRole: null,
			round: 0,
			isStarting: false,
			showRoleReveal: false,
			presidentId: null,
			showPresidentReveal: false,
			incomingMessage: null,
			project: { ...DEFAULT_PROJECT_STATE }
		};
		clearGameSession();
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

	// --- Project System Functions ---

	function randomPickOne<T>(arr: T[]): T {
		return arr[Math.floor(Math.random() * arr.length)];
	}

	/** Admin initiates project selection — generates 2 random cards and sends to president */
	function initiateProjectSelection(): boolean {
		if (!roomStore.isAdmin || !state.presidentId) return false;
		if (state.project.phase !== 'idle') return false;

		const small = randomPickOne(SMALL_PROJECTS);
		const large = randomPickOne(LARGE_PROJECTS);

		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject: small,
			largeProject: large
		};
		saveGameSession();

		// Send the two project options to the president
		const president = roomStore.participants.find((p) => p.id === state.presidentId);
		if (!president?.peerId) return false;

		const conn = peerService.getConnection(president.peerId);
		if (!conn) return false;

		peerService.sendMessageToConn(conn, {
			type: 'project-selection-request',
			payload: { smallProject: small, largeProject: large },
			timestamp: Date.now()
		});

		// Also broadcast phase update to all so they see "President is selecting a project..."
		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'president-selecting' as ProjectPhase },
			timestamp: Date.now()
		});

		return true;
	}

	/** President receives the two project cards */
	function receiveProjectSelectionRequest(smallProject: ProjectCard, largeProject: ProjectCard): void {
		state.project = {
			...DEFAULT_PROJECT_STATE,
			phase: 'president-selecting',
			smallProject,
			largeProject
		};
		saveGameSession();
	}

	/** President picks a project — sends choice back to admin */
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

		// Send choice to admin (host)
		peerService.broadcast({
			type: 'project-selected',
			payload: { project: chosen },
			timestamp: Date.now()
		});
	}

	/** Admin receives the president's project choice */
	function receiveProjectSelected(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'committee-selection';
		saveGameSession();
	}

	/** Admin selects committee members and alerts them */
	function setCommittee(memberIds: string[]): boolean {
		if (!roomStore.isAdmin || !state.project.selectedProject) return false;
		if (memberIds.length !== state.project.selectedProject.committeeSize) return false;

		state.project.committeeIds = memberIds;
		state.project.phase = 'committee-alerted';
		saveGameSession();

		// Send project info to each committee member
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

		// Broadcast phase update
		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'committee-alerted' as ProjectPhase },
			timestamp: Date.now()
		});

		return true;
	}

	/** Committee member receives alert about the project */
	function receiveCommitteeAlert(project: ProjectCard, committeeIds: string[]): void {
		state.project.selectedProject = project;
		state.project.committeeIds = committeeIds;
		state.project.phase = 'committee-alerted';
		saveGameSession();
	}

	/** Admin initiates voting phase */
	function initiateVoting(): boolean {
		if (!roomStore.isAdmin || state.project.phase !== 'committee-alerted') return false;

		state.project.phase = 'voting';
		state.project.votes = [];
		saveGameSession();

		// Tell committee members to start voting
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

		// Broadcast phase update
		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'voting' as ProjectPhase },
			timestamp: Date.now()
		});

		return true;
	}

	/** Committee member receives vote request */
	function receiveVoteRequest(project: ProjectCard): void {
		state.project.selectedProject = project;
		state.project.phase = 'voting';
		saveGameSession();
	}

	/** Committee member submits their vote — sends to admin */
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

		// Mark locally that we voted
		state.project.phase = 'idle'; // hide vote UI for this player
		saveGameSession();
	}

	/** Admin receives a vote from a committee member */
	function receiveVoteSubmitted(vote: CommitteeVote): void {
		if (!state.project.committeeIds.includes(vote.participantId)) return;
		// Avoid duplicate votes
		if (state.project.votes.find((v) => v.participantId === vote.participantId)) return;

		state.project.votes = [...state.project.votes, vote];

		// Check if all votes are in
		if (state.project.votes.length === state.project.committeeIds.length) {
			resolveProject();
		}
	}

	/** Admin resolves the project after all votes are in */
	function resolveProject(): void {
		const project = state.project.selectedProject;
		if (!project) return;

		const supportCount = state.project.votes.filter((v) => v.vote === 'support').length;
		const needed = Math.ceil(project.committeeSize / 2);
		const result = supportCount >= needed ? 'success' : 'failure';

		state.project.result = result;
		state.project.phase = 'resolved';
		saveGameSession();

		// Broadcast result to all players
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

	/** All players receive the project result */
	function receiveProjectResolved(project: ProjectCard, result: 'success' | 'failure', votes: CommitteeVote[]): void {
		state.project.selectedProject = project;
		state.project.result = result;
		state.project.votes = votes;
		state.project.phase = 'resolved';
		saveGameSession();
	}

	/** Receive a phase-only update (for non-involved players to see status) */
	function receiveProjectPhaseUpdate(phase: ProjectPhase): void {
		state.project.phase = phase;
	}

	/** Reset project state for next round */
	function resetProject(): void {
		state.project = { ...DEFAULT_PROJECT_STATE };
		peerService.broadcast({
			type: 'project-phase-update',
			payload: { phase: 'idle' as ProjectPhase },
			timestamp: Date.now()
		});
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
		getPlayersExcludingAdmin,
		getLocalPlayerRole,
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
