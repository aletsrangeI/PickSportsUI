import React, { useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';
import { Toolbar, ToolbarTitle } from 'glisse';
import {
  useCurrentPageTelemetry,
  type PageTelemetryConfig,
  type PageTelemetryStatus,
} from './PageTelemetryContext';
import { NotificationBell } from '../notifications/NotificationBell';
import './TopTelemetryBar.css';

const MOBILE_QUERY = '(max-width: 767px)';

const subscribeMobile = (onChange: () => void): (() => void) => {
  const mq = window.matchMedia(MOBILE_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
};
const getMobileSnapshot = (): boolean => window.matchMedia(MOBILE_QUERY).matches;
const getServerSnapshot = (): boolean => false;

/** Títulos por defecto cuando la página aún no publicó su telemetría. */
const FALLBACKS: ReadonlyArray<{ path: string; end?: boolean; config: PageTelemetryConfig }> = [
  { path: '/', end: true, config: { title: 'PICKS' } },
  { path: '/standings', config: { title: 'POSICIONES' } },
  { path: '/bulletin', config: { title: 'BOLETÍN' } },
  { path: '/fixtures', config: { title: 'PARTIDOS' } },
  { path: '/awards', config: { title: 'PREMIOS', mode: 'arena' } },
  { path: '/liguilla', config: { title: 'LIGUILLA', mode: 'arena' } },
  { path: '/share', config: { title: 'COMPARTIR' } },
  { path: '/settings', config: { title: 'PERFIL' } },
  { path: '/admin/temporadas', config: { title: 'TEMPORADAS' } },
  { path: '/admin/proveedores', config: { title: 'PROVEEDORES' } },
  { path: '/admin/migracion', config: { title: 'MIGRACIÓN' } },
];

const resolveFallback = (pathname: string): PageTelemetryConfig | null => {
  const match = FALLBACKS.find((f) =>
    f.end ? pathname === f.path : pathname === f.path || pathname.startsWith(`${f.path}/`)
  );
  return match?.config ?? null;
};

const TAG_CLASS: Record<PageTelemetryStatus['tone'], string> = {
  live: 'telemetry-tag telemetry-tag--live',
  open: 'telemetry-tag telemetry-tag--open',
  locked: 'telemetry-tag',
  arena: 'telemetry-tag telemetry-tag--arena',
  neutral: 'telemetry-tag',
};

const DOT_CLASS: Record<PageTelemetryStatus['tone'], string> = {
  live: 'status-dot status-dot--live',
  open: 'status-dot status-dot--turf',
  locked: 'status-dot',
  arena: 'status-dot',
  neutral: 'status-dot',
};

const StatusTag: React.FC<{ status: PageTelemetryStatus }> = ({ status }) => (
  <span className={TAG_CLASS[status.tone]} title={status.label}>
    <span className={DOT_CLASS[status.tone]} aria-hidden="true" />
    <span className="telemetry-tag__text">{status.label}</span>
  </span>
);

export const TopTelemetryBar: React.FC = () => {
  const { pathname } = useLocation();
  const telemetry = useCurrentPageTelemetry();
  const isMobile = useSyncExternalStore(subscribeMobile, getMobileSnapshot, getServerSnapshot);

  const isFallback = telemetry === null;
  const config = telemetry ?? resolveFallback(pathname);
  if (!config) return null;

  const modeClass = config.mode === 'arena' ? ' top-telemetry-bar--arena' : '';

  if (isMobile) {
    const isMinimal =
      isFallback && !config.subtitle && !config.statusBadge && !config.controls && !config.primaryAction;
    const hasActions = Boolean(config.controls || config.primaryAction);

    return (
      <div
        className={`top-telemetry-bar top-telemetry-bar--mobile${isMinimal ? ' top-telemetry-bar--minimal' : ''}${modeClass}`}
      >
        <div className="top-telemetry-bar__heading">
          <div className="top-telemetry-bar__titles">
            <span className="top-telemetry-bar__title">{config.title}</span>
            {config.subtitle && <span className="top-telemetry-bar__subtitle">{config.subtitle}</span>}
          </div>
          {config.statusBadge && <StatusTag status={config.statusBadge} />}
        </div>
        {hasActions && (
          <div className="top-telemetry-bar__actions">
            {config.controls && <div className="top-telemetry-bar__slot">{config.controls}</div>}
            {config.primaryAction && <div className="top-telemetry-bar__slot">{config.primaryAction}</div>}
          </div>
        )}
      </div>
    );
  }

  const items: React.ComponentProps<typeof Toolbar>['items'] = [
    <ToolbarTitle key="title" title={config.title} subtitle={config.subtitle} />,
  ];
  if (config.controls) {
    items.push(
      <div key="controls" className="top-telemetry-bar__slot">
        {config.controls}
      </div>
    );
  }
  items.push('spacer');
  if (config.statusBadge) items.push(<StatusTag key="status" status={config.statusBadge} />);
  if (config.primaryAction) {
    items.push(
      <div key="primary" className="top-telemetry-bar__slot">
        {config.primaryAction}
      </div>
    );
  }
  items.push(<NotificationBell key="bell" />);

  return (
    <div className={`top-telemetry-bar top-telemetry-bar--desktop${modeClass}`}>
      <Toolbar className="top-telemetry-bar__toolbar" items={items} aria-label="Barra de contexto de la página" />
    </div>
  );
};
