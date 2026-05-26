/**
 * Shared transport protocol between the SvelteKit frontend (src/) and the
 * Fly.io WebSocket server (server/). The server treats `PeerMessage` as
 * opaque in Phase 1 — it just relays envelopes. Phase 2 will give the
 * server understanding of the inner `type` and payload.
 */

/** Opaque game-layer envelope. Carries the existing client message protocol. */
export interface PeerMessage {
	type: string;
	payload: unknown;
	timestamp: number;
}

/** Server's view of a participant — kept structurally compatible with the
 * client's `Participant` type so we can hand it straight back over the wire. */
export interface ParticipantInfo {
	id: string;
	name: string;
	isAdmin: boolean;
	isSpectator?: boolean;
	joinedAt: number;
	/** Legacy field from the WebRTC era. Equal to `id` in the WS transport. */
	peerId?: string;
}

export interface JoinPayload {
	roomCode: string;
	displayName: string;
	persistedParticipantId?: string;
	reclaimToken?: string;
	isSpectator?: boolean;
}

export interface CreateRoomPayload {
	displayName: string;
	persistedParticipantId?: string;
}

export type ClientEnvelope =
	| { kind: 'create-room'; payload: CreateRoomPayload }
	| { kind: 'join'; payload: JoinPayload }
	| { kind: 'leave' }
	| { kind: 'broadcast'; message: PeerMessage; excludeSelf?: boolean }
	| { kind: 'send'; to: string; message: PeerMessage }
	| { kind: 'kick'; targetParticipantId: string; reason?: string }
	| { kind: 'close-room'; reason?: string }
	| { kind: 'admin-transfer'; newAdminParticipantId: string }
	| { kind: 'ping' };

export type ServerErrorCode =
	| 'ROOM_NOT_FOUND'
	| 'ROOM_CODE_TAKEN'
	| 'NAME_REQUIRED'
	| 'NOT_ADMIN'
	| 'NOT_IN_ROOM'
	| 'TARGET_NOT_FOUND'
	| 'PROTOCOL_ERROR'
	| 'INTERNAL_ERROR';

export type ServerEnvelope =
	| {
			kind: 'joined';
			participantId: string;
			reclaimToken: string;
			isAdmin: boolean;
			roomCode: string;
			participants: ParticipantInfo[];
	  }
	| { kind: 'error'; code: ServerErrorCode; message: string }
	| { kind: 'peer-joined'; participant: ParticipantInfo }
	| { kind: 'peer-left'; participantId: string }
	| { kind: 'relay'; from: string; message: PeerMessage }
	| { kind: 'kicked'; reason?: string }
	| { kind: 'room-closed'; reason?: string }
	| { kind: 'admin-changed'; newAdminParticipantId: string }
	| { kind: 'pong' };

/** 6-char room code alphabet (excludes confusing chars like O, 0, I, 1). */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_LENGTH = 6;
