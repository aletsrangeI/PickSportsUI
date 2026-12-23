export interface ApiResponse<T> {
  data: T;
  isSuccess: boolean;
  message: string;
  errors?: any;
}

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
  role: string;
}

export interface AuthResponse {
  token: string;
  refreshToken: string;
  user: UserProfile;
}

export interface Quiniela {
  id: number;
  name: string;
  description?: string;
  leagueId?: number | null;
  quinielaType?: 'Sports' | 'CustomEvents';
  leagueCode: string;
  leagueName: string;
  sportName: string;
  inviteCode: string;
  entryFee: number;
  firstPlacePct: number;
  secondPlacePct: number;
  thirdPlacePct: number;
  isActive: boolean;
  ownerId: number;
  ownerName: string;
  userRole?: 'OWNER' | 'ADMIN' | 'MEMBER';
  membersCount: number;
  created: string;
  seasonId: number | null;
  seasonName: string | null;
  isArchived: boolean;
  /** SPEC-013: interruptor de gamificación (trofeos, rachas). */
  gamificationEnabled?: boolean;
  /** SPEC-032: sobres y álbum de cartas. */
  cardsEnabled?: boolean;
}

// ─── SPEC-013 Gamificación: trofeos y rachas ───────────────────────────────
export type AchievementTier = 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
export type HeatStatus = 'FIRE' | 'ICE';

export interface AchievementDto {
  id: number;
  code: string;
  name: string;
  description: string;
  tier: AchievementTier;
  gamerscore: number;
  titleName: string | null;
  /** Familia del nivel (SPEC-025); null en los trofeos únicos. */
  family: string | null;
  seasonId: number;
  unlockedAt: string;
  isSeen: boolean;
}

export interface LockedAchievementDto {
  code: string;
  name: string;
  description: string;
  tier: AchievementTier;
  gamerscore: number;
  /** Familia del nivel (SPEC-025); null en los trofeos únicos. */
  family: string | null;
  /** Valor que otorga el nivel; null en los trofeos únicos. */
  target: number | null;
}

/** Progreso de una familia de trofeos en la temporada consultada (SPEC-025). */
export interface FamilyProgressDto {
  key: string;
  name: string;
  metric: string;
  unit: string;
  current: number;
  /** Meta del siguiente nivel sin ganar; null si ya tiene todos. */
  nextTarget: number | null;
  nextTier: AchievementTier | null;
}

export interface SeasonScoreDto {
  seasonId: number;
  seasonName: string;
  gamerscore: number;
}

export interface AchievementShowcaseDto {
  seasonId: number | null;
  seasonName: string | null;
  gamerscore: number;
  level: string;
  nextLevelAt: number | null;
  equippedTitleCode: string | null;
  equippedTitle: string | null;
  availableSeasons: SeasonScoreDto[];
  unlocked: AchievementDto[];
  locked: LockedAchievementDto[];
  families: FamilyProgressDto[];
}

export interface StartNextSeasonRequest {
  name?: string;
  /** SPEC-033: activa trofeos y duelos; sin valor hereda el de la quiniela actual. */
  gamificationEnabled?: boolean;
}

export interface QuinielaMember {
  id: number;
  quinielaId: number;
  userId: number;
  alias: string;
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
  paidFee: boolean;
  totalHits: number;
  totalUpsets: number;
  totalHumillaciones: number;
  currentStreak: number;
  bestStreak: number;
  joinedAt: string;
  displayName?: string;
  avatarUrl?: string;
  totalPoints?: number;
}

export interface QuinielaDetail extends Quiniela {
  currentUserMemberId?: number;
  members: QuinielaMember[];
  /** Solo verdadero para el dueño, entre torneos (SPEC-036). La UI no recalcula fechas. */
  canRemoveMembers?: boolean;
}

export interface CreateQuinielaRequest {
  name: string;
  description?: string;
  leagueId?: number | null;
  quinielaType?: 'Sports' | 'CustomEvents';
  entryFee: number;
  firstPlacePct: number;
  secondPlacePct: number;
  thirdPlacePct: number;
}

export interface JoinQuinielaRequest {
  inviteCode: string;
  alias: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  displayName?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface ClaimInfo {
  alias: string;
  quinielaName: string;
  quinielaId: number;
  totalHits: number;
  totalUpsets: number;
  currentStreak: number;
  emailPlaceholder: string;
  isAlreadyClaimed: boolean;
}

export interface ClaimAccountRequest {
  token: string;
  email: string;
  password: string;
  displayName?: string;
  username?: string;
}

export interface MigratedMemberClaimLink {
  memberId: number;
  userId: number;
  alias: string;
  email: string;
  totalHits: number;
  isClaimed: boolean;
  claimToken?: string;
  claimUrl?: string;
  shareMessage?: string;
}

export interface UnclaimedMemberItem {
  memberId: number;
  userId: number;
  alias: string;
  totalHits: number;
  totalUpsets: number;
  currentStreak: number;
  claimToken: string;
}

export interface UnclaimedQuinielaMembersData {
  quinielaId: number;
  quinielaName: string;
  members: UnclaimedMemberItem[];
}

export interface League {
  id: number;
  sportId?: number;
  sportName: string;
  code: string;
  name: string;
  country?: string;
  logoUrl?: string;
  active?: boolean;
  /** Proveedor de datos de la liga (p. ej. "ESPN" o "PANDASCORE"). */
  provider?: string;
}

export interface Team {
  id: number;
  espnTeamId: string;
  name: string;
  abbreviation: string;
  displayName: string;
  logoUrl?: string;
  primaryColor?: string;
}

export interface Match {
  id: number;
  weekId: number;
  espnGameId: string;
  dateUtc: string;
  homeTeam: Team;
  awayTeam: Team;
  /** 'pre' | 'in' | 'post' | 'postponed' */
  statusState: 'pre' | 'in' | 'post' | 'postponed';
  statusDesc?: string;
  homeScore: number;
  awayScore: number;
  winnerAbbr?: string;
  /** Nueva fecha tentativa cuando el partido fue pospuesto */
  postponedToDate?: string;
  venue?: string;
  city?: string;
  lastSyncUtc: string;
  /** SPEC-015: canales/plataformas de transmisión ("Dónde Ver") */
  broadcasters?: string[];
}

/** SPEC-015: respuesta de PUT /matches/{id}/broadcasters */
export interface MatchBroadcasters {
  matchId: number;
  broadcasters: string[];
  /** 'RULE' | 'LIGAMX' | 'MANUAL' */
  source?: string;
}

/** SPEC-015: respuesta de POST /weeks/{id}/sync-broadcasters */
export interface BroadcastSyncResult {
  weekId: number;
  defaultsApplied: number;
  officialUpdated: number;
  manualPreserved: number;
  officialSourceAvailable: boolean;
}

export interface WeekSummary {
  id: number;
  weekNumber: number;
  name: string;
  startDate: string;
  endDate: string;
  status: string;
  matchesCount: number;
  postponedCount: number;
}

export interface SeasonSummary {
  id: number;
  leagueId: number;
  name: string;
  year: number;
  isCurrent: boolean;
  isFinished?: boolean;
  /** SPEC-033: un administrador la finalizó; isFinished también es true si solo ya pasó por fecha o año. */
  isClosed?: boolean;
  /** SPEC-033: finalizada sin push, aviso en el Boletín ni banner. */
  finishedSilently?: boolean;
  status?: 'ACTIVE' | 'UPCOMING' | 'FINISHED';
  startDate?: string;
  endDate?: string;
  weeksCount: number;
}

/** SPEC-033: propuesta de la siguiente temporada. */
export interface NextSeasonSuggestion {
  leagueId: number;
  name: string;
  year: number;
  /** 1 = Clausura, 2 = Apertura */
  seasonType: number;
}

export type CreateSeasonRequest = NextSeasonSuggestion;

export interface SeasonAdminResult {
  season: SeasonSummary;
  weeksCount: number;
  matchesCount: number;
  warning: string | null;
}

export interface EspnHealthStatus {
  status: 'GREEN' | 'YELLOW' | 'RED';
  isSuccess: boolean;
  latencyMs: number;
  endpointTested: string;
  checkedAt: string;
  errorMessage?: string;
}

/** SPEC-035: estado de un proveedor de datos (GET /admin/provider-sync/providers). */
export interface ProviderStatus {
  provider: 'ESPN' | 'PANDASCORE';
  enabled: boolean;
  status: 'OK' | 'ERROR' | 'IDLE' | 'DISABLED';
  lastRunUtc?: string | null;
  /** null: el proveedor no registra sus consultas (PandaScore). */
  calls24h?: number | null;
  failures24h?: number | null;
  lastError?: string | null;
  /** null: el proveedor no informa cuota (ESPN) o aún no hay lectura. */
  quotaRemaining?: number | null;
}

export interface SyncResult {
  isSuccess: boolean;
  weeksSynced: number;
  /** Partidos nuevos insertados. */
  matchesUpserted: number;
  /** Partidos existentes actualizados. */
  matchesUpdated: number;
  /** El proveedor respondió bien pero no devolvió ningún partido. */
  providerReturnedEmpty: boolean;
  teamsUpserted: number;
  /** 'L1_CALENDAR' | 'L2_SCOREBOARD' | 'L3_CONFIG' | 'MANUAL' | 'ERROR' */
  fallbackLevel: string;
  errorMessage?: string;
  /** SPEC-033: hay jornadas de Liga MX incompletas. */
  irregularCalendar?: boolean;
}

export interface PickItem {
  id: number;
  quinielaId: number;
  memberId: number;
  memberAlias?: string;
  matchId: number;
  pickAbbr: string;
  isAutoFilled: boolean;
  isHit?: boolean | null;
  isUpsetHit: boolean;
  isHumillacion: boolean;
  isSomnifero: boolean;
  isEmpateFallido: boolean;
  created: string;
  lastModified?: string | null;
}

export interface QuinielaMemberPickInfo {
  memberId: number;
  alias: string;
  displayName?: string;
  role: string;
  totalHits: number;
  currentStreak: number;
  avatarUrl?: string;
}

export interface QuinielaPicksData {
  quinielaId: number;
  weekId: number;
  weekNumber: number;
  weekName: string;
  status: 'DRAFT' | 'PUBLISHED' | 'LOCKED' | 'SCORED';
  firstGameUtc?: string | null;
  lockedAt?: string | null;
  isLocked: boolean;
  isRevealed: boolean;
  allowsDraw: boolean;
  currentUserMemberId: number;
  matches: Match[];
  members: QuinielaMemberPickInfo[];
  picks: PickItem[];
}

export interface SubmitPickRequest {
  matchId: number;
  pickAbbr: string;
}

export interface LockAndAutofillResult {
  quinielaId: number;
  weekId: number;
  weekStatus: string;
  autofilledPicksCount: number;
  membersAffectedCount: number;
  message: string;
}

export interface MemberStanding {
  rank: number;
  previousRank?: number;
  rankDelta?: number;
  memberId: number;
  userId: number;
  alias: string;
  displayName?: string;
  avatarUrl?: string;
  hits: number;
  /** SPEC-032: puntos ganados o perdidos con cartas (puede ser negativo). */
  cardPoints: number;
  /** Aciertos más puntos de cartas: lo que ordena la tabla. */
  points: number;
  totalPicks: number;
  accuracyPct: number;
  upsetHits: number;
  humillaciones: number;
  somniferos: number;
  empatesFallidos: number;
  currentStreak: number;
  bestStreak: number;
  /** SPEC-013: racha vigente en la jornada (solo tabla semanal con gamificación). */
  heat?: HeatStatus | null;
  /** SPEC-013: título honorífico equipado (solo tabla semanal con gamificación). */
  equippedTitle?: string | null;
}

export interface QuinielaStandingsData {
  quinielaId: number;
  weekId: number;
  weekNumber: number;
  weekName: string;
  weekStatus: string;
  finishedMatchesCount: number;
  totalMatchesCount: number;
  weeklyStandings: MemberStanding[];
  generalStandings: MemberStanding[];
}

export interface AwardMatchDetail {
  matchId: number;
  matchTitle: string;
  teamsAbbr: string;
  score: string;
  pickAbbr: string;
  detailText: string;
  contextText: string;
}

export interface WeeklyAward {
  id: number;
  quinielaId: number;
  weekId: number;
  memberId: number;
  memberAlias: string;
  displayName?: string;
  avatarUrl?: string;
  awardType: 'MVP' | 'REY_SORPRESAS' | 'HUMILLADO' | 'SOMNIFERO' | 'EMPATE_FALLIDO' | 'PARTIDO_DIFICIL';
  awardValue1: string;
  awardValue2?: string;
  notes?: string;
  matchDetails?: AwardMatchDetail[];
}

export interface ScoreWeekResult {
  quinielaId: number;
  weekId: number;
  scoredMatchesCount: number;
  picksEvaluatedCount: number;
  awardsGeneratedCount: number;
  message: string;
}

export interface WhatsAppReport {
  reportType: 'REMINDER' | 'SUMMARY' | 'PRIZE_POOL' | 'PLAYER';
  title: string;
  content: string;
}

export interface PushSubscriptionRequest {
  endpoint: string;
  p256dhKey?: string;
  authKey?: string;
  deviceDescription?: string;
  keys?: {
    p256dh: string;
    auth: string;
  };
}

export interface UnsubscribePushRequest {
  endpoint: string;
}

export interface VapidPublicKeyResponse {
  publicKey: string;
}

export interface PodiumMember {
  position: number;
  memberId: number;
  userId: number;
  alias: string;
  displayName?: string;
  avatarUrl?: string;
  hits: number;
  /** SPEC-032: puntos de cartas del miembro en el podio (0 si no usó cartas). */
  cardPoints: number;
  totalPicks: number;
  accuracyPct: number;
  upsetHits: number;
  humillaciones: number;
}

export interface BulletinWinner {
  memberId: number;
  alias: string;
  displayName?: string;
  avatarUrl?: string;
  value: string;
  secondaryValue?: string;
  notes?: string;
}

export interface BulletinMatchAward {
  matchLabel: string;
  winnerAbbr?: string;
  accuracyPct: number;
  correctPicks: number;
  totalPicks: number;
  notes?: string;
}

export interface BulletinAwards {
  mvp: BulletinWinner[];
  surpriseKing: BulletinWinner[];
  humillado: BulletinWinner[];
  somnifero: BulletinWinner[];
  empateFallido: BulletinWinner[];
  rompeQuinielas?: BulletinMatchAward | null;
}

export interface NextWeekInfo {
  weekId: number;
  weekNumber: number;
  weekName: string;
  status: string;
  firstGameUtc?: string | null;
}

export interface RadarMover {
  memberId: number;
  alias: string;
  displayName?: string;
  avatarUrl?: string;
  previousRank: number;
  currentRank: number;
  positionsDelta: number;
  weeklyHits: number;
  tiedCount: number;
}

export interface BulletinRadar {
  climber?: RadarMover | null;
  faller?: RadarMover | null;
}

export interface BulletinFavorite {
  teamName: string;
  teamAbbr: string;
  teamLogoUrl?: string | null;
  matchLabel: string;
  pickPct: number;
  pickCount: number;
  totalPicks: number;
  won: boolean;
}

export interface BulletinPulse {
  communityAccuracyPct: number;
  totalHits: number;
  totalPicks: number;
  favorite?: BulletinFavorite | null;
}

export interface WeeklyBulletinData {
  quinielaId: number;
  weekId: number;
  weekNumber: number;
  weekName: string;
  weekStatus: 'DRAFT' | 'PUBLISHED' | 'LOCKED' | 'SCORED';
  isOfficial: boolean;
  weekEndDate: string;
  publishedAtUtc?: string | null;
  adminAnnouncement?: string | null;
  headline?: string | null;
  chronicle?: string | null;
  generatedByAi?: boolean;
  narrativeModel?: string | null;
  podium: PodiumMember[];
  awards: BulletinAwards;
  radar?: BulletinRadar | null;
  pulse?: BulletinPulse | null;
  nextWeekInfo?: NextWeekInfo | null;
  challenges?: Challenge[];
  championNotices?: string[];
}

export type WeeklyBulletin = WeeklyBulletinData;

export interface UpdateAnnouncementRequest {
  announcement: string | null;
}

export interface UpdateChronicleRequest {
  headline?: string | null;
  chronicle?: string | null;
}

export interface MigrationPlayerPreview {
  alias: string;
  expectedHits: number;
  totalPicks: number;
  percentage: number;
  isExistingUser: boolean;
  existingUserId?: number;
  existingDisplayName?: string;
}

export interface MigrationWeekSummary {
  weekNumber: number;
  status: string;
  matchesCount: number;
  picksCount: number;
}

export interface MigrationMatchSample {
  gameId: string;
  weekNumber: number;
  homeTeam: string;
  awayTeam: string;
  statusState: string;
  homeScore?: number;
  awayScore?: number;
  winnerAbbr?: string;
}

export interface MigrationPreviewData {
  seasonYear: number;
  seasonType: number;
  leagueCode: string;
  suggestedQuinielaName: string;
  totalParticipants: number;
  totalMatches: number;
  totalWeeks: number;
  totalPicks: number;
  currentWeekNumber: number;
  participants: MigrationPlayerPreview[];
  weeksSummary: MigrationWeekSummary[];
  sampleMatches: MigrationMatchSample[];
}

export interface MigrationPlayerVerification {
  alias: string;
  expectedHits: number;
  calculatedHits: number;
  isMatch: boolean;
}

export interface MigrationResultData {
  quinielaId: number;
  quinielaName: string;
  inviteCode: string;
  totalMembersMigrated: number;
  totalMatchesMigrated: number;
  totalPicksMigrated: number;
  currentWeekNumber: number;
  validationPassed: boolean;
  message: string;
  playerVerification: MigrationPlayerVerification[];
  createdUsernames: string[];
}

// ─── SPEC-011: Eventos Personalizados (CustomEvents) ─────────────────────────

export interface EventRoundSummaryDto {
  id: number;
  eventGroupId: number;
  quinielaId: number;
  title: string;
  roundOrder: number;
  lockDateUtc: string;
  status: 'Draft' | 'Open' | 'Locked' | 'Resolved';
  resolvedDateUtc?: string | null;
  isLocked: boolean;
  questionsCount: number;
  userPicksCount: number;
  totalPossiblePoints: number;
  userPointsEarned: number;
}

export interface EventOptionDto {
  id: number;
  eventQuestionId: number;
  optionText: string;
  imageUrl?: string | null;
  isCorrect?: boolean | null;
  optionOrder: number;
  picksCount: number;
  pickPercentage: number;
}

export interface EventQuestionDto {
  id: number;
  eventRoundId: number;
  questionText: string;
  description?: string | null;
  points: number;
  questionType: string;
  questionOrder: number;
  options: EventOptionDto[];
  userSelectedOptionId?: number | null;
  userIsHit?: boolean | null;
  userPointsEarned: number;
}

export interface EventMemberPickDto {
  memberId: number;
  memberAlias: string;
  avatarUrl?: string | null;
  eventQuestionId: number;
  eventOptionId: number;
  optionText: string;
  isHit?: boolean | null;
  pointsEarned: number;
  submittedAtUtc: string;
}

export interface EventRoundDetailDto {
  id: number;
  eventGroupId: number;
  quinielaId: number;
  title: string;
  roundOrder: number;
  lockDateUtc: string;
  status: 'Draft' | 'Open' | 'Locked' | 'Resolved';
  resolvedDateUtc?: string | null;
  isLocked: boolean;
  isRevealed: boolean;
  currentUserMemberId?: number | null;
  isOwnerOrAdmin: boolean;
  questions: EventQuestionDto[];
  allMemberPicks: EventMemberPickDto[];
}

export interface CreateEventRoundRequest {
  title: string;
  lockDateUtc: string;
  roundOrder?: number;
}

export interface UpdateEventRoundRequest {
  title: string;
  lockDateUtc: string;
  status?: string;
}

export interface CreateEventOptionItem {
  optionText: string;
  imageUrl?: string | null;
  optionOrder?: number;
}

export interface CreateEventQuestionRequest {
  questionText: string;
  description?: string | null;
  points?: number;
  questionType?: string;
  questionOrder?: number;
  options: CreateEventOptionItem[];
}

export interface EventPickSelection {
  eventQuestionId: number;
  eventOptionId: number;
}

export interface SubmitEventPicksRequest {
  picks: EventPickSelection[];
}

export interface QuestionResolutionItem {
  eventQuestionId: number;
  winningOptionId: number;
}

export interface ResolveEventRoundRequest {
  resolutions: QuestionResolutionItem[];
}

export interface EventStandingRowDto {
  rank: number;
  memberId: number;
  alias: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  points: number;
  hits: number;
  totalQuestions: number;
  currentStreak: number;
  bestStreak: number;
}

export interface EventStandingsResponseDto {
  quinielaId: number;
  roundId?: number | null;
  roundTitle?: string | null;
  roundStatus?: string | null;
  roundStandings: EventStandingRowDto[];
  generalStandings: EventStandingRowDto[];
}

// ─── Liguilla Bracket Challenge ("El Pilón") ───────────────────────────────────

export interface LiguillaTeam {
  teamId: number;
  name: string;
  shortName: string;
  abbreviation: string;
  logoUrl?: string;
  primaryColor?: string;
  seed: number;
}

export interface LiguillaRound {
  code: string;
  order: number;
  winnersToPick: number;
  pointsPerHit: number;
  nodeCount: number;
  label?: string | null;
}

export interface LiguillaNodeEdge {
  fromNodeNumber: number;
  kind: 'winner' | 'loser';
}

export interface LiguillaNode {
  id: number;
  round: string;
  nodeNumber: number;
  conference?: string | null;
  teamA?: LiguillaTeam;
  teamB?: LiguillaTeam;
  winnerTeam?: LiguillaTeam;
  isResolved: boolean;
  resolvedAtUtc?: string;
  kickoffUtc?: string;
  label?: string | null;
  side?: 'upper' | 'lower' | null;
  incoming?: LiguillaNodeEdge[];
}

export interface SubmitLiguillaBracketRequest {
  qfWinner1TeamId: number;
  qfWinner2TeamId: number;
  qfWinner3TeamId: number;
  qfWinner4TeamId: number;
  sfWinner1TeamId: number;
  sfWinner2TeamId: number;
  championTeamId: number;
}

export interface SubmitLiguillaPicksRequest {
  picksByRound: Record<string, number[]>;
}

export interface LiguillaBracketDetail {
  id: number;
  userId: number;
  userName: string;
  alias: string;
  avatarUrl?: string;
  isLocked: boolean;
  submittedAtUtc?: string;
  totalScore: number;
  qfWinner1TeamId: number;
  qfWinner2TeamId: number;
  qfWinner3TeamId: number;
  qfWinner4TeamId: number;
  sfWinner1TeamId: number;
  sfWinner2TeamId: number;
  championTeamId: number;
  qfPoints: number;
  sfPoints: number;
  championPoints: number;
  bonusPoints: number;
  shatteredTeamIds: number[];
  picksByRound: Record<string, number[]>;
  pointsByRound: Record<string, number>;
}

export interface LiguillaOverview {
  isAvailable: boolean;
  formatCode?: string | null;
  rounds: LiguillaRound[];
  status: 'HIDDEN' | 'ADMIN_PREVIEW_HIDDEN' | 'WAITING_FIELD' | 'OPEN_FOR_PICKS' | 'LOCKED_IN_PROGRESS' | 'FINISHED';
  lockDeadlineUtc?: string;
  qualifiedTeams: LiguillaTeam[];
  nodes: LiguillaNode[];
  userBracket?: LiguillaBracketDetail;
}

export interface LiguillaStandingItem {
  rank: number;
  userId: number;
  alias: string;
  avatarUrl?: string;
  totalPoints: number;
  qfPoints: number;
  sfPoints: number;
  championPoints: number;
  bonusPoints: number;
  championPickedCorrectly: boolean;
  submittedAtUtc?: string;
  pointsByRound: Record<string, number>;
}

export interface LiguillaStandings {
  quinielaId: number;
  seasonName: string;
  standings: LiguillaStandingItem[];
}

// ─── Retos y Apuestas Sociales (SPEC-022) ───────────────────────────────────

export type ChallengeType =
  | 'WEEKLY_RANK'
  | 'GENERAL_RANK'
  | 'MATCH_WINNER'
  | 'EXACT_SCORE'
  | 'SUDDEN_DEATH'
  | 'TOTAL_GOALS';

export type PayoutMode = 'WINNER_TAKES_ALL' | 'LAST_PLACE_PAYS';

export type ChallengeStatus =
  | 'PENDING_ACCEPTANCE'
  | 'ACTIVE'
  | 'UNACCEPTED_EXPIRED'
  | 'CANCELLED'
  | 'RESOLVED_WITH_WINNER'
  | 'RESOLVED_NO_WINNER';

export type ParticipantStatus = 'ACCEPTED' | 'PENDING' | 'DECLINED' | 'EXPIRED';

export type ParticipantOutcome = 'NONE' | 'WINNER' | 'LOSER' | 'NO_WINNER_BUST';

export interface ChallengeParticipant {
  id: number;
  challengeId: number;
  memberId: number;
  alias: string;
  displayName?: string;
  avatarUrl?: string | null;
  isCreator: boolean;
  status: ParticipantStatus;
  predictedWinnerAbbr?: string | null;
  predictedHomeScore?: number | null;
  predictedAwayScore?: number | null;
  predictedTotalGoals?: number | null;
  outcome: ParticipantOutcome | string;
  currentLiveValue?: string | null;
  isBusted?: boolean;
  eliminatedAtMatchId?: number | null;
  eliminatedAtMatchLabel?: string | null;
  isDebtSettled: boolean;
  settledAtUtc?: string | null;
  respondedAtUtc?: string | null;
}

export interface Challenge {
  id: number;
  quinielaId: number;
  weekId: number;
  weekName?: string;
  creatorMemberId: number;
  creatorAlias: string;
  creatorAvatarUrl?: string | null;
  challengeType: ChallengeType;
  payoutMode: PayoutMode;
  stakesDescription: string;
  targetMatchId?: number | null;
  targetMatchLabel?: string | null;
  targetMatchScore?: string | null;
  status: ChallengeStatus;
  resolutionSummary?: string | null;
  actualTotalGoals?: number | null;
  currentTotalGoals?: number | null;
  doubleLifeEvents?: string[] | null;
  differentialMatches?: string[] | null;
  takenOptions?: string[] | null;
  createdAtUtc: string;
  resolvedAtUtc?: string | null;
  participants: ChallengeParticipant[];
}

export interface CreateChallengeRequest {
  quinielaId: number;
  weekId: number;
  invitedMemberIds: number[];
  challengeType: ChallengeType;
  payoutMode: PayoutMode;
  stakesDescription: string;
  targetMatchId?: number | null;
  creatorPredictedWinnerAbbr?: string | null;
  predictedWinnerAbbr?: string | null;
  creatorPredictedHomeScore?: number | null;
  predictedHomeScore?: number | null;
  creatorPredictedAwayScore?: number | null;
  predictedAwayScore?: number | null;
  creatorPredictedTotalGoals?: number | null;
  predictedTotalGoals?: number | null;
}

export interface RespondChallengeRequest {
  quinielaId: number;
  challengeId: number;
  action: 'ACCEPT' | 'DECLINE';
  response?: 'ACCEPT' | 'DECLINE';
  predictedWinnerAbbr?: string | null;
  predictedHomeScore?: number | null;
  predictedAwayScore?: number | null;
  predictedTotalGoals?: number | null;
}

export interface SettleChallengeDebtRequest {
  quinielaId: number;
  challengeId: number;
  memberId: number;
}


// ===== SPEC-014: PickSports Wrapped (contrato; espejo de DTO/Wrapped/WrappedDtos.cs) =====
export interface WrappedSlideDto {
  storyId: string;
  slideType: string;
  fallbackLevel: number;
  headline: string;
  subtitle: string;
  matchTitle?: string | null;
  scoreDisplay?: string | null;
  bodyText: string;
  highlightMetric?: string | null;
  mentionedUserName?: string | null;
  mentionedUserAvatarUrl?: string | null;
  backgroundGradient: string;
}

export interface WrappedCardStatDto {
  label: string;
  value: string;
}

export interface WrappedFinalCardDto {
  displayName: string;
  avatarUrl?: string | null;
  seasonName: string;
  finalPosition: number;
  totalMembers: number;
  archetypeEmoji: string;
  archetypeTitle: string;
  themeColor: string;
  stats: WrappedCardStatDto[];
}

export interface SeasonWrappedDto {
  seasonId: number;
  seasonName: string;
  finalPosition: number;
  totalMembers: number;
  archetypeCode: string;
  archetypeEmoji: string;
  archetypeTitle: string;
  archetypeDescription: string;
  themeColor: string;
  slides: WrappedSlideDto[];
  finalCard: WrappedFinalCardDto;
}

// ─── SPEC-013 Etapa 2: Duelos y Salón de la Fama ─────────────────────────────
export type DuelSide = 'HOME' | 'AWAY';
export type DuelResult = 'HOME' | 'AWAY' | 'DRAW' | 'BYE';

export interface DuelParticipantDto {
  memberId: number;
  userId: number;
  alias: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  equippedTitle?: string | null;
  heat?: HeatStatus | null;
}

export interface DuelFixtureDto {
  id: number;
  weekNumber: number;
  round: number;
  leg: number;
  home: DuelParticipantDto;
  /** null = Bye (Home descansa). */
  away: DuelParticipantDto | null;
  homeHits: number;
  awayHits: number;
  result: DuelResult | null;
  isResolved: boolean;
  wonByAdvantage: boolean;
  homeRankBefore?: number | null;
  awayRankBefore?: number | null;
}

export interface DuelScheduleDto {
  quinielaId: number;
  totalWeeks: number;
  roundsPerLeg: number;
  legs: number;
  duelWeeks: number[];
  restWeeks: number[];
  generatedAt?: string | null;
  isClosed: boolean;
  championMemberId?: number | null;
  cupName?: string | null;
  punishmentText?: string | null;
}

export interface DuelStandingDto {
  rank: number;
  participant: DuelParticipantDto;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  seasonHits: number;
}

export interface DuelMatchupMatchDto {
  matchId: number;
  homeTeam: string;
  awayTeam: string;
  homePick?: string | null;
  awayPick?: string | null;
  differential: boolean;
  isFinished: boolean;
  winner: DuelSide | null;
}

export interface DuelMatchupDto {
  fixture: DuelFixtureDto;
  matches: DuelMatchupMatchDto[];
  challengerAdvantage: DuelSide | null;
}

export interface HallOfFameEntryDto {
  quinielaId: number;
  quinielaName: string;
  seasonId?: number | null;
  seasonName?: string | null;
  champion: DuelParticipantDto;
  /** Récord G-E-P, p. ej. "12-3-2". */
  record: string;
  points: number;
  /** Aciertos totales de la temporada (tabla general). */
  totalHits: number;
  /** Aciertos en partidos sorpresa de la temporada. */
  totalUpsets: number;
  /** Duelos ganados por Ventaja del Retador. */
  advantageWins: number;
  /** Racha más larga de duelos ganados consecutivos. */
  bestWinStreak: number;
  /** Mayor número de aciertos en una fecha de duelo (0 si no hubo). */
  bestDuelHits: number;
  bestDuelWeekNumber?: number | null;
  cupName?: string | null;
  punishmentText?: string | null;
  title: string;
  canEditCup: boolean;
}

export interface UpdateDuelCupRequest {
  quinielaId: number;
  cupName: string;
  punishmentText: string;
}

// ─── SPEC-024 Salón de Campeones ─────────────────────────────────────────────
export interface PodiumEntryDto {
  place: number;
  memberId: number;
  alias: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  points: number;
  hits: number;
}

export interface ChampionCardDto {
  memberId: number;
  userId: number;
  alias: string;
  displayName?: string | null;
  avatarUrl?: string | null;
  points: number;
  totalHits: number;
  totalUpsets: number;
  weeklyWins: number;
  bestWeekHits: number;
  bestWeekNumber?: number | null;
  bestStreak: number;
  leadOverSecond: number;
  record?: string | null;
  cupName?: string | null;
  punishmentText?: string | null;
  canEditCup: boolean;
}

export interface SeasonChampionsDto {
  quinielaId: number;
  quinielaName: string;
  seasonId: number;
  seasonName: string;
  duelPodium: PodiumEntryDto[];
  quinielaPodium: PodiumEntryDto[];
  duelChampion: ChampionCardDto | null;
  quinielaChampion: ChampionCardDto | null;
}

export interface ChampionsHallDto {
  seasons: SeasonChampionsDto[];
}

export interface UpdateQuinielaCupDto {
  seasonId: number;
  cupName: string | null;
  punishmentText: string | null;
}

export interface WrappedAvailabilityDto {
  isAvailable: boolean;
  seasonId?: number | null;
  seasonName?: string | null;
}

// ─── SPEC-030: Notificaciones anti-fatiga (preferencias y bandeja) ─────────
// Espejo de DTO/Notifications/NotificationPreferenceDtos.cs (camelCase).

/** Presets de notificaciones (NotificationPresets en el backend). */
export type NotificationPreset = 'ALL' | 'BALANCED' | 'ESSENTIAL' | 'SILENT' | 'CUSTOM';
/** Modos por categoría (NotificationModes en el backend). */
export type NotificationMode = 'IMMEDIATE' | 'DIGEST' | 'INBOX_ONLY';
/** Nivel de notificaciones por quiniela (QuinielaNotificationLevels en el backend). */
export type QuinielaNotificationLevel = 'ALL' | 'ESSENTIAL' | 'MUTED';
/** Categorías de notificación (NotificationCategories en el backend). */
export type NotificationCategory = 'DEADLINE' | 'WEEK_OPEN' | 'STANDINGS' | 'ROUNDUP' | 'RESULT' | 'SOCIAL';
/** Estado de push de un ítem de bandeja (NotificationPushStates en el backend). */
export type NotificationPushState = 'SENT' | 'PENDING_DIGEST' | 'INBOX_ONLY' | 'DIGEST_SENT';

export const NOTIFICATION_PRESETS = ['ALL', 'BALANCED', 'ESSENTIAL', 'SILENT', 'CUSTOM'] as const;
export const NOTIFICATION_MODES = ['IMMEDIATE', 'DIGEST', 'INBOX_ONLY'] as const;
export const QUINIELA_NOTIFICATION_LEVELS = ['ALL', 'ESSENTIAL', 'MUTED'] as const;

export interface QuinielaNotificationSettingDto {
  quinielaId: number;
  quinielaName: string;
  level: QuinielaNotificationLevel;
}

export interface NotificationPreferencesDto {
  preset: NotificationPreset;
  modeDeadline: NotificationMode;
  modeWeekOpen: NotificationMode;
  modeStandings: NotificationMode;
  modeRoundup: NotificationMode;
  modeResult: NotificationMode;
  modeSocial: NotificationMode;
  quietHoursEnabled: boolean;
  /** Minuto del día (0-1439) en hora de México. */
  quietStartMinute: number;
  /** Minuto del día (0-1439) en hora de México. */
  quietEndMinute: number;
  /** Tope diario de pushes no críticos (1-50). */
  dailyCap: number;
  /** Minuto del día (0-1439) en hora de México para el resumen diario. */
  digestHourMinute: number;
  quinielas: QuinielaNotificationSettingDto[];
  /** Solo lectura: true si la política de avisos nueva está activa en el servidor. */
  policyActive?: boolean;
}

/** Body de PUT api/notification-preferences. Con Preset ≠ CUSTOM el backend aplica el preset e ignora los modos. */
export interface UpdateNotificationPreferencesRequest {
  preset: NotificationPreset;
  modeDeadline?: NotificationMode | null;
  modeWeekOpen?: NotificationMode | null;
  modeStandings?: NotificationMode | null;
  modeRoundup?: NotificationMode | null;
  modeResult?: NotificationMode | null;
  modeSocial?: NotificationMode | null;
  quietHoursEnabled: boolean;
  quietStartMinute: number;
  quietEndMinute: number;
  dailyCap: number;
  digestHourMinute: number;
}

/** Body de PUT api/notification-preferences/quinielas/{quinielaId}. */
export interface SetQuinielaNotificationLevelRequest {
  level: QuinielaNotificationLevel;
}

export interface NotificationInboxItemDto {
  id: number;
  category: NotificationCategory;
  title: string;
  message: string;
  url?: string | null;
  quinielaId?: number | null;
  createdUtc: string;
  isRead: boolean;
  pushState: NotificationPushState;
}

export interface NotificationInboxDto {
  items: NotificationInboxItemDto[];
  unreadCount: number;
  nextBeforeUtc?: string | null;
}

// ─── SPEC-032 Cartas coleccionables ───────────────────────────────────────
export type CardRarityCode = 'COMMON' | 'FULL_ART' | 'SPECIAL_ILLUSTRATION' | 'MEGA' | 'GOLD';

export interface CardHolderDto {
  alias: string;
  avatarUrl: string | null;
  rarity: CardRarityCode;
}

export interface CardDto {
  number: number;
  baseNumber: number;
  name: string;
  rarity: CardRarityCode;
  effectKey: string;
  effectName: string;
  effectText: string;
  flavor: string;
  shout: string | null;
  /** Copias del usuario. */
  copies: number;
  /** Copias del usuario que ya usó. */
  usedCopies: number;
  hasImage: boolean;
  imageCredit: string | null;
  /** Solo en comunes: otros miembros con una versión más rara que la mejor del usuario. */
  rarerHolders: CardHolderDto[];
}

export interface CardPackDto {
  id: number;
  weekId: number;
  weekName: string;
  openedAt: string | null;
}

export interface CardCollectorDto {
  memberId: number;
  alias: string;
  avatarUrl: string | null;
  baseOwned: number;
  rareOwned: number;
  isCurrentUser: boolean;
}

export interface CardAlbumDto {
  isEligible: boolean;
  cardsEnabled: boolean;
  canManage: boolean;
  setCode: string;
  setName: string;
  baseTotal: number;
  baseOwned: number;
  rareTotal: number;
  rareOwned: number;
  packs: CardPackDto[];
  cards: CardDto[];
  collectors: CardCollectorDto[];
}

export interface OpenedCardDto {
  slot: number;
  isNew: boolean;
  card: CardDto;
}

export interface OpenedPackDto {
  packId: number;
  weekName: string;
  cards: OpenedCardDto[];
}

export type CardPhase = 'BEFORE' | 'DURING' | 'CLOSED';
export type CardPickMode = 'NONE' | 'OUTCOME' | 'TEAM';

export interface CardPlayMatchDto {
  matchId: number;
  homeAbbr: string;
  homeName: string;
  awayAbbr: string;
  awayName: string;
  dateUtc: string;
  myPick: string | null;
  /** Todavía se puede elegir. */
  isOpen: boolean;
  /** Lo acepta «Refuerzo de invierno». */
  isSunday: boolean;
}

export interface PlayableCardDto {
  number: number;
  name: string;
  rarity: CardRarityCode;
  availableCopies: number;
}

export interface PlayableEffectDto {
  effectKey: string;
  effectName: string;
  effectText: string;
  minMatches: number;
  maxMatches: number;
  pickMode: CardPickMode;
  usesLeft: number;
  canUse: boolean;
  reason: string | null;
  cards: PlayableCardDto[];
}

export interface CardUseItemDto {
  matchId: number;
  homeAbbr: string;
  awayAbbr: string;
  /** Pick guardado en la quiniela, que no cambia. */
  originalPick: string | null;
  /** Resultado elegido con la carta. */
  cardPick: string | null;
}

export interface CardUseDto {
  id: number;
  memberId: number;
  alias: string;
  avatarUrl: string | null;
  cardNumber: number;
  cardName: string;
  rarity: CardRarityCode;
  effectKey: string;
  effectName: string;
  /** Null = la jornada no se ha calificado. */
  points: number | null;
  items: CardUseItemDto[];
  info: string[];
  canChoosePick: boolean;
}

export interface CardPlayStateDto {
  weekId: number;
  weekName: string;
  phase: CardPhase;
  gap: number | null;
  minGap: number;
  leaderAlias: string | null;
  canPlay: boolean;
  reason: string | null;
  myUse: CardUseDto | null;
  matches: CardPlayMatchDto[];
  effects: PlayableEffectDto[];
  otherUses: CardUseDto[];
}

export interface UseCardRequest {
  weekId: number;
  cardNumber: number;
  items: { matchId: number; pickAbbr?: string | null }[];
}
