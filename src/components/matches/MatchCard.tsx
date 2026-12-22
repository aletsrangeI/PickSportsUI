import React from 'react';
import type { Match } from '../../types';
import { BroadcastBadgeList } from './BroadcastBadgeList';
import { formatMatchDate, formatMatchTime, parseUtcDate } from '../../utils/dateUtils';
import './MatchCard.css';

interface MatchCardProps {
  match: Match;
  children?: React.ReactNode;
}

export const MatchCard: React.FC<MatchCardProps> = ({ match, children }) => {
  const { homeTeam, awayTeam, statusState, homeScore, awayScore, dateUtc, postponedToDate, venue } = match;

  const formattedTime = formatMatchTime(dateUtc);
  const formattedDate = formatMatchDate(dateUtc);

  const renderStatus = () => {
    switch (statusState) {
      case 'in':
        return (
          <span className="match-card__status match-card__status--live">
            <span className="status-dot status-dot--live" aria-hidden="true" /> EN VIVO
          </span>
        );
      case 'post':
        return <span className="match-card__status match-card__status--final">FINAL</span>;
      case 'postponed':
        return <span className="match-card__status match-card__status--postponed">POSPUESTO</span>;
      default:
        return (
          <span className="match-card__status">
            {formattedDate} · {formattedTime}
          </span>
        );
    }
  };

  const renderCenter = () => {
    if (statusState === 'in' || statusState === 'post') {
      return (
        <div className={`match-card__score${statusState === 'in' ? ' match-card__score--live' : ''}`}>
          {homeScore} - {awayScore}
        </div>
      );
    }

    if (statusState === 'postponed') {
      const postponedDate = parseUtcDate(postponedToDate);
      return (
        <div className="match-card__postponed-info">
          <span className="match-card__postponed-date">
            {postponedDate
              ? postponedDate.toLocaleDateString('es-MX', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })
              : 'Fecha por definir'}
          </span>
        </div>
      );
    }

    // pre: mostrar horario
    return (
      <div className="match-card__time">
        <span className="match-card__time-hour">{formattedTime}</span>
        <span className="match-card__time-date">{formattedDate}</span>
      </div>
    );
  };

  const isHomeWinner = match.winnerAbbr === homeTeam.abbreviation;
  const isAwayWinner = match.winnerAbbr === awayTeam.abbreviation;

  const homeClasses = ['match-card__team', isHomeWinner ? 'match-card__team--winner' : '', isAwayWinner ? 'match-card__team--loser' : '']
    .filter(Boolean).join(' ');
  const awayClasses = ['match-card__team match-card__team--away', isAwayWinner ? 'match-card__team--winner' : '', isHomeWinner ? 'match-card__team--loser' : '']
    .filter(Boolean).join(' ');

  const cardClasses = ['match-card', statusState === 'postponed' ? 'match-card--postponed' : '', statusState === 'in' ? 'match-card--live' : '']
    .filter(Boolean).join(' ');

  const renderLogo = (team: Match['homeTeam']) =>
    team.logoUrl ? (
      <img src={team.logoUrl} alt={team.abbreviation} className="match-card__logo-img" />
    ) : (
      <div
        className="match-card__logo-placeholder"
        style={team.primaryColor ? { backgroundColor: team.primaryColor } : undefined}
      >
        {team.abbreviation[0]}
      </div>
    );

  return (
    <div className={cardClasses}>
      {/* Franja superior: estado + sede/canales */}
      <div className="match-card__top">
        {renderStatus()}
        <div className="match-card__meta">
          {venue && <span className="match-card__venue">{venue}</span>}
          <BroadcastBadgeList broadcasters={match.broadcasters} showIcon={false} />
        </div>
      </div>

      <div className="match-card__teams">
        {/* Equipo Local */}
        <div className={homeClasses}>
          <div className="match-card__logo">{renderLogo(homeTeam)}</div>
          <span className="match-card__team-abbr">{homeTeam.abbreviation}</span>
          <span className="match-card__team-name">{homeTeam.displayName}</span>
        </div>

        {/* Centro: marcador / horario / estado */}
        <div className="match-card__center">{renderCenter()}</div>

        {/* Equipo Visitante (simétrico: abbr + escudo) */}
        <div className={awayClasses}>
          <div className="match-card__logo">{renderLogo(awayTeam)}</div>
          <span className="match-card__team-abbr">{awayTeam.abbreviation}</span>
          <span className="match-card__team-name">{awayTeam.displayName}</span>
        </div>
      </div>

      {children}
    </div>
  );
};
