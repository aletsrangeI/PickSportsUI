import React, { useState, useEffect, useId, useRef } from 'react';
import { Trophy, Layers, Check, AlertCircle } from 'lucide-react';
import { useCreateQuinielaMutation, useGetLeaguesQuery, useGetSeasonsQuery, useGetQuinielasQuery } from '../../services/api';
import { useDispatch, useSelector } from 'react-redux';
import { setActiveQuinielaId } from '../../store/quinielaSlice';
import type { RootState } from '../../store';
import { GlisseModal, type GlisseModalHandle } from '../common/GlisseModal';
import './QuinielaSelector.css';

interface CreateQuinielaModalProps {
  onClose: () => void;
  ref?: React.Ref<GlisseModalHandle>;
}

const PRESETS: ReadonlyArray<{ label: string; pcts: [number, number, number] }> = [
  { label: 'Solo 1° (100%)', pcts: [100, 0, 0] },
  { label: 'Top 3 (70/20/10)', pcts: [70, 20, 10] },
  { label: 'Top 2 (70/30)', pcts: [70, 30, 0] },
  { label: '50/30/20', pcts: [50, 30, 20] },
];

const clampPct = (raw: string): number => Math.max(0, Math.min(100, Number(raw) || 0));

export function CreateQuinielaModal({ onClose, ref }: CreateQuinielaModalProps): React.JSX.Element {
  const formId = useId();
  const wasOpenRef = useRef(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [quinielaType, setQuinielaType] = useState<'Sports' | 'CustomEvents'>('Sports');
  const [leagueId, setLeagueId] = useState<number>(0);
  const [entryFee, setEntryFee] = useState<number>(100);
  const [firstPlacePct, setFirstPlacePct] = useState<number>(70);
  const [secondPlacePct, setSecondPlacePct] = useState<number>(20);
  const [thirdPlacePct, setThirdPlacePct] = useState<number>(10);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: leaguesResponse, isLoading: isLeaguesLoading } = useGetLeaguesQuery();
  const leagues = leaguesResponse?.data || [];

  const { data: seasonsResponse } = useGetSeasonsQuery(leagueId || undefined);
  const seasons = seasonsResponse?.data || [];

  const leagueSeasons = seasons.filter((s) => s.leagueId === leagueId);
  const currentSeason =
    leagueSeasons.find((s) => s.isCurrent && !s.isFinished) ??
    leagueSeasons.find((s) => !s.isFinished) ??
    leagueSeasons[0];
  const hasFinishedOnly = leagueSeasons.length > 0 && leagueSeasons.every((s) => s.isFinished);

  useEffect(() => {
    if (leagues.length > 0 && (!leagueId || !leagues.some((l) => l.id === leagueId))) {
      setLeagueId(leagues[0].id);
    }
  }, [leagues, leagueId]);

  const [createQuiniela, { isLoading }] = useCreateQuinielaMutation();
  const isAuthenticated = useSelector((state: RootState) => state.auth.isAuthenticated);
  const { refetch: refetchQuinielas } = useGetQuinielasQuery(undefined, { skip: !isAuthenticated });
  const dispatch = useDispatch();

  const sumPcts = Number(firstPlacePct) + Number(secondPlacePct) + Number(thirdPlacePct);
  const isSplitValid = sumPcts === 100;

  // `GlisseModal` avisa tanto de cierres del usuario como de `close()` imperativo; solo se
  // notifica una vez por cierre para no entrar en bucle con el `close()` del layout.
  const handleOpenChange = (open: boolean) => {
    const wasOpen = wasOpenRef.current;
    wasOpenRef.current = open;
    if (!open && wasOpen) onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (quinielaType === 'Sports' && !leagueId) {
      setErrorMessage('Por favor selecciona una liga deportiva.');
      return;
    }

    if (!isSplitValid) {
      setErrorMessage('La suma de porcentajes de premios debe ser exactamente 100%.');
      return;
    }

    try {
      const result = await createQuiniela({
        name,
        description: description || undefined,
        quinielaType,
        leagueId: quinielaType === 'Sports' ? Number(leagueId) : null,
        entryFee: Number(entryFee),
        firstPlacePct: Number(firstPlacePct),
        secondPlacePct: Number(secondPlacePct),
        thirdPlacePct: Number(thirdPlacePct),
      }).unwrap();

      if (result.isSuccess && result.data) {
        // Primero refrescar la lista para que la nueva quiniela exista antes de activarla
        if (isAuthenticated) {
          try {
            await refetchQuinielas();
          } catch {
            // Si el refetch falla, la activación igual se hace; la lista se recarga después
          }
        }
        dispatch(setActiveQuinielaId(result.data.id));
        // Reset form
        setName('');
        setDescription('');
        onClose();
      } else {
        setErrorMessage(result.message || 'Error al crear la quiniela');
      }
    } catch (err) {
      const apiMessage = (err as { data?: { message?: string } })?.data?.message;
      setErrorMessage(apiMessage || 'Error de conexión al crear la quiniela');
    }
  };

  const typeOptions = [
    { type: 'Sports' as const, Icon: Trophy, title: 'Deportiva', hint: 'Liga MX, NFL y más' },
    {
      type: 'CustomEvents' as const,
      Icon: Layers,
      title: 'Eventos Personalizados',
      hint: 'Realities, Premios, Props',
    },
  ];

  const pctFields = [
    { key: 'first', id: `${formId}-pct-1`, label: '1er Lugar', value: firstPlacePct, set: setFirstPlacePct },
    { key: 'second', id: `${formId}-pct-2`, label: '2do Lugar', value: secondPlacePct, set: setSecondPlacePct },
    { key: 'third', id: `${formId}-pct-3`, label: '3er Lugar', value: thirdPlacePct, set: setThirdPlacePct },
  ];

  return (
    <GlisseModal
      ref={ref}
      onOpenChange={handleOpenChange}
      title="Crear Nueva Quiniela"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={onClose} disabled={isLoading}>
            Cancelar
          </button>
          <button
            type="submit"
            form={formId}
            className="btn btn--primary"
            disabled={isLoading || !name.trim() || !isSplitValid || (quinielaType === 'Sports' && !leagueId)}
          >
            {isLoading ? 'Creando...' : 'Crear Quiniela'}
          </button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="create-quiniela__form">
        {errorMessage && (
          <div className="alert alert--error" role="alert">
            <AlertCircle size={18} />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Selector de Tipo de Quiniela */}
        <div className="form-group">
          <span className="form-group__label" id={`${formId}-type-label`}>
            Tipo de Quiniela *
          </span>
          <div className="create-quiniela__type-grid" role="group" aria-labelledby={`${formId}-type-label`}>
            {typeOptions.map(({ type, Icon, title, hint }) => (
              <button
                key={type}
                type="button"
                className={`create-quiniela__type-option${
                  quinielaType === type ? ' create-quiniela__type-option--selected' : ''
                }`}
                aria-pressed={quinielaType === type}
                onClick={() => setQuinielaType(type)}
              >
                <Icon size={20} strokeWidth={1.75} />
                <strong className="create-quiniela__type-title">{title}</strong>
                <span className="create-quiniela__type-hint">{hint}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Banner explicativo de Eventos Personalizados */}
        {quinielaType === 'CustomEvents' && (
          <div className="create-quiniela__notice">
            <div className="create-quiniela__notice-title">
              <Layers size={16} />
              <span>Quiniela de Eventos Personalizados y Manuales</span>
            </div>
            <p className="create-quiniela__notice-text">
              Crea tus propias rondas semanales, preguntas dinámicas y opciones múltiples (con fotos de nominados o participantes). Ideal para <em>La Casa de los Famosos</em>, <em>Premios Oscar</em>, <em>Survivor</em> o prop bets entre amigos. Dictamina los resultados oficiales manualmente con recálculo automático de la bolsa y posiciones.
            </p>
          </div>
        )}

        <div className="form-group">
          <label className="form-group__label" htmlFor={`${formId}-name`}>
            Nombre de la Quiniela *
          </label>
          <input
            id={`${formId}-name`}
            type="text"
            className="form-group__input"
            placeholder={
              quinielaType === 'CustomEvents'
                ? 'Ej. La Casa de los Famosos 2026 - Amigos'
                : currentSeason
                ? `Ej. Quiniela ${currentSeason.name}`
                : `Ej. Quiniela Apertura ${new Date().getFullYear()}`
            }
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={3}
            maxLength={100}
          />
        </div>

        {quinielaType === 'Sports' && (
          <div className="form-group">
            <label className="form-group__label" htmlFor={`${formId}-league`}>
              Torneo / Liga Deportiva *
            </label>
            <select
              id={`${formId}-league`}
              className="form-group__select"
              value={leagueId}
              onChange={(e) => setLeagueId(Number(e.target.value))}
              disabled={isLeaguesLoading || leagues.length === 0}
            >
              {isLeaguesLoading && <option value={0}>Cargando torneos desde la base de datos...</option>}
              {!isLeaguesLoading && leagues.length === 0 && <option value={0}>No hay ligas disponibles</option>}
              {leagues.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} {l.country ? `(${l.country})` : ''} - {l.sportName}
                </option>
              ))}
            </select>

            {/* Colchón de seguridad y torneo en curso */}
            {currentSeason && !currentSeason.isFinished && (
              <div className="create-quiniela__season">
                <div>
                  <span>Torneo actual en curso: </span>
                  <strong>{currentSeason.name}</strong>
                </div>
                <span className="badge badge--primary">
                  {currentSeason.status === 'ACTIVE' ? 'Activo' : 'Próximo'}
                </span>
              </div>
            )}

            {hasFinishedOnly && (
              <div className="create-quiniela__warning">
                <AlertCircle size={15} />
                <span>Todos los torneos registrados para esta liga han concluido. Sincroniza el torneo en curso desde el menú <strong>Partidos / Sync</strong>.</span>
              </div>
            )}
          </div>
        )}

        <div className="form-group">
          <label className="form-group__label" htmlFor={`${formId}-fee`}>
            Cuota de Entrada ($ MXN)
          </label>
          <input
            id={`${formId}-fee`}
            type="number"
            min="0"
            step="10"
            className="form-group__input"
            value={entryFee}
            onChange={(e) => setEntryFee(Number(e.target.value))}
          />
        </div>

        <div>
          <div className="create-quiniela__split-head">
            <span className="create-quiniela__split-title">Reparto de la Bolsa</span>
            <span
              className={`create-quiniela__split-badge${
                isSplitValid ? '' : ' create-quiniela__split-badge--invalid'
              }`}
            >
              {isSplitValid ? (
                <>
                  <Check size={12} />
                  100% válido
                </>
              ) : (
                `${sumPcts}% (${sumPcts > 100 ? `sobran ${sumPcts - 100}%` : `faltan ${100 - sumPcts}%`})`
              )}
            </span>
          </div>

          {/* Barra de progreso visual segmentada */}
          <div className="create-quiniela__bar" aria-hidden="true">
            <div
              className="create-quiniela__bar-seg create-quiniela__bar-seg--first"
              style={{ width: `${Math.min(firstPlacePct, 100)}%` }}
              title={`1er Lugar: ${firstPlacePct}%`}
            />
            <div
              className="create-quiniela__bar-seg create-quiniela__bar-seg--second"
              style={{ width: `${Math.min(secondPlacePct, 100)}%` }}
              title={`2do Lugar: ${secondPlacePct}%`}
            />
            <div
              className="create-quiniela__bar-seg create-quiniela__bar-seg--third"
              style={{ width: `${Math.min(thirdPlacePct, 100)}%` }}
              title={`3er Lugar: ${thirdPlacePct}%`}
            />
            {sumPcts > 100 && (
              <div
                className="create-quiniela__bar-seg create-quiniela__bar-seg--excess"
                title={`Excedente: +${sumPcts - 100}%`}
              />
            )}
          </div>

          {/* Botones de Presets Rápidos */}
          <div className="create-quiniela__presets">
            {PRESETS.map((preset) => {
              const isSelected =
                firstPlacePct === preset.pcts[0] &&
                secondPlacePct === preset.pcts[1] &&
                thirdPlacePct === preset.pcts[2];
              return (
                <button
                  key={preset.label}
                  type="button"
                  className={`btn create-quiniela__preset ${isSelected ? 'btn--primary' : 'btn--outline'}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    setFirstPlacePct(preset.pcts[0]);
                    setSecondPlacePct(preset.pcts[1]);
                    setThirdPlacePct(preset.pcts[2]);
                  }}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Inputs numéricos con sufijo % */}
          <div className="create-quiniela__pct-grid">
            {pctFields.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={field.id}
                  className={`create-quiniela__pct-label create-quiniela__pct-label--${field.key}`}
                >
                  {field.label}
                </label>
                <div className="create-quiniela__pct-field">
                  <input
                    id={field.id}
                    type="number"
                    min="0"
                    max="100"
                    className="form-group__input create-quiniela__pct-input"
                    value={field.value}
                    onChange={(e) => field.set(clampPct(e.target.value))}
                  />
                  <span className="create-quiniela__pct-suffix" aria-hidden="true">%</span>
                </div>
              </div>
            ))}
          </div>

          {!isSplitValid && (
            <div
              className={`create-quiniela__split-hint${
                sumPcts > 100 ? ' create-quiniela__split-hint--over' : ''
              }`}
            >
              <AlertCircle size={13} />
              <span>
                {sumPcts > 100
                  ? `La suma da ${sumPcts}%. Sobran ${sumPcts - 100}% para llegar al 100%.`
                  : `Faltan repartir ${100 - sumPcts}%. La suma debe ser exactamente 100%.`}
              </span>
            </div>
          )}
        </div>

        <div className="form-group">
          <label className="form-group__label" htmlFor={`${formId}-desc`}>
            Descripción / Reglas (Opcional)
          </label>
          <textarea
            id={`${formId}-desc`}
            className="form-group__textarea"
            rows={2}
            placeholder="Reglas de la quiniela entre amigos..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </form>
    </GlisseModal>
  );
}
