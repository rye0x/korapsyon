import type * as Party from 'partykit/server';
import type { ClientEnvelope, ServerEnvelope, ParticipantInfo, PeerMessage } from '../shared/protocol';
import { Room, type RoomSnapshot } from './room';
import { handleGameCommand } from './game-commands';
import { exportGameState } from './game-engine';

/** How long the admin's socket must be gone before another player can claim the
 *  admin role. Short enough that an abandoned room isn't stuck for long; long
 *  enough that a wifi blip / refresh on the admin's device can't be race-claimed
 *  by a player. */
const ADMIN_CLAIM_GRACE_MS = 15 * 1000;

/** Per-connection state PartyKit persists alongside each socket. */
type ConnState = { participantId: string | null };

/**
 * PartyKit game server. One instance = one room (the party id is the room
 * code). Ports the Fly server's `index.ts` (bootstrap + Origin/CORS check) and
 * `connection.ts` (envelope dispatcher). Authoritative state lives on `this.game`.
 */
export default class GameServer implements Party.Server {
	game: Room;
	/** Whether `create-room` has run for this code. Persisted so a fresh
	 *  Durable Object (someone connecting to a never-created code) still yields
	 *  ROOM_NOT_FOUND on `join`. */
	private created = false;

	constructor(readonly room: Party.Room) {
		this.game = new Room(room.id);
	}

	/** Origin / CORS gate — the replacement for the old server's upgrade check.
	 *  `CORS_ORIGIN` is a comma-separated allow-list (or `*`). */
	static async onBeforeConnect(request: Party.Request, lobby: Party.Lobby) {
		const origin = request.headers.get('origin') ?? '';
		const raw = (lobby.env.CORS_ORIGIN as string | undefined) ?? '*';
		const allowed = raw.split(',').map((o) => o.trim()).filter(Boolean);
		// localhost / 127.0.0.1 (any port) is always allowed so `partykit dev`
		// works against `vite dev` without env fiddling. A browser can't forge
		// its Origin, so this only ever matches a real local dev page.
		const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
		if (allowed.includes('*') || isLocalhost || (origin && allowed.includes(origin))) {
			return request;
		}
		console.warn(`[party] rejecting connection from origin=${origin}`);
		throw new Error('Origin not allowed');
	}

	async onStart() {
		this.created = (await this.room.storage.get<boolean>('created')) ?? false;
		// Restore authoritative state after a hibernation/eviction so reclaim works
		// and an in-progress game survives. Participants come back as "offline"
		// until their sockets reconnect.
		const snapshot = await this.room.storage.get<RoomSnapshot>('roomState');
		if (snapshot) this.game.restore(snapshot);
	}

	/** Write-through persistence. Called after every state-mutating message so an
	 *  eviction between messages doesn't lose the room. (Timer-driven mutations —
	 *  phase banners, year advance — persist on the next message.) */
	private persist(): void {
		void this.room.storage.put('roomState', this.game.toSnapshot());
	}

	onConnect(conn: Party.Connection<ConnState>) {
		conn.setState({ participantId: null });
	}

	onClose(conn: Party.Connection<ConnState>) {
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

	onMessage(message: string | ArrayBuffer, sender: Party.Connection<ConnState>) {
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
		void this.room.storage.put('created', true);
	}

	private handleEnvelope(env: ClientEnvelope, sender: Party.Connection<ConnState>): void {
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

	private detach(sender: Party.Connection<ConnState>): void {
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
		void this.room.storage.delete('created');
		void this.room.storage.delete('roomState');
	}
}

function send(conn: Party.Connection, envelope: ServerEnvelope): void {
	if (conn.readyState === WebSocket.OPEN) {
		conn.send(JSON.stringify(envelope));
	}
}
