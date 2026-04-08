import { browser } from '$app/environment';
import { peerService } from '$lib/services/peer.svelte';
import { roomStore } from '$lib/stores/room.svelte';
import type { Participant, Role, RoleType, PlayerRole, GamePhase } from '$lib/types/game';

export type { Role, RoleType, PlayerRole, GamePhase };

export interface GameState {
	phase: GamePhase;
	playerRoles: PlayerRole[];
	localRole: Role | null;
	round: number;
	isStarting: boolean;
	showRoleReveal: boolean;
}

export const ROLES: Record<RoleType, Role> = {
	'good-politician': {
		type: 'good-politician',
		name: 'Good Politician',
		description:
			'May be elected President and serve on project committees. You have no Hidden Phase action — you are valuable as a trustworthy, kickback-free committee member. Your goal is to help the town reach the Public Works Threshold through clean projects.',
		abilities: [
			'May be elected President; may serve on project committees',
			'Vote in jail votes (2 votes if you are President)',
			'No Hidden Phase action',
			'Primary framing target for Corrupt — a first strike puts you one jail vote from permanent elimination'
		],
		alignment: 'good'
	},
	'corrupt-politician': {
		type: 'corrupt-politician',
		name: 'Corrupt Politician',
		description:
			'May be elected President and serve on project committees like a Good Politician. You steal and take kickbacks into the Corruption Fund while avoiding jail. If both Corrupt Politicians are permanently eliminated, Good wins immediately.',
		abilities: [
			'At setup (before Year 1): open eyes and identify other Corrupt Politicians — your only guaranteed coordination window',
			'Hidden Phase (optional each Year): collectively steal from Kaban ng Bayan (amount depends on how many free Corrupt steal; skip any Year to reduce suspicion)',
			'Governance: on a successful project committee, the kickback printed on the project card is added to the Corruption Fund automatically',
			'Hidden Phase: may Suppress Audit for 1 steal — COA gets a falsified report that Year (cannot be used if you chose not to steal)'
		],
		alignment: 'corrupt'
	},
	lawyer: {
		type: 'lawyer',
		name: 'Lawyer',
		description:
			'Each Year you grant legal protection so a majority jail vote can fail without recording a strike. Protection is secret until it triggers and does not carry over.',
		abilities: [
			'Hidden Phase: choose one active player to protect for that Year',
			'If that player would be jailed by a majority jail vote this Year, jailing is blocked — no strike',
			'You may protect yourself; Lawyer protection applies to Witness runoff votes as normal',
			'When triggered, moderator announces that jailing failed due to legal protection'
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
			'From Year 2 onward you get last Year\'s audit: spending, whether a kickback occurred, and how each committee member voted — information no one else has. Year 1 you receive no prior audit.',
		abilities: [
			'Hidden Phase (Year 2+): receive last Year\'s audit — official project spending, kickback yes/no, committee member votes (Support/Oppose)',
			'Year 1: moderator tells you there is no prior audit',
			'You may share any findings in Discussion; Corrupt may Suppress Audit when stealing — falsified reports look real (e.g. zero spending, no kickback)'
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

export const MIN_PLAYERS = 13;
export const MAX_PLAYERS = 16;
export const FIXED_ROLES_COUNT = 7;

const GAME_SESSION_KEY = 'game_session';

interface StoredGameSession {
	phase: GamePhase;
	localRole: Role | null;
	round: number;
}

function createGameStore() {
	let state = $state<GameState>({
		phase: 'lobby',
		playerRoles: [],
		localRole: null,
		round: 0,
		isStarting: false,
		showRoleReveal: false
	});

	function saveGameSession(): void {
		if (browser && state.phase !== 'lobby') {
			const session: StoredGameSession = {
				phase: state.phase,
				localRole: state.localRole,
				round: state.round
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

	function endGame(): void {
		state = {
			phase: 'lobby',
			playerRoles: [],
			localRole: null,
			round: 0,
			isStarting: false,
			showRoleReveal: false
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
		getPlayersExcludingAdmin,
		getLocalPlayerRole,
		startGame,
		receiveGameStart,
		receiveRoleAssignment,
		closeRoleReveal,
		setPhase,
		endGame,
		restoreGameSession,
		clearGameSession
	};
}

export const gameStore = createGameStore();
