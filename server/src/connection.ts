import type { IncomingMessage } from 'node:http';
import type { WebSocket } from 'ws';
import type {
	ClientEnvelope,
	ServerEnvelope,
	ParticipantInfo
} from '../../shared/protocol.js';
import type { Room, RoomRegistry } from './room.js';
import { handleGameCommand } from './game-commands.js';

interface SocketState {
	room: Room | null;
	participantId: string | null;
}

export function handleConnection(ws: WebSocket, req: IncomingMessage, registry: RoomRegistry): void {
	const state: SocketState = { room: null, participantId: null };
	const remote = `${req.socket.remoteAddress ?? '?'}:${req.socket.remotePort ?? '?'}`;
	log('ws', `connected from ${remote}`);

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
			log('ws', `bad json from ${remote}`);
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

	ws.on('close', (code, reasonBuf) => {
		clearInterval(heartbeat);
		const reason = reasonBuf?.toString() || '';
		if (state.room && state.participantId) {
			const room = state.room;
			const who = room.getParticipant(state.participantId)?.name ?? state.participantId.slice(0, 6);
			log('ws', `closed ${remote} (${who}) code=${code}${reason ? ` reason="${reason}"` : ''}`);
			room.markDisconnected(state.participantId, ws);
			room.broadcast({ kind: 'peer-left', participantId: state.participantId }, state.participantId);
		} else {
			log('ws', `closed ${remote} code=${code}`);
		}
	});

	ws.on('error', (err) => {
		console.error('[ws] socket error', err);
	});
}

function log(scope: string, msg: string): void {
	const t = new Date().toISOString().slice(11, 19);
	console.log(`${t} [${scope}] ${msg}`);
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
			log('room', `created ${room.code} by admin "${name}" (rooms=${registry.size})`);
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
				// Lobby-only gate: new joiners (no valid reclaim) only allowed during lobby.
				if (!room.canAcceptNewJoin(env.payload.isSpectator ?? false)) {
					send(ws, {
						kind: 'error',
						code: 'GAME_IN_PROGRESS',
						message: 'Game has already started — only existing players can rejoin.'
					});
					return;
				}
				// Single-spectator cap.
				if (env.payload.isSpectator) {
					const existing = room
						.listParticipants()
						.find(
							(p) => p.isSpectator && p.id !== env.payload.persistedParticipantId
						);
					if (existing) {
						send(ws, {
							kind: 'error',
							code: 'GAME_IN_PROGRESS',
							message: 'A spectator is already watching this room.'
						});
						return;
					}
				}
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

			const role = info.isAdmin ? 'admin' : info.isSpectator ? 'spectator' : 'player';
			log(
				'room',
				`${room.code} ${role} "${info.name}" ${env.payload.reclaimToken ? 'reclaimed' : 'joined'} (size=${room.size})`
			);

			send(ws, {
				kind: 'joined',
				participantId: info.id,
				reclaimToken: reclaimToken!,
				isAdmin: info.isAdmin,
				roomCode: room.code,
				participants: room.listParticipants()
			});

			// Broadcast peer-joined to everyone EXCEPT the new joiner.
			room.broadcast({ kind: 'peer-joined', participant: info }, info.id);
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

		case 'game-command': {
			if (!state.room || !state.participantId) {
				send(ws, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
				return;
			}
			const who = state.room.getParticipant(state.participantId)?.name ?? state.participantId.slice(0, 6);
			log('cmd', `${state.room.code} ${who}: ${env.command.kind}`);
			handleGameCommand(state.room, state.participantId, env.command);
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
