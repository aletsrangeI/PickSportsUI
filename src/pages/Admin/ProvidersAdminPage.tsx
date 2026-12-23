import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from 'lucide-react';
import type { RootState } from '../../store';
import { useGetProviderStatusesQuery } from '../../services/api';
import type { ProviderStatus } from '../../types';
import './ProvidersAdminPage.css';

const LOAD_FALLBACK = 'No se pudo cargar el estado de los proveedores.';

const PROVIDER_INFO: Record<string, { name: string; coverage: string }> = {
  ESPN: { name: 'ESPN', coverage: 'Fútbol, NFL, NBA y NHL' },
  PANDASCORE: { name: 'PandaScore', coverage: 'League of Legends' },
};

const STATUS_BADGE: Record<string, { text: string; className: string }> = {
  OK: { text: 'Funcionando', className: 'badge--primary' },
  ERROR: { text: 'Con fallos', className: 'badge--danger' },
  IDLE: { text: 'Sin consultas recientes', className: 'badge--secondary' },
  DISABLED: { text: 'Desactivado', className: 'badge--secondary' },
};

/** Lee el mensaje de la API (forma { data?: { message?: string } }) o usa el texto de respaldo. */
const readApiMessage = (err: unknown, fallback: string): string => {
  const apiMessage = (err as { data?: { message?: string } } | null | undefined)?.data?.message;
  return apiMessage || fallback;
};

const formatLastRun = (iso: string | null | undefined): string => {
  if (!iso) return 'Todavía ninguna';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Todavía ninguna';
  return date.toLocaleString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

// ─── Página (guardia de rol) ────────────────────────────────────────────────

export const ProvidersAdminPage: React.FC = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  if (user?.role?.toUpperCase() !== 'ADMIN') {
    return <Navigate to="/settings" replace />;
  }
  return <ProvidersAdminContent />;
};

const ProvidersAdminContent: React.FC = () => {
  // Sin sondeo automático: los datos se actualizan con el botón «Actualizar».
  const { data, isLoading, isFetching, isError, error, refetch } = useGetProviderStatusesQuery();
  const providers = data?.data ?? [];

  return (
    <div className="providers-admin">
      <Link to="/settings" className="providers-admin__back">
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Ajustes</span>
      </Link>

      <header className="providers-admin__header">
        <h1 className="providers-admin__title">Proveedores de datos</h1>
        <p className="providers-admin__subtitle">
          Revisa si ESPN y PandaScore responden y cuántas consultas se han hecho.
        </p>
      </header>

      <div className="providers-admin__toolbar">
        <button
          type="button"
          className="btn btn--secondary btn--sm providers-admin__refresh"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          {isFetching ? (
            <>
              <Loader2 size={16} className="providers-admin__spinner" aria-hidden="true" />
              <span>Actualizando...</span>
            </>
          ) : (
            <>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Actualizar</span>
            </>
          )}
        </button>
      </div>

      {isLoading && (
        <p className="providers-admin__state">
          <Loader2 size={16} className="providers-admin__spinner" aria-hidden="true" />
          <span>Cargando proveedores...</span>
        </p>
      )}

      {isError && (
        <div className="alert alert--error providers-admin__alert" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          <span>{readApiMessage(error, LOAD_FALLBACK)}</span>
          <button
            type="button"
            className="btn btn--secondary btn--sm providers-admin__retry"
            onClick={() => refetch()}
          >
            Reintentar
          </button>
        </div>
      )}

      {!isLoading && !isError && providers.length === 0 && (
        <p className="providers-admin__state">Todavía no hay proveedores para mostrar.</p>
      )}

      {providers.length > 0 && (
        <ul className="providers-admin__list">
          {providers.map((provider) => (
            <li key={provider.provider}>
              <ProviderCard provider={provider} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// ─── Subcomponentes ─────────────────────────────────────────────────────────

const ProviderCard: React.FC<{ provider: ProviderStatus }> = ({ provider }) => {
  const info = PROVIDER_INFO[provider.provider] ?? { name: provider.provider, coverage: '' };
  const badge = STATUS_BADGE[provider.status] ?? STATUS_BADGE.IDLE;
  // Con el proveedor desactivado, un error anterior ya no aplica.
  const showError = !!provider.lastError && provider.status !== 'DISABLED';

  return (
    <article className="providers-admin__card">
      <div className="providers-admin__card-head">
        <h2 className="providers-admin__card-title">{info.name}</h2>
        <span className={`badge ${badge.className}`}>{badge.text}</span>
      </div>

      {info.coverage && <p className="providers-admin__coverage">{info.coverage}</p>}

      <dl className="providers-admin__facts">
        <div>
          <dt>Última consulta</dt>
          <dd>{formatLastRun(provider.lastRunUtc)}</dd>
        </div>
        {provider.calls24h != null && (
          <div>
            <dt>Consultas (24 h)</dt>
            <dd>{provider.calls24h.toLocaleString('es-MX')}</dd>
          </div>
        )}
        {provider.failures24h != null && (
          <div>
            <dt>Fallos (24 h)</dt>
            <dd>{provider.failures24h.toLocaleString('es-MX')}</dd>
          </div>
        )}
        {provider.quotaRemaining != null && (
          <div>
            <dt>Cuota restante</dt>
            <dd>{provider.quotaRemaining.toLocaleString('es-MX')}</dd>
          </div>
        )}
      </dl>

      {showError && (
        <p className="providers-admin__error">
          <span className="providers-admin__error-label">Último error:</span>{' '}
          <span>{provider.lastError}</span>
        </p>
      )}
    </article>
  );
};

export default ProvidersAdminPage;
