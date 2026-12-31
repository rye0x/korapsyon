import { browser, dev } from '$app/environment';
import type {
	Participant,
	PlayerRole,
	AdminMessage,
	RoleType,
	RoleAlignment
} from '$lib/types/game';
import type {
	MessageType,
	ConnectionStatus,
	YouWereKickedPayload,
	PeerMessage,
	SpectatorEvent,
	ParticipantJoinPayload,
	ParticipantLeavePayload,
	ParticipantListPayload,
	GameStartPayload,
	GameRoleAssignmentPayload
} from './peer-types';
import { routeMessage } from './peer-message-router';
import PartySocket from 'partysocket';
import { generateRoomCode } from '$shared/protocol';
import type { ClientEnvelope, GameCommand, ServerEnvelope } from '$shared/protocol';

export type { GameCommand };

export type { MessageType, ConnectionStatus, YouWereKickedPayload, PeerMessage };

/** Virtual connection handle that mirrors PeerJS's `DataConnection` shape just
 *  closely enough to keep the existing call sites compiling without changes.
 *  The "peer" field is the remote participantId — in the WS transport every
 *  participantId IS its peerId. */
export interface ConnHandle {
	readonly peer: string;
	open: boolean;
	close(): void;
}

interface WsClientState {
	status: ConnectionStatus;
	peerId: string | null;
	error: string | null;
	connectedPeers: Map<string, ConnHandle>;
}

const PRODUCTION_HOST = 'korapsyon.nbaquino02-684.workers.dev';
const LOCAL_HOST = '127.0.0.1:2073';

function getHost(): string {
	return import.meta.env.VITE_REALTIME_HOST || (dev ? LOCAL_HOST : PRODUCTION_HOST);
}

const PERSISTED_PARTICIPANT_ID_KEY = 'corruption_participant_id';
const RECLAIM_TOKEN_PREFIX = 'corruption_reclaim_';

/**
 * Dev-only identity namespace for testing many players in ONE browser.
 *
 * Identity lives in `localStorage`, which is **shared** across tabs and
 * incognito windows of the same browser — so without this, every window is the
 * same player and the newest one reclaims the single seat. Add `?seat=<n>` to
 * the URL (e.g. `/play?seat=2`) and that browsing context gets its own
 * participant id + reclaim tokens. The value is remembered in `sessionStorage`
 * (per-tab) so it survives the navigation from `/play` to `/room/<code>`.
 *
 * No `?seat=` param → empty suffix → normal single-identity behavior. Real
 * users are unaffected.
 */
function seatSuffix(): string {
	if (!browser) return '';
	const fromUrl = new URLSearchParams(location.search).get('seat');
	if (fromUrl) {
		sessionStorage.setItem('corruption_seat', fromUrl);
		return `:${fromUrl}`;
	}
	const fromSession = sessionStorage.getItem('corruption_seat');
	return fromSession ? `:${fromSession}` : '';
}

function getPersistedParticipantId(): string | undefined {
	if (!browser) return undefined;
	const key = `${PERSISTED_PARTICIPANT_ID_KEY}${seatSuffix()}`;
	let id = localStorage.getItem(key);
	if (!id) {
		id = crypto.randomUUID();
		localStorage.setItem(key, id);
	}
	return id;
}

function getReclaimToken(roomCode: string): string | undefined {
	if (!browser) return undefined;
	return localStorage.getItem(`${RECLAIM_TOKEN_PREFIX}${roomCode}${seatSuffix()}`) ?? undefined;
}

function setReclaimToken(roomCode: string, token: string): void {
	if (browser) localStorage.setItem(`${RECLAIM_TOKEN_PREFIX}${roomCode}${seatSuffix()}`, token);
}

function clearReclaimToken(roomCode: string): void {
	if (browser) localStorage.removeItem(`${RECLAIM_TOKEN_PREFIX}${roomCode}${seatSuffix()}`);
}

function createWsClient() {
	let socket: PartySocket | null = null;
	/** Set true once the server has acknowledged us with a `joined` envelope.
	 *  Gates create-vs-rejoin on (re)connect. */
	let joinedOnce = false;
	/** What we're trying to do on this connection, re-sent on every (re)open. */
	let intent:
		| {
				kind: 'create' | 'join';
				displayName: string;
				roomCode: string;
				isSpectator?: boolean;
				participantId?: string;
				reclaimToken?: string;
		  }
		| null = null;
	let state = $state<WsClientState>({
		status: 'disconnected',
		peerId: null,
		error: null,
		connectedPeers: new Map()
	});

	// --- callbacks ---
	let onParticipantJoin: ((participant: Participant) => void) | null = null;
	let onParticipantLeave: ((participantId: string) => void) | null = null;
	let onPeerPresence: ((participantId: string, online: boolean) => void) | null = null;
	let onParticipantListReceived: ((participants: Participant[]) => void) | null = null;
	let onConnectionStatusChange: ((status: ConnectionStatus) => void) | null = null;
	let onGameStart: ((roleAssignments: PlayerRole[]) => void) | null = null;
	let onGameRoleAssignment: ((role: PlayerRole) => void) | null = null;
	let onHostConnectionLost: (() => void) | null = null;
	let onKicked: ((payload: YouWereKickedPayload) => void) | null = null;
	let onPresidentUpdate: ((presidentId: string | null) => void) | null = null;
	let onAdminMessage: ((message: AdminMessage) => void) | null = null;
	let onProjectSelectionRequest: ((payload: { smallProject: unknown; largeProject: unknown }) => void) | null = null;
	let onProjectSelected: ((payload: { project: unknown }) => void) | null = null;
	let onCommitteeAlert: ((payload: { project: unknown; committeeIds: string[] }) => void) | null = null;
	let onVoteRequest: ((payload: { project: unknown }) => void) | null = null;
	let onVoteSubmitted: ((payload: { participantId: string; participantName: string; vote: string }) => void) | null = null;
	let onProjectResolved: ((payload: { project: unknown; result: string; votes: unknown[] }) => void) | null = null;
	let onProjectPhaseUpdate: ((payload: { phase: string }) => void) | null = null;
	let onTrackerUpdate: ((payload: unknown) => void) | null = null;
	let onPlayerJailed: ((payload: unknown) => void) | null = null;
	let onNightActionRequest: ((payload: unknown) => void) | null = null;
	let onNightActionSubmitted: ((payload: unknown) => void) | null = null;
	let onCoaAudit: ((payload: unknown) => void) | null = null;
	let onKabanAnnouncement: ((payload: unknown) => void) | null = null;
	let onWinConditionTriggered: ((payload: unknown) => void) | null = null;
	let onYearAdvanced: ((payload: unknown) => void) | null = null;
	let onCoaSilenced: ((payload: unknown) => void) | null = null;
	let onRoleChanged: ((payload: unknown) => void) | null = null;
	let onAdminTransfer: ((payload: unknown) => void) | null = null;
	let onAdminTransferNotice: ((payload: unknown) => void) | null = null;
	let onStateSync: ((payload: unknown) => void) | null = null;
	let onSpectatorSync: ((payload: unknown) => void) | null = null;
	let onSpectatorEvent: ((event: SpectatorEvent) => void) | null = null;
	let onPhaseBanner: ((payload: { phase: 'day' | 'night'; year: number }) => void) | null = null;
	let onIntroSlide: ((payload: { roleType: RoleType; roleName: string; alignment: RoleAlignment; teamLabel: string; players: string[] }) => void) | null = null;
	let onIntroCountdown: ((payload: { count: number }) => void) | null = null;
	let onSyncRequest: ((conn: ConnHandle) => void) | null = null;
	let onJoinedRoom: ((info: JoinedInfo) => void) | null = null;
	let onAdminChanged: ((newAdminParticipantId: string) => void) | null = null;
	let onRoomClosed: ((reason?: string) => void) | null = null;
	let onError: ((code: string, message: string) => void) | null = null;

	// --- internal state ---
	let currentRoomCode: string | null = null;
	let pendingJoin: { resolve: (info: JoinedInfo) => void; reject: (err: Error) => void } | null = null;

	interface JoinedInfo {
		roomCode: string;
		participantId: string;
		reclaimToken: string;
		isAdmin: boolean;
		participants: Participant[];
	}

	function setStatus(next: ConnectionStatus): void {
		state.status = next;
		onConnectionStatusChange?.(next);
	}

	function sendEnvelope(env: ClientEnvelope): void {
		if (!socket || socket.readyState !== WebSocket.OPEN) {
			console.warn('[ws-client] dropping envelope, socket not open:', env.kind);
			return;
		}
		socket.send(JSON.stringify(env));
	}

	/** Wire a PartySocket's lifecycle events. `open` fires on first connect AND
	 *  on every auto-reconnect, so we (re)send our intent each time — the server
	 *  treats a re-join with a stored reclaim token as a reconnection. */
	function attachHandlers(s: PartySocket): void {
		s.addEventListener('open', () => {
			setStatus('connected');
			state.error = null;
			if (intent?.kind === 'create' && !joinedOnce) {
				sendEnvelope({
					kind: 'create-room',
					payload: { displayName: intent.displayName, persistedParticipantId: getPersistedParticipantId() }
				});
			} else if (intent) {
				sendEnvelope({
					kind: 'join',
					payload: {
						roomCode: intent.roomCode,
						displayName: intent.displayName,
						isSpectator: intent.isSpectator,
						// Prefer the explicit identity (from the StoredSession on a reload,
						// or locked in after the first `joined`). Only fall back to the
						// volatile localStorage helpers for a brand-new join.
						persistedParticipantId: intent.participantId ?? getPersistedParticipantId(),
						reclaimToken: intent.reclaimToken ?? getReclaimToken(intent.roomCode)
					}
				});
			}
		});

		s.addEventListener('message', (ev: MessageEvent) => {
			let envelope: ServerEnvelope;
			try {
				envelope = JSON.parse(ev.data as string);
			} catch {
				console.warn('[ws-client] bad JSON from server');
				return;
			}
			handleServerEnvelope(envelope);
		});

		s.addEventListener('close', () => {
			state.peerId = null;
			state.connectedPeers = new Map();
			if (pendingJoin) {
				pendingJoin.reject(new Error('Connection closed'));
				pendingJoin = null;
			}
			// PartySocket auto-reconnects; surface the blip but expect a re-open.
			if (state.status === 'connected' || state.status === 'connecting') {
				setStatus('disconnected');
				onHostConnectionLost?.();
			}
		});

		s.addEventListener('error', () => {
			state.error = 'WebSocket error';
			if (pendingJoin) {
				pendingJoin.reject(new Error('Connection error'));
				pendingJoin = null;
			}
			setStatus('error');
		});
	}

	/** Open a PartySocket bound to a specific room code (the code lives in the
	 *  connection URL on PartyKit). Resolves once the server sends `joined`. */
	function connect(
		roomCode: string,
		newIntent: NonNullable<typeof intent>
	): Promise<JoinedInfo> {
		if (socket) {
			try {
				socket.close();
			} catch {
				/* ignore */
			}
			socket = null;
		}
		intent = newIntent;
		joinedOnce = false;
		currentRoomCode = roomCode;
		setStatus('connecting');
		return new Promise<JoinedInfo>((resolve, reject) => {
			pendingJoin = { resolve, reject };
			try {
				// NB: do NOT set `id` to our participant id — that's the transport
				// connection id. Participant identity travels in the create/join
				// envelope (persistedParticipantId); let PartySocket pick a random
				// connection id so multiple sockets never collide.
				socket = new PartySocket({
					host: getHost(),
					party: 'main',
					room: roomCode
				});
			} catch (err) {
				reject(err instanceof Error ? err : new Error(String(err)));
				return;
			}
			attachHandlers(socket);
		});
	}

	function handleServerEnvelope(env: ServerEnvelope): void {
		switch (env.kind) {
			case 'joined': {
				joinedOnce = true;
				state.peerId = env.participantId;
				setReclaimToken(env.roomCode, env.reclaimToken);
				currentRoomCode = env.roomCode;
				// Lock the server-confirmed identity onto the intent so any later
				// auto-reconnect (socket drop) re-sends THIS participantId + token —
				// not a freshly-read localStorage id that may have changed (PWA /
				// storage eviction), which would rejoin as a brand-new non-admin player.
				if (intent) {
					intent = {
						...intent,
						kind: 'join',
						participantId: env.participantId,
						reclaimToken: env.reclaimToken
					};
				}
				// Add ourselves + every other participant to the connectedPeers map.
				const peers = new Map<string, ConnHandle>();
				for (const p of env.participants) {
					if (p.id === env.participantId) continue;
					peers.set(p.id, makeHandle(p.id));
				}
				state.connectedPeers = peers;
				if (pendingJoin) {
					pendingJoin.resolve({
						roomCode: env.roomCode,
						participantId: env.participantId,
						reclaimToken: env.reclaimToken,
						isAdmin: env.isAdmin,
						participants: env.participants
					});
					pendingJoin = null;
				}
				onJoinedRoom?.({
					roomCode: env.roomCode,
					participantId: env.participantId,
					reclaimToken: env.reclaimToken,
					isAdmin: env.isAdmin,
					participants: env.participants
				});
				return;
			}
			case 'error': {
				const err = new Error(env.message);
				(err as Error & { code?: string }).code = env.code;
				state.error = env.message;
				if (pendingJoin) {
					pendingJoin.reject(err);
					pendingJoin = null;
				}
				onError?.(env.code, env.message);
				return;
			}
			case 'peer-joined': {
				const handle = makeHandle(env.participant.id);
				state.connectedPeers.set(env.participant.id, handle);
				state.connectedPeers = new Map(state.connectedPeers);
				onParticipantJoin?.(env.participant);
				return;
			}
			case 'peer-left': {
				state.connectedPeers.delete(env.participantId);
				state.connectedPeers = new Map(state.connectedPeers);
				onParticipantLeave?.(env.participantId);
				return;
			}
			case 'peer-presence': {
				// Presence flip only — the participant stays in the room. Keep the
				// peer handle so messaging still resolves; just surface the change.
				if (env.online && !state.connectedPeers.has(env.participantId)) {
					state.connectedPeers.set(env.participantId, makeHandle(env.participantId));
					state.connectedPeers = new Map(state.connectedPeers);
				}
				onPeerPresence?.(env.participantId, env.online);
				return;
			}
			case 'relay': {
				const msg = env.message as PeerMessage;
				// Connection-bound cases handled inline; rest routes by type.
				if (msg.type === 'sync-request') {
					onSyncRequest?.(makeHandle(env.from));
					return;
				}
				if (msg.type === 'ping' || msg.type === 'pong') {
					// Native WS pings handle liveness; ignore app-level pings from peers.
					return;
				}
				routeMessage(msg, {
					onParticipantJoin,
					onParticipantLeave,
					onParticipantListReceived,
					onGameStart,
					onGameRoleAssignment,
					onKicked,
					onPresidentUpdate,
					onAdminMessage,
					onProjectSelectionRequest,
					onProjectSelected,
					onCommitteeAlert,
					onVoteRequest,
					onVoteSubmitted,
					onProjectResolved,
					onProjectPhaseUpdate,
					onTrackerUpdate,
					onPlayerJailed,
					onNightActionRequest,
					onNightActionSubmitted,
					onCoaAudit,
					onKabanAnnouncement,
					onWinConditionTriggered,
					onYearAdvanced,
					onCoaSilenced,
					onRoleChanged,
					onAdminTransfer,
					onAdminTransferNotice,
					onStateSync,
					onSpectatorSync,
					onSpectatorEvent,
					onPhaseBanner,
					onIntroSlide,
					onIntroCountdown
				});
				return;
			}
			case 'kicked': {
				if (currentRoomCode) clearReclaimToken(currentRoomCode);
				onKicked?.({ reason: env.reason });
				return;
			}
			case 'room-closed': {
				if (currentRoomCode) clearReclaimToken(currentRoomCode);
				onRoomClosed?.(env.reason);
				onKicked?.({ reason: env.reason ?? 'Room closed by host' });
				return;
			}
			case 'admin-changed': {
				onAdminChanged?.(env.newAdminParticipantId);
				return;
			}
			case 'pong':
				return;
		}
	}

	function makeHandle(participantId: string): ConnHandle {
		return {
			peer: participantId,
			get open(): boolean {
				return socket?.readyState === WebSocket.OPEN;
			},
			set open(_v: boolean) {
				/* read-only in practice */
			},
			close(): void {
				// Closing a virtual handle just means "stop sending to this peer".
				state.connectedPeers.delete(participantId);
				state.connectedPeers = new Map(state.connectedPeers);
			}
		};
	}

	// --- public API (mirrors peerService) ---

	async function createRoom(displayName: string): Promise<JoinedInfo> {
		// On PartyKit the room id lives in the connect URL, so the code is minted
		// client-side here (the Fly server used to mint it in `create-room`).
		const code = generateRoomCode();
		return connect(code, { kind: 'create', displayName, roomCode: code });
	}

	async function joinRoom(
		roomCode: string,
		displayName: string,
		opts?: { isSpectator?: boolean; participantId?: string; reclaimToken?: string }
	): Promise<JoinedInfo> {
		const code = roomCode.toUpperCase().trim();
		return connect(code, {
			kind: 'join',
			displayName,
			roomCode: code,
			isSpectator: opts?.isSpectator,
			// Explicit identity from a StoredSession reconnect — authoritative over
			// the volatile localStorage helpers (see the `open`/`joined` handlers).
			participantId: opts?.participantId,
			reclaimToken: opts?.reclaimToken
		});
	}

	function broadcast(message: PeerMessage, opts?: { excludeSelf?: boolean }): void {
		sendEnvelope({ kind: 'broadcast', message, excludeSelf: opts?.excludeSelf });
	}

	function sendMessageToConn(conn: ConnHandle, message: PeerMessage): void {
		sendEnvelope({ kind: 'send', to: conn.peer, message });
	}

	function sendToParticipant(participantId: string, message: PeerMessage): void {
		sendEnvelope({ kind: 'send', to: participantId, message });
	}

	function getConnection(participantId: string): ConnHandle | undefined {
		if (!socket || socket.readyState !== WebSocket.OPEN) return undefined;
		return state.connectedPeers.get(participantId) ?? makeHandle(participantId);
	}

	function kickRemotePeer(participantId: string, reason?: string): boolean {
		if (!socket || socket.readyState !== WebSocket.OPEN) return false;
		sendEnvelope({ kind: 'kick', targetParticipantId: participantId, reason });
		state.connectedPeers.delete(participantId);
		state.connectedPeers = new Map(state.connectedPeers);
		return true;
	}

	function closeRoomForAll(reason = 'Room closed by host'): void {
		sendEnvelope({ kind: 'close-room', reason });
	}

	function sendParticipantList(participants: Participant[], conn?: ConnHandle): void {
		const message: PeerMessage = {
			type: 'participant-list',
			payload: { participants } as ParticipantListPayload,
			timestamp: Date.now()
		};
		if (conn) sendMessageToConn(conn, message);
		// Skip ourselves: our own list echoed back is already stale if someone
		// joined in the meantime, and would drop them from the lobby.
		else broadcast(message, { excludeSelf: true });
	}

	function sendParticipantJoin(participant: Participant): void {
		broadcast({
			type: 'participant-join',
			payload: { participant } as ParticipantJoinPayload,
			timestamp: Date.now()
		});
	}

	function sendParticipantLeave(participantId: string): void {
		broadcast({
			type: 'participant-leave',
			payload: { participantId } as ParticipantLeavePayload,
			timestamp: Date.now()
		});
	}

	function announceJoin(participant: Participant, targetConn?: ConnHandle): void {
		const message: PeerMessage = {
			type: 'participant-join',
			payload: { participant } as ParticipantJoinPayload,
			timestamp: Date.now()
		};
		if (targetConn) sendMessageToConn(targetConn, message);
	}

	function broadcastGameStart(roleAssignments: PlayerRole[], participants: Participant[]): void {
		for (const p of participants) {
			if (p.isAdmin || p.isSpectator) continue;
			const role = roleAssignments.find((r) => r.participantId === p.id);
			if (!role) continue;
			sendToParticipant(p.id, {
				type: 'game-role-assignment',
				payload: { role } as GameRoleAssignmentPayload,
				timestamp: Date.now()
			});
		}
		broadcast({
			type: 'game-start',
			payload: { roleAssignments } as GameStartPayload,
			timestamp: Date.now()
		});
	}

	function transferAdminTo(newAdminParticipantId: string): void {
		sendEnvelope({ kind: 'admin-transfer', newAdminParticipantId });
	}

	function claimAdmin(): void {
		sendEnvelope({ kind: 'claim-admin' });
	}

	function sendGameCommand(command: GameCommand): void {
		sendEnvelope({ kind: 'game-command', command });
	}

	function disconnectSignaling(): void {
		// No separate signaling channel in WS — keep this as a no-op for API parity.
	}

	function destroy(): void {
		if (socket) {
			try {
				socket.close(1000, 'destroy');
			} catch {
				/* ignore */
			}
			socket = null;
		}
		intent = null;
		joinedOnce = false;
		state = {
			status: 'disconnected',
			peerId: null,
			error: null,
			connectedPeers: new Map()
		};
		currentRoomCode = null;
	}

	function setCallbacks(callbacks: {
		onParticipantJoin?: (participant: Participant) => void;
		onParticipantLeave?: (participantId: string) => void;
		onPeerPresence?: (participantId: string, online: boolean) => void;
		onParticipantListReceived?: (participants: Participant[]) => void;
		onConnectionStatusChange?: (status: ConnectionStatus) => void;
		onGameStart?: (roleAssignments: PlayerRole[]) => void;
		onGameRoleAssignment?: (role: PlayerRole) => void;
		onHostConnectionLost?: () => void;
		onKicked?: (payload: YouWereKickedPayload) => void;
		onPresidentUpdate?: (presidentId: string | null) => void;
		onAdminMessage?: (message: AdminMessage) => void;
		onProjectSelectionRequest?: (payload: { smallProject: unknown; largeProject: unknown }) => void;
		onProjectSelected?: (payload: { project: unknown }) => void;
		onCommitteeAlert?: (payload: { project: unknown; committeeIds: string[] }) => void;
		onVoteRequest?: (payload: { project: unknown }) => void;
		onVoteSubmitted?: (payload: { participantId: string; participantName: string; vote: string }) => void;
		onProjectResolved?: (payload: { project: unknown; result: string; votes: unknown[] }) => void;
		onProjectPhaseUpdate?: (payload: { phase: string }) => void;
		onTrackerUpdate?: (payload: unknown) => void;
		onPlayerJailed?: (payload: unknown) => void;
		onNightActionRequest?: (payload: unknown) => void;
		onNightActionSubmitted?: (payload: unknown) => void;
		onCoaAudit?: (payload: unknown) => void;
		onKabanAnnouncement?: (payload: unknown) => void;
		onWinConditionTriggered?: (payload: unknown) => void;
		onYearAdvanced?: (payload: unknown) => void;
		onCoaSilenced?: (payload: unknown) => void;
		onRoleChanged?: (payload: unknown) => void;
		onAdminTransfer?: (payload: unknown) => void;
		onAdminTransferNotice?: (payload: unknown) => void;
		onStateSync?: (payload: unknown) => void;
		onSpectatorSync?: (payload: unknown) => void;
		onSpectatorEvent?: (event: SpectatorEvent) => void;
		onPhaseBanner?: (payload: { phase: 'day' | 'night'; year: number }) => void;
		onIntroSlide?: (payload: { roleType: RoleType; roleName: string; alignment: RoleAlignment; teamLabel: string; players: string[] }) => void;
		onIntroCountdown?: (payload: { count: number }) => void;
		onSyncRequest?: (conn: ConnHandle) => void;
		onJoinedRoom?: (info: JoinedInfo) => void;
		onAdminChanged?: (newAdminParticipantId: string) => void;
		onRoomClosed?: (reason?: string) => void;
		onError?: (code: string, message: string) => void;
	}) {
		if (callbacks.onParticipantJoin) onParticipantJoin = callbacks.onParticipantJoin;
		if (callbacks.onParticipantLeave) onParticipantLeave = callbacks.onParticipantLeave;
		if (callbacks.onPeerPresence) onPeerPresence = callbacks.onPeerPresence;
		if (callbacks.onParticipantListReceived) onParticipantListReceived = callbacks.onParticipantListReceived;
		if (callbacks.onConnectionStatusChange) onConnectionStatusChange = callbacks.onConnectionStatusChange;
		if (callbacks.onGameStart) onGameStart = callbacks.onGameStart;
		if (callbacks.onGameRoleAssignment) onGameRoleAssignment = callbacks.onGameRoleAssignment;
		if (callbacks.onHostConnectionLost) onHostConnectionLost = callbacks.onHostConnectionLost;
		if (callbacks.onKicked) onKicked = callbacks.onKicked;
		if (callbacks.onPresidentUpdate) onPresidentUpdate = callbacks.onPresidentUpdate;
		if (callbacks.onAdminMessage) onAdminMessage = callbacks.onAdminMessage;
		if (callbacks.onProjectSelectionRequest) onProjectSelectionRequest = callbacks.onProjectSelectionRequest;
		if (callbacks.onProjectSelected) onProjectSelected = callbacks.onProjectSelected;
		if (callbacks.onCommitteeAlert) onCommitteeAlert = callbacks.onCommitteeAlert;
		if (callbacks.onVoteRequest) onVoteRequest = callbacks.onVoteRequest;
		if (callbacks.onVoteSubmitted) onVoteSubmitted = callbacks.onVoteSubmitted;
		if (callbacks.onProjectResolved) onProjectResolved = callbacks.onProjectResolved;
		if (callbacks.onProjectPhaseUpdate) onProjectPhaseUpdate = callbacks.onProjectPhaseUpdate;
		if (callbacks.onTrackerUpdate) onTrackerUpdate = callbacks.onTrackerUpdate;
		if (callbacks.onPlayerJailed) onPlayerJailed = callbacks.onPlayerJailed;
		if (callbacks.onNightActionRequest) onNightActionRequest = callbacks.onNightActionRequest;
		if (callbacks.onNightActionSubmitted) onNightActionSubmitted = callbacks.onNightActionSubmitted;
		if (callbacks.onCoaAudit) onCoaAudit = callbacks.onCoaAudit;
		if (callbacks.onKabanAnnouncement) onKabanAnnouncement = callbacks.onKabanAnnouncement;
		if (callbacks.onWinConditionTriggered) onWinConditionTriggered = callbacks.onWinConditionTriggered;
		if (callbacks.onYearAdvanced) onYearAdvanced = callbacks.onYearAdvanced;
		if (callbacks.onCoaSilenced) onCoaSilenced = callbacks.onCoaSilenced;
		if (callbacks.onRoleChanged) onRoleChanged = callbacks.onRoleChanged;
		if (callbacks.onAdminTransfer) onAdminTransfer = callbacks.onAdminTransfer;
		if (callbacks.onAdminTransferNotice) onAdminTransferNotice = callbacks.onAdminTransferNotice;
		if (callbacks.onStateSync) onStateSync = callbacks.onStateSync;
		if (callbacks.onSpectatorSync) onSpectatorSync = callbacks.onSpectatorSync;
		if (callbacks.onSpectatorEvent) onSpectatorEvent = callbacks.onSpectatorEvent;
		if (callbacks.onPhaseBanner) onPhaseBanner = callbacks.onPhaseBanner;
		if (callbacks.onIntroSlide) onIntroSlide = callbacks.onIntroSlide;
		if (callbacks.onIntroCountdown) onIntroCountdown = callbacks.onIntroCountdown;
		if (callbacks.onSyncRequest) onSyncRequest = callbacks.onSyncRequest;
		if (callbacks.onJoinedRoom) onJoinedRoom = callbacks.onJoinedRoom;
		if (callbacks.onAdminChanged) onAdminChanged = callbacks.onAdminChanged;
		if (callbacks.onRoomClosed) onRoomClosed = callbacks.onRoomClosed;
		if (callbacks.onError) onError = callbacks.onError;
	}

	return {
		get state() {
			return state;
		},
		get status() {
			return state.status;
		},
		get peerId() {
			return state.peerId;
		},
		get error() {
			return state.error;
		},
		get connectedPeersCount() {
			return state.connectedPeers.size;
		},
		createRoom,
		joinRoom,
		broadcast,
		sendMessageToConn,
		sendToParticipant,
		getConnection,
		kickRemotePeer,
		closeRoomForAll,
		sendParticipantList,
		sendParticipantJoin,
		sendParticipantLeave,
		announceJoin,
		broadcastGameStart,
		transferAdminTo,
		claimAdmin,
		sendGameCommand,
		disconnectSignaling,
		destroy,
		setCallbacks
	};
}

export const wsClient = createWsClient();
/** Back-compat alias so call sites that import `peerService` keep compiling
 *  during the cutover. Will be cleaned up in step 7. */
export const peerService = wsClient;
