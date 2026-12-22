import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Menu, Select } from 'glisse';
import { Plus, UserPlus, CalendarPlus } from 'lucide-react';
import type { RootState } from '../../store';
import { setActiveQuinielaId } from '../../store/quinielaSlice';
import { useGetQuinielasQuery } from '../../services/api';
import type { Quiniela } from '../../types';
import { NextSeasonDialog } from './NextSeasonDialog';
import './QuinielaSelector.css';

interface QuinielaSelectorProps {
  onCreateClick: () => void;
  onJoinClick: () => void;
  /** Versión compacta (MobileTopPill): sin insignia de liga/temporada. */
  compact?: boolean;
}

const quinielaLabel = (q: Quiniela): string => {
  const base = q.seasonName ? `${q.name} · ${q.seasonName}` : q.name;
  return q.isArchived ? `[Histórica] ${base}` : base;
};

export const QuinielaSelector: React.FC<QuinielaSelectorProps> = ({
  onCreateClick,
  onJoinClick,
  compact = false,
}) => {
  const dispatch = useDispatch();

  const activeQuinielaId = useSelector(
    (state: RootState) => state.quiniela.activeQuinielaId
  );
  const { data: quinielasResponse, isLoading, refetch: refetchQuinielas } = useGetQuinielasQuery();
  const quinielas = quinielasResponse?.data || [];
  const currentQuinielas = quinielas.filter((q) => !q.isArchived);
  const archivedQuinielas = quinielas.filter((q) => q.isArchived);
  const [nextSeasonTarget, setNextSeasonTarget] = useState<Quiniela | null>(null);

  // Si no hay quiniela activa seleccionada, o la guardada ya no está disponible,
  // seleccionar la primera vigente por defecto (las históricas solo se eligen a mano)
  useEffect(() => {
    const isActiveAvailable = quinielas.some((q) => q.id === activeQuinielaId);
    if (quinielas.length > 0 && !isActiveAvailable) {
      dispatch(setActiveQuinielaId((currentQuinielas[0] ?? quinielas[0]).id));
    }
  }, [quinielas, currentQuinielas, activeQuinielaId, dispatch]);

  const activeQuiniela = quinielas.find((q) => q.id === activeQuinielaId);

  const canStartNextSeason =
    !!activeQuiniela &&
    (activeQuiniela.userRole === 'OWNER' || activeQuiniela.userRole === 'ADMIN') &&
    !activeQuiniela.isArchived &&
    activeQuiniela.quinielaType !== 'CustomEvents';

  const handleSeasonCreated = async (created: Quiniela) => {
    await refetchQuinielas();
    dispatch(setActiveQuinielaId(created.id));
    setNextSeasonTarget(null);
  };

  const selectItems =
    quinielas.length === 0
      ? [
          {
            value: '',
            label: isLoading ? 'Cargando...' : 'No estás en ninguna quiniela',
            disabled: true,
          },
        ]
      : [
          ...(activeQuiniela ? [] : [{ value: '', label: 'Selecciona Quiniela', disabled: true }]),
          ...currentQuinielas.map((q) => ({ value: String(q.id), label: quinielaLabel(q) })),
          ...archivedQuinielas.map((q) => ({ value: String(q.id), label: quinielaLabel(q) })),
        ];

  const menuItems = [
    ...(canStartNextSeason && activeQuiniela
      ? [
          {
            label: 'Nueva temporada',
            icon: <CalendarPlus size={16} />,
            onSelect: () => setNextSeasonTarget(activeQuiniela),
          },
        ]
      : []),
    { label: 'Crear nueva quiniela', icon: <Plus size={16} />, onSelect: onCreateClick },
    { label: 'Unirse con código', icon: <UserPlus size={16} />, onSelect: onJoinClick },
  ];

  const badgeText = activeQuiniela
    ? activeQuiniela.seasonName
      ? `${activeQuiniela.leagueCode} • ${activeQuiniela.seasonName}`
      : activeQuiniela.leagueCode
    : null;

  return (
    <div className={`quiniela-selector${compact ? ' quiniela-selector--compact' : ''}`}>
      <div className="quiniela-selector__row">
        <Select
          className="quiniela-selector__select"
          aria-label="Quiniela activa"
          items={selectItems}
          value={activeQuiniela ? String(activeQuiniela.id) : ''}
          onValueChange={(id) => {
            if (id) dispatch(setActiveQuinielaId(Number(id)));
          }}
        />
        <Menu
          aria-label="Acciones de quiniela"
          icon={<Plus size={15} />}
          align="end"
          items={menuItems}
        />
      </div>

      {!compact && badgeText && <span className="quiniela-selector__badge">{badgeText}</span>}

      {nextSeasonTarget && (
        <NextSeasonDialog
          key={nextSeasonTarget.id}
          quiniela={nextSeasonTarget}
          onClose={() => setNextSeasonTarget(null)}
          onCreated={handleSeasonCreated}
        />
      )}
    </div>
  );
};
