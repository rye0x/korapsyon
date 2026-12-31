import { routePartykitRequest, Server, type Connection, type WSMessage } from 'partyserver';
import type { ClientEnvelope, ServerEnvelope, ParticipantInfo, PeerMessage } from '../shared/protocol';
import { ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH } from '../shared/protocol';
import { Room, type RoomSnapshot } from './room';
import { handleGameCommand } from './game-commands';
import { exportGameState } from './game-engine';

/** How long the admin's socket must be gone before another player can claim the
 *  admin role. Short enough that an abandoned room isn't stuck for long; long
 *  enough that a wifi blip / refresh on the admin's device can't be race-claimed
 *  by a player. */
const ADMIN_CLAIM_GRACE_MS = 15 * 1000;

/** State kept with each socket. It survives hibernation. */
type ConnState = { participantId: string | null };

interface Env {
	Main: DurableObjectNamespace<GameServer>;
	CORS_ORIGIN?: string;
}

const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);

/**
 * Game server. One Durable Object instance = one room (the instance name is the
 * room code). Authoritative state lives on `this.game`.
 */
export class GameServer extends Server<Env> {
	static options = { hibernate: true };

	game = new Room(this.name, () => this.persist());
	/** Whether `create-room` has run for this code. Persisted so a fresh
	 *  Durable Object (someone connecting to a never-created code) still yields
	 *  ROOM_NOT_FOUND on `join`. */
	private created = false;

	async onStart() {
		this.created = (await this.ctx.storage.get<boolean>('created')) ?? false;
		const snapshot = await this.ctx.storage.get<RoomSnapshot>('roomState');
		if (!snapshot) return;
		this.game.restore(snapshot);
		// Sockets stay open while the room hibernates, so reattach them.
		for (const conn of this.getConnections<ConnState>()) {
			const pid = conn.state?.participantId;
			if (pid && conn.readyState === WebSocket.OPEN) this.game.reattach(pid, conn);
		}
	}

	/** Called after every message and after every timer that changes the game, so
	 *  hibernation or a restart never loses the room. */
	private persist(): void {
		if (!this.created) return;
		void this.ctx.storage.put('roomState', this.game.toSnapshot());
	}

	onConnect(conn: Connection<ConnState>) {
		conn.setState({ participantId: null });
	}

	onClose(conn: Connection<ConnState>) {
		const pid = conn.state?.participantId;
		if (!pid) return;
		this.game.markDisconnected(pid, conn);
		// A dropped socket is NOT a departure — the seat is held for reclaim
		// (refresh, phone lock, network blip). Tell peers the participant went
		// offline rather than removing them, so a refresh doesn't look like a
		// leave. Real removals (`leave`/`kick`/`close-room`) still send peer-left.
		this.game.broadcast({ kind: 'peer-presence', participantId: pid, online: false }, pid);
		this.persist();
	}

	onMessage(sender: Connection<ConnState>, message: WSMessage) {
		const text = typeof message === 'string' ? message : new TextDecoder().decode(message);
		let env: ClientEnvelope;
		try {
			env = JSON.parse(text);
		} catch {
			send(sender, { kind: 'error', code: 'PROTOCOL_ERROR', message: 'Invalid JSON' });
			return;
		}
		try {
			this.handleEnvelope(env, sender);
			this.persist();
		} catch (err) {
			console.error('[party] handler error', err);
			send(sender, { kind: 'error', code: 'INTERNAL_ERROR', message: 'Server error' });
		}
	}

	private markCreated(): void {
		this.created = true;
		void this.ctx.storage.put('created', true);
	}

	private handleEnvelope(env: ClientEnvelope, sender: Connection<ConnState>): void {
		const room = this.game;
		switch (env.kind) {
			case 'ping':
				send(sender, { kind: 'pong' });
				return;

			case 'create-room': {
				const name = env.payload.displayName?.trim();
				if (!name) {
					send(sender, { kind: 'error', code: 'NAME_REQUIRED', message: 'Display name is required' });
					return;
				}
				if (this.created) {
					// This code is already a live room. A reconnecting admin should
					// send `join` (with their reclaim token), not `create-room`.
					send(sender, { kind: 'error', code: 'ROOM_CODE_TAKEN', message: 'Room already exists' });
					return;
				}
				this.markCreated();
				const { participantId, reclaimToken, info } = room.addParticipant({
					displayName: name,
					isAdmin: true,
					participantId: env.payload.persistedParticipantId,
					conn: sender
				});
				sender.setState({ participantId });
				send(sender, {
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
					send(sender, { kind: 'error', code: 'NAME_REQUIRED', message: 'Display name is required' });
					return;
				}
				if (!this.created) {
					send(sender, { kind: 'error', code: 'ROOM_NOT_FOUND', message: 'Room not found' });
					return;
				}

				// Try reclaim first if both token + id are present.
				let info: ParticipantInfo | null = null;
				let reclaimToken: string | null = null;
				let didReclaim = false;
				if (env.payload.persistedParticipantId && env.payload.reclaimToken) {
					info = room.reclaim(
						env.payload.persistedParticipantId,
						env.payload.reclaimToken,
						name,
						sender
					);
					if (info) {
						reclaimToken = env.payload.reclaimToken;
						didReclaim = true;
					}
				}

				// Identity-based rejoin: a person who is demonstrably part of the
				// running game (a player role, or the admin) may rejoin even if their
				// reclaim token was lost — e.g. cleared storage, or a token that
				// didn't survive. This is the safety net behind "rejoin says game in
				// progress even though I'm in the game".
				if (
					!info &&
					env.payload.persistedParticipantId &&
					room.isKnownParticipant(env.payload.persistedParticipantId)
				) {
					const pid = env.payload.persistedParticipantId;
					const result = room.addParticipant({
						displayName: name,
						isAdmin: pid === room.adminParticipantId,
						isSpectator: room.getParticipant(pid)?.isSpectator ?? false,
						participantId: pid,
						conn: sender
					});
					info = result.info;
					reclaimToken = result.reclaimToken;
					didReclaim = true;
				}

				if (!info) {
					// Lobby-only gate for brand-new joiners (no valid reclaim).
					if (!room.canAcceptNewJoin(env.payload.isSpectator ?? false)) {
						send(sender, {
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
							.find((p) => p.isSpectator && p.id !== env.payload.persistedParticipantId);
						if (existing) {
							send(sender, {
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
						conn: sender
					});
					info = result.info;
					reclaimToken = result.reclaimToken;
				}

				sender.setState({ participantId: info.id });
				send(sender, {
					kind: 'joined',
					participantId: info.id,
					reclaimToken: reclaimToken!,
					isAdmin: info.isAdmin,
					roomCode: room.code,
					participants: room.listParticipants()
				});
				// A reclaim is a reconnection — peers never removed the seat, so just
				// flip presence back online. A brand-new join gets peer-joined.
				if (didReclaim) {
					room.broadcast({ kind: 'peer-presence', participantId: info.id, online: true }, info.id);
				} else {
					room.broadcast({ kind: 'peer-joined', participant: info }, info.id);
				}

				// Server-authoritative sync: if the game is in progress and this is a
				// returning player, push the authoritative state straight from the
				// engine — don't rely on the admin's (possibly stale) mirror.
				this.syncRejoiningPlayer(info.id);
				return;
			}

			case 'leave': {
				this.detach(sender);
				return;
			}

			case 'broadcast': {
				const pid = sender.state?.participantId;
				if (!pid) {
					send(sender, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
					return;
				}
				room.broadcast(
					{ kind: 'relay', from: pid, message: env.message },
					env.excludeSelf ? pid : undefined
				);
				return;
			}

			case 'send': {
				const pid = sender.state?.participantId;
				if (!pid) {
					send(sender, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
					return;
				}
				const ok = room.sendTo(env.to, { kind: 'relay', from: pid, message: env.message });
				if (!ok) {
					send(sender, { kind: 'error', code: 'TARGET_NOT_FOUND', message: `No participant ${env.to}` });
				}
				return;
			}

			case 'kick': {
				const pid = sender.state?.participantId;
				if (!pid) {
					send(sender, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
					return;
				}
				if (room.adminParticipantId !== pid) {
					send(sender, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
					return;
				}
				const targetConn = room.getSocket(env.targetParticipantId);
				if (targetConn) {
					try {
						targetConn.send(
							JSON.stringify({ kind: 'kicked', reason: env.reason } satisfies ServerEnvelope)
						);
					} catch {
						/* ignore */
					}
					try {
						targetConn.close(4001, env.reason ?? 'Kicked');
					} catch {
						/* ignore */
					}
				}
				room.dropParticipant(env.targetParticipantId);
				room.broadcast({ kind: 'peer-left', participantId: env.targetParticipantId });
				return;
			}

			case 'close-room': {
				const pid = sender.state?.participantId;
				if (!pid) return;
				if (room.adminParticipantId !== pid) {
					send(sender, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
					return;
				}
				const reason = env.reason ?? 'Room closed by host';
				room.broadcast({ kind: 'room-closed', reason });
				for (const participant of room.listParticipants()) {
					const targetConn = room.getSocket(participant.id);
					if (targetConn) {
						try {
							targetConn.close(4000, reason);
						} catch {
							/* ignore */
						}
					}
				}
				this.disposeRoom();
				return;
			}

			case 'claim-admin': {
				const pid = sender.state?.participantId;
				if (!pid) {
					send(sender, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
					return;
				}
				if (pid === room.adminParticipantId) {
					// Already admin — nothing to do.
					return;
				}
				const participant = room.getParticipant(pid);
				if (!participant || participant.isSpectator) {
					send(sender, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Spectators cannot host' });
					return;
				}
				// Lobby-only: mid-game, a promoted player would lack admin-level
				// state (committee tracking, vote ledger, etc.) that the existing
				// admin-transfer peer flow ships explicitly. Until there's a
				// server-driven equivalent, refuse the claim once the game starts.
				if (room.game.phase !== 'lobby') {
					send(sender, {
						kind: 'error',
						code: 'GAME_IN_PROGRESS',
						message: 'Host can only be claimed in the lobby.'
					});
					return;
				}
				if (!room.isAdminAbsent(ADMIN_CLAIM_GRACE_MS)) {
					send(sender, {
						kind: 'error',
						code: 'ADMIN_PRESENT',
						message: 'The current host is still here. Wait a moment before claiming.'
					});
					return;
				}
				if (!room.claimAdmin(pid)) {
					send(sender, { kind: 'error', code: 'TARGET_NOT_FOUND', message: 'Cannot claim host' });
					return;
				}
				room.broadcast({ kind: 'admin-changed', newAdminParticipantId: pid });
				return;
			}

			case 'admin-transfer': {
				const pid = sender.state?.participantId;
				if (!pid) return;
				if (room.adminParticipantId !== pid) {
					send(sender, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
					return;
				}
				const ok = room.transferAdmin(env.newAdminParticipantId);
				if (!ok) {
					send(sender, { kind: 'error', code: 'TARGET_NOT_FOUND', message: 'Invalid transfer target' });
					return;
				}
				room.broadcast({ kind: 'admin-changed', newAdminParticipantId: env.newAdminParticipantId });
				return;
			}

			case 'game-command': {
				const pid = sender.state?.participantId;
				if (!pid) {
					send(sender, { kind: 'error', code: 'NOT_IN_ROOM', message: 'Not in a room' });
					return;
				}
				handleGameCommand(room, pid, env.command);
				return;
			}
		}
	}

	private detach(sender: Connection<ConnState>): void {
		const pid = sender.state?.participantId;
		if (!pid) return;
		const wasAdmin = this.game.adminParticipantId === pid;
		this.game.dropParticipant(pid);
		this.game.broadcast({ kind: 'peer-left', participantId: pid });
		// Auto-promotion is intentionally limited to the lobby. Mid-game, a freshly
		// promoted player would lack admin-only state (committee, vote ledger,
		// pending project) and would render a broken admin UI; the existing
		// `admin-transfer` peer flow is the right path for that case.
		if (wasAdmin && this.game.game.phase === 'lobby') {
			const newAdminId = this.game.promoteAdminIfMissing();
			if (newAdminId) {
				this.game.broadcast({ kind: 'admin-changed', newAdminParticipantId: newAdminId });
			}
		}
		sender.setState({ participantId: null });
	}

	/** Push authoritative game state to a player who just (re)joined an in-progress
	 *  game, as a `state-sync` relay from the server. Mirrors the payload the admin
	 *  client used to push, but sourced from the authoritative engine state so it's
	 *  never stale. No-op in lobby, for the admin, or for spectators (the admin
	 *  still handles spectator-sync). */
	private syncRejoiningPlayer(participantId: string): void {
		const game = this.game.game;
		if (game.phase === 'lobby') return;
		if (participantId === this.game.adminParticipantId) return;
		const participant = this.game.getParticipant(participantId);
		if (!participant || participant.isSpectator) return;
		const playerRole = game.playerRoles.find((pr) => pr.participantId === participantId) ?? null;
		if (!playerRole) return;

		const message: PeerMessage = {
			type: 'state-sync',
			payload: {
				gameState: exportGameState(game),
				localRole: playerRole,
				participants: this.game.listParticipants()
			},
			timestamp: Date.now()
		};
		this.game.relayTo(participantId, '__server__', message);
	}

	private disposeRoom(): void {
		this.game.dispose();
		this.created = false;
		void this.ctx.storage.delete('created');
		void this.ctx.storage.delete('roomState');
	}
}

function send(conn: Connection, envelope: ServerEnvelope): void {
	if (conn.readyState === WebSocket.OPEN) {
		conn.send(JSON.stringify(envelope));
	}
}

/** `CORS_ORIGIN` is a comma-separated allow-list (or `*`). Localhost is always
 *  allowed: a browser can't forge its Origin, so it only matches local dev. */
function isAllowedOrigin(origin: string, allowList: string): boolean {
	if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
	const allowed = allowList.split(',').map((o) => o.trim());
	return allowed.includes('*') || (origin !== '' && allowed.includes(origin));
}

export default {
	async fetch(request, env) {
		const response = await routePartykitRequest(request, env, {
			onBeforeConnect(req, lobby) {
				const origin = req.headers.get('origin') ?? '';
				if (!isAllowedOrigin(origin, env.CORS_ORIGIN ?? '')) {
					console.warn(`[party] rejecting connection from origin=${origin}`);
					return new Response('Origin not allowed', { status: 403 });
				}
				if (!ROOM_CODE_PATTERN.test(lobby.name)) {
					return new Response('Invalid room code', { status: 400 });
				}
			},
			onBeforeRequest: () => new Response('Not found', { status: 404 })
		});
		return response ?? new Response('Not found', { status: 404 });
	}
} satisfies ExportedHandler<Env>;
