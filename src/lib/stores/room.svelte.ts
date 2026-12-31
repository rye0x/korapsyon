import { browser } from '$app/environment';
import { toast } from 'svelte-sonner';
import { wsClient } from '$lib/services/ws-client.svelte';
import type { ConnectionStatus, YouWereKickedPayload, ConnHandle } from '$lib/services/ws-client.svelte';
import type {
	Participant,
	PlayerRole,
	AdminMessage,
	ExportedGameState,
	AdminTransferPayload
} from '$lib/types/game';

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
	/** Server-issued reclaim token, persisted so a full reload reconnects with the
	 *  exact identity the server knows — independent of the volatile per-key
	 *  localStorage helpers in ws-client (which can diverge under PWA / eviction
	 *  and silently demote a reconnecting admin to a new player). */
	reclaimToken?: string;
}

const SESSION_STORAGE_KEY = 'active_room_session';
const STORED_NAME_KEY = 'participant_name';

function createRoomStore() {
	const state = $state<RoomState>({
		code: null,
		isAdmin: false,
		participants: [],
		localParticipant: null,
		isConnected: false,
		connectionStatus: 'disconnected',
		error: null,
		isReconnecting: false
	});

	function assignState(next: RoomState): void {
		Object.assign(state, next);
	}

	/** Session key. Stored in **localStorage** (NOT sessionStorage) so it survives
	 *  a full browser/app kill — e.g. a phone dying mid-game — which is what lets
	 *  the room page auto-reconnect on reopen instead of bouncing to home. The
	 *  optional dev `?seat=` suffix keeps multiple test players in one browser
	 *  isolated (matches the reclaim-token namespacing in ws-client). */
	function sessionKey(): string {
		if (!browser) return SESSION_STORAGE_KEY;
		const seat = sessionStorage.getItem('corruption_seat');
		return seat ? `${SESSION_STORAGE_KEY}:${seat}` : SESSION_STORAGE_KEY;
	}

	function saveSession(session: StoredSession): void {
		if (browser) localStorage.setItem(sessionKey(), JSON.stringify(session));
	}

	function getStoredSession(): StoredSession | null {
		if (!browser) return null;
		const stored = localStorage.getItem(sessionKey());
		if (!stored) return null;
		try {
			return JSON.parse(stored) as StoredSession;
		} catch {
			return null;
		}
	}

	function clearStoredSession(): void {
		if (browser) {
			localStorage.removeItem(sessionKey());
			// Clean up any legacy session left in sessionStorage by older builds.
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

	function handleKicked(payload: YouWereKickedPayload) {
		wsClient.destroy();
		clearStoredSession();
		assignState({
			code: null,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'disconnected',
			error: payload.reason || 'You were removed from the room by the host',
			isReconnecting: false
		});
	}

	function rejectParticipantWithReason(participant: Participant, reason: string): void {
		if (!participant.id) return;
		wsClient.sendToParticipant(participant.id, {
			type: 'you-were-kicked',
			payload: { reason },
			timestamp: Date.now()
		});
		// Server will drop them on close-room/kick paths; here we just notify.
	}

	/** Push the host's authoritative view to a single participant. */
	function pushFreshStateToConn(participant: Participant): void {
		const conn: ConnHandle | undefined = participant.id ? wsClient.getConnection(participant.id) : undefined;
		if (!conn) return;

		if (participant.isSpectator) {
			const gameState = getGameStateForSync?.();
			const lastEvent = getLastSpectatorEventForSync?.() ?? null;
			wsClient.sendParticipantList(state.participants, conn);
			if (gameState) {
				wsClient.sendMessageToConn(conn, {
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
				wsClient.sendMessageToConn(conn, {
					type: 'state-sync',
					payload: { gameState, localRole: playerRole, participants: state.participants },
					timestamp: Date.now()
				});
				return;
			}
		}
		wsClient.sendParticipantList(state.participants, conn);
	}

	function handleAdminParticipantJoin(participant: Participant): void {
		// Our own announcement, echoed back after a reload. The moderator has no role, so the
		// check for late arrivals below would throw them out of their own game.
		if (participant.id === state.localParticipant?.id) return;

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
			wsClient.sendParticipantList(state.participants);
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
			wsClient.sendParticipantList(state.participants);
			return;
		}

		addParticipant(participant);
		wsClient.sendParticipantList(state.participants);
	}

	function handleSyncRequest(remoteConn: ConnHandle): void {
		if (!state.isAdmin) return;
		const participant = state.participants.find((p) => p.id === remoteConn.peer);
		if (!participant) return;
		pushFreshStateToConn(participant);
	}

	/** Server told us the admin seat changed (auto-promotion on host leave, or a
	 *  `claim-admin` from another player). Flip the `isAdmin` flags on the
	 *  participants list and, if we are the new (or former) admin, update local
	 *  state and the persisted session so a refresh keeps the right role.
	 *  The dedicated `admin-transfer` peer flow has its own handler — this only
	 *  covers server-initiated promotions. */
	function handleAdminChanged(newAdminParticipantId: string): void {
		if (adminTransferInProgress) return;
		const localId = state.localParticipant?.id;
		state.participants = state.participants.map((p) => {
			if (p.id === newAdminParticipantId) return { ...p, isAdmin: true };
			if (p.isAdmin) return { ...p, isAdmin: false };
			return p;
		});
		if (!localId) return;
		if (localId === newAdminParticipantId && !state.isAdmin) {
			state.isAdmin = true;
			state.localParticipant = { ...state.localParticipant!, isAdmin: true };
			if (state.code) {
				saveSession({
					code: state.code,
					participantId: localId,
					participantName: state.localParticipant.name,
					isAdmin: true,
					joinedAt: state.localParticipant.joinedAt
				});
			}
		} else if (localId !== newAdminParticipantId && state.isAdmin) {
			state.isAdmin = false;
			state.localParticipant = { ...state.localParticipant!, isAdmin: false };
			if (state.code) {
				saveSession({
					code: state.code,
					participantId: localId,
					participantName: state.localParticipant.name,
					isAdmin: false,
					joinedAt: state.localParticipant.joinedAt
				});
			}
		}
	}

	function setupClientCallbacks() {
		wsClient.setCallbacks({
			onParticipantJoin: (participant) => {
				if (state.isAdmin) {
					handleAdminParticipantJoin(participant);
				} else {
					addParticipant(participant);
				}
			},
			onParticipantLeave: (participantId) => {
				const participant = state.participants.find(
					(p) => p.id === participantId || p.peerId === participantId
				);
				if (participant) {
					removeParticipant(participant.id);
					if (state.isAdmin) wsClient.sendParticipantLeave(participant.id);
				}
			},
			onPeerPresence: (participantId, online) => {
				setParticipantPresence(participantId, online);
				// Returning PLAYERS are synced authoritatively by the server
				// (state-sync from the engine). The admin only needs to re-push
				// SPECTATOR state here, since the server doesn't generate
				// spectator-sync. (Avoids a stale admin-mirror overwriting the
				// server's authoritative player sync.)
				if (online && state.isAdmin) {
					const participant = state.participants.find(
						(p) => p.id === participantId || p.peerId === participantId
					);
					if (participant?.isSpectator) pushFreshStateToConn(participant);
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
					// (Re)connected — clear any in-progress reconnect overlay.
					state.isConnected = true;
					state.isReconnecting = false;
				} else if (status === 'error' || status === 'disconnected') {
					if (!state.isAdmin) state.isConnected = false;
				}
			},
			onGameStart: (roleAssignments) => gameStartCallback?.(roleAssignments),
			onGameRoleAssignment: (role) => gameRoleAssignmentCallback?.(role),
			onHostConnectionLost: () => {
				if (adminTransferInProgress) return;
				state.connectionStatus = 'disconnected';
				state.isConnected = false;
				// A dropped socket is NOT a departure — PartySocket auto-reconnects.
				// While we still hold a session for this room, surface "Reconnecting…"
				// instead of leaving a state the room page's bounce-to-home effect
				// reads as "left the room". (Terminal exits — kick/close/leave —
				// clear `code` first, so they still bounce as intended.)
				if (state.code) state.isReconnecting = true;
			},
			onKicked: (payload) => handleKicked(payload),
			onAdminChanged: (newAdminId) => handleAdminChanged(newAdminId),
			onError: (_code, message) => {
				// Surface server-side rejections (ADMIN_PRESENT, NOT_ADMIN, etc.) so the
				// player sees why their action didn't take effect. Connection-level
				// failures still go through the connection-status path.
				if (browser) toast.error(message);
			},
			onPresidentUpdate: (presidentId) => presidentUpdateCallback?.(presidentId),
			onAdminMessage: (message) => adminMessageCallback?.(message),
			onProjectSelectionRequest: (payload) => projectSelectionRequestCallback?.(payload),
			onProjectSelected: (payload) => projectSelectedCallback?.(payload),
			onCommitteeAlert: (payload) => committeeAlertCallback?.(payload),
			onVoteRequest: (payload) => voteRequestCallback?.(payload),
			onVoteSubmitted: (payload) => voteSubmittedCallback?.(payload),
			onProjectResolved: (payload) => projectResolvedCallback?.(payload),
			onProjectPhaseUpdate: (payload) => projectPhaseUpdateCallback?.(payload),
			onSyncRequest: (conn) => handleSyncRequest(conn),
			onRoomClosed: (reason) => handleKicked({ reason: reason ?? 'Room closed' })
		});
	}

	function getStoredName(): string | null {
		if (!browser) return null;
		return localStorage.getItem(STORED_NAME_KEY);
	}

	function setStoredName(name: string): void {
		if (browser) localStorage.setItem(STORED_NAME_KEY, name);
	}

	async function createRoom(participantName: string): Promise<string> {
		setStoredName(participantName);
		setupClientCallbacks();

		assignState({
			code: null,
			isAdmin: true,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: false
		});

		try {
			const joined = await wsClient.createRoom(participantName);

			const localParticipant: Participant = {
				id: joined.participantId,
				name: participantName,
				isAdmin: true,
				joinedAt: Date.now(),
				peerId: joined.participantId
			};

			state.code = joined.roomCode;
			state.localParticipant = localParticipant;
			state.participants = joined.participants.length ? joined.participants : [localParticipant];
			state.isConnected = true;
			state.connectionStatus = 'connected';

			saveSession({
				code: joined.roomCode,
				participantId: joined.participantId,
				participantName,
				isAdmin: true,
				joinedAt: localParticipant.joinedAt,
				reclaimToken: joined.reclaimToken
			});

			return joined.roomCode;
		} catch (err) {
			state.error = err instanceof Error ? err.message : 'Failed to create room';
			state.connectionStatus = 'error';
			throw err;
		}
	}

	async function joinRoom(
		code: string,
		participantName: string,
		_existingParticipantId?: string
	): Promise<boolean> {
		const normalizedCode = code.toUpperCase().trim();
		setStoredName(participantName);
		setupClientCallbacks();

		assignState({
			code: normalizedCode,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: false
		});

		try {
			const joined = await wsClient.joinRoom(normalizedCode, participantName);

			const localParticipant: Participant = {
				id: joined.participantId,
				name: participantName,
				isAdmin: joined.isAdmin,
				joinedAt: Date.now(),
				peerId: joined.participantId
			};

			state.localParticipant = localParticipant;
			state.participants = joined.participants.length
				? joined.participants
				: [localParticipant];
			state.isConnected = true;
			state.connectionStatus = 'connected';

			// Announce ourselves to the admin so they can broadcast an updated list.
			wsClient.announceJoin(localParticipant, wsClient.getConnection(joined.participantId));

			saveSession({
				code: normalizedCode,
				participantId: joined.participantId,
				participantName,
				isAdmin: false,
				joinedAt: localParticipant.joinedAt,
				reclaimToken: joined.reclaimToken
			});

			return true;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to join room';
			state.error = msg === 'Room not found' ? 'This room no longer exists' : msg;
			state.connectionStatus = 'error';
			state.isConnected = false;
			wsClient.destroy();
			clearStoredSession();
			throw err;
		}
	}

	async function joinAsSpectator(code: string, participantName: string): Promise<boolean> {
		const normalizedCode = code.toUpperCase().trim();
		setStoredName(participantName);
		setupClientCallbacks();

		assignState({
			code: normalizedCode,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: false
		});

		try {
			const joined = await wsClient.joinRoom(normalizedCode, participantName, { isSpectator: true });

			const localParticipant: Participant = {
				id: joined.participantId,
				name: participantName,
				isAdmin: false,
				isSpectator: true,
				joinedAt: Date.now(),
				peerId: joined.participantId
			};

			state.localParticipant = localParticipant;
			state.participants = joined.participants.length
				? joined.participants
				: [localParticipant];
			state.isConnected = true;
			state.connectionStatus = 'connected';

			wsClient.announceJoin(localParticipant, wsClient.getConnection(joined.participantId));

			saveSession({
				code: normalizedCode,
				participantId: joined.participantId,
				participantName,
				isAdmin: false,
				isSpectator: true,
				joinedAt: localParticipant.joinedAt,
				reclaimToken: joined.reclaimToken
			});
			return true;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to join as spectator';
			state.error = msg === 'Room not found' ? 'This room no longer exists' : msg;
			state.connectionStatus = 'error';
			state.isConnected = false;
			wsClient.destroy();
			clearStoredSession();
			throw err;
		}
	}

	async function reconnectToRoom(roomCode: string): Promise<boolean> {
		const session = getStoredSession();
		if (!session || session.code !== roomCode) return false;

		setupClientCallbacks();

		assignState({
			code: session.code,
			isAdmin: session.isAdmin,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'connecting',
			error: null,
			isReconnecting: true
		});

		try {
			const joined = await wsClient.joinRoom(session.code, session.participantName, {
				isSpectator: session.isSpectator ?? false,
				// Reconnect with the identity the server already knows. This is what
				// keeps the host the host across a reload — see StoredSession.reclaimToken.
				participantId: session.participantId,
				reclaimToken: session.reclaimToken
			});

			const localParticipant: Participant = {
				id: joined.participantId,
				name: session.participantName,
				isAdmin: joined.isAdmin,
				isSpectator: session.isSpectator ?? false,
				joinedAt: session.joinedAt,
				peerId: joined.participantId
			};

			state.localParticipant = localParticipant;
			state.participants = joined.participants.length
				? joined.participants
				: [localParticipant];
			state.isConnected = true;
			state.connectionStatus = 'connected';
			state.isReconnecting = false;
			state.isAdmin = joined.isAdmin;

			// Re-persist: an identity-based rejoin (lost token) issues a fresh token,
			// and the seat may have changed (e.g. admin transfer while we were away).
			saveSession({
				code: session.code,
				participantId: joined.participantId,
				participantName: session.participantName,
				isAdmin: joined.isAdmin,
				isSpectator: session.isSpectator ?? false,
				joinedAt: session.joinedAt,
				reclaimToken: joined.reclaimToken
			});

			wsClient.announceJoin(localParticipant, wsClient.getConnection(joined.participantId));

			return true;
		} catch (err) {
			const msg = err instanceof Error ? err.message : 'Failed to reconnect';
			state.error = msg === 'Room not found' ? 'This room no longer exists' : msg;
			state.connectionStatus = 'error';
			state.isConnected = false;
			state.isReconnecting = false;
			wsClient.destroy();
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
			wsClient.closeRoomForAll('Room closed by host');
			await new Promise((r) => setTimeout(r, 300));
		} else if (local) {
			wsClient.sendParticipantLeave(local.id);
		}

		wsClient.destroy();
		clearStoredSession();

		assignState({
			code: null,
			isAdmin: false,
			participants: [],
			localParticipant: null,
			isConnected: false,
			connectionStatus: 'disconnected',
			error: null,
			isReconnecting: false
		});
	}

	function kickParticipant(targetParticipantId: string): boolean {
		if (!state.isAdmin || !state.localParticipant || targetParticipantId === state.localParticipant.id) {
			return false;
		}
		const target = state.participants.find((p) => p.id === targetParticipantId);
		if (!target) return false;
		return wsClient.kickRemotePeer(target.id);
	}

	function addParticipant(participant: Participant): void {
		const existing = state.participants.find((p) => p.id === participant.id);
		if (existing) {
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

	/** Flip a participant's connection presence without removing them — a
	 *  dropped socket (refresh / phone lock) holds the seat for reclaim. */
	function setParticipantPresence(participantId: string, online: boolean): void {
		state.participants = state.participants.map((p) =>
			p.id === participantId || p.peerId === participantId ? { ...p, online } : p
		);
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

	// --- Admin transfer (simplified — server enforces the role flip) ---

	async function transferAdmin(
		newAdminParticipantId: string,
		options: {
			getGameState: () => ExportedGameState;
			onBecomePlayer: (gameState: ExportedGameState, newLocalRole: unknown) => void;
		}
	): Promise<boolean> {
		if (!state.isAdmin || !state.code) return false;

		const target = state.participants.find((p) => p.id === newAdminParticipantId);
		if (!target || target.isAdmin || target.isSpectator) return false;

		adminTransferInProgress = true;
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
			roomCode: state.code,
			participants: updatedParticipants,
			gameState,
			oldAdminParticipant: { ...oldAdmin, isAdmin: false }
		};

		// 1) Send the full state to the new admin so they can mount it locally.
		wsClient.sendToParticipant(newAdminParticipantId, {
			type: 'admin-transfer',
			payload: transferPayload,
			timestamp: Date.now()
		});

		// 2) Broadcast a notice so everyone else updates their UI.
		wsClient.broadcast({
			type: 'admin-transfer-notice',
			payload: { newAdminId: newAdminParticipantId, newAdminName: target.name },
			timestamp: Date.now()
		});

		// 3) Tell the server to flip the isAdmin flag.
		wsClient.transferAdminTo(newAdminParticipantId);

		await new Promise((r) => setTimeout(r, 400));

		state.isAdmin = false;
		state.localParticipant = { ...oldAdmin, isAdmin: false };
		state.participants = updatedParticipants;

		saveSession({
			code: state.code!,
			participantId: oldAdmin.id,
			participantName: oldAdmin.name,
			isAdmin: false,
			joinedAt: oldAdmin.joinedAt
		});

		options.onBecomePlayer(gameState, newAdminOldRole);

		adminTransferInProgress = false;
		return true;
	}

	/** Ask the server to grant us the admin role because the current host is
	 *  gone (vacant seat) or has been offline past the server's grace window.
	 *  The server validates — if the host is still here we get an
	 *  `ADMIN_PRESENT` error; the UI surfaces it as a toast. On success the
	 *  server broadcasts `admin-changed`, which `handleAdminChanged` picks up. */
	function claimAdmin(): void {
		wsClient.claimAdmin();
	}

	async function acceptAdminTransfer(payload: AdminTransferPayload): Promise<boolean> {
		adminTransferInProgress = true;
		const { roomCode, participants } = payload;
		const localP = state.localParticipant!;

		state.isAdmin = true;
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

		adminTransferInProgress = false;
		return true;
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
		claimAdmin,
		setGameStateGetter(getter: () => ExportedGameState | null) {
			getGameStateForSync = getter;
		},
		setLastSpectatorEventGetter(getter: () => unknown) {
			getLastSpectatorEventForSync = getter;
		}
	};
}

export const roomStore = createRoomStore();
