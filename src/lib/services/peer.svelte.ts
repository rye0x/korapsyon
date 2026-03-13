import { browser } from '$app/environment';
import type { Participant, PlayerRole } from '$lib/types/game';
import Peer, { type DataConnection } from 'peerjs';

export type MessageType =
	| 'participant-join'
	| 'participant-leave'
	| 'participant-list'
	| 'sync-request'
	| 'ping'
	| 'pong'
	| 'game-start'
	| 'game-role-assignment';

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

	function generatePeerId(roomCode: string, isAdmin: boolean): string {
		if (isAdmin) {
			return `room-${roomCode}-admin`;
		}
		return `room-${roomCode}-${crypto.randomUUID().slice(0, 8)}`;
	}

	function getAdminPeerId(roomCode: string): string {
		return `room-${roomCode}-admin`;
	}

	async function initializePeer(roomCode: string, isAdmin: boolean): Promise<string> {
		if (!browser) {
			throw new Error('PeerJS can only be initialized in the browser');
		}

		return new Promise((resolve, reject) => {
			const peerId = generatePeerId(roomCode, isAdmin);

			state.status = 'connecting';
			onConnectionStatusChange?.('connecting');

			peer = new Peer(peerId, {
				debug: 1
			});

			peer.on('open', (id) => {
				state.peerId = id;
				state.status = 'connected';
				state.error = null;
				onConnectionStatusChange?.('connected');
				resolve(id);
			});

			peer.on('connection', (conn) => {
				handleIncomingConnection(conn);
			});

			peer.on('error', (err) => {
				console.error('PeerJS error:', err);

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
			});

			peer.on('disconnected', () => {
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
			state.connectedPeers.set(conn.peer, conn);
			state.connectedPeers = new Map(state.connectedPeers);
		});

		conn.on('data', (data) => {
			handleMessage(conn, data as PeerMessage);
		});

		conn.on('close', () => {
			state.connectedPeers.delete(conn.peer);
			state.connectedPeers = new Map(state.connectedPeers);
		});

		conn.on('error', (err) => {
			console.error('Connection error:', err);
			state.connectedPeers.delete(conn.peer);
			state.connectedPeers = new Map(state.connectedPeers);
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
		}
	}

	async function connectToHost(roomCode: string): Promise<DataConnection> {
		if (!peer) {
			throw new Error('Peer not initialized');
		}

		const adminPeerId = getAdminPeerId(roomCode);

		return new Promise((resolve, reject) => {
			const conn = peer!.connect(adminPeerId, {
				reliable: true
			});

			const timeout = setTimeout(() => {
				conn.close();
				reject(new Error('Connection timeout - room may not exist'));
			}, 10000);

			conn.on('open', () => {
				clearTimeout(timeout);
				state.connectedPeers.set(conn.peer, conn);
				state.connectedPeers = new Map(state.connectedPeers);
				resolve(conn);
			});

			conn.on('data', (data) => {
				handleMessage(conn, data as PeerMessage);
			});

			conn.on('close', () => {
				state.connectedPeers.delete(conn.peer);
				state.connectedPeers = new Map(state.connectedPeers);
				onParticipantLeave?.(conn.peer);
			});

			conn.on('error', (err) => {
				clearTimeout(timeout);
				console.error('Connection error:', err);
				reject(err);
			});
		});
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

	function destroy() {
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

	function setCallbacks(callbacks: {
		onParticipantJoin?: (participant: Participant) => void;
		onParticipantLeave?: (participantId: string) => void;
		onParticipantListReceived?: (participants: Participant[]) => void;
		onConnectionStatusChange?: (status: ConnectionStatus) => void;
		onGameStart?: (roleAssignments: PlayerRole[]) => void;
		onGameRoleAssignment?: (role: PlayerRole) => void;
	}) {
		if (callbacks.onParticipantJoin) onParticipantJoin = callbacks.onParticipantJoin;
		if (callbacks.onParticipantLeave) onParticipantLeave = callbacks.onParticipantLeave;
		if (callbacks.onParticipantListReceived)
			onParticipantListReceived = callbacks.onParticipantListReceived;
		if (callbacks.onConnectionStatusChange)
			onConnectionStatusChange = callbacks.onConnectionStatusChange;
		if (callbacks.onGameStart) onGameStart = callbacks.onGameStart;
		if (callbacks.onGameRoleAssignment) onGameRoleAssignment = callbacks.onGameRoleAssignment;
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
		sendParticipantJoin,
		sendParticipantLeave,
		sendParticipantList,
		announceJoin,
		broadcast,
		broadcastGameStart,
		destroy,
		setCallbacks
	};
}

export const peerService = createPeerService();
