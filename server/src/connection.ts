import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import type {
	ClientEnvelope,
	ServerEnvelope,
	ParticipantInfo
} from '../../shared/protocol.js';
import type { Room, RoomRegistry } from './room.js';

interface SocketState {
	room: Room | null;
	participantId: string | null;
}

export function handleConnection(ws: WebSocket, _req: IncomingMessage, registry: RoomRegistry): void {
	const state: SocketState = { room: null, participantId: null };

	const heartbeat = setInterval(() => {
		if (ws.readyState !== ws.OPEN) return;
		try {
			ws.ping();
		} catch {
			/* ignore */
		}
	}, 25_000);
	heartbeat.unref();

	ws.on('message', (raw) => {
		let env: ClientEnvelope;
		try {
			env = JSON.parse(raw.toString());
		} catch {
			send(ws, { kind: 'error', code: 'PROTOCOL_ERROR', message: 'Invalid JSON' });
			return;
		}
		try {
			handleEnvelope(env, ws, state, registry);
		} catch (err) {
			console.error('[connection] handler error', err);
			send(ws, { kind: 'error', code: 'INTERNAL_ERROR', message: 'Server error' });
		}
	});

	ws.on('close', () => {
		clearInterval(heartbeat);
		if (state.room && state.participantId) {
			const room = state.room;
			room.markDisconnected(state.participantId, ws);
			room.broadcast({ kind: 'peer-left', participantId: state.participantId }, state.participantId);
		}
	});

	ws.on('error', (err) => {
		console.error('[ws] socket error', err);
	});
}

function handleEnvelope(
	env: ClientEnvelope,
	ws: WebSocket,
	state: SocketState,
	registry: RoomRegistry
): void {
	switch (env.kind) {
		case 'ping':
			send(ws, { kind: 'pong' });
			return;

		case 'create-room': {
			const name = env.payload.displayName?.trim();
			if (!name) {
				send(ws, { kind: 'error', code: 'NAME_REQUIRED', message: 'Display name is required' });
				return;
			}
			detachFromCurrentRoom(state, ws);
			const room = registry.createRoom();
			const { participantId, reclaimToken, info } = room.addParticipant({
				displayName: name,
				isAdmin: true,
				participantId: env.payload.persistedParticipantId,
				ws
			});
			state.room = room;
			state.participantId = participantId;
			send(ws, {
				kind: 'joined',
				participantId,
				reclaimToken,
				isAdmin: true,
				roomCode: room.code,
				participants: [info]
			});
			return;
		}

		case 'join': {
			const name = env.payload.displayName?.trim();
			if (!name) {
				send(ws, { kind: 'error', code: 'NAME_REQUIRED', message: 'Display name is required' });
				return;
			}
			const code = env.payload.roomCode?.toUpperCase().trim();
			if (!code) {
				send(ws, { kind: 'error', code: 'ROOM_NOT_FOUND', message: 'Missing room code' });
				return;
			}
			const room = registry.get(code);
			if (!room) {
				send(ws, { kind: 'error', code: 'ROOM_NOT_FOUND', message: 'Room not found' });
				return;
			}
			detachFromCurrentRoom(state, ws);

			// Try reclaim first if both token + id are present.
			let info: ParticipantInfo | null = null;
			let reclaimToken: string | null = null;
			if (env.payload.persistedParticipantId && env.payload.reclaimToken) {
				info = room.reclaim(
					env.payload.persistedParticipantId,
					env.payload.reclaimToken,
					name,
					ws
				);
				if (info) {
					reclaimToken = env.payload.reclaimToken;
				}
			}

			if (!info) {
				const result = room.addParticipant({
					displayName: name,
					isAdmin: false,
					isSpectator: env.payload.isSpectator,
					participantId: env.payload.persistedParticipantId,
					ws
				});
				info = result.info;
				reclaimToken = result.reclaimToken;
			}

			state.room = room;
			state.participantId = info.id;

			send(ws, {
				kind: 'joined',
				participantId: info.id,
				reclaimToken: reclaimToken!,
				isAdmin: info.isAdmin,
				roomCode: room.code,
				participants: room.listParticipants()
			});

			// Only notify the admin — the admin is responsible for accepting the
			// join and broadcasting an updated participant-list in Phase 1.
			const adminId = room.adminParticipantId;
			if (adminId && adminId !== info.id) {
				room.sendTo(adminId, { kind: 'peer-joined', participant: info });
			}
			return;
		}

		case 'leave': {
			detachFromCurrentRoom(state, ws);
			return;
		}

		case 'broadcast': {
			if (!state.room || !state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
				return;
			}
			state.room.broadcast(
				{ kind: 'relay', from: state.participantId, message: env.message },
				env.excludeSelf ? state.participantId : undefined
			);
			return;
		}

		case 'send': {
			if (!state.room || !state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
				return;
			}
			const ok = state.room.sendTo(env.to, {
				kind: 'relay',
				from: state.participantId,
				message: env.message
			});
			if (!ok) {
				send(ws, { kind: 'error', code: 'TARGET_NOT_FOUND', message: `No participant ${env.to}` });
			}
			return;
		}

		case 'kick': {
			if (!state.room || !state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
				return;
			}
			if (state.room.adminParticipantId !== state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
				return;
			}
			const targetId = env.targetParticipantId;
			const targetWs = state.room.getSocket(targetId);
			if (targetWs) {
				try {
					targetWs.send(JSON.stringify({ kind: 'kicked', reason: env.reason } satisfies ServerEnvelope));
				} catch {
					/* ignore */
				}
				try {
					targetWs.close(4001, env.reason ?? 'Kicked');
				} catch {
					/* ignore */
				}
			}
			state.room.dropParticipant(targetId);
			state.room.broadcast({ kind: 'peer-left', participantId: targetId });
			return;
		}

		case 'close-room': {
			if (!state.room || !state.participantId) return;
			if (state.room.adminParticipantId !== state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
				return;
			}
			const room = state.room;
			const reason = env.reason ?? 'Room closed by host';
			room.broadcast({ kind: 'room-closed', reason });
			// Close every socket and dispose the room.
			for (const participant of room.listParticipants()) {
				const targetWs = room.getSocket(participant.id);
				if (targetWs) {
					try {
						targetWs.close(4000, reason);
					} catch {
						/* ignore */
					}
				}
			}
			registry.dispose(room.code);
			state.room = null;
			state.participantId = null;
			return;
		}

		case 'admin-transfer': {
			if (!state.room || !state.participantId) return;
			if (state.room.adminParticipantId !== state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
				return;
			}
			const ok = state.room.transferAdmin(env.newAdminParticipantId);
			if (!ok) {
				send(ws, { kind: 'error', code: 'TARGET_NOT_FOUND', message: 'Invalid transfer target' });
				return;
			}
			state.room.broadcast({
				kind: 'admin-changed',
				newAdminParticipantId: env.newAdminParticipantId
			});
			return;
		}
	}
}

function detachFromCurrentRoom(state: SocketState, ws: WebSocket): void {
	if (!state.room || !state.participantId) return;
	const room = state.room;
	const pid = state.participantId;
	room.dropParticipant(pid);
	room.broadcast({ kind: 'peer-left', participantId: pid });
	state.room = null;
	state.participantId = null;
	void ws;
}

function send(ws: WebSocket, envelope: ServerEnvelope): void {
	if (ws.readyState === ws.OPEN) {
		ws.send(JSON.stringify(envelope));
	}
}
