import { browser } from '$app/environment';
import { peerService, type ConnectionStatus } from '$lib/services/peer.svelte';
import type { Participant, PlayerRole } from '$lib/types/game';

export type { Participant };

export interface RoomState {
	code: string | null;
	isAdmin: boolean;
	participants: Participant[];
	localParticipant: Participant | null;
	isConnected: boolean;
	connectionStatus: ConnectionStatus;
	error: string | null;
	isReconnecting: boolean;
}

interface StoredSession {
	code: string;
	participantId: string;
	participantName: string;
	isAdmin: boolean;
	joinedAt: number;
}

const SESSION_STORAGE_KEY = 'active_room_session';

function generateRoomCode(): string {
	const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
	let code = '';
	for (let i = 0; i < 6; i++) {
		code += chars.charAt(Math.floor(Math.random() * chars.length));
	}
	return code;
}

function generateParticipantId(): string {
	return crypto.randomUUID();
}

function createRoomStore() {
	let state = $state<RoomState>({
		code: null,
		isAdmin: false,
		participants: [],
		localParticipant: null,
		isConnected: false,
		connectionStatus: 'disconnected',
		error: null,
		isReconnecting: false
	});

	function saveSession(session: StoredSession): void {
		if (browser) {
			sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
		}
	}

	function getStoredSession(): StoredSession | null {
		if (!browser) return null;
		const stored = sessionStorage.getItem(SESSION_STORAGE_KEY);
		if (!stored) return null;
		try {
			return JSON.parse(stored) as StoredSession;
		} catch {
			return null;
		}
	}

	function clearStoredSession(): void {
		if (browser) {
			sessionStorage.removeItem(SESSION_STORAGE_KEY);
		}
	}

	let gameStartCallback: ((roleAssignments: PlayerRole[]) => void) | null = null;
	let gameRoleAssignmentCallback: ((role: PlayerRole) => void) | null = null;

	function setGameCallbacks(callbacks: {
		onGameStart?: (roleAssignments: PlayerRole[]) => void;
		onGameRoleAssignment?: (role: PlayerRole) => void;
	}) {
		if (callbacks.onGameStart) gameStartCallback = callbacks.onGameStart;
		if (callbacks.onGameRoleAssignment) gameRoleAssignmentCallback = callbacks.onGameRoleAssignment;
	}

	function setupPeerCallbacks() {
		peerService.setCallbacks({
			onParticipantJoin: (participant) => {
				addParticipant(participant);
				if (state.isAdmin) {
					peerService.sendParticipantList(state.participants);
				}
			},
			onParticipantLeave: (participantId) => {
				const participant = state.participants.find(
					(p) => p.peerId === participantId || p.id === participantId
				);
				if (participant) {
					removeParticipant(participant.id);
					if (state.isAdmin) {
						peerService.sendParticipantLeave(participant.id);
					}
				}
			},
			onParticipantListReceived: (participants) => {
				const localId = state.localParticipant?.id;
				state.participants = participants;
				if (localId && !participants.find((p) => p.id === localId) && state.localParticipant) {
					state.participants = [...state.participants, state.localParticipant];
				}
			},
			onConnectionStatusChange: (status) => {
				state.connectionStatus = status;
				if (status === 'connected') {
					state.isConnected = true;
				} else if (status === 'error' || status === 'disconnected') {
					if (!state.isAdmin) {
						state.isConnected = false;
					}
				}
			},
			onGameStart: (roleAssignments) => {
				gameStartCallback?.(roleAssignments);
			},
			onGameRoleAssignment: (role) => {
				gameRoleAssignmentCallback?.(role);
			}
		});
	}

	function getStoredName(): string | null {
		if (!browser) return null;
		return localStorage.getItem('participant_name');
	}

	function setStoredName(name: string): void {
		if (browser) {
			localStorage.setItem('participant_name', name);
		}
	}

	async function createRoom(participantName: string): Promise<string> {
		const code = generateRoomCode();
		const participantId = generateParticipantId();
		const joinedAt = Date.now();

		setStoredName(participantName);
		setupPeerCallbacks();

		state = {
			code,
			isAdmin: true,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: false
		};

		try {
			const peerId = await peerService.initializePeer(code, true);

			const localParticipant: Participant = {
				id: participantId,
				name: participantName,
				isAdmin: true,
				joinedAt,
				peerId
			};

			state.localParticipant = localParticipant;
			state.participants = [localParticipant];
			state.isConnected = true;
			state.connectionStatus = 'connected';

			saveSession({
				code,
				participantId,
				participantName,
				isAdmin: true,
				joinedAt
			});

			return code;
		} catch (err) {
			state.error = err instanceof Error ? err.message : 'Failed to create room';
			state.connectionStatus = 'error';
			throw err;
		}
	}

	async function joinRoom(code: string, participantName: string, existingParticipantId?: string): Promise<boolean> {
		const normalizedCode = code.toUpperCase().trim();
		const participantId = existingParticipantId || generateParticipantId();
		const joinedAt = Date.now();

		setStoredName(participantName);
		setupPeerCallbacks();

		state = {
			code: normalizedCode,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: !!existingParticipantId
		};

		try {
			const peerId = await peerService.initializePeer(normalizedCode, false);

			const localParticipant: Participant = {
				id: participantId,
				name: participantName,
				isAdmin: false,
				joinedAt,
				peerId
			};

			state.localParticipant = localParticipant;
			state.participants = [localParticipant];

			const conn = await peerService.connectToHost(normalizedCode);

			peerService.announceJoin(localParticipant, conn);

			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.isReconnecting = false;

			saveSession({
				code: normalizedCode,
				participantId,
				participantName,
				isAdmin: false,
				joinedAt
			});

			return true;
		} catch (err) {
			state.error = err instanceof Error ? err.message : 'Failed to join room';
			state.connectionStatus = 'error';
			state.isConnected = false;
			state.isReconnecting = false;
			peerService.destroy();
			clearStoredSession();
			throw err;
		}
	}

	async function reconnectToRoom(roomCode: string): Promise<boolean> {
		const session = getStoredSession();
		
		if (!session || session.code !== roomCode) {
			return false;
		}

		setupPeerCallbacks();

		state = {
			code: session.code,
			isAdmin: session.isAdmin,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: true
		};

		try {
			const peerId = await peerService.initializePeer(session.code, session.isAdmin);

			const localParticipant: Participant = {
				id: session.participantId,
				name: session.participantName,
				isAdmin: session.isAdmin,
				joinedAt: session.joinedAt,
				peerId
			};

			state.localParticipant = localParticipant;
			state.participants = [localParticipant];

			if (!session.isAdmin) {
				const conn = await peerService.connectToHost(session.code);
				peerService.announceJoin(localParticipant, conn);
			}

			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.isReconnecting = false;

			return true;
		} catch (err) {
			state.error = err instanceof Error ? err.message : 'Failed to reconnect';
			state.connectionStatus = 'error';
			state.isConnected = false;
			state.isReconnecting = false;
			peerService.destroy();
			clearStoredSession();
			return false;
		}
	}

	function hasStoredSession(roomCode?: string): boolean {
		const session = getStoredSession();
		if (!session) return false;
		if (roomCode) return session.code === roomCode;
		return true;
	}

	function leaveRoom(): void {
		if (state.localParticipant) {
			peerService.sendParticipantLeave(state.localParticipant.id);
		}

		peerService.destroy();
		clearStoredSession();

		state = {
			code: null,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'disconnected',
			error: null,
			isReconnecting: false
		};
	}

	function addParticipant(participant: Participant): void {
		if (!state.participants.find((p) => p.id === participant.id)) {
			state.participants = [...state.participants, participant];
		}
	}

	function removeParticipant(participantId: string): void {
		state.participants = state.participants.filter((p) => p.id !== participantId);
	}

	function setError(error: string | null): void {
		state.error = error;
	}

	function updateParticipantName(name: string): void {
		if (state.localParticipant) {
			state.localParticipant.name = name;
			setStoredName(name);
			state.participants = state.participants.map((p) =>
				p.id === state.localParticipant?.id ? { ...p, name } : p
			);
		}
	}

	return {
		get state() {
			return state;
		},
		get code() {
			return state.code;
		},
		get isAdmin() {
			return state.isAdmin;
		},
		get participants() {
			return state.participants;
		},
		get localParticipant() {
			return state.localParticipant;
		},
		get isConnected() {
			return state.isConnected;
		},
		get connectionStatus() {
			return state.connectionStatus;
		},
		get error() {
			return state.error;
		},
		get isReconnecting() {
			return state.isReconnecting;
		},
		getStoredName,
		getStoredSession,
		hasStoredSession,
		createRoom,
		joinRoom,
		reconnectToRoom,
		leaveRoom,
		addParticipant,
		removeParticipant,
		setError,
		updateParticipantName,
		setGameCallbacks
	};
}

export const roomStore = createRoomStore();
