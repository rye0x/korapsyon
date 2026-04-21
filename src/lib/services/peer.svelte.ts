import { browser } from '$app/environment';
import type { Participant, PlayerRole, AdminMessage } from '$lib/types/game';
import Peer, { type DataConnection, type PeerOptions } from 'peerjs';

export type MessageType =
	| 'participant-join'
	| 'participant-leave'
	| 'participant-list'
	| 'sync-request'
	| 'ping'
	| 'pong'
	| 'game-start'
	| 'game-role-assignment'
	| 'you-were-kicked'
	| 'president-update'
	| 'admin-message'
	| 'project-selection-request'
	| 'project-selected'
	| 'committee-alert'
	| 'vote-request'
	| 'vote-submitted'
	| 'project-resolved'
	| 'project-phase-update'
	// New message types
	| 'tracker-update'
	| 'player-jailed'
	| 'night-action-request'
	| 'night-action-submitted'
	| 'coa-audit'
	| 'kaban-announcement'
	| 'win-condition-triggered'
	| 'year-advanced'
	| 'auto-jail-triggered'
	| 'coa-silenced'
	| 'role-changed'
	| 'admin-transfer'
	| 'admin-transfer-notice'
	| 'state-sync';

/** Log which ICE candidate type actually won the connection.
 *  host = same LAN, srflx = STUN (direct across NAT), relay = TURN (firewall-proof but slowest).
 *  Seeing "relay" in production means TURN is saving us. Seeing "host"/"srflx" means TURN wasn't needed. */
function logSelectedCandidate(conn: DataConnection, label: string): void {
	const pc = (conn as unknown as { peerConnection?: RTCPeerConnection }).peerConnection;
	if (!pc) return;
	pc.getStats().then((stats) => {
		let localType: string | undefined;
		let remoteType: string | undefined;
		let protocol: string | undefined;
		stats.forEach((report) => {
			if (report.type === 'candidate-pair' && (report as RTCIceCandidatePairStats).state === 'succeeded' && (report as RTCIceCandidatePairStats).nominated) {
				const pair = report as RTCIceCandidatePairStats & { localCandidateId: string; remoteCandidateId: string };
				const local = stats.get(pair.localCandidateId) as (RTCIceCandidate & { candidateType?: string; protocol?: string }) | undefined;
				const remote = stats.get(pair.remoteCandidateId) as (RTCIceCandidate & { candidateType?: string }) | undefined;
				localType = local?.candidateType;
				remoteType = remote?.candidateType;
				protocol = local?.protocol;
			}
		});
		if (localType) {
			console.info(`[ice ${label}] local=${localType} remote=${remoteType} proto=${protocol}`);
		}
	}).catch(() => { /* stats unavailable, ignore */ });
}

function buildIceServers(): RTCIceServer[] {
	const turnUser = import.meta.env.VITE_TURN_USERNAME as string | undefined;
	const turnCred = import.meta.env.VITE_TURN_CREDENTIAL as string | undefined;

	const servers: RTCIceServer[] = [
		{ urls: 'stun:stun.relay.metered.ca:80' },
		{ urls: 'stun:stun.l.google.com:19302' }
	];

	if (turnUser && turnCred) {
		servers.push(
			{ urls: 'turn:global.relay.metered.ca:80', username: turnUser, credential: turnCred },
			{ urls: 'turn:global.relay.metered.ca:80?transport=tcp', username: turnUser, credential: turnCred },
			{ urls: 'turn:global.relay.metered.ca:443', username: turnUser, credential: turnCred },
			{ urls: 'turns:global.relay.metered.ca:443?transport=tcp', username: turnUser, credential: turnCred }
		);
	}

	return servers;
}

function getPeerOptions(): PeerOptions {
	return {
		debug: 0,
		config: {
			iceServers: buildIceServers(),
			iceCandidatePoolSize: 2
		}
	};
}

export interface YouWereKickedPayload {
	reason?: string;
}

export interface PeerMessage {
	type: MessageType;
	payload: unknown;
	timestamp: number;
}

export interface ParticipantJoinPayload {
	participant: Participant;
}

export interface ParticipantLeavePayload {
	participantId: string;
}

export interface ParticipantListPayload {
	participants: Participant[];
}

export interface GameStartPayload {
	roleAssignments: PlayerRole[];
}

export interface GameRoleAssignmentPayload {
	role: PlayerRole;
}

export interface PresidentUpdatePayload {
	presidentId: string | null;
}

export interface AdminMessagePayload {
	message: AdminMessage;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error';

interface PeerServiceState {
	status: ConnectionStatus;
	peerId: string | null;
	error: string | null;
	connectedPeers: Map<string, DataConnection>;
}

function createPeerService() {
	let peer: Peer | null = null;
	let state = $state<PeerServiceState>({
		status: 'disconnected',
		peerId: null,
		error: null,
		connectedPeers: new Map()
	});

	let onParticipantJoin: ((participant: Participant) => void) | null = null;
	let onParticipantLeave: ((participantId: string) => void) | null = null;
	let onParticipantListReceived: ((participants: Participant[]) => void) | null = null;
	let onConnectionStatusChange: ((status: ConnectionStatus) => void) | null = null;
	let onGameStart: ((roleAssignments: PlayerRole[]) => void) | null = null;
	let onGameRoleAssignment: ((role: PlayerRole) => void) | null = null;
	let onHostConnectionLost: (() => void) | null = null;
	let onKicked: ((payload: YouWereKickedPayload) => void) | null = null;
	let onPresidentUpdate: ((presidentId: string | null) => void) | null = null;
	let onAdminMessage: ((message: AdminMessage) => void) | null = null;
	// Project callbacks
	let onProjectSelectionRequest: ((payload: { smallProject: unknown; largeProject: unknown }) => void) | null = null;
	let onProjectSelected: ((payload: { project: unknown }) => void) | null = null;
	let onCommitteeAlert: ((payload: { project: unknown; committeeIds: string[] }) => void) | null = null;
	let onVoteRequest: ((payload: { project: unknown }) => void) | null = null;
	let onVoteSubmitted: ((payload: { participantId: string; participantName: string; vote: string }) => void) | null = null;
	let onProjectResolved: ((payload: { project: unknown; result: string; votes: unknown[] }) => void) | null = null;
	let onProjectPhaseUpdate: ((payload: { phase: string }) => void) | null = null;
	// New callbacks
	let onTrackerUpdate: ((payload: unknown) => void) | null = null;
	let onPlayerJailed: ((payload: unknown) => void) | null = null;
	let onNightActionRequest: ((payload: unknown) => void) | null = null;
	let onNightActionSubmitted: ((payload: unknown) => void) | null = null;
	let onCoaAudit: ((payload: unknown) => void) | null = null;
	let onKabanAnnouncement: ((payload: unknown) => void) | null = null;
	let onWinConditionTriggered: ((payload: unknown) => void) | null = null;
	let onYearAdvanced: ((payload: unknown) => void) | null = null;
	let onAutoJailTriggered: ((payload: unknown) => void) | null = null;
	let onCoaSilenced: ((payload: unknown) => void) | null = null;
	let onRoleChanged: ((payload: unknown) => void) | null = null;
	let onAdminTransfer: ((payload: unknown) => void) | null = null;
	let onAdminTransferNotice: ((payload: unknown) => void) | null = null;
	let onStateSync: ((payload: unknown) => void) | null = null;

	let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
	const lastPongTime = new Map<string, number>();
	const HEARTBEAT_INTERVAL = 25_000;
	const HEARTBEAT_DEAD_THRESHOLD = 70_000;

	function startHeartbeat(): void {
		stopHeartbeat();
		heartbeatTimer = setInterval(() => {
			const now = Date.now();
			state.connectedPeers.forEach((conn, peerId) => {
				if (!conn.open) return;
				sendMessageToConnection(conn, { type: 'ping', payload: null, timestamp: now });
				const lastPong = lastPongTime.get(peerId);
				if (lastPong !== undefined && now - lastPong > HEARTBEAT_DEAD_THRESHOLD) {
					console.warn(
						`[heartbeat] peer ${peerId.slice(0, 8)} silent for ${Math.round((now - lastPong) / 1000)}s — closing`
					);
					conn.close();
				}
			});
		}, HEARTBEAT_INTERVAL);
	}

	function stopHeartbeat(): void {
		if (heartbeatTimer !== null) {
			clearInterval(heartbeatTimer);
			heartbeatTimer = null;
		}
		lastPongTime.clear();
	}

	function getAdminPeerId(roomCode: string): string {
		return `room-${roomCode}-admin`;
	}

	function createPeerInstance(roomCode: string, isAdmin: boolean): Peer {
		const opts = getPeerOptions();
		if (isAdmin) {
			const id = getAdminPeerId(roomCode);
			return new Peer(id, opts);
		}
		/** Server-assigned IDs avoid collisions / invalid-id with custom strings and scale to many joiners. */
		return new Peer(opts);
	}

	async function initializePeer(
		roomCode: string,
		isAdmin: boolean,
		options?: { adminIdRetries?: number }
	): Promise<string> {
		if (!browser) {
			throw new Error('PeerJS can only be initialized in the browser');
		}

		const maxAttempts = isAdmin
			? Math.max(1, (options?.adminIdRetries ?? 6) + 1)
			: 1;
		let lastErr: Error | null = null;

		for (let attempt = 0; attempt < maxAttempts; attempt++) {
			if (attempt > 0) {
				await new Promise((r) => setTimeout(r, 350 * attempt));
			}

			try {
				const id = await initializePeerOnce(roomCode, isAdmin);
				return id;
			} catch (err) {
				const e = err instanceof Error ? err : new Error(String(err));
				lastErr = e;
				const isIdTaken =
					e.message === 'Room already exists' ||
					(err as { type?: string }).type === 'unavailable-id';
				destroy();
				if (isAdmin && isIdTaken && attempt < maxAttempts - 1) {
					continue;
				}
				throw e;
			}
		}

		throw lastErr ?? new Error('Failed to initialize peer');
	}

	function initializePeerOnce(roomCode: string, isAdmin: boolean): Promise<string> {
		return new Promise((resolve, reject) => {
			let settled = false;

			state.status = 'connecting';
			onConnectionStatusChange?.('connecting');

			peer = createPeerInstance(roomCode, isAdmin);

			peer.on('open', (id) => {
				if (settled) return;
				settled = true;
				state.peerId = id;
				state.status = 'connected';
				state.error = null;
				onConnectionStatusChange?.('connected');
				startHeartbeat();
				resolve(id);
			});

			peer.on('connection', (conn) => {
				handleIncomingConnection(conn);
			});

			peer.on('error', (err) => {
				console.error('PeerJS error:', err);

				if (!settled) {
					settled = true;
					if (err.type === 'unavailable-id') {
						state.error = 'Room already exists or ID is taken';
						state.status = 'error';
						onConnectionStatusChange?.('error');
						reject(new Error('Room already exists'));
					} else if (err.type === 'peer-unavailable') {
						state.error = 'Room not found or host is offline';
						state.status = 'error';
						onConnectionStatusChange?.('error');
						reject(new Error('Room not found'));
					} else {
						state.error = err.message;
						state.status = 'error';
						onConnectionStatusChange?.('error');
						reject(err);
					}
				}
				// Post-open errors: log only, don't overwrite connected status
			});

			peer.on('disconnected', () => {
				if (state.status === 'connected') return;
				state.status = 'disconnected';
				onConnectionStatusChange?.('disconnected');
			});

			peer.on('close', () => {
				state.status = 'disconnected';
				state.peerId = null;
				onConnectionStatusChange?.('disconnected');
			});
		});
	}

	function handleIncomingConnection(conn: DataConnection) {
		conn.on('open', () => {
			/** If a prior conn for this peer exists (stale from a reload), close it without firing leave. */
			const prior = state.connectedPeers.get(conn.peer);
			if (prior && prior !== conn) {
				try { prior.close(); } catch { /* ignore */ }
			}
			state.connectedPeers.set(conn.peer, conn);
			state.connectedPeers = new Map(state.connectedPeers);
			logSelectedCandidate(conn, `incoming:${conn.peer.slice(0, 8)}`);
		});

		conn.on('data', (data) => {
			handleMessage(conn, data as PeerMessage);
		});

		conn.on('close', () => {
			/** Only treat as a real leave if this conn is still the active one for that peer.
			 *  A stale close from a replaced connection must not remove the just-rejoined player. */
			const current = state.connectedPeers.get(conn.peer);
			if (current === conn) {
				state.connectedPeers.delete(conn.peer);
				state.connectedPeers = new Map(state.connectedPeers);
				onParticipantLeave?.(conn.peer);
			}
		});

		conn.on('error', (err) => {
			console.error('Connection error:', err);
			const current = state.connectedPeers.get(conn.peer);
			if (current === conn) {
				state.connectedPeers.delete(conn.peer);
				state.connectedPeers = new Map(state.connectedPeers);
			}
		});
	}

	function handleMessage(conn: DataConnection, message: PeerMessage) {
		switch (message.type) {
			case 'participant-join': {
				const payload = message.payload as ParticipantJoinPayload;
				onParticipantJoin?.(payload.participant);
				break;
			}
			case 'participant-leave': {
				const payload = message.payload as ParticipantLeavePayload;
				onParticipantLeave?.(payload.participantId);
				break;
			}
			case 'participant-list': {
				const payload = message.payload as ParticipantListPayload;
				onParticipantListReceived?.(payload.participants);
				break;
			}
			case 'sync-request': {
				break;
			}
			case 'ping': {
				sendMessageToConnection(conn, { type: 'pong', payload: null, timestamp: Date.now() });
				break;
			}
			case 'pong': {
				lastPongTime.set(conn.peer, Date.now());
				break;
			}
			case 'game-start': {
				const payload = message.payload as GameStartPayload;
				onGameStart?.(payload.roleAssignments);
				break;
			}
			case 'game-role-assignment': {
				const payload = message.payload as GameRoleAssignmentPayload;
				onGameRoleAssignment?.(payload.role);
				break;
			}
			case 'you-were-kicked': {
				const payload = message.payload as YouWereKickedPayload;
				onKicked?.(payload);
				break;
			}
			case 'president-update': {
				const payload = message.payload as PresidentUpdatePayload;
				onPresidentUpdate?.(payload.presidentId);
				break;
			}
			case 'admin-message': {
				const payload = message.payload as AdminMessagePayload;
				onAdminMessage?.(payload.message);
				break;
			}
			case 'project-selection-request': {
				onProjectSelectionRequest?.(message.payload as { smallProject: unknown; largeProject: unknown });
				break;
			}
			case 'project-selected': {
				onProjectSelected?.(message.payload as { project: unknown });
				break;
			}
			case 'committee-alert': {
				onCommitteeAlert?.(message.payload as { project: unknown; committeeIds: string[] });
				break;
			}
			case 'vote-request': {
				onVoteRequest?.(message.payload as { project: unknown });
				break;
			}
			case 'vote-submitted': {
				onVoteSubmitted?.(message.payload as { participantId: string; participantName: string; vote: string });
				break;
			}
			case 'project-resolved': {
				onProjectResolved?.(message.payload as { project: unknown; result: string; votes: unknown[] });
				break;
			}
			case 'project-phase-update': {
				onProjectPhaseUpdate?.(message.payload as { phase: string });
				break;
			}
			case 'tracker-update': {
				onTrackerUpdate?.(message.payload);
				break;
			}
			case 'player-jailed': {
				onPlayerJailed?.(message.payload);
				break;
			}
			case 'night-action-request': {
				onNightActionRequest?.(message.payload);
				break;
			}
			case 'night-action-submitted': {
				onNightActionSubmitted?.(message.payload);
				break;
			}
			case 'coa-audit': {
				onCoaAudit?.(message.payload);
				break;
			}
			case 'kaban-announcement': {
				onKabanAnnouncement?.(message.payload);
				break;
			}
			case 'win-condition-triggered': {
				onWinConditionTriggered?.(message.payload);
				break;
			}
			case 'year-advanced': {
				onYearAdvanced?.(message.payload);
				break;
			}
			case 'auto-jail-triggered': {
				onAutoJailTriggered?.(message.payload);
				break;
			}
			case 'coa-silenced': {
				onCoaSilenced?.(message.payload);
				break;
			}
			case 'role-changed': {
				onRoleChanged?.(message.payload);
				break;
			}
			case 'admin-transfer': {
				onAdminTransfer?.(message.payload);
				break;
			}
			case 'admin-transfer-notice': {
				onAdminTransferNotice?.(message.payload);
				break;
			}
			case 'state-sync': {
				onStateSync?.(message.payload);
				break;
			}
		}
	}

	function wireOutgoingHostConnection(conn: DataConnection) {
		conn.on('data', (data) => {
			handleMessage(conn, data as PeerMessage);
		});
		conn.on('close', () => {
			/** Stale-close guard: if this conn has already been replaced in the map
			 *  (e.g. by a deliberate reconnect), do not fire host-lost — that would
			 *  kick off a reentrant reconnect loop and wedge status at 'connecting'. */
			const current = state.connectedPeers.get(conn.peer);
			if (current && current !== conn) return;
			state.connectedPeers.delete(conn.peer);
			state.connectedPeers = new Map(state.connectedPeers);
			/** conn.peer is the host's id — do not call onParticipantLeave (that removes the admin from the roster). */
			onHostConnectionLost?.();
		});
	}

	async function connectToHost(roomCode: string): Promise<DataConnection> {
		if (!peer) {
			throw new Error('Peer not initialized');
		}

		const adminPeerId = getAdminPeerId(roomCode);

		return new Promise((resolve, reject) => {
			let settled = false;
			const conn = peer!.connect(adminPeerId, {
				reliable: true
			});

			const timeout = setTimeout(() => {
				if (settled) return;
				settled = true;
				cleanup();
				conn.close();
				reject(new Error('Connection timeout - room may not exist'));
			}, 30000);

			const onPeerError = (err: Error & { type?: string }) => {
				if (settled) return;
				if (err.type === 'peer-unavailable') {
					settled = true;
					cleanup();
					conn.close();
					reject(new Error('Room not found'));
				}
			};

			peer!.on('error', onPeerError);

			function cleanup() {
				clearTimeout(timeout);
				peer?.off('error', onPeerError);
			}

			wireOutgoingHostConnection(conn);

			conn.on('error', (err) => {
				if (settled) return;
				settled = true;
				cleanup();
				console.error('Connection error:', err);
				reject(err);
			});

			conn.on('open', () => {
				if (settled) return;
				settled = true;
				cleanup();
				const prior = state.connectedPeers.get(conn.peer);
				state.connectedPeers.set(conn.peer, conn);
				state.connectedPeers = new Map(state.connectedPeers);
				if (prior && prior !== conn) {
					try { prior.close(); } catch { /* ignore */ }
				}
				logSelectedCandidate(conn, 'host');
				resolve(conn);
			});
		});
	}

	async function reconnectToHostWithBackoff(roomCode: string, maxAttempts = 15): Promise<DataConnection> {
		let lastErr: Error | null = null;
		for (let i = 0; i < maxAttempts; i++) {
			if (i > 0) {
				await new Promise((r) => setTimeout(r, Math.min(350 * i, 4000)));
			}
			try {
				return await connectToHost(roomCode);
			} catch (e) {
				lastErr = e instanceof Error ? e : new Error(String(e));
				if (lastErr.message === 'Room not found') throw lastErr;
			}
		}
		throw lastErr ?? new Error('Could not reconnect to the room host');
	}

	function getConnection(remotePeerId: string): DataConnection | undefined {
		return state.connectedPeers.get(remotePeerId);
	}

	function notifyYouWereKicked(conn: DataConnection, payload: YouWereKickedPayload = {}) {
		sendMessageToConnection(conn, {
			type: 'you-were-kicked',
			payload,
			timestamp: Date.now()
		});
	}

	/** Admin-only: notify every connected peer that the room is closing so they
	 *  clean up their own state and navigate home. */
	function closeRoomForAll(reason = 'Room closed by host'): void {
		state.connectedPeers.forEach((conn) => {
			if (conn.open) notifyYouWereKicked(conn, { reason });
		});
	}

	function kickRemotePeer(remotePeerId: string): boolean {
		const conn = state.connectedPeers.get(remotePeerId);
		if (!conn?.open) return false;
		notifyYouWereKicked(conn);
		conn.close();
		return true;
	}

	function sendMessageToConnection(conn: DataConnection, message: PeerMessage) {
		if (conn.open) {
			conn.send(message);
		}
	}

	function broadcast(message: PeerMessage) {
		state.connectedPeers.forEach((conn) => {
			sendMessageToConnection(conn, message);
		});
	}

	function sendParticipantJoin(participant: Participant) {
		const message: PeerMessage = {
			type: 'participant-join',
			payload: { participant } as ParticipantJoinPayload,
			timestamp: Date.now()
		};
		broadcast(message);
	}

	function sendParticipantLeave(participantId: string) {
		const message: PeerMessage = {
			type: 'participant-leave',
			payload: { participantId } as ParticipantLeavePayload,
			timestamp: Date.now()
		};
		broadcast(message);
	}

	function sendParticipantList(participants: Participant[], conn?: DataConnection) {
		const message: PeerMessage = {
			type: 'participant-list',
			payload: { participants } as ParticipantListPayload,
			timestamp: Date.now()
		};

		if (conn) {
			sendMessageToConnection(conn, message);
		} else {
			broadcast(message);
		}
	}

	function announceJoin(participant: Participant, targetConn?: DataConnection) {
		const message: PeerMessage = {
			type: 'participant-join',
			payload: { participant } as ParticipantJoinPayload,
			timestamp: Date.now()
		};

		if (targetConn) {
			sendMessageToConnection(targetConn, message);
		}
	}

	/** Release the peer ID on the signaling server without sending any messages
	 *  to connected peers. Used on beforeunload so an admin refresh frees the ID
	 *  for fast reclamation without kicking players. */
	function disconnectSignaling(): void {
		if (peer && !peer.disconnected) {
			peer.disconnect();
		}
	}

	function destroy() {
		stopHeartbeat();
		state.connectedPeers.forEach((conn) => {
			conn.close();
		});
		state.connectedPeers.clear();

		if (peer) {
			peer.destroy();
			peer = null;
		}

		state = {
			status: 'disconnected',
			peerId: null,
			error: null,
			connectedPeers: new Map()
		};
	}

	function broadcastGameStart(roleAssignments: PlayerRole[], participants: Participant[]): void {
		state.connectedPeers.forEach((conn, peerId) => {
			const participant = participants.find((p) => p.peerId === peerId);
			
			if (participant) {
				const playerRole = roleAssignments.find((r) => r.participantId === participant.id);
				
				if (playerRole) {
					const roleMessage: PeerMessage = {
						type: 'game-role-assignment',
						payload: { role: playerRole } as GameRoleAssignmentPayload,
						timestamp: Date.now()
					};
					sendMessageToConnection(conn, roleMessage);
				}
			}
		});

		const startMessage: PeerMessage = {
			type: 'game-start',
			payload: { roleAssignments } as GameStartPayload,
			timestamp: Date.now()
		};
		broadcast(startMessage);
	}

	function sendMessageToConn(conn: DataConnection, message: PeerMessage) {
		sendMessageToConnection(conn, message);
	}

	function setCallbacks(callbacks: {
		onParticipantJoin?: (participant: Participant) => void;
		onParticipantLeave?: (participantId: string) => void;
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
		onAutoJailTriggered?: (payload: unknown) => void;
		onCoaSilenced?: (payload: unknown) => void;
		onRoleChanged?: (payload: unknown) => void;
		onAdminTransfer?: (payload: unknown) => void;
		onAdminTransferNotice?: (payload: unknown) => void;
		onStateSync?: (payload: unknown) => void;
	}) {
		if (callbacks.onParticipantJoin) onParticipantJoin = callbacks.onParticipantJoin;
		if (callbacks.onParticipantLeave) onParticipantLeave = callbacks.onParticipantLeave;
		if (callbacks.onParticipantListReceived)
			onParticipantListReceived = callbacks.onParticipantListReceived;
		if (callbacks.onConnectionStatusChange)
			onConnectionStatusChange = callbacks.onConnectionStatusChange;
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
		if (callbacks.onAutoJailTriggered) onAutoJailTriggered = callbacks.onAutoJailTriggered;
		if (callbacks.onCoaSilenced) onCoaSilenced = callbacks.onCoaSilenced;
		if (callbacks.onRoleChanged) onRoleChanged = callbacks.onRoleChanged;
		if (callbacks.onAdminTransfer) onAdminTransfer = callbacks.onAdminTransfer;
		if (callbacks.onAdminTransferNotice) onAdminTransferNotice = callbacks.onAdminTransferNotice;
		if (callbacks.onStateSync) onStateSync = callbacks.onStateSync;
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
		initializePeer,
		connectToHost,
		reconnectToHostWithBackoff,
		getConnection,
		kickRemotePeer,
		closeRoomForAll,
		getAdminPeerId,
		sendParticipantJoin,
		sendParticipantLeave,
		sendParticipantList,
		announceJoin,
		broadcast,
		broadcastGameStart,
		sendMessageToConn,
		disconnectSignaling,
		destroy,
		setCallbacks
	};
}

export const peerService = createPeerService();
