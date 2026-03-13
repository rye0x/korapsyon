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
			'A politician committed to serving the public interest. Your goal is to identify and eliminate corrupt officials.',
		abilities: [
			'Vote during day phase to eliminate suspected corrupt players',
			'Participate in discussions to identify corruption'
		],
		alignment: 'good'
	},
	'corrupt-politician': {
		type: 'corrupt-politician',
		name: 'Corrupt Politician',
		description:
			'A politician who has succumbed to corruption. Work with other corrupt players to take control while avoiding detection.',
		abilities: [
			'Know the identity of other corrupt politicians',
			'Coordinate during night phase to eliminate good players',
			'Blend in during day discussions'
		],
		alignment: 'corrupt'
	},
	lawyer: {
		type: 'lawyer',
		name: 'Lawyer',
		description:
			'A legal expert who can protect players from elimination. Use your skills wisely to protect the innocent.',
		abilities: [
			'Protect one player each night from elimination',
			'Cannot protect the same player two nights in a row',
			'Cannot protect yourself'
		],
		alignment: 'good'
	},
	ombudsperson: {
		type: 'ombudsperson',
		name: 'Ombudsperson',
		description:
			'An independent investigator who can discover the true alignment of players. Your investigations are crucial for the good side.',
		abilities: [
			'Investigate one player each night to learn their alignment',
			'Results are revealed at the start of the next day'
		],
		alignment: 'good'
	},
	coa: {
		type: 'coa',
		name: 'COA (Commission on Audit)',
		description:
			'An auditor who can track financial irregularities. You can detect if a player performed a corrupt action.',
		abilities: [
			'Audit one player each night',
			'Learn if the player performed any action during the night',
			'Helps identify active corrupt players'
		],
		alignment: 'good'
	},
	citizen: {
		type: 'citizen',
		name: 'Citizen',
		description:
			'An ordinary citizen caught in the political struggle. Your vote and voice matter in bringing justice.',
		abilities: [
			'Vote during day phase',
			'Participate in discussions',
			'Your collective voice can turn the tide'
		],
		alignment: 'neutral'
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
