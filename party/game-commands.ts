/**
 * Dispatches GameCommand envelopes against a Room's authoritative GameState
 * and emits the matching PeerMessage broadcasts.
 *
 * Ported verbatim from server/src/game-commands.ts — only import paths changed.
 * It touches the room solely through its public methods, so it is transport-
 * agnostic (works against the PartyKit-backed Room unchanged).
 */
import type { GameCommand, PeerMessage } from '../shared/protocol';
import type { Room } from './room';
import type {
	CoaReport,
	CommitteeVote,
	PlayerGameState,
	RoleType,
	SpectatorEvent,
	VoteChoice
} from '../shared/game';
import * as engine from './game-engine';

const SLIDE_MS = 5000;
const COUNT_MS = 1000;
const PHASE_BANNER_MS = 5000;
const YEAR_BANNER_MS = 5000;

export function handleGameCommand(
	room: Room,
	senderId: string,
	command: GameCommand
): void {
	const isAdmin = room.adminParticipantId === senderId;

	// Admin gate
	if (command.kind.startsWith('admin-') && !isAdmin) {
		room.sendTo(senderId, { kind: 'error', code: 'NOT_ADMIN', message: 'Admin-only action' });
		return;
	}

	switch (command.kind) {
		case 'admin-start-game':
			return handleStartGame(room, command.roleAssignments);
		case 'admin-set-president':
			return handleSetPresident(room, command.participantId);
		case 'admin-end-presidency':
			return handleEndPresidency(room);
		case 'admin-send-message':
			return handleAdminMessage(room, command.toParticipantId, command.toName, command.message);
		case 'admin-initiate-project':
			return handleInitiateProject(room);
		case 'admin-resend-project-selection':
			return handleResendProjectSelection(room);
		case 'admin-undo-project-selection':
			return handleUndoProjectSelection(room);
		case 'admin-set-committee':
			return handleSetCommittee(room, command.memberIds);
		case 'admin-initiate-voting':
			return handleInitiateVoting(room);
		case 'admin-reset-project':
			return handleResetProject(room);
		case 'admin-jail-player':
			return handleJailPlayer(room, command.targetId);
		case 'admin-auto-jail':
			return handleAutoJail(room, command.targetId);
		case 'admin-hitman':
			return handleHitman(room, command.targetId);
		case 'admin-silence-coa':
			return handleSilenceCoa(room);
		case 'admin-execute-nakaw':
			return handleNakaw(room);
		case 'admin-announce-kaban':
			return handleAnnounceKaban(room);
		case 'admin-send-coa-audit':
			return handleSendCoaAudit(room);
		case 'admin-advance-year':
			return handleAdvanceYear(room);
		case 'admin-enter-phase':
			return enterPhase(room, command.phase);
		case 'admin-change-role':
			return handleChangeRole(room, command.participantId, command.newRoleType as RoleType);
		case 'admin-cast-vote':
			return submitVoteFor(room, command.participantId, command.vote);
		case 'admin-end-game':
			return handleEndGame(room);
		case 'player-select-project':
			return handlePlayerSelectProject(room, senderId, command.projectId);
		case 'player-submit-vote':
			return handlePlayerSubmitVote(room, senderId, command.vote);
		case 'player-close-role-reveal':
		case 'player-close-president-reveal':
		case 'player-dismiss-message':
		case 'player-close-coa-inbox':
			// These are purely local-UI state on the client side; server doesn't track them.
			return;
	}
}

// =============================================================================
// Emission helpers
// =============================================================================

function emit(room: Room, message: PeerMessage): void {
	room.broadcastFromServer(message);
}

function emitTo(room: Room, participantId: string, message: PeerMessage): void {
	room.relayTo(participantId, '__server__', message);
}

function emitSpectator(room: Room, event: SpectatorEvent): void {
	for (const spec of room.listSpectators()) {
		emitTo(room, spec.id, { type: 'spectator-event', payload: event, timestamp: Date.now() });
	}
}

function broadcastTrackerUpdate(room: Room): void {
	const state = room.game;
	for (const pr of state.playerRoles) {
		if (pr.role.type === 'good-politician') {
			emitTo(room, pr.participantId, {
				type: 'tracker-update',
				payload: {
					publicSpending: state.trackers.publicSpending,
					publicSpendingTarget: state.trackers.publicSpendingTarget
				},
				timestamp: Date.now()
			});
		} else if (pr.role.type === 'corrupt-politician') {
			emitTo(room, pr.participantId, {
				type: 'tracker-update',
				payload: {
					corruptionFund: state.trackers.corruptionFund,
					corruptionFundTarget: state.trackers.corruptionFundTarget
				},
				timestamp: Date.now()
			});
		}
	}
	// Spectators see everything.
	for (const spec of room.listSpectators()) {
		emitTo(room, spec.id, {
			type: 'tracker-update',
			payload: {
				publicSpending: state.trackers.publicSpending,
				publicSpendingTarget: state.trackers.publicSpendingTarget,
				corruptionFund: state.trackers.corruptionFund,
				corruptionFundTarget: state.trackers.corruptionFundTarget,
				kabanNgBayan: state.trackers.kabanNgBayan,
				year: state.trackers.year
			},
			timestamp: Date.now()
		});
	}
	// Admin moderator sees everything too.
	if (room.adminParticipantId) {
		emitTo(room, room.adminParticipantId, {
			type: 'tracker-update',
			payload: {
				publicSpending: state.trackers.publicSpending,
				publicSpendingTarget: state.trackers.publicSpendingTarget,
				corruptionFund: state.trackers.corruptionFund,
				corruptionFundTarget: state.trackers.corruptionFundTarget,
				kabanNgBayan: state.trackers.kabanNgBayan,
				year: state.trackers.year
			},
			timestamp: Date.now()
		});
	}
}

function evaluateAndBroadcastWin(room: Room): void {
	const result = engine.evaluateWin(room.game);
	if (result) {
		emit(room, { type: 'win-condition-triggered', payload: { result }, timestamp: Date.now() });
		emitSpectator(room, { type: 'crisis', message: `Tapos na ang laro — ${result.reason}` });
	}
}

// =============================================================================
// Handlers
// =============================================================================

function handleStartGame(
	room: Room,
	manualRoles?: Array<{ participantId: string; roleType: RoleType }>
): void {
	const players = room.listPlayers();
	const result = engine.startGame(room.game, players, manualRoles);
	if (!result.ok || !result.roleAssignments) {
		if (room.adminParticipantId) {
			room.sendTo(room.adminParticipantId, {
				kind: 'error',
				code: 'INTERNAL_ERROR',
				message: result.error ?? 'Could not start game'
			});
		}
		return;
	}

	// Per-player role assignment (private).
	for (const pr of result.roleAssignments) {
		emitTo(room, pr.participantId, {
			type: 'game-role-assignment',
			payload: { role: pr },
			timestamp: Date.now()
		});
	}
	// Public game-start (everyone now knows the game has begun + the full PlayerRole[] for participant mapping).
	emit(room, {
		type: 'game-start',
		payload: { roleAssignments: result.roleAssignments },
		timestamp: Date.now()
	});

	broadcastTrackerUpdate(room);
	scheduleIntroSequence(room, result.roleAssignments);
}

function scheduleIntroSequence(
	room: Room,
	roleAssignments: ReturnType<typeof engine.startGame>['roleAssignments']
): void {
	if (!roleAssignments) return;
	const slides = engine.buildIntroSlides(roleAssignments);

	slides.forEach((slide, i) => {
		setTimeout(() => emitSpectator(room, { type: 'intro-slide', ...slide }), i * SLIDE_MS);
	});

	const countdownStart = slides.length * SLIDE_MS;
	([3, 2, 1] as const).forEach((count, i) => {
		setTimeout(() => {
			emitSpectator(room, { type: 'countdown', count });
			emit(room, { type: 'intro-countdown', payload: { count }, timestamp: Date.now() });
		}, countdownStart + i * COUNT_MS);
	});

	setTimeout(() => {
		enterPhase(room, 'night');
	}, countdownStart + 3 * COUNT_MS);
}

function enterPhase(room: Room, phase: 'day' | 'night'): void {
	const year = room.game.trackers.year;
	emit(room, { type: 'phase-banner', payload: { phase, year }, timestamp: Date.now() });
	emitSpectator(room, { type: 'phase-banner', phase, year });
	setTimeout(() => {
		room.game.phase = phase;
		room.onTimerChange();
	}, PHASE_BANNER_MS);
}

function handleSetPresident(room: Room, participantId: string): void {
	engine.setPresident(room.game, participantId);
	emit(room, { type: 'president-update', payload: { presidentId: participantId }, timestamp: Date.now() });
	const name = room.getParticipant(participantId)?.name ?? participantId;
	emitSpectator(room, {
		type: 'governance',
		message: `Ang Pangulo ngayong taon — ${name}. Maligayang pagbati! Sana hindi nakaw ang upo.`
	});
}

function handleEndPresidency(room: Room): void {
	engine.endPresidency(room.game);
	emit(room, { type: 'president-update', payload: { presidentId: null }, timestamp: Date.now() });
	emitSpectator(room, {
		type: 'governance',
		message: 'Tapos na ang administrasyon. Susunod na po ang ating bagong tagapagligtas.'
	});
}

function handleAdminMessage(
	room: Room,
	toParticipantId: string,
	toName: string,
	message: string
): void {
	emitTo(room, toParticipantId, {
		type: 'admin-message',
		payload: {
			message: { from: 'Admin', to: toParticipantId, toName, message, timestamp: Date.now() }
		},
		timestamp: Date.now()
	});
}

function handleInitiateProject(room: Room): void {
	const result = engine.initiateProjectSelection(room.game);
	if (!result.ok || !result.smallProject || !result.largeProject || !room.game.presidentId) {
		return;
	}
	emitTo(room, room.game.presidentId, {
		type: 'project-selection-request',
		payload: { smallProject: result.smallProject, largeProject: result.largeProject },
		timestamp: Date.now()
	});
	emit(room, {
		type: 'project-phase-update',
		payload: { phase: 'president-selecting' },
		timestamp: Date.now()
	});
	emitSpectator(room, {
		type: 'decision',
		message: 'Pinag-iisipan ng Pangulo kung anong proyekto ang isusulong… abangan natin saan papunta ang pondo.'
	});
}

function handleResendProjectSelection(room: Room): void {
	if (
		room.game.project.phase !== 'president-selecting' ||
		!room.game.project.smallProject ||
		!room.game.project.largeProject ||
		!room.game.presidentId
	) {
		return;
	}
	emitTo(room, room.game.presidentId, {
		type: 'project-selection-request',
		payload: {
			smallProject: room.game.project.smallProject,
			largeProject: room.game.project.largeProject
		},
		timestamp: Date.now()
	});
}

function handleUndoProjectSelection(room: Room): void {
	if (!engine.undoProjectSelection(room.game)) return;
	if (
		room.game.presidentId &&
		room.game.project.smallProject &&
		room.game.project.largeProject
	) {
		emitTo(room, room.game.presidentId, {
			type: 'project-selection-request',
			payload: {
				smallProject: room.game.project.smallProject,
				largeProject: room.game.project.largeProject
			},
			timestamp: Date.now()
		});
	}
	emit(room, {
		type: 'project-phase-update',
		payload: { phase: 'president-selecting' },
		timestamp: Date.now()
	});
	emitSpectator(room, {
		type: 'decision',
		message: 'Binawi ng moderator ang pinili — magpapasya ulit ang Pangulo.'
	});
}

function handlePlayerSelectProject(room: Room, senderId: string, projectId: string): void {
	if (room.game.presidentId !== senderId) return;
	const chosen = engine.selectProject(room.game, projectId);
	if (!chosen) return;
	emit(room, {
		type: 'project-selected',
		payload: { project: chosen },
		timestamp: Date.now()
	});
	emitSpectator(room, {
		type: 'decision',
		message: `Napiling proyekto: ${chosen.name}. Tingnan natin kung talagang matatapos.`
	});
}

function handleSetCommittee(room: Room, memberIds: string[]): void {
	if (!engine.setCommittee(room.game, memberIds)) return;
	const project = room.game.project.selectedProject;
	if (!project) return;
	for (const id of memberIds) {
		emitTo(room, id, {
			type: 'committee-alert',
			payload: { project, committeeIds: memberIds },
			timestamp: Date.now()
		});
	}
	emit(room, {
		type: 'project-phase-update',
		payload: { phase: 'committee-alerted' },
		timestamp: Date.now()
	});
	emitSpectator(room, {
		type: 'decision',
		message: `Naitatag na ang komite para sa ${project.name}… sana magkaroon sila ng konsensiya.`
	});
}

function handleInitiateVoting(room: Room): void {
	if (!engine.initiateVoting(room.game)) return;
	const project = room.game.project.selectedProject;
	for (const id of room.game.project.committeeIds) {
		emitTo(room, id, {
			type: 'vote-request',
			payload: { project },
			timestamp: Date.now()
		});
	}
	emit(room, {
		type: 'project-phase-update',
		payload: { phase: 'voting' },
		timestamp: Date.now()
	});
	emitSpectator(room, {
		type: 'decision',
		message: `Bumoboto na ang komite para sa ${project?.name ?? 'proyekto'}. Anong sasabihin nila ngayon?`
	});
}

function handlePlayerSubmitVote(room: Room, senderId: string, vote: VoteChoice): void {
	submitVoteFor(room, senderId, vote);
}

/** Record a committee member's vote and, once complete, resolve the project.
 *  Shared by `player-submit-vote` (voter = sender) and `admin-cast-vote`
 *  (voter = the committee member the admin is voting for). */
function submitVoteFor(room: Room, voterId: string, vote: VoteChoice): void {
	const participant = room.getParticipant(voterId);
	if (!participant) return;
	const voteRecord: CommitteeVote = {
		participantId: voterId,
		participantName: participant.name,
		vote
	};
	// Notify everyone that the vote landed (for admin UI).
	emit(room, {
		type: 'vote-submitted',
		payload: voteRecord,
		timestamp: Date.now()
	});

	const result = engine.recordVote(room.game, voteRecord);
	if (result.complete && result.resolved) {
		emit(room, {
			type: 'project-resolved',
			payload: result.resolved,
			timestamp: Date.now()
		});
		emitSpectator(room, {
			type: 'project-outcome',
			projectName: result.resolved.project.name,
			result: result.resolved.result,
			cost: result.resolved.project.cost,
			kickback: result.resolved.project.kickback,
			votes: result.resolved.votes.map((v) => ({ name: v.participantName, vote: v.vote }))
		});
		setTimeout(() => emitSpectator(room, { type: 'discussion-open' }), 6000);

		broadcastTrackerUpdate(room);
		evaluateAndBroadcastWin(room);
	}
}

function handleResetProject(room: Room): void {
	engine.resetProject(room.game);
	emit(room, {
		type: 'project-phase-update',
		payload: { phase: 'idle' },
		timestamp: Date.now()
	});
}

function handleJailPlayer(room: Room, targetId: string): void {
	if (!engine.jailPlayer(room.game, targetId)) return;
	emit(room, {
		type: 'player-jailed',
		payload: { participantId: targetId, playerStates: room.game.playerStates, reason: 'jail' },
		timestamp: Date.now()
	});
	evaluateAndBroadcastWin(room);
	emitSpectator(room, {
		type: 'crisis',
		message: 'May na-suspende sa puwesto! Pamasyal muna sa palengke, balikan na lang ang opisina mamaya.'
	});
}

function handleAutoJail(room: Room, targetId: string): void {
	if (!engine.executeAutoJail(room.game, targetId)) return;
	emit(room, {
		type: 'player-jailed',
		payload: { participantId: targetId, playerStates: room.game.playerStates, reason: 'jail' },
		timestamp: Date.now()
	});
	broadcastTrackerUpdate(room);
	evaluateAndBroadcastWin(room);
	emitSpectator(room, {
		type: 'crisis',
		message: 'May na-suspende sa puwesto! Pamasyal muna sa palengke, balikan na lang ang opisina mamaya.'
	});
}

function handleHitman(room: Room, targetId: string): void {
	if (!engine.applyHitman(room.game, targetId)) return;
	emit(room, {
		type: 'player-jailed',
		payload: { participantId: targetId, playerStates: room.game.playerStates, reason: 'hitman' },
		timestamp: Date.now()
	});
	broadcastTrackerUpdate(room);
	evaluateAndBroadcastWin(room);
	emitSpectator(room, {
		type: 'crisis',
		message: 'May mahalagang opisyal na bigla na lang nawala… kahit saan, may biglaang nawawala sa bayan.'
	});
}

function handleSilenceCoa(room: Room): void {
	if (!engine.applySilenceCoa(room.game)) return;
	const coa = room.game.playerRoles.find((pr) => pr.role.type === 'coa');
	if (coa) {
		emitTo(room, coa.participantId, {
			type: 'coa-silenced',
			payload: { year: room.game.trackers.year },
			timestamp: Date.now()
		});
	}
	broadcastTrackerUpdate(room);
}

function handleNakaw(room: Room): void {
	engine.executeNakaw(room.game);
	broadcastTrackerUpdate(room);
	evaluateAndBroadcastWin(room);
	emitSpectator(room, {
		type: 'political-move',
		message: 'May lihim na kamay sa Kaban ng Bayan… parang ipis — walang nakakakita pero alam mong meron.'
	});
}

function handleAnnounceKaban(room: Room): void {
	emit(room, {
		type: 'kaban-announcement',
		payload: { kabanNgBayan: room.game.trackers.kabanNgBayan },
		timestamp: Date.now()
	});
}

function handleSendCoaAudit(room: Room): void {
	const report: CoaReport | null = engine.generateCoaAudit(room.game);
	if (!report) return;
	const coa = room.game.playerRoles.find((pr) => pr.role.type === 'coa');
	if (!coa) return;
	emitTo(room, coa.participantId, {
		type: 'coa-audit',
		payload: { report },
		timestamp: Date.now()
	});
}

function handleAdvanceYear(room: Room): void {
	const result = engine.advanceYear(room.game);
	if (result.endedPresidency) {
		emit(room, { type: 'president-update', payload: { presidentId: null }, timestamp: Date.now() });
		emitSpectator(room, {
			type: 'governance',
			message: 'Tapos na ang administrasyon. Susunod na po ang ating bagong tagapagligtas.'
		});
	}
	emitSpectator(room, { type: 'year-banner', year: result.year });
	setTimeout(() => {
		emit(room, {
			type: 'year-advanced',
			payload: {
				year: result.year,
				kabanNgBayan: result.kabanNgBayan,
				playerStates: result.playerStates as Record<string, PlayerGameState>
			},
			timestamp: Date.now()
		});
		emitSpectator(room, { type: 'kaban-collection', activeCount: result.activeCount });
		broadcastTrackerUpdate(room);
	}, YEAR_BANNER_MS);
}

function handleChangeRole(room: Room, participantId: string, newRoleType: RoleType): void {
	const newRole = engine.changeRole(room.game, participantId, newRoleType);
	if (!newRole) return;
	emitTo(room, participantId, {
		type: 'role-changed',
		payload: { role: newRole },
		timestamp: Date.now()
	});
}

function handleEndGame(room: Room): void {
	engine.endGame(room.game);
}
