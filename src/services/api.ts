import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react';
import { logout, setCredentials } from '../store/authSlice';
import type { CardAlbumDto, CardPlayStateDto, CardUseDto, OpenedPackDto, UseCardRequest } from '../types';
import { Mutex } from 'async-mutex';
import type { RootState } from '../store';
import type {
  ApiResponse,
  AuthResponse,
  UserProfile,
  Quiniela,
  QuinielaDetail,
  QuinielaMember,
  CreateQuinielaRequest,
  JoinQuinielaRequest,
  StartNextSeasonRequest,
  RegisterRequest,
  LoginRequest,
  League,
  Match,
  WeekSummary,
  SeasonSummary,
  NextSeasonSuggestion,
  CreateSeasonRequest,
  SeasonAdminResult,
  EspnHealthStatus,
  SyncResult,
  BroadcastSyncResult,
  MatchBroadcasters,
  PickItem,
  QuinielaPicksData,
  SubmitPickRequest,
  LockAndAutofillResult,
  QuinielaStandingsData,
  WeeklyAward,
  ScoreWeekResult,
  WhatsAppReport,
  PushSubscriptionRequest,
  UnsubscribePushRequest,
  VapidPublicKeyResponse,
  MigrationPreviewData,
  MigrationResultData,
  ClaimInfo,
  ClaimAccountRequest,
  MigratedMemberClaimLink,
  UnclaimedMemberItem,
  UnclaimedQuinielaMembersData,
  WeeklyBulletinData,
  SeasonWrappedDto,
  WrappedAvailabilityDto,
  EventRoundSummaryDto,
  EventOptionDto,
  EventQuestionDto,
  EventMemberPickDto,
  EventRoundDetailDto,
  CreateEventRoundRequest,
  UpdateEventRoundRequest,
  CreateEventQuestionRequest,
  SubmitEventPicksRequest,
  ResolveEventRoundRequest,
  EventStandingsResponseDto,
  LiguillaOverview,
  LiguillaBracketDetail,
  SubmitLiguillaBracketRequest,
  SubmitLiguillaPicksRequest,
  LiguillaStandings,
  Challenge,
  ChallengeParticipant,
  CreateChallengeRequest,
  RespondChallengeRequest,
  SettleChallengeDebtRequest,
  AchievementDto,
  AchievementShowcaseDto,
  DuelScheduleDto,
  DuelFixtureDto,
  DuelStandingDto,
  DuelMatchupDto,
  HallOfFameEntryDto,
  UpdateDuelCupRequest,
  ChampionsHallDto,
  ChampionCardDto,
  UpdateQuinielaCupDto,
  NotificationPreferencesDto,
  UpdateNotificationPreferencesRequest,
  QuinielaNotificationLevel,
  NotificationInboxDto,
  ProviderStatus,
} from '../types';

const baseQuery = fetchBaseQuery({
  baseUrl: '/api',
  prepareHeaders: (headers, { getState }) => {
    const state = getState() as RootState;
    const token = state.auth?.token || localStorage.getItem('picksports_token');
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  },
});

// Create a new mutex
const mutex = new Mutex();

// localStorage es compartido por todas las ventanas de la app (PWA abierta + ventana de una notificacion),
// asi que es la fuente de verdad de la sesion; el estado de Redux de cada ventana puede estar desfasado.
const readStoredSession = () => {
  let user: UserProfile | null = null;
  try {
    const userJson = localStorage.getItem('picksports_user');
    if (userJson) user = JSON.parse(userJson) as UserProfile;
  } catch {
    user = null;
  }
  return {
    token: localStorage.getItem('picksports_token'),
    refreshToken: localStorage.getItem('picksports_refresh_token'),
    user,
  };
};

// Un fallo de red, un timeout o un 5xx del refresh no significa que la sesion sea invalida.
const isTransientRefreshFailure = (error: FetchBaseQueryError | undefined) =>
  !!error &&
  (error.status === 'FETCH_ERROR' ||
    error.status === 'TIMEOUT_ERROR' ||
    error.status === 'PARSING_ERROR' ||
    (typeof error.status === 'number' && error.status >= 500));

const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions
) => {
  // wait until the mutex is available without locking it
  await mutex.waitForUnlock();
  let result = await baseQuery(args, api, extraOptions);

  if (result.error && result.error.status === 401) {
    // checking whether the mutex is locked
    if (!mutex.isLocked()) {
      const release = await mutex.acquire();
      try {
        const state = api.getState() as RootState;
        // Token con el que se envio la peticion que acaba de fallar.
        const sentToken = state.auth?.token || localStorage.getItem('picksports_token');

        // Otra ventana ya pudo renovar la sesion: adoptarla en lugar de gastar el refresh token otra vez.
        const adoptSessionFromOtherWindow = () => {
          const stored = readStoredSession();
          if (stored.token && stored.refreshToken && stored.token !== sentToken) {
            const user = stored.user ?? state.auth?.user;
            if (user) {
              api.dispatch(setCredentials({ token: stored.token, refreshToken: stored.refreshToken, user }));
              return true;
            }
          }
          return false;
        };

        if (adoptSessionFromOtherWindow()) {
          result = await baseQuery(args, api, extraOptions);
        } else {
          const stored = readStoredSession();
          const refreshToken = stored.refreshToken || state.auth?.refreshToken;
          const token = stored.token || state.auth?.token;

          if (refreshToken && token) {
            const refreshResult = await baseQuery(
              {
                url: '/auth/refresh',
                method: 'POST',
                body: { AccessToken: token, RefreshToken: refreshToken },
              },
              api,
              extraOptions
            );

            const data = refreshResult.data as ApiResponse<AuthResponse> | undefined;
            if (data?.isSuccess && data.data) {
              api.dispatch(
                setCredentials({
                  token: data.data.token,
                  refreshToken: data.data.refreshToken,
                  user: data.data.user,
                })
              );
              // retry the initial query
              result = await baseQuery(args, api, extraOptions);
            } else if (isTransientRefreshFailure(refreshResult.error)) {
              // Sin red o servidor caido: conservar la sesion y devolver el 401 original.
            } else if (adoptSessionFromOtherWindow()) {
              // El refresh fue rechazado porque otra ventana lo rotó primero: usar su sesion.
              result = await baseQuery(args, api, extraOptions);
            } else {
              api.dispatch(logout());
            }
          } else {
            api.dispatch(logout());
          }
        }
      } finally {
        // release must be called once the mutex should be released again.
        release();
      }
    } else {
      // wait until the mutex is available without locking it
      await mutex.waitForUnlock();
      result = await baseQuery(args, api, extraOptions);
    }
  }

  return result;
};

export const api = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Quinielas', 'QuinielaDetail', 'Auth', 'Seasons', 'Weeks', 'Matches', 'EspnHealth', 'Leagues', 'Picks', 'Standings', 'Awards', 'Bulletin', 'CustomEvents', 'Liguilla', 'Challenges', 'Wrapped', 'Achievements', 'Duels', 'Champions', 'NotificationPreferences', 'NotificationInbox', 'ProviderStatus', 'Cards'],
  endpoints: (builder) => ({
    // ─── Leagues ─────────────────────────────────────────────────────────────
    getLeagues: builder.query<ApiResponse<League[]>, void>({
      query: () => '/leagues',
      providesTags: ['Leagues'],
    }),

    // ─── Auth ────────────────────────────────────────────────────────────────
    login: builder.mutation<ApiResponse<AuthResponse>, LoginRequest>({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      invalidatesTags: ['Auth', 'Quinielas'],
    }),

    register: builder.mutation<ApiResponse<AuthResponse>, RegisterRequest>({
      query: (userData) => ({
        url: '/auth/register',
        method: 'POST',
        body: userData,
      }),
      invalidatesTags: ['Auth', 'Quinielas'],
    }),

    getMe: builder.query<ApiResponse<UserProfile>, void>({
      query: () => '/auth/me',
      providesTags: ['Auth'],
    }),

    getClaimInfo: builder.query<ApiResponse<ClaimInfo>, string>({
      query: (token) => `/auth/claim-info?token=${encodeURIComponent(token)}`,
    }),

    claimAccount: builder.mutation<ApiResponse<AuthResponse>, ClaimAccountRequest>({
      query: (body) => ({
        url: '/auth/claim',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth', 'Quinielas', 'QuinielaDetail', 'Standings'],
    }),

    getUnclaimedMembers: builder.query<ApiResponse<UnclaimedQuinielaMembersData>, number | void>({
      query: (quinielaId) =>
        quinielaId ? `/auth/unclaimed-members?quinielaId=${quinielaId}` : '/auth/unclaimed-members',
      providesTags: ['QuinielaDetail', 'Auth'],
    }),

    linkCurrentUser: builder.mutation<ApiResponse<AuthResponse>, { token: string }>({
      query: (body) => ({
        url: '/auth/link-current-user',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Auth', 'Quinielas', 'QuinielaDetail', 'Standings'],
    }),

    uploadAvatar: builder.mutation<ApiResponse<UserProfile>, FormData>({
      query: (formData) => ({
        url: '/auth/avatar',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Auth', 'QuinielaDetail', 'Standings', 'Awards', 'Picks'],
    }),

    removeAvatar: builder.mutation<ApiResponse<UserProfile>, void>({
      query: () => ({
        url: '/auth/avatar',
        method: 'DELETE',
      }),
      invalidatesTags: ['Auth', 'QuinielaDetail', 'Standings', 'Awards', 'Picks'],
    }),

    // ─── Quinielas ───────────────────────────────────────────────────────────
    getQuinielas: builder.query<ApiResponse<Quiniela[]>, void>({
      query: () => '/quinielas',
      providesTags: ['Quinielas'],
    }),

    getQuinielaById: builder.query<ApiResponse<QuinielaDetail>, number>({
      query: (id) => `/quinielas/${id}`,
      providesTags: (_result, _error, id) => [{ type: 'QuinielaDetail', id }],
    }),

    getClaimLinks: builder.query<ApiResponse<MigratedMemberClaimLink[]>, number>({
      query: (id) => `/quinielas/${id}/claim-links`,
      providesTags: (_result, _error, id) => [{ type: 'QuinielaDetail', id }],
    }),

    createQuiniela: builder.mutation<ApiResponse<Quiniela>, CreateQuinielaRequest>({
      query: (body) => ({
        url: '/quinielas',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Quinielas'],
    }),

    joinQuiniela: builder.mutation<ApiResponse<QuinielaMember>, JoinQuinielaRequest>({
      query: (body) => ({
        url: '/quinielas/join',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Quinielas'],
    }),

    startNextSeason: builder.mutation<
      ApiResponse<Quiniela>,
      { quinielaId: number; request: StartNextSeasonRequest }
    >({
      query: ({ quinielaId, request }) => ({
        url: `/quinielas/${quinielaId}/next-season`,
        method: 'POST',
        body: request,
      }),
      invalidatesTags: ['Quinielas', 'QuinielaDetail', 'Duels'],
    }),

    updateMemberPayment: builder.mutation<
      ApiResponse<QuinielaMember>,
      { quinielaId: number; memberId: number; paidFee: boolean }
    >({
      query: ({ quinielaId, memberId, paidFee }) => ({
        url: `/quinielas/${quinielaId}/members/${memberId}/payment`,
        method: 'PATCH',
        body: { paidFee },
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        { type: 'QuinielaDetail', id: quinielaId },
      ],
    }),

    removeMember: builder.mutation<ApiResponse<unknown>, { quinielaId: number; memberId: number }>({
      query: ({ quinielaId, memberId }) => ({
        url: `/quinielas/${quinielaId}/members/${memberId}`,
        method: 'DELETE',
      }),
      invalidatesTags: (_result, error, { quinielaId }) =>
        error
          ? []
          : [
              'Quinielas',
              { type: 'QuinielaDetail', id: quinielaId },
              'Duels',
              'Challenges',
              'Picks',
              'Standings',
              'Cards',
            ],
    }),

    // ─── Seasons ─────────────────────────────────────────────────────────────
    getSeasons: builder.query<ApiResponse<SeasonSummary[]>, number | null | undefined | void>({
      query: (leagueId) => (leagueId ? `/seasons?leagueId=${leagueId}` : '/seasons'),
      providesTags: ['Seasons'],
    }),

    getWeeksBySeason: builder.query<ApiResponse<WeekSummary[]>, number>({
      query: (seasonId) => `/seasons/${seasonId}/weeks`,
      providesTags: (_result, _error, seasonId) => [{ type: 'Weeks', id: seasonId }],
    }),

    syncFullSeason: builder.mutation<ApiResponse<SyncResult>, number>({
      query: (seasonId) => ({
        url: `/seasons/${seasonId}/sync-full`,
        method: 'POST',
      }),
      invalidatesTags: ['Seasons', 'Weeks', 'Matches', 'Picks', 'Standings', 'EspnHealth', 'ProviderStatus'],
    }),

    // SPEC-033 Temporadas desde la app
    getNextSeasonSuggestion: builder.query<ApiResponse<NextSeasonSuggestion>, number>({
      query: (leagueId) => `/seasons/next?leagueId=${leagueId}`,
      providesTags: ['Seasons'],
    }),

    createSeason: builder.mutation<ApiResponse<SeasonAdminResult>, CreateSeasonRequest>({
      query: (body) => ({ url: '/seasons', method: 'POST', body }),
      invalidatesTags: ['Seasons', 'Weeks', 'Matches'],
    }),

    setCurrentSeason: builder.mutation<ApiResponse<SeasonSummary>, number>({
      query: (seasonId) => ({ url: `/seasons/${seasonId}/current`, method: 'PUT' }),
      invalidatesTags: ['Seasons', 'Weeks', 'Quinielas'],
    }),

    // ─── Weeks / Matches ─────────────────────────────────────────────────────
    getMatchesByWeek: builder.query<ApiResponse<Match[]>, number>({
      query: (weekId) => `/weeks/${weekId}/matches`,
      providesTags: (_result, _error, weekId) => [{ type: 'Matches', id: weekId }],
    }),

    syncWeekFromEspn: builder.mutation<ApiResponse<SyncResult>, number>({
      query: (weekId) => ({
        url: `/weeks/${weekId}/sync-espn`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, weekId) => [
        { type: 'Matches', id: weekId },
        'Picks',
        'Standings',
        'EspnHealth',
        'ProviderStatus',
      ],
    }),

    importManualJson: builder.mutation<ApiResponse<SyncResult>, { weekId: number; rawJson: string }>({
      query: ({ weekId, rawJson }) => ({
        url: `/weeks/${weekId}/import-manual-json`,
        method: 'POST',
        body: { rawJson },
      }),
      invalidatesTags: (_result, _error, { weekId }) => [{ type: 'Matches', id: weekId }, 'Picks', 'Standings'],
    }),

    // ─── SPEC-015 Dónde Ver ──────────────────────────────────────────────────
    syncWeekBroadcasters: builder.mutation<ApiResponse<BroadcastSyncResult>, number>({
      query: (weekId) => ({
        url: `/weeks/${weekId}/sync-broadcasters`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, weekId) => [{ type: 'Matches', id: weekId }, 'Picks'],
    }),

    updateMatchBroadcasters: builder.mutation<
      ApiResponse<MatchBroadcasters>,
      { matchId: number; weekId: number; channels: string[] }
    >({
      query: ({ matchId, channels }) => ({
        url: `/matches/${matchId}/broadcasters`,
        method: 'PUT',
        body: { channels },
      }),
      invalidatesTags: (_result, _error, { weekId }) => [{ type: 'Matches', id: weekId }, 'Picks'],
    }),

    // ─── Admin ───────────────────────────────────────────────────────────────
    getEspnHealth: builder.query<ApiResponse<EspnHealthStatus>, void>({
      query: () => '/admin/espn-health',
      providesTags: ['EspnHealth'],
    }),

    // SPEC-035 Proveedores de datos (solo ADMIN): sin sondeo automático
    getProviderStatuses: builder.query<ApiResponse<ProviderStatus[]>, void>({
      query: () => '/admin/provider-sync/providers',
      providesTags: ['ProviderStatus'],
    }),

    // ─── Picks ───────────────────────────────────────────────────────────────
    getPicks: builder.query<ApiResponse<QuinielaPicksData>, { quinielaId: number; weekId: number }>({
      query: ({ quinielaId, weekId }) => `/quinielas/${quinielaId}/picks?weekId=${weekId}`,
      providesTags: (_result, _error, { quinielaId, weekId }) => [
        { type: 'Picks', id: `${quinielaId}-${weekId}` },
        'Picks',
      ],
    }),

    submitPick: builder.mutation<
      ApiResponse<PickItem>,
      { quinielaId: number; matchId: number; pickAbbr: string; weekId: number }
    >({
      query: ({ quinielaId, matchId, pickAbbr }) => ({
        url: `/quinielas/${quinielaId}/picks`,
        method: 'POST',
        body: { matchId, pickAbbr },
      }),
      async onQueryStarted({ quinielaId, matchId, pickAbbr, weekId }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          api.util.updateQueryData('getPicks', { quinielaId, weekId }, (draft) => {
            if (draft?.data?.picks) {
              const existingIndex = draft.data.picks.findIndex(
                (p) => p.matchId === matchId && p.memberId === draft.data.currentUserMemberId
              );
              if (existingIndex >= 0) {
                draft.data.picks[existingIndex].pickAbbr = pickAbbr;
                draft.data.picks[existingIndex].isAutoFilled = false;
              } else {
                draft.data.picks.push({
                  id: 0,
                  quinielaId,
                  memberId: draft.data.currentUserMemberId,
                  matchId,
                  pickAbbr,
                  isAutoFilled: false,
                  isUpsetHit: false,
                  isHumillacion: false,
                  isSomnifero: false,
                  isEmpateFallido: false,
                  created: new Date().toISOString(),
                });
              }
            }
          })
        );
        try {
          await queryFulfilled;
        } catch {
          patchResult.undo();
        }
      },
      invalidatesTags: (_result, _error, { quinielaId, weekId }) => [
        { type: 'Picks', id: `${quinielaId}-${weekId}` },
      ],
    }),

    lockAndAutofill: builder.mutation<
      ApiResponse<LockAndAutofillResult>,
      { quinielaId: number; weekId: number }
    >({
      query: ({ quinielaId, weekId }) => ({
        url: `/quinielas/${quinielaId}/weeks/${weekId}/lock-and-autofill`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { quinielaId, weekId }) => [
        { type: 'Picks', id: `${quinielaId}-${weekId}` },
        'Weeks',
      ],
    }),

    // ─── Standings & Scoring ──────────────────────────────────────────────────
    getStandings: builder.query<
      ApiResponse<QuinielaStandingsData>,
      { quinielaId: number; weekId: number }
    >({
      query: ({ quinielaId, weekId }) => `/quinielas/${quinielaId}/standings?weekId=${weekId}`,
      providesTags: (_result, _error, { quinielaId, weekId }) => [
        { type: 'Standings', id: `${quinielaId}-${weekId}` },
      ],
    }),

    scoreWeek: builder.mutation<
      ApiResponse<ScoreWeekResult>,
      { quinielaId: number; weekId: number }
    >({
      query: ({ quinielaId, weekId }) => ({
        url: `/quinielas/${quinielaId}/weeks/${weekId}/score`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { quinielaId, weekId }) => [
        // La tabla general de cualquier semana cambia al calificar: invalidar todas las de Standings.
        'Standings',
        { type: 'Awards', id: quinielaId },
        { type: 'Picks', id: `${quinielaId}-${weekId}` },
        'Weeks',
        { type: 'QuinielaDetail', id: quinielaId },
        // El boletín de la quiniela se calcula con los puntajes recién guardados.
        { type: 'Bulletin', id: quinielaId },
        // Calificar otorga trofeos y mueve el progreso.
        { type: 'Achievements', id: 'SHOWCASE' },
      ],
    }),

    // SPEC-014 PickSports Wrapped
    getSeasonWrapped: builder.query<
      ApiResponse<SeasonWrappedDto>,
      { quinielaId: number; seasonId: number }
    >({
      query: ({ quinielaId, seasonId }) =>
        `/quinielas/${quinielaId}/seasons/${seasonId}/wrapped`,
      providesTags: (_result, _error, { quinielaId, seasonId }) => [
        { type: 'Wrapped', id: `${quinielaId}-${seasonId}` },
      ],
    }),

    getWrappedAvailability: builder.query<ApiResponse<WrappedAvailabilityDto>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/wrapped/availability`,
      providesTags: (_result, _error, quinielaId) => [{ type: 'Wrapped', id: `availability-${quinielaId}` }],
    }),

    generateAllWrapped: builder.mutation<
      ApiResponse<unknown>,
      { quinielaId: number; seasonId: number }
    >({
      query: ({ quinielaId, seasonId }) => ({
        url: `/quinielas/${quinielaId}/seasons/${seasonId}/wrapped/generate-all`,
        method: 'POST',
      }),
      invalidatesTags: ['Wrapped'],
    }),

    setSeasonFinished: builder.mutation<
      ApiResponse<unknown>,
      { seasonId: number; isFinished: boolean; silent?: boolean }
    >({
      query: ({ seasonId, isFinished, silent = false }) => ({
        url: `/seasons/${seasonId}/finish`,
        method: 'PUT',
        body: { isFinished, silent },
      }),
      invalidatesTags: ['Wrapped', 'Seasons', 'Champions'],
    }),

    getAwards: builder.query<
      ApiResponse<WeeklyAward[]>,
      { quinielaId: number; weekId?: number }
    >({
      query: ({ quinielaId, weekId }) =>
        weekId ? `/quinielas/${quinielaId}/awards?weekId=${weekId}` : `/quinielas/${quinielaId}/awards`,
      providesTags: (_result, _error, { quinielaId }) => [{ type: 'Awards', id: quinielaId }],
    }),

    // ─── SPEC-012 Boletín Semanal (El Periódico) ─────────────────────────────
    getBulletin: builder.query<
      ApiResponse<WeeklyBulletinData>,
      { quinielaId: number; weekId?: number }
    >({
      query: ({ quinielaId, weekId }) =>
        weekId
          ? `/quinielas/${quinielaId}/bulletin?weekId=${weekId}`
          : `/quinielas/${quinielaId}/bulletin`,
      providesTags: (_result, _error, { quinielaId, weekId }) => [
        { type: 'Bulletin', id: `${quinielaId}-${weekId ?? 'latest'}` },
        { type: 'Bulletin', id: quinielaId },
      ],
    }),

    updateBulletinAnnouncement: builder.mutation<
      ApiResponse<WeeklyBulletinData>,
      { quinielaId: number; weekId: number; announcement: string | null }
    >({
      query: ({ quinielaId, weekId, announcement }) => ({
        url: `/quinielas/${quinielaId}/bulletin/${weekId}/announcement`,
        method: 'PUT',
        body: { announcement },
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        { type: 'Bulletin', id: quinielaId },
      ],
    }),

    regenerateBulletinChronicle: builder.mutation<
      ApiResponse<WeeklyBulletinData>,
      { quinielaId: number; weekId: number }
    >({
      query: ({ quinielaId, weekId }) => ({
        url: `/quinielas/${quinielaId}/bulletin/${weekId}/regenerate-chronicle`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        { type: 'Bulletin', id: quinielaId },
      ],
    }),

    updateBulletinChronicle: builder.mutation<
      ApiResponse<WeeklyBulletinData>,
      { quinielaId: number; weekId: number; headline?: string | null; chronicle?: string | null }
    >({
      query: ({ quinielaId, weekId, headline, chronicle }) => ({
        url: `/quinielas/${quinielaId}/bulletin/${weekId}/chronicle`,
        method: 'PUT',
        body: { headline, chronicle },
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        { type: 'Bulletin', id: quinielaId },
      ],
    }),

    // ─── WhatsApp Reports ─────────────────────────────────────────────────────
    getWhatsAppReminder: builder.query<
      ApiResponse<WhatsAppReport>,
      { quinielaId: number; weekId: number }
    >({
      query: ({ quinielaId, weekId }) =>
        `/quinielas/${quinielaId}/reports/whatsapp/reminder?weekId=${weekId}`,
    }),

    getWhatsAppSummary: builder.query<
      ApiResponse<WhatsAppReport>,
      { quinielaId: number; weekId: number }
    >({
      query: ({ quinielaId, weekId }) =>
        `/quinielas/${quinielaId}/reports/whatsapp/summary?weekId=${weekId}`,
    }),

    getWhatsAppPrizePool: builder.query<ApiResponse<WhatsAppReport>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/reports/whatsapp/prizepool`,
    }),

    getWhatsAppPlayerReport: builder.query<
      ApiResponse<WhatsAppReport>,
      { quinielaId: number; weekId: number; memberId: number }
    >({
      query: ({ quinielaId, weekId, memberId }) =>
        `/quinielas/${quinielaId}/reports/whatsapp/player?weekId=${weekId}&memberId=${memberId}`,
    }),

    // ─── Web Push Notifications ──────────────────────────────────────────────
    getVapidPublicKey: builder.query<ApiResponse<VapidPublicKeyResponse>, void>({
      query: () => '/notifications/public-key',
    }),

    subscribePush: builder.mutation<ApiResponse<boolean>, PushSubscriptionRequest>({
      query: (body) => ({
        url: '/notifications/subscribe',
        method: 'POST',
        body,
      }),
    }),

    unsubscribePush: builder.mutation<ApiResponse<boolean>, UnsubscribePushRequest>({
      query: (body) => ({
        url: '/notifications/unsubscribe',
        method: 'POST',
        body,
      }),
    }),

    sendTestNotification: builder.mutation<ApiResponse<boolean>, { quinielaId?: number } | void>({
      query: (arg) => ({
        url: arg && arg.quinielaId ? `/notifications/test?quinielaId=${arg.quinielaId}` : '/notifications/test',
        method: 'POST',
      }),
    }),

    triggerReminders: builder.mutation<{ isSuccess: boolean; message: string; sentCount: number }, void>({
      query: () => ({
        url: '/notifications/trigger-reminders',
        method: 'POST',
      }),
    }),

    // ─── SPEC-030 Notificaciones anti-fatiga: preferencias y bandeja ────────
    getNotificationPreferences: builder.query<ApiResponse<NotificationPreferencesDto>, void>({
      query: () => '/notification-preferences',
      providesTags: ['NotificationPreferences'],
    }),

    updateNotificationPreferences: builder.mutation<
      ApiResponse<NotificationPreferencesDto>,
      UpdateNotificationPreferencesRequest
    >({
      query: (body) => ({
        url: '/notification-preferences',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['NotificationPreferences'],
    }),

    setQuinielaNotificationLevel: builder.mutation<
      ApiResponse<NotificationPreferencesDto>,
      { quinielaId: number; level: QuinielaNotificationLevel }
    >({
      query: ({ quinielaId, level }) => ({
        url: `/notification-preferences/quinielas/${quinielaId}`,
        method: 'PUT',
        body: { level },
      }),
      invalidatesTags: ['NotificationPreferences'],
    }),

    getNotificationInbox: builder.query<
      ApiResponse<NotificationInboxDto>,
      { take?: number; beforeUtc?: string | null } | void
    >({
      query: (arg) => {
        const take = arg?.take;
        const beforeUtc = arg?.beforeUtc;
        const params = new URLSearchParams();
        if (take != null) params.set('take', String(take));
        if (beforeUtc) params.set('beforeUtc', beforeUtc);
        const qs = params.toString();
        return `/notification-inbox${qs ? `?${qs}` : ''}`;
      },
      providesTags: ['NotificationInbox'],
    }),

    markAllNotificationsRead: builder.mutation<ApiResponse<boolean>, void>({
      query: () => ({
        url: '/notification-inbox/read-all',
        method: 'POST',
      }),
      invalidatesTags: ['NotificationInbox'],
    }),

    markNotificationRead: builder.mutation<ApiResponse<boolean>, number>({
      query: (id) => ({
        url: `/notification-inbox/${id}/read`,
        method: 'POST',
      }),
      invalidatesTags: ['NotificationInbox'],
    }),

    // ─── SPEC-007 Admin Migration ───────────────────────────────────────────
    previewMigration: builder.mutation<ApiResponse<MigrationPreviewData>, FormData>({
      query: (formData) => ({
        url: '/admin/migration/preview',
        method: 'POST',
        body: formData,
      }),
    }),

    executeMigration: builder.mutation<ApiResponse<MigrationResultData>, FormData>({
      query: (formData) => ({
        url: '/admin/migration/execute',
        method: 'POST',
        body: formData,
      }),
      invalidatesTags: ['Quinielas', 'QuinielaDetail', 'Seasons', 'Weeks', 'Matches', 'Picks', 'Standings', 'Awards'],
    }),

    // ─── SPEC-011: Eventos Personalizados (CustomEvents) ────────────────────
    getEventRounds: builder.query<ApiResponse<EventRoundSummaryDto[]>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/events/rounds`,
      providesTags: ['CustomEvents'],
    }),

    getEventRoundDetail: builder.query<ApiResponse<EventRoundDetailDto>, { quinielaId: number; roundId: number }>({
      query: ({ quinielaId, roundId }) => `/quinielas/${quinielaId}/events/rounds/${roundId}`,
      providesTags: ['CustomEvents'],
    }),

    createEventRound: builder.mutation<ApiResponse<EventRoundSummaryDto>, { quinielaId: number; body: CreateEventRoundRequest }>({
      query: ({ quinielaId, body }) => ({
        url: `/quinielas/${quinielaId}/events/rounds`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CustomEvents'],
    }),

    updateEventRound: builder.mutation<ApiResponse<EventRoundSummaryDto>, { quinielaId: number; roundId: number; body: UpdateEventRoundRequest }>({
      query: ({ quinielaId, roundId, body }) => ({
        url: `/quinielas/${quinielaId}/events/rounds/${roundId}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['CustomEvents'],
    }),

    addEventQuestion: builder.mutation<ApiResponse<EventQuestionDto>, { quinielaId: number; roundId: number; body: CreateEventQuestionRequest }>({
      query: ({ quinielaId, roundId, body }) => ({
        url: `/quinielas/${quinielaId}/events/rounds/${roundId}/questions`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CustomEvents'],
    }),

    submitEventPicks: builder.mutation<ApiResponse<EventRoundDetailDto>, { quinielaId: number; roundId: number; body: SubmitEventPicksRequest }>({
      query: ({ quinielaId, roundId, body }) => ({
        url: `/quinielas/${quinielaId}/events/rounds/${roundId}/picks`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CustomEvents'],
    }),

    resolveEventRound: builder.mutation<ApiResponse<EventRoundDetailDto>, { quinielaId: number; roundId: number; body: ResolveEventRoundRequest }>({
      query: ({ quinielaId, roundId, body }) => ({
        url: `/quinielas/${quinielaId}/events/rounds/${roundId}/resolve`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['CustomEvents', 'Quinielas', 'Standings'],
    }),

    getEventStandings: builder.query<ApiResponse<EventStandingsResponseDto>, { quinielaId: number; roundId?: number | null }>({
      query: ({ quinielaId, roundId }) => `/quinielas/${quinielaId}/events/standings${roundId ? `?roundId=${roundId}` : ''}`,
      providesTags: ['CustomEvents', 'Standings'],
    }),

    // SPEC-017 Liguilla Bracket Challenge ("El Pilón")
    getLiguillaOverview: builder.query<ApiResponse<LiguillaOverview>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/liguilla/overview`,
      providesTags: (_result, _error, quinielaId) => [{ type: 'Liguilla', id: `OVERVIEW_${quinielaId}` }],
    }),
    getMyLiguillaBracket: builder.query<ApiResponse<LiguillaBracketDetail | null>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/liguilla/my-bracket`,
      providesTags: (_result, _error, quinielaId) => [{ type: 'Liguilla', id: `BRACKET_${quinielaId}` }],
    }),
    submitLiguillaBracket: builder.mutation<ApiResponse<LiguillaBracketDetail>, { quinielaId: number; data: SubmitLiguillaBracketRequest }>({
      query: ({ quinielaId, data }) => ({
        url: `/quinielas/${quinielaId}/liguilla/submit`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        { type: 'Liguilla', id: `OVERVIEW_${quinielaId}` },
        { type: 'Liguilla', id: `BRACKET_${quinielaId}` },
        { type: 'Liguilla', id: `STANDINGS_${quinielaId}` },
      ],
    }),
    submitLiguillaPicks: builder.mutation<ApiResponse<LiguillaBracketDetail>, { quinielaId: number; data: SubmitLiguillaPicksRequest }>({
      query: ({ quinielaId, data }) => ({
        url: `/quinielas/${quinielaId}/liguilla/picks`,
        method: 'POST',
        body: data,
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        { type: 'Liguilla', id: `OVERVIEW_${quinielaId}` },
        { type: 'Liguilla', id: `BRACKET_${quinielaId}` },
        { type: 'Liguilla', id: `STANDINGS_${quinielaId}` },
      ],
    }),
    getLiguillaStandings: builder.query<ApiResponse<LiguillaStandings>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/liguilla/standings`,
      providesTags: (_result, _error, quinielaId) => [{ type: 'Liguilla', id: `STANDINGS_${quinielaId}` }],
    }),
    seedSimulationLiguilla: builder.mutation<ApiResponse<boolean>, number>({
      query: (quinielaId) => ({
        url: `/quinielas/${quinielaId}/liguilla/admin/seed-simulation`,
        method: 'POST',
      }),
      invalidatesTags: (_result, _error, quinielaId) => [
        { type: 'Liguilla', id: `OVERVIEW_${quinielaId}` },
        { type: 'Liguilla', id: `BRACKET_${quinielaId}` },
        { type: 'Liguilla', id: `STANDINGS_${quinielaId}` },
      ],
    }),
    // ─── SPEC-022 Retos y Apuestas Sociales ───────────────────────────────────
    getWeekChallenges: builder.query<ApiResponse<Challenge[]>, { quinielaId: number; weekId: number }>({
      query: ({ quinielaId, weekId }) => `/quinielas/${quinielaId}/weeks/${weekId}/challenges`,
      providesTags: ['Challenges'],
    }),
    getPendingChallenges: builder.query<ApiResponse<Challenge[]>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/challenges/pending`,
      providesTags: ['Challenges'],
    }),
    createChallenge: builder.mutation<ApiResponse<Challenge>, CreateChallengeRequest>({
      query: ({ quinielaId, weekId, ...body }) => ({
        url: `/quinielas/${quinielaId}/weeks/${weekId}/challenges`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Challenges'],
    }),
    respondChallenge: builder.mutation<ApiResponse<Challenge>, RespondChallengeRequest>({
      query: ({ quinielaId, challengeId, ...body }) => ({
        url: `/quinielas/${quinielaId}/challenges/${challengeId}/respond`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Challenges'],
    }),
    settleChallengeDebt: builder.mutation<ApiResponse<Challenge>, SettleChallengeDebtRequest>({
      query: ({ quinielaId, challengeId, memberId }) => ({
        url: `/quinielas/${quinielaId}/challenges/${challengeId}/participants/${memberId}/settle`,
        method: 'POST',
      }),
      invalidatesTags: ['Challenges', 'Bulletin'],
    }),
    cancelChallenge: builder.mutation<ApiResponse<boolean>, { quinielaId: number; challengeId: number }>({
      query: ({ quinielaId, challengeId }) => ({
        url: `/quinielas/${quinielaId}/challenges/${challengeId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Challenges'],
    }),
    // ─── SPEC-013 Gamificación: trofeos y rachas ──────────────────────────────
    getUnseenAchievements: builder.query<ApiResponse<AchievementDto[]>, void>({
      query: () => '/achievements/unseen',
      providesTags: [{ type: 'Achievements', id: 'UNSEEN' }],
    }),
    acknowledgeAchievement: builder.mutation<ApiResponse<AchievementDto>, number>({
      query: (id) => ({
        url: `/achievements/${id}/acknowledge`,
        method: 'POST',
      }),
      // No invalida UNSEEN: el host de toasts lleva su propia cola local y evita recargas en cadena.
      invalidatesTags: [{ type: 'Achievements', id: 'SHOWCASE' }],
    }),
    getMyAchievements: builder.query<ApiResponse<AchievementShowcaseDto>, number | void>({
      query: (seasonId) => (seasonId ? `/achievements/me?seasonId=${seasonId}` : '/achievements/me'),
      providesTags: [{ type: 'Achievements', id: 'SHOWCASE' }],
    }),
    equipTitle: builder.mutation<ApiResponse<AchievementShowcaseDto>, { code: string | null }>({
      query: (body) => ({
        url: '/achievements/me/title',
        method: 'PUT',
        body,
      }),
      invalidatesTags: [{ type: 'Achievements', id: 'SHOWCASE' }],
    }),
    setQuinielaGamification: builder.mutation<
      ApiResponse<Quiniela>,
      { quinielaId: number; enabled: boolean }
    >({
      query: ({ quinielaId, enabled }) => ({
        url: `/quinielas/${quinielaId}/gamification`,
        method: 'PUT',
        body: { enabled },
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        'Quinielas',
        { type: 'QuinielaDetail', id: quinielaId },
        'Standings',
        // Activar la gamificación define la temporada y el progreso de la vitrina.
        { type: 'Achievements', id: 'SHOWCASE' },
      ],
    }),
    // ─── SPEC-013 Etapa 2: Duelos y Salón de la Fama ──────────────────────────
    getDuelSchedule: builder.query<ApiResponse<DuelScheduleDto>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/duels/schedule`,
      providesTags: (_r, _e, quinielaId) => [{ type: 'Duels', id: `SCHEDULE-${quinielaId}` }],
    }),
    generateDuelSchedule: builder.mutation<ApiResponse<DuelScheduleDto>, number>({
      query: (quinielaId) => ({
        url: `/quinielas/${quinielaId}/duels/schedule`,
        method: 'POST',
      }),
      invalidatesTags: ['Duels'],
    }),
    getDuels: builder.query<ApiResponse<DuelFixtureDto[]>, { quinielaId: number; weekNumber?: number }>({
      query: ({ quinielaId, weekNumber }) =>
        weekNumber ? `/quinielas/${quinielaId}/duels?weekNumber=${weekNumber}` : `/quinielas/${quinielaId}/duels`,
      providesTags: (_r, _e, { quinielaId }) => [{ type: 'Duels', id: `FIXTURES-${quinielaId}` }],
    }),
    getDuelStandings: builder.query<ApiResponse<DuelStandingDto[]>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/duels/standings`,
      providesTags: (_r, _e, quinielaId) => [{ type: 'Duels', id: `STANDINGS-${quinielaId}` }],
    }),
    getDuelMatchup: builder.query<ApiResponse<DuelMatchupDto>, { quinielaId: number; fixtureId: number }>({
      query: ({ quinielaId, fixtureId }) => `/quinielas/${quinielaId}/duels/${fixtureId}/matchup`,
      providesTags: (_r, _e, { fixtureId }) => [{ type: 'Duels', id: `MATCHUP-${fixtureId}` }],
    }),
    updateDuelCup: builder.mutation<ApiResponse<HallOfFameEntryDto>, UpdateDuelCupRequest>({
      query: ({ quinielaId, cupName, punishmentText }) => ({
        url: `/quinielas/${quinielaId}/duels/cup`,
        method: 'PUT',
        body: { cupName, punishmentText },
      }),
      invalidatesTags: ['Duels', 'Champions'],
    }),
    getHallOfFame: builder.query<ApiResponse<HallOfFameEntryDto[]>, void>({
      query: () => '/duels/hall-of-fame',
      providesTags: [{ type: 'Duels', id: 'HOF' }],
    }),
    // ─── SPEC-024 Salón de Campeones ─────────────────────────────────────────
    getChampionsHall: builder.query<ApiResponse<ChampionsHallDto>, void>({
      query: () => '/champions',
      providesTags: ['Champions'],
    }),
    updateQuinielaCup: builder.mutation<
      ApiResponse<ChampionCardDto>,
      UpdateQuinielaCupDto & { quinielaId: number }
    >({
      query: ({ quinielaId, seasonId, cupName, punishmentText }) => ({
        url: `/quinielas/${quinielaId}/champion-cup`,
        method: 'PUT',
        body: { seasonId, cupName, punishmentText },
      }),
      invalidatesTags: ['Champions'],
    }),

    // ─── SPEC-032 Cartas coleccionables ──────────────────────────────────────
    getCardAlbum: builder.query<ApiResponse<CardAlbumDto>, number>({
      query: (quinielaId) => `/quinielas/${quinielaId}/cards`,
      providesTags: (_result, _error, quinielaId) => [{ type: 'Cards', id: quinielaId }],
    }),
    // No invalida 'Cards': el álbum se refresca al cerrar la apertura, para no revelar la sorpresa.
    openCardPack: builder.mutation<
      ApiResponse<OpenedPackDto>,
      { quinielaId: number; packId: number }
    >({
      query: ({ quinielaId, packId }) => ({
        url: `/quinielas/${quinielaId}/cards/packs/${packId}/open`,
        method: 'POST',
      }),
    }),
    setCardsEnabled: builder.mutation<ApiResponse<boolean>, { quinielaId: number; enabled: boolean }>({
      query: ({ quinielaId, enabled }) => ({
        url: `/quinielas/${quinielaId}/cards/settings`,
        method: 'PUT',
        body: { enabled },
      }),
      invalidatesTags: (_result, _error, { quinielaId }) => [
        'Quinielas',
        { type: 'QuinielaDetail', id: quinielaId },
        { type: 'Cards', id: quinielaId },
      ],
    }),

    // ─── SPEC-032 entrega 2: usar cartas ──────────────────────────────────────
    getCardPlay: builder.query<ApiResponse<CardPlayStateDto>, { quinielaId: number; weekId?: number }>({
      query: ({ quinielaId, weekId }) => ({
        url: `/quinielas/${quinielaId}/cards/play`,
        params: weekId ? { weekId } : undefined,
      }),
      providesTags: (_result, _error, { quinielaId }) => [{ type: 'Cards', id: `PLAY-${quinielaId}` }],
    }),
    playCard: builder.mutation<ApiResponse<CardUseDto>, { quinielaId: number; body: UseCardRequest }>({
      query: ({ quinielaId, body }) => ({
        url: `/quinielas/${quinielaId}/cards/uses`,
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Cards', 'Standings'],
    }),
    chooseReservedPick: builder.mutation<
      ApiResponse<CardUseDto>,
      { quinielaId: number; useId: number; pickAbbr: string }
    >({
      query: ({ quinielaId, useId, pickAbbr }) => ({
        url: `/quinielas/${quinielaId}/cards/uses/${useId}/pick`,
        method: 'PUT',
        body: { pickAbbr },
      }),
      invalidatesTags: ['Cards', 'Standings'],
    }),
  }),
});

export const {
  useLoginMutation,
  useRegisterMutation,
  useGetMeQuery,
  useGetClaimInfoQuery,
  useClaimAccountMutation,
  useGetUnclaimedMembersQuery,
  useLazyGetUnclaimedMembersQuery,
  useLinkCurrentUserMutation,
  useUploadAvatarMutation,
  useRemoveAvatarMutation,
  useGetLeaguesQuery,
  useGetQuinielasQuery,
  useGetQuinielaByIdQuery,
  useGetClaimLinksQuery,
  useLazyGetClaimLinksQuery,
  useCreateQuinielaMutation,
  useJoinQuinielaMutation,
  useStartNextSeasonMutation,
  useUpdateMemberPaymentMutation,
  useRemoveMemberMutation,
  // ESPN
  useGetSeasonsQuery,
  useGetWeeksBySeasonQuery,
  useSyncFullSeasonMutation,
  useGetNextSeasonSuggestionQuery,
  useCreateSeasonMutation,
  useSetCurrentSeasonMutation,
  useGetMatchesByWeekQuery,
  useSyncWeekFromEspnMutation,
  useImportManualJsonMutation,
  useGetEspnHealthQuery,
  // SPEC-035 Proveedores de datos
  useGetProviderStatusesQuery,
  // SPEC-015 Dónde Ver
  useSyncWeekBroadcastersMutation,
  useUpdateMatchBroadcastersMutation,
  // Picks
  useGetPicksQuery,
  useSubmitPickMutation,
  useLockAndAutofillMutation,
  // Standings & Scoring
  useGetStandingsQuery,
  useScoreWeekMutation,
  useGetAwardsQuery,
  // SPEC-012 & SPEC-021 Boletín Semanal
  useGetBulletinQuery,
  // SPEC-014 Wrapped
  useGetSeasonWrappedQuery,
  useGetWrappedAvailabilityQuery,
  useGenerateAllWrappedMutation,
  useSetSeasonFinishedMutation,
  useUpdateBulletinAnnouncementMutation,
  useRegenerateBulletinChronicleMutation,
  useUpdateBulletinChronicleMutation,
  // WhatsApp
  useGetWhatsAppReminderQuery,
  useGetWhatsAppSummaryQuery,
  useGetWhatsAppPrizePoolQuery,
  useGetWhatsAppPlayerReportQuery,
  useLazyGetWhatsAppReminderQuery,
  useLazyGetWhatsAppSummaryQuery,
  useLazyGetWhatsAppPrizePoolQuery,
  useLazyGetWhatsAppPlayerReportQuery,
  // Web Push Notifications
  useGetVapidPublicKeyQuery,
  useLazyGetVapidPublicKeyQuery,
  useSubscribePushMutation,
  useUnsubscribePushMutation,
  useSendTestNotificationMutation,
  useTriggerRemindersMutation,
  // SPEC-030 Notificaciones anti-fatiga
  useGetNotificationPreferencesQuery,
  useUpdateNotificationPreferencesMutation,
  useSetQuinielaNotificationLevelMutation,
  useGetNotificationInboxQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  // SPEC-007 Migration
  usePreviewMigrationMutation,
  useExecuteMigrationMutation,
  // SPEC-011 CustomEvents
  useGetEventRoundsQuery,
  useGetEventRoundDetailQuery,
  useCreateEventRoundMutation,
  useUpdateEventRoundMutation,
  useAddEventQuestionMutation,
  useSubmitEventPicksMutation,
  useResolveEventRoundMutation,
  useGetEventStandingsQuery,
  useLazyGetEventStandingsQuery,
  // SPEC-017 Liguilla Bracket Challenge
  useGetLiguillaOverviewQuery,
  useGetMyLiguillaBracketQuery,
  useSubmitLiguillaBracketMutation,
  useSubmitLiguillaPicksMutation,
  useGetLiguillaStandingsQuery,
  useSeedSimulationLiguillaMutation,
  // SPEC-022 Retos y Apuestas Sociales
  useGetWeekChallengesQuery,
  useGetPendingChallengesQuery,
  useCreateChallengeMutation,
  useRespondChallengeMutation,
  useSettleChallengeDebtMutation,
  useCancelChallengeMutation,
  // SPEC-013 Gamificación
  useGetUnseenAchievementsQuery,
  useLazyGetUnseenAchievementsQuery,
  useAcknowledgeAchievementMutation,
  useGetMyAchievementsQuery,
  useEquipTitleMutation,
  useSetQuinielaGamificationMutation,
  // SPEC-013 Etapa 2 Duelos
  useGetDuelScheduleQuery,
  useGenerateDuelScheduleMutation,
  useGetDuelsQuery,
  useGetDuelStandingsQuery,
  useGetDuelMatchupQuery,
  useUpdateDuelCupMutation,
  useGetHallOfFameQuery,
  // SPEC-024 Salón de Campeones
  useGetChampionsHallQuery,
  useUpdateQuinielaCupMutation,
  // SPEC-032 Cartas coleccionables
  useGetCardAlbumQuery,
  useOpenCardPackMutation,
  useSetCardsEnabledMutation,
  useGetCardPlayQuery,
  usePlayCardMutation,
  useChooseReservedPickMutation,
} = api;


