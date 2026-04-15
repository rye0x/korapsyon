import { browser } from '$app/environment';
import {
	peerService,
	type ConnectionStatus,
	type HostTransferPayload,
	type YouWereKickedPayload
} from '$lib/services/peer.svelte';
import type { Participant, PlayerRole, AdminMessage } from '$lib/types/game';

let assumingHost = false;
let hostReconnectInFlight: Promise<void> | null = null;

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
	let presidentUpdateCallback: ((presidentId: string | null) => void) | null = null;
	let adminMessageCallback: ((message: AdminMessage) => void) | null = null;
	let projectSelectionRequestCallback: ((payload: { smallProject: unknown; largeProject: unknown }) => void) | null = null;
	let projectSelectedCallback: ((payload: { project: unknown }) => void) | null = null;
	let committeeAlertCallback: ((payload: { project: unknown; committeeIds: string[] }) => void) | null = null;
	let voteRequestCallback: ((payload: { project: unknown }) => void) | null = null;
	let voteSubmittedCallback: ((payload: { participantId: string; participantName: string; vote: string }) => void) | null = null;
	let projectResolvedCallback: ((payload: { project: unknown; result: string; votes: unknown[] }) => void) | null = null;
	let projectPhaseUpdateCallback: ((payload: { phase: string }) => void) | null = null;

	function setGameCallbacks(callbacks: {
		onGameStart?: (roleAssignments: PlayerRole[]) => void;
		onGameRoleAssignment?: (role: PlayerRole) => void;
		onPresidentUpdate?: (presidentId: string | null) => void;
		onAdminMessage?: (message: AdminMessage) => void;
		onProjectSelectionRequest?: (payload: { smallProject: unknown; largeProject: unknown }) => void;
		onProjectSelected?: (payload: { project: unknown }) => void;
		onCommitteeAlert?: (payload: { project: unknown; committeeIds: string[] }) => void;
		onVoteRequest?: (payload: { project: unknown }) => void;
		onVoteSubmitted?: (payload: { participantId: string; participantName: string; vote: string }) => void;
		onProjectResolved?: (payload: { project: unknown; result: string; votes: unknown[] }) => void;
		onProjectPhaseUpdate?: (payload: { phase: string }) => void;
	}) {
		if (callbacks.onGameStart) gameStartCallback = callbacks.onGameStart;
		if (callbacks.onGameRoleAssignment) gameRoleAssignmentCallback = callbacks.onGameRoleAssignment;
		if (callbacks.onPresidentUpdate) presidentUpdateCallback = callbacks.onPresidentUpdate;
		if (callbacks.onAdminMessage) adminMessageCallback = callbacks.onAdminMessage;
		if (callbacks.onProjectSelectionRequest) projectSelectionRequestCallback = callbacks.onProjectSelectionRequest;
		if (callbacks.onProjectSelected) projectSelectedCallback = callbacks.onProjectSelected;
		if (callbacks.onCommitteeAlert) committeeAlertCallback = callbacks.onCommitteeAlert;
		if (callbacks.onVoteRequest) voteRequestCallback = callbacks.onVoteRequest;
		if (callbacks.onVoteSubmitted) voteSubmittedCallback = callbacks.onVoteSubmitted;
		if (callbacks.onProjectResolved) projectResolvedCallback = callbacks.onProjectResolved;
		if (callbacks.onProjectPhaseUpdate) projectPhaseUpdateCallback = callbacks.onProjectPhaseUpdate;
	}

	function pickHostSuccessor(participants: Participant[], leavingAdminId: string): Participant | null {
		const others = participants.filter((p) => p.id !== leavingAdminId);
		const candidates = others.filter((p) => !p.isAdmin);
		if (candidates.length === 0) return null;
		return [...candidates].sort((a, b) => a.joinedAt - b.joinedAt)[0] ?? null;
	}

	function buildParticipantsAfterHostTransfer(
		participants: Participant[],
		oldAdminId: string,
		successorId: string
	): Participant[] {
		return participants
			.filter((p) => p.id !== oldAdminId)
			.map((p) => ({ ...p, isAdmin: p.id === successorId }));
	}

	async function assumeHostRole(payload: HostTransferPayload) {
		if (!payload.roomCode || !state.localParticipant) return;
		assumingHost = true;
		try {
			peerService.destroy();
			const peerId = await peerService.initializePeer(payload.roomCode, true, { adminIdRetries: 12 });
			const meId = state.localParticipant.id;
			const merged = payload.participants.map((p) =>
				p.id === meId ? { ...p, isAdmin: true, peerId } : { ...p, isAdmin: false }
			);
			const me = merged.find((p) => p.id === meId);
			if (me) {
				state.localParticipant = me;
				state.participants = merged;
				state.code = payload.roomCode;
				state.isAdmin = true;
				state.isConnected = true;
				state.connectionStatus = 'connected';
				state.error = null;
				saveSession({
					code: payload.roomCode,
					participantId: me.id,
					participantName: me.name,
					isAdmin: true,
					joinedAt: me.joinedAt
				});
				peerService.sendParticipantList(state.participants);
			}
		} catch (e) {
			state.error = e instanceof Error ? e.message : 'Failed to become host';
			state.connectionStatus = 'error';
			state.isConnected = false;
		} finally {
			assumingHost = false;
		}
	}

	async function handleHostReconnect() {
		if (!state.code || !state.localParticipant || state.isAdmin || assumingHost) return;
		if (hostReconnectInFlight) return hostReconnectInFlight;

		hostReconnectInFlight = (async () => {
			state.connectionStatus = 'connecting';
			try {
				const conn = await peerService.reconnectToHostWithBackoff(state.code!);
				peerService.announceJoin(state.localParticipant!, conn);
				state.isConnected = true;
				state.connectionStatus = 'connected';
				state.error = null;
			} catch {
				state.error = 'Lost connection to the room host';
				state.isConnected = false;
				state.connectionStatus = 'error';
			} finally {
				hostReconnectInFlight = null;
			}
		})();

		return hostReconnectInFlight;
	}

	function handleKicked(_payload: YouWereKickedPayload) {
		peerService.destroy();
		clearStoredSession();
		state = {
			code: null,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'disconnected',
			error: 'You were removed from the room by the host',
			isReconnecting: false
		};
	}

	async function connectToHostWithRetry(roomCode: string, maxAttempts: number) {
		let lastErr: Error | null = null;
		for (let i = 0; i < maxAttempts; i++) {
			if (i > 0) {
				await new Promise((r) => setTimeout(r, 1500 * i));
			}
			try {
				return await peerService.connectToHost(roomCode);
			} catch (e) {
				lastErr = e instanceof Error ? e : new Error(String(e));
			}
		}
		throw lastErr ?? new Error('Could not connect to the room host');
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
				/** participantId may be a peerId (from a conn close) or a stable id
				 *  (from a participant-leave broadcast). Stale closes for replaced
				 *  connections are already filtered upstream in peer.svelte.ts. */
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
			},
			onHostConnectionLost: () => {
				void handleHostReconnect();
			},
			onHostTransfer: (payload) => {
				void assumeHostRole(payload);
			},
			onKicked: (payload) => {
				handleKicked(payload);
			},
			onPresidentUpdate: (presidentId) => {
				presidentUpdateCallback?.(presidentId);
			},
			onAdminMessage: (message) => {
				adminMessageCallback?.(message);
			},
			onProjectSelectionRequest: (payload) => {
				projectSelectionRequestCallback?.(payload);
			},
			onProjectSelected: (payload) => {
				projectSelectedCallback?.(payload);
			},
			onCommitteeAlert: (payload) => {
				committeeAlertCallback?.(payload);
			},
			onVoteRequest: (payload) => {
				voteRequestCallback?.(payload);
			},
			onVoteSubmitted: (payload) => {
				voteSubmittedCallback?.(payload);
			},
			onProjectResolved: (payload) => {
				projectResolvedCallback?.(payload);
			},
			onProjectPhaseUpdate: (payload) => {
				projectPhaseUpdateCallback?.(payload);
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
			const peerId = await peerService.initializePeer(code, true, { adminIdRetries: 8 });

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

			const conn = await connectToHostWithRetry(normalizedCode, 3);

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
			const peerId = await peerService.initializePeer(
				session.code,
				session.isAdmin,
				session.isAdmin ? { adminIdRetries: 12 } : undefined
			);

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
				const conn = await connectToHostWithRetry(session.code, 5);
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

	async function leaveRoom(): Promise<void> {
		const admin = state.localParticipant;
		const code = state.code;

		if (admin?.isAdmin && code && state.participants.length > 1) {
			const successor = pickHostSuccessor(state.participants, admin.id);
			if (successor?.peerId) {
				const conn = peerService.getConnection(successor.peerId);
				if (conn) {
					const nextList = buildParticipantsAfterHostTransfer(state.participants, admin.id, successor.id);
					peerService.sendHostTransfer(conn, {
						roomCode: code,
						participants: nextList
					});
					await new Promise((r) => setTimeout(r, 550));
				}
			}
		}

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

	function kickParticipant(targetParticipantId: string): boolean {
		if (!state.isAdmin || !state.localParticipant || targetParticipantId === state.localParticipant.id) {
			return false;
		}
		const target = state.participants.find((p) => p.id === targetParticipantId);
		if (!target?.peerId) return false;
		return peerService.kickRemotePeer(target.peerId);
	}

	function addParticipant(participant: Participant): void {
		const existing = state.participants.find((p) => p.id === participant.id);
		if (existing) {
			// Update peerId if the player reconnected with a new peer connection
			if (participant.peerId && existing.peerId !== participant.peerId) {
				state.participants = state.participants.map((p) =>
					p.id === participant.id ? { ...p, peerId: participant.peerId } : p
				);
			}
		} else {
			state.participants = [...state.participants, participant];
		}
	}

	function removeParticipant(participantId: string): void {
		state.participants = state.participants.filter((p) => p.id !== participantId);
	}

	function populateFakePlayers(count: number): void {
		const names = [
			'Juan', 'Maria', 'Pedro', 'Ana', 'Carlos', 'Rosa', 'Miguel', 'Elena',
			'Jose', 'Sofia', 'Luis', 'Carmen', 'Diego', 'Isabel', 'Rafael', 'Teresa'
		];
		const existing = state.participants.length;
		const toAdd = Math.min(count, names.length) - existing + (state.localParticipant ? 1 : 0);
		for (let i = 0; i < toAdd; i++) {
			const idx = (existing - 1 + i) % names.length;
			const participant: Participant = {
				id: crypto.randomUUID(),
				name: names[idx],
				isAdmin: false,
				joinedAt: Date.now() + i,
				peerId: `fake-peer-${idx}`
			};
			state.participants = [...state.participants, participant];
		}
	}

	function clearFakePlayers(): void {
		state.participants = state.participants.filter(
			(p) => p.id === state.localParticipant?.id || !p.peerId?.startsWith('fake-peer-')
		);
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
		kickParticipant,
		addParticipant,
		removeParticipant,
		populateFakePlayers,
		clearFakePlayers,
		setError,
		updateParticipantName,
		setGameCallbacks
	};
}

export const roomStore = createRoomStore();
