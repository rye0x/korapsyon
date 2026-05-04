import { browser } from '$app/environment';
import {
	peerService,
	type ConnectionStatus,
	type YouWereKickedPayload
} from '$lib/services/peer.svelte';
import type { Participant, PlayerRole, AdminMessage, ExportedGameState, AdminTransferPayload } from '$lib/types/game';

let adminTransferInProgress = false;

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
	isSpectator?: boolean;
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

	let getGameStateForSync: (() => ExportedGameState | null) | null = null;
	let getLastSpectatorEventForSync: (() => unknown) | null = null;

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

	let hostReconnectInFlight = false;

	/** Soft reconnect: keep the player's UI/game state intact and just rebuild the
	 *  data channel. Reloading the page (the previous behavior) was destructive on
	 *  every brief blip — players lost the participant list, banners, and any
	 *  open dialogs until the host re-broadcast everything. */
	async function handleHostReconnect() {
		if (!state.code || !state.localParticipant || state.isAdmin) return;
		if (adminTransferInProgress) return;
		if (hostReconnectInFlight) return;
		hostReconnectInFlight = true;

		const roomCode = state.code;
		state.isReconnecting = true;
		state.connectionStatus = 'connecting';
		state.isConnected = false;

		try {
			let conn;
			try {
				conn = await peerService.reconnectToHostWithBackoff(roomCode, 10);
			} catch {
				/** Our local peer instance might have been torn down too (signaling
				 *  closed by the server, browser bfcache, etc). Re-init and retry. */
				peerService.destroy();
				const newPeerId = await peerService.initializePeer(roomCode, false);
				if (state.localParticipant) {
					state.localParticipant = { ...state.localParticipant, peerId: newPeerId };
				}
				conn = await peerService.reconnectToHostWithBackoff(roomCode, 10);
			}

			if (state.localParticipant) {
				peerService.announceJoin(state.localParticipant, conn);
				/** Ask the host to push fresh state for this peer (participant list +
				 *  in-progress game state). The host already does this in
				 *  handleAdminParticipantJoin, but explicitly requesting closes the
				 *  edge case where our announce-join races a stale view. */
				peerService.sendMessageToConn(conn, {
					type: 'sync-request',
					payload: null,
					timestamp: Date.now()
				});
			}
			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.isReconnecting = false;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Could not reconnect to host';
			state.error = msg === 'Room not found' ? 'This room no longer exists' : 'Lost connection to the host';
			state.connectionStatus = 'error';
			state.isReconnecting = false;
		} finally {
			hostReconnectInFlight = false;
		}
	}

	function handleKicked(payload: YouWereKickedPayload) {
		peerService.destroy();
		clearStoredSession();
		state = {
			code: null,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'disconnected',
			error: payload.reason || 'You were removed from the room by the host',
			isReconnecting: false
		};
	}

	async function connectToHostWithRetry(roomCode: string, maxAttempts: number) {
		let lastErr: Error | null = null;
		for (let i = 0; i < maxAttempts; i++) {
			if (i > 0) {
				await new Promise((r) => setTimeout(r, 2000 * i));
			}
			try {
				return await peerService.connectToHost(roomCode);
			} catch (e) {
				lastErr = e instanceof Error ? e : new Error(String(e));
				if (lastErr.message === 'Room not found') throw lastErr;
			}
		}
		throw lastErr ?? new Error('Could not connect to the room host');
	}

	function rejectParticipantWithReason(participant: Participant, reason: string): void {
		const conn = participant.peerId ? peerService.getConnection(participant.peerId) : undefined;
		if (!conn) return;
		peerService.sendMessageToConn(conn, {
			type: 'you-were-kicked',
			payload: { reason },
			timestamp: Date.now()
		});
		setTimeout(() => { try { conn.close(); } catch { /* ignore */ } }, 400);
	}

	/** Push the host's authoritative view to a single peer connection. Used both
	 *  on participant-join (right after a player connects) and on sync-request
	 *  (when a player explicitly asks for a refresh after a reconnect). Keeping
	 *  this in one place ensures rejoining players always see the same screen
	 *  the rest of the room sees. */
	function pushFreshStateToConn(participant: Participant): void {
		const conn = participant.peerId ? peerService.getConnection(participant.peerId) : undefined;
		if (!conn) return;

		if (participant.isSpectator) {
			const gameState = getGameStateForSync?.();
			const lastEvent = getLastSpectatorEventForSync?.() ?? null;
			peerService.sendParticipantList(state.participants, conn);
			if (gameState) {
				peerService.sendMessageToConn(conn, {
					type: 'spectator-sync',
					payload: { gameState, participants: state.participants, lastEvent },
					timestamp: Date.now()
				});
			}
			return;
		}

		const gameState = getGameStateForSync?.();
		if (gameState && gameState.phase !== 'lobby') {
			const playerRole = gameState.playerRoles.find((pr) => pr.participantId === participant.id);
			if (playerRole) {
				peerService.sendMessageToConn(conn, {
					type: 'state-sync',
					payload: { gameState, localRole: playerRole, participants: state.participants },
					timestamp: Date.now()
				});
				return;
			}
		}
		peerService.sendParticipantList(state.participants, conn);
	}

	function handleAdminParticipantJoin(participant: Participant): void {
		if (participant.isSpectator) {
			const existingSpectator = state.participants.find(
				(p) => p.isSpectator && p.id !== participant.id
			);
			if (existingSpectator) {
				rejectParticipantWithReason(
					participant,
					'A spectator is already watching this room. Only 1 spectator is allowed.'
				);
				return;
			}
			addParticipant(participant);
			pushFreshStateToConn(participant);
			/** Other players need to see the spectator count update too. */
			peerService.sendParticipantList(state.participants);
			return;
		}

		const gameState = getGameStateForSync?.();
		if (gameState && gameState.phase !== 'lobby') {
			const playerRole = gameState.playerRoles.find((pr) => pr.participantId === participant.id);
			if (!playerRole) {
				rejectParticipantWithReason(
					participant,
					'Game has already started. This room is no longer accepting new players.'
				);
				return;
			}
			addParticipant(participant);
			pushFreshStateToConn(participant);
			/** Tell everyone else this player is back so the lobby/roster updates. */
			peerService.sendParticipantList(state.participants);
			return;
		}

		addParticipant(participant);
		/** Single broadcast covers both the joiner and everyone else — the joiner
		 *  is already in `connectedPeers` once the conn opened, so it receives the
		 *  same broadcast. (Previously we sent direct + broadcast → joiner got
		 *  the list twice and could briefly render a flickering count.) */
		peerService.sendParticipantList(state.participants);
	}

	function handleSyncRequest(remotePeerId: string): void {
		if (!state.isAdmin) return;
		const participant = state.participants.find((p) => p.peerId === remotePeerId);
		if (!participant) return;
		pushFreshStateToConn(participant);
	}

	function setupPeerCallbacks() {
		peerService.setCallbacks({
			onParticipantJoin: (participant) => {
				if (state.isAdmin) {
					handleAdminParticipantJoin(participant);
				} else {
					addParticipant(participant);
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
			},
			onSyncRequest: (conn) => {
				handleSyncRequest(conn.peer);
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
			const msg = err instanceof Error ? err.message : 'Failed to join room';
			state.error = msg === 'Room not found'
				? 'This room no longer exists'
				: msg;
			state.connectionStatus = 'error';
			state.isConnected = false;
			state.isReconnecting = false;
			peerService.destroy();
			clearStoredSession();
			throw err;
		}
	}

	async function joinAsSpectator(code: string, participantName: string): Promise<boolean> {
		const normalizedCode = code.toUpperCase().trim();
		const participantId = generateParticipantId();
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
			isReconnecting: false
		};

		try {
			const peerId = await peerService.initializePeer(normalizedCode, false);

			const localParticipant: Participant = {
				id: participantId,
				name: participantName,
				isAdmin: false,
				isSpectator: true,
				joinedAt,
				peerId
			};

			state.localParticipant = localParticipant;
			state.participants = [localParticipant];

			const conn = await connectToHostWithRetry(normalizedCode, 3);
			peerService.announceJoin(localParticipant, conn);

			state.isConnected = true;
			state.connectionStatus = 'connected';

			saveSession({ code: normalizedCode, participantId, participantName, isAdmin: false, isSpectator: true, joinedAt });
			return true;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to join as spectator';
			state.error = msg === 'Room not found' ? 'This room no longer exists' : msg;
			state.connectionStatus = 'error';
			state.isConnected = false;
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
				isSpectator: session.isSpectator ?? false,
				joinedAt: session.joinedAt,
				peerId
			};

			state.localParticipant = localParticipant;
			state.participants = [localParticipant];

			if (!session.isAdmin) {
				const conn = await connectToHostWithRetry(session.code, 10);
				peerService.announceJoin(localParticipant, conn);
			}

			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.isReconnecting = false;

			return true;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to reconnect';
			state.error = msg === 'Room not found'
				? 'This room no longer exists'
				: msg;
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
		const local = state.localParticipant;

		if (local?.isAdmin && state.participants.length > 1) {
			/** Admin leaves → dissolve the room. Tell every connected peer the room is
			 *  closed so they clear their own session and navigate home. */
			peerService.closeRoomForAll('Room closed by host');
			/** Small tick so the messages flush over the DataChannels before destroy(). */
			await new Promise((r) => setTimeout(r, 300));
		} else if (local) {
			peerService.sendParticipantLeave(local.id);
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

	// --- Admin transfer ---

	async function transferAdmin(
		newAdminParticipantId: string,
		options: {
			getGameState: () => ExportedGameState;
			onBecomePlayer: (gameState: ExportedGameState, newLocalRole: unknown) => void;
		}
	): Promise<boolean> {
		if (!state.isAdmin || !state.code) return false;

		const target = state.participants.find((p) => p.id === newAdminParticipantId);
		if (!target?.peerId || target.isAdmin || target.isSpectator) return false;

		const conn = peerService.getConnection(target.peerId);
		if (!conn) return false;

		adminTransferInProgress = true;
		const roomCode = state.code;
		const oldAdmin = { ...state.localParticipant! };

		const gameState = options.getGameState();

		let newAdminOldRole: unknown = null;
		if (gameState.phase !== 'lobby') {
			const newAdminPR = gameState.playerRoles.find(
				(pr) => pr.participantId === newAdminParticipantId
			);
			newAdminOldRole = newAdminPR?.role ?? null;

			gameState.playerRoles = gameState.playerRoles.filter(
				(pr) => pr.participantId !== newAdminParticipantId
			);
			if (newAdminPR) {
				gameState.playerRoles.push({
					participantId: oldAdmin.id,
					participantName: oldAdmin.name,
					role: newAdminPR.role
				});
				gameState.playerStates[oldAdmin.id] = {
					participantId: oldAdmin.id,
					status: 'active',
					strikes: 0,
					jailYearsRemaining: 0
				};
				delete gameState.playerStates[newAdminParticipantId];
			}

			if (gameState.presidentId === newAdminParticipantId) {
				gameState.presidentId = null;
				gameState.presidentTermStartYear = null;
			}
		}

		const updatedParticipants = state.participants.map((p) => {
			if (p.id === newAdminParticipantId) return { ...p, isAdmin: true };
			if (p.id === oldAdmin.id) return { ...p, isAdmin: false };
			return p;
		});

		const transferPayload: AdminTransferPayload = {
			roomCode,
			participants: updatedParticipants,
			gameState,
			oldAdminParticipant: { ...oldAdmin, isAdmin: false }
		};

		peerService.sendMessageToConn(conn, {
			type: 'admin-transfer',
			payload: transferPayload,
			timestamp: Date.now()
		});

		peerService.broadcast({
			type: 'admin-transfer-notice',
			payload: { newAdminId: newAdminParticipantId, newAdminName: target.name },
			timestamp: Date.now()
		});

		await new Promise((r) => setTimeout(r, 800));

		peerService.destroy();

		state.isAdmin = false;
		state.isConnected = false;
		state.connectionStatus = 'connecting';
		state.localParticipant = { ...oldAdmin, isAdmin: false, peerId: undefined };
		state.participants = updatedParticipants;

		saveSession({
			code: roomCode,
			participantId: oldAdmin.id,
			participantName: oldAdmin.name,
			isAdmin: false,
			joinedAt: oldAdmin.joinedAt
		});

		options.onBecomePlayer(gameState, newAdminOldRole);

		await new Promise((r) => setTimeout(r, 4000));

		setupPeerCallbacks();
		try {
			const peerId = await peerService.initializePeer(roomCode, false);
			state.localParticipant = { ...oldAdmin, isAdmin: false, peerId };

			const hostConn = await connectToHostWithRetry(roomCode, 10);
			peerService.announceJoin(state.localParticipant, hostConn);

			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.error = null;
			return true;
		} catch {
			state.error = 'Failed to reconnect after admin transfer';
			state.connectionStatus = 'error';
			state.isConnected = false;
			return false;
		} finally {
			adminTransferInProgress = false;
		}
	}

	async function acceptAdminTransfer(payload: AdminTransferPayload): Promise<boolean> {
		adminTransferInProgress = true;
		const { roomCode, participants } = payload;
		const localP = state.localParticipant!;

		state.isAdmin = true;
		peerService.destroy();
		state.connectionStatus = 'connecting';
		state.isConnected = false;
		state.code = roomCode;
		state.participants = participants;
		state.localParticipant = { ...localP, isAdmin: true };

		saveSession({
			code: roomCode,
			participantId: localP.id,
			participantName: localP.name,
			isAdmin: true,
			joinedAt: localP.joinedAt
		});

		await new Promise((r) => setTimeout(r, 1500));

		setupPeerCallbacks();
		try {
			const peerId = await peerService.initializePeer(roomCode, true, { adminIdRetries: 20 });
			state.localParticipant = { ...localP, isAdmin: true, peerId };
			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.error = null;
			return true;
		} catch {
			state.error = 'Failed to become admin — could not claim room';
			state.connectionStatus = 'error';
			state.isConnected = false;
			return false;
		} finally {
			adminTransferInProgress = false;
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
		get isSpectator() {
			return state.localParticipant?.isSpectator ?? false;
		},
		getStoredName,
		getStoredSession,
		hasStoredSession,
		createRoom,
		joinRoom,
		joinAsSpectator,
		reconnectToRoom,
		leaveRoom,
		kickParticipant,
		addParticipant,
		removeParticipant,
		populateFakePlayers,
		clearFakePlayers,
		setError,
		updateParticipantName,
		setGameCallbacks,
		transferAdmin,
		acceptAdminTransfer,
		setGameStateGetter(getter: () => ExportedGameState | null) {
			getGameStateForSync = getter;
		},
		setLastSpectatorEventGetter(getter: () => unknown) {
			getLastSpectatorEventForSync = getter;
		}
	};
}

export const roomStore = createRoomStore();
