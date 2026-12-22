/** Traduce el estado técnico de una jornada (SCORED, PUBLISHED…) a texto para el usuario. */
export const formatWeekStatus = (status?: string | null): string => {
  switch (status?.toUpperCase()) {
    case 'SCORED':
      return 'Finalizada';
    case 'LOCKED':
    case 'IN_PROGRESS':
      return 'En Juego';
    case 'PUBLISHED':
      return 'Abierta';
    case 'DRAFT':
      return 'Próxima';
    default:
      return '';
  }
};
