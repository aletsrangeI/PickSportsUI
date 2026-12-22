import React, { createContext, use, useEffect, useState } from 'react';

export interface PageTelemetryStatus {
  label: string;
  tone: 'live' | 'open' | 'locked' | 'arena' | 'neutral';
}

export interface PageTelemetryConfig {
  title: string;
  subtitle?: string;
  statusBadge?: PageTelemetryStatus;
  controls?: React.ReactNode;
  primaryAction?: React.ReactNode;
  hideRightRail?: boolean;
  mode?: 'broadcast' | 'arena';
}

function isSameTelemetry(
  a: PageTelemetryConfig | null,
  b: PageTelemetryConfig | null
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.title === b.title &&
    a.subtitle === b.subtitle &&
    a.hideRightRail === b.hideRightRail &&
    a.mode === b.mode &&
    a.statusBadge?.label === b.statusBadge?.label &&
    a.statusBadge?.tone === b.statusBadge?.tone &&
    a.controls === b.controls &&
    a.primaryAction === b.primaryAction
  );
}

const PageTelemetryStateContext = createContext<PageTelemetryConfig | null>(null);
const PageTelemetryDispatchContext = createContext<
  React.Dispatch<React.SetStateAction<PageTelemetryConfig | null>> | null
>(null);

export function PageTelemetryProvider({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  const [config, setConfig] = useState<PageTelemetryConfig | null>(null);

  return (
    <PageTelemetryDispatchContext value={setConfig}>
      <PageTelemetryStateContext value={config}>
        {children}
      </PageTelemetryStateContext>
    </PageTelemetryDispatchContext>
  );
}

export function usePageTelemetry(config: PageTelemetryConfig | null): void {
  const setConfig = use(PageTelemetryDispatchContext);

  const title = config?.title;
  const subtitle = config?.subtitle;
  const statusLabel = config?.statusBadge?.label;
  const statusTone = config?.statusBadge?.tone;
  const controls = config?.controls;
  const primaryAction = config?.primaryAction;
  const hideRightRail = config?.hideRightRail;
  const mode = config?.mode;

  useEffect(() => {
    if (!setConfig) return;
    const next: PageTelemetryConfig | null = config
      ? {
          title: title ?? '',
          subtitle,
          statusBadge: statusLabel && statusTone ? { label: statusLabel, tone: statusTone } : undefined,
          controls,
          primaryAction,
          hideRightRail,
          mode,
        }
      : null;
    setConfig((prev) => (isSameTelemetry(prev, next) ? prev : next));
  }, [setConfig, Boolean(config), title, subtitle, statusLabel, statusTone, controls, primaryAction, hideRightRail, mode]);

  useEffect(() => {
    if (!setConfig) return;
    return () => {
      setConfig(null);
    };
  }, [setConfig]);
}

export function useCurrentPageTelemetry(): PageTelemetryConfig | null {
  return use(PageTelemetryStateContext);
}
