import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { SegmentedControl, Select } from 'glisse';
import { toPng } from 'html-to-image';
import type { RootState } from '../../store';
import {
  useGetQuinielaByIdQuery,
  useGetQuinielasQuery,
  useGetSeasonsQuery,
  useGetWeeksBySeasonQuery,
  useLazyGetWhatsAppPlayerReportQuery,
  useLazyGetWhatsAppPrizePoolQuery,
  useLazyGetWhatsAppReminderQuery,
  useLazyGetWhatsAppSummaryQuery,
  useSendTestNotificationMutation,
} from '../../services/api';
import { usePageTelemetry } from '../../components/layout/PageTelemetryContext';
import {
  AlertCircle,
  BellRing,
  Check,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Share2,
} from 'lucide-react';
import { getMostRelevantWeekForWhatsApp } from '../../utils/weekSelection';
import { resolveQuinielaSeason } from '../../utils/quinielaSeason';
import { formatWeekStatus } from '../../utils/weekStatus';
import './WhatsAppPage.css';

type ReportType = 'reminder' | 'summary' | 'prizepool' | 'player';

const REPORT_SEGMENT_ITEMS = [
  { value: 'summary', label: 'Resumen' },
  { value: 'reminder', label: 'Cierre' },
  { value: 'prizepool', label: 'Bolsa' },
  { value: 'player', label: 'Jugador' },
];

const REPORT_LABELS: Record<ReportType, { title: string; description: string }> = {
  summary: { title: 'Periódico del Lunes', description: 'Resultados, podio y tabla' },
  reminder: { title: 'Alerta de Cierre', description: 'Cuenta regresiva y faltantes' },
  prizepool: { title: 'Bolsa de Premios', description: 'Reparto 70% / 20% / 10%' },
  player: { title: 'Reporte Individual', description: 'Desglose por participante' },
};

function downloadDataUrl(dataUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export const WhatsAppPage: React.FC = () => {
  const [reportType, setReportType] = useState<ReportType>('summary');
  const [selectedWeekId, setSelectedWeekId] = useState<number | null>(null);
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [exportMsg, setExportMsg] = useState<{ text: string; isError: boolean } | null>(null);
  const [reportText, setReportText] = useState<string>('');
  const [reportTitle, setReportTitle] = useState<string>('');
  const [pushSent, setPushSent] = useState(false);
  const [pushMsg, setPushMsg] = useState<{ text: string; isError: boolean } | null>(null);

  const exportCardRef = useRef<HTMLDivElement>(null);

  const activeQuinielaId = useSelector((state: RootState) => state.quiniela.activeQuinielaId);
  const currentUserId = useSelector((state: RootState) => state.auth.user?.id);

  const { data: quinielasResponse } = useGetQuinielasQuery();
  const quinielas = quinielasResponse?.data || [];
  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId) || quinielas[0];
  const quinielaId = activeQuiniela?.id || 0;

  const { data: quinielaDetailResponse } = useGetQuinielaByIdQuery(quinielaId, {
    skip: !quinielaId,
  });
  const members = quinielaDetailResponse?.data?.members ?? [];

  const [sendTestNotification, { isLoading: isSendingPush }] = useSendTestNotificationMutation();

  const isOwner =
    activeQuiniela?.userRole === 'OWNER' ||
    activeQuiniela?.userRole === 'ADMIN' ||
    quinielaDetailResponse?.data?.userRole === 'OWNER' ||
    quinielaDetailResponse?.data?.userRole === 'ADMIN';

  const { data: seasonsData } = useGetSeasonsQuery(activeQuiniela?.leagueId, {
    skip: !activeQuiniela?.leagueId,
  });
  const seasons = (seasonsData?.data ?? []).filter((s) => s.leagueId === activeQuiniela?.leagueId);
  const selectedSeasonId = resolveQuinielaSeason(seasons, activeQuiniela?.seasonId)?.id ?? null;

  const { data: weeksData } = useGetWeeksBySeasonQuery(selectedSeasonId!, {
    skip: !selectedSeasonId,
  });
  const weeks = weeksData?.data ?? [];

  useEffect(() => {
    if (weeks.length > 0 && (selectedWeekId === null || !weeks.some((w) => w.id === selectedWeekId))) {
      const activeWeek = getMostRelevantWeekForWhatsApp(
        weeks,
        reportType === 'summary' ? 'summary' : 'reminder'
      );
      if (activeWeek) {
        setSelectedWeekId(activeWeek.id);
      }
    }
  }, [weeks, selectedWeekId, reportType]);

  useEffect(() => {
    if (members.length > 0 && selectedMemberId === null) {
      const currentMember = members.find((m) => m.userId === currentUserId) || members[0];
      setSelectedMemberId(currentMember.id);
    }
  }, [members, currentUserId, selectedMemberId]);

  const [fetchReminder, { isFetching: fetchingReminder }] = useLazyGetWhatsAppReminderQuery();
  const [fetchSummary, { isFetching: fetchingSummary }] = useLazyGetWhatsAppSummaryQuery();
  const [fetchPrizePool, { isFetching: fetchingPrizePool }] = useLazyGetWhatsAppPrizePoolQuery();
  const [fetchPlayer, { isFetching: fetchingPlayer }] = useLazyGetWhatsAppPlayerReportQuery();

  const isFetching = fetchingReminder || fetchingSummary || fetchingPrizePool || fetchingPlayer;

  useEffect(() => {
    if (!quinielaId) return;

    let isMounted = true;

    const loadReport = async () => {
      try {
        if (reportType === 'reminder' && selectedWeekId) {
          const res = await fetchReminder({ quinielaId, weekId: selectedWeekId }).unwrap();
          if (isMounted && res.data) {
            setReportText(res.data.content);
            setReportTitle(res.data.title);
          }
        } else if (reportType === 'summary' && selectedWeekId) {
          const res = await fetchSummary({ quinielaId, weekId: selectedWeekId }).unwrap();
          if (isMounted && res.data) {
            setReportText(res.data.content);
            setReportTitle(res.data.title);
          }
        } else if (reportType === 'prizepool') {
          const res = await fetchPrizePool(quinielaId).unwrap();
          if (isMounted && res.data) {
            setReportText(res.data.content);
            setReportTitle(res.data.title);
          }
        } else if (reportType === 'player' && selectedWeekId && selectedMemberId) {
          const res = await fetchPlayer({
            quinielaId,
            weekId: selectedWeekId,
            memberId: selectedMemberId,
          }).unwrap();
          if (isMounted && res.data) {
            setReportText(res.data.content);
            setReportTitle(res.data.title);
          }
        }
      } catch (err) {
        console.error('Error cargando reporte WhatsApp:', err);
      }
    };

    void loadReport();

    return () => {
      isMounted = false;
    };
  }, [
    reportType,
    quinielaId,
    selectedWeekId,
    selectedMemberId,
    fetchReminder,
    fetchSummary,
    fetchPrizePool,
    fetchPlayer,
  ]);

  const telemetryControls = useMemo(
    () =>
      quinielaId ? (
        <SegmentedControl
          aria-label="Tipo de comunicado"
          size="sm"
          items={REPORT_SEGMENT_ITEMS}
          value={reportType}
          onValueChange={(value) => setReportType(value as ReportType)}
        />
      ) : undefined,
    [quinielaId, reportType]
  );

  usePageTelemetry({
    title: 'WHATSAPP',
    subtitle: activeQuiniela
      ? `${activeQuiniela.name.toUpperCase()} // COMUNICADOS`
      : 'CENTRO DE EXPORTACIÓN',
    mode: 'broadcast',
    hideRightRail: true,
    controls: telemetryControls,
  });

  const handleSendPushFromWhatsApp = async () => {
    if (!quinielaId || isSendingPush) return;
    setPushMsg(null);
    try {
      const res = await sendTestNotification({ quinielaId }).unwrap();
      if (res.isSuccess) {
        setPushSent(true);
        setPushMsg({
          text: res.message || 'Notificación enviada a los participantes.',
          isError: false,
        });
        window.setTimeout(() => {
          setPushSent(false);
          setPushMsg(null);
        }, 5000);
      }
    } catch (err) {
      const apiErr = err as { data?: { message?: string }; message?: string };
      setPushMsg({
        text: apiErr?.data?.message || apiErr?.message || 'Error al enviar notificación push.',
        isError: true,
      });
    }
  };

  const handleCopy = async () => {
    if (!reportText) return;
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch (err) {
      console.error('Error al copiar al portapapeles:', err);
    }
  };

  const handleExportPng = async () => {
    if (!exportCardRef.current || isExporting || !reportText) return;
    setIsExporting(true);
    setExportMsg(null);
    try {
      const node = exportCardRef.current;
      const computedBg = getComputedStyle(node).backgroundColor;
      const dataUrl = await toPng(node, {
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: computedBg || undefined,
      });
      const slug = (reportTitle || reportType).toLowerCase().replace(/[^a-z0-9]+/g, '-');
      downloadDataUrl(dataUrl, `picksports-${slug}.png`);
      setExportMsg({ text: 'Imagen PNG exportada.', isError: false });
      window.setTimeout(() => setExportMsg(null), 3500);
    } catch (err) {
      console.error('Error exportando PNG:', err);
      setExportMsg({ text: 'No se pudo generar la imagen PNG.', isError: true });
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenWhatsApp = () => {
    if (!reportText) return;
    const encoded = encodeURIComponent(reportText);
    window.open(`https://api.whatsapp.com/send?text=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  if (!quinielaId) {
    return (
      <div className="whatsapp-page__no-quiniela">
        <AlertCircle size={36} strokeWidth={1.75} aria-hidden="true" />
        <h2>No tienes ninguna quiniela seleccionada</h2>
        <p>Crea o únete a una quiniela para generar reportes oficiales para WhatsApp.</p>
      </div>
    );
  }

  const weekItems = weeks.map((w) => ({
    value: String(w.id),
    label: `${w.name}${formatWeekStatus(w.status) ? ` · ${formatWeekStatus(w.status)}` : ''}`,
  }));

  const memberItems = members.map((m) => ({
    value: String(m.id),
    label: m.displayName ? `${m.alias} (${m.displayName})` : m.alias,
  }));

  const selectedWeek = weeks.find((w) => w.id === selectedWeekId);
  const meta = REPORT_LABELS[reportType];

  return (
    <div className="whatsapp-page">
      {/* Parámetros y descripción del reporte activo */}
      <section className="whatsapp-page__params" aria-label="Parámetros del reporte">
        <div className="whatsapp-page__summary">
          <span className="telemetry-tag">COMUNICADO</span>
          <strong className="whatsapp-page__summary-title">{meta.title}</strong>
          <span className="whatsapp-page__summary-desc">{meta.description}</span>
        </div>

        <div className="whatsapp-page__selectors">
          {reportType !== 'prizepool' && weekItems.length > 0 && (
            <div className="whatsapp-page__param-group">
              <span className="form-group__label">Jornada</span>
              <Select
                aria-label="Seleccionar jornada"
                size="md"
                items={weekItems}
                value={selectedWeekId ? String(selectedWeekId) : undefined}
                onValueChange={(value) => setSelectedWeekId(Number(value))}
              />
            </div>
          )}

          {reportType === 'player' && memberItems.length > 0 && (
            <div className="whatsapp-page__param-group">
              <span className="form-group__label">Participante</span>
              <Select
                aria-label="Seleccionar participante"
                size="md"
                items={memberItems}
                value={selectedMemberId ? String(selectedMemberId) : undefined}
                onValueChange={(value) => setSelectedMemberId(Number(value))}
              />
            </div>
          )}
        </div>
      </section>

      {/* Barra de acciones */}
      <div className="whatsapp-page__toolbar">
        <div className="whatsapp-page__toolbar-title">
          <Share2 size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{reportTitle || meta.title}</span>
        </div>

        <div className="whatsapp-page__actions">
          <button
            type="button"
            onClick={handleCopy}
            disabled={isFetching || !reportText}
            className="btn btn--primary btn--sm"
          >
            {copied ? (
              <Check size={15} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Copy size={15} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{copied ? 'Copiado' : 'Copiar texto'}</span>
          </button>

          <button
            type="button"
            onClick={handleExportPng}
            disabled={isFetching || isExporting || !reportText}
            className="btn btn--secondary btn--sm"
          >
            {isExporting ? (
              <Loader2 size={15} strokeWidth={1.75} className="whatsapp-spin" aria-hidden="true" />
            ) : (
              <Download size={15} strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{isExporting ? 'Exportando...' : 'Exportar PNG'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenWhatsApp}
            disabled={isFetching || !reportText}
            className="btn btn--ghost btn--sm"
          >
            <ExternalLink size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Abrir WhatsApp</span>
          </button>

          {reportType === 'reminder' && isOwner && (
            <button
              type="button"
              onClick={handleSendPushFromWhatsApp}
              disabled={isSendingPush}
              className="btn btn--secondary btn--sm"
            >
              {isSendingPush ? (
                <Loader2 size={15} strokeWidth={1.75} className="whatsapp-spin" aria-hidden="true" />
              ) : pushSent ? (
                <Check size={15} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <BellRing size={15} strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{pushSent ? 'Push enviado' : 'Enviar push'}</span>
            </button>
          )}
        </div>
      </div>

      {pushMsg && (
        <div
          className={`alert ${pushMsg.isError ? 'alert--error' : 'alert--success'}`}
          role={pushMsg.isError ? 'alert' : 'status'}
          aria-live="polite"
        >
          {pushMsg.text}
        </div>
      )}

      {exportMsg && (
        <div
          className={`alert ${exportMsg.isError ? 'alert--error' : 'alert--success'}`}
          role={exportMsg.isError ? 'alert' : 'status'}
          aria-live="polite"
        >
          {exportMsg.text}
        </div>
      )}

      {/* Tarjeta de vista previa / exportación 100% sólida opaca */}
      <div className="whatsapp-page__stage">
        <div
          ref={exportCardRef}
          className="whatsapp-export-card export-opaque-surface"
        >
          <header className="whatsapp-export-card__header">
            <div className="whatsapp-export-card__brand-row">
              <span className="whatsapp-export-card__wordmark">
                PICKSPORTS <span className="whatsapp-export-card__sep">//</span>
              </span>
              <span className="whatsapp-export-card__tag mono">
                {selectedWeek ? selectedWeek.name.toUpperCase() : 'TEMPORADA'}
              </span>
            </div>
            <h2 className="whatsapp-export-card__title">{reportTitle || meta.title}</h2>
            {activeQuiniela && (
              <p className="whatsapp-export-card__subtitle mono">{activeQuiniela.name}</p>
            )}
          </header>

          <div className="whatsapp-export-card__body">
            {isFetching ? (
              <div className="whatsapp-export-card__skeleton" role="status" aria-live="polite">
                <div className="skeleton whatsapp-export-card__line" />
                <div className="skeleton whatsapp-export-card__line whatsapp-export-card__line--short" />
                <div className="skeleton whatsapp-export-card__line" />
              </div>
            ) : (
              <pre className="whatsapp-export-card__text">
                {reportText || 'Sin datos para generar reporte.'}
              </pre>
            )}
          </div>

          <footer className="whatsapp-export-card__footer mono">
            <span>{meta.title.toUpperCase()}</span>
            <span>picksports.app</span>
          </footer>
        </div>
      </div>
    </div>
  );
};
