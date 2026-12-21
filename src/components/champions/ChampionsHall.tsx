import React from 'react';
import { AlertCircle, Crown, RefreshCw, Skull } from 'lucide-react';
import { useChampionsHall } from '../../hooks/useChampionsHall';
import type { ChampionCardDto, HallOfFameEntryDto, SeasonChampionsDto } from '../../types';
import { CupEditor } from '../duels/CupEditor';
import { ChampionCard } from './ChampionCard';
import { PodiumBlock } from './PodiumBlock';
import { QuinielaCupEditor } from './QuinielaCupEditor';
import './ChampionsHall.css';

const toDuelCupEntry = (
  season: SeasonChampionsDto,
  card: ChampionCardDto
): HallOfFameEntryDto => ({
  quinielaId: season.quinielaId,
  quinielaName: season.quinielaName,
  seasonId: season.seasonId,
  seasonName: season.seasonName,
  champion: {
    memberId: card.memberId,
    userId: card.userId,
    alias: card.alias,
    displayName: card.displayName,
    avatarUrl: card.avatarUrl,
  },
  record: card.record ?? '',
  points: card.points,
  totalHits: card.totalHits,
  totalUpsets: card.totalUpsets,
  advantageWins: 0,
  bestWinStreak: card.bestStreak,
  bestDuelHits: card.bestWeekHits,
  bestDuelWeekNumber: card.bestWeekNumber,
  cupName: card.cupName,
  punishmentText: card.punishmentText,
  title: 'Campeón de Duelos',
  canEditCup: card.canEditCup,
});

/** Salón de Campeones: temporadas cerradas con podios y cartas de campeón. */
export const ChampionsHall: React.FC = () => {
  const { seasons, isLoading, isError } = useChampionsHall();

  return (
    <section className="champions-hall" aria-labelledby="champions-hall-heading">
      <header className="champions-hall__header">
        <Crown size={26} className="champions-hall__icon" />
        <div>
          <h2 id="champions-hall-heading" className="champions-hall__title">
            Salón de Campeones
          </h2>
          <p className="champions-hall__subtitle">
            Podios y cartas de los campeones de cada temporada cerrada
          </p>
        </div>
      </header>

      {isLoading ? (
        <div className="champions-hall__state">
          <RefreshCw size={26} className="champions-hall__spin" />
          <p>Cargando campeones...</p>
        </div>
      ) : isError ? (
        <div className="champions-hall__empty">
          <AlertCircle size={40} className="champions-hall__empty-icon" />
          <h3 className="champions-hall__empty-title">No se pudo cargar el Salón de Campeones</h3>
          <p className="champions-hall__empty-text">Intenta de nuevo en unos momentos.</p>
        </div>
      ) : seasons.length === 0 ? (
        <div className="champions-hall__empty">
          <Crown size={40} className="champions-hall__empty-icon" />
          <h3 className="champions-hall__empty-title">Aún no hay temporadas cerradas</h3>
          <p className="champions-hall__empty-text">
            Cuando termine una temporada o se cierren los duelos, aquí aparecerán los campeones y
            los podios.
          </p>
        </div>
      ) : (
        <div className="champions-hall__seasons">
          {seasons.map((season) => {
            const showDuel = season.duelPodium.length > 0 || season.duelChampion !== null;
            const showQuiniela =
              season.quinielaPodium.length > 0 || season.quinielaChampion !== null;

            return (
              <article
                key={`${season.quinielaId}-${season.seasonId}`}
                className="champions-hall__season"
              >
                <header className="champions-hall__season-header">
                  <span className="champions-hall__quiniela">{season.quinielaName}</span>
                  <h3 className="champions-hall__season-name">{season.seasonName}</h3>
                </header>

                <div className="champions-hall__competitions">
                  {showDuel && (
                    <section className="champions-hall__competition champions-hall__competition--duel">
                      <PodiumBlock
                        title="Podio de Duelos"
                        variant="duel"
                        entries={season.duelPodium}
                      />

                      {season.duelChampion && (
                        <div className="champions-hall__champion">
                          <ChampionCard
                            card={season.duelChampion}
                            variant="duel"
                            quinielaName={season.quinielaName}
                            seasonName={season.seasonName}
                          />
                          {season.duelChampion.punishmentText && (
                            <p className="champions-hall__punishment">
                              <Skull size={14} />
                              <span>{season.duelChampion.punishmentText}</span>
                            </p>
                          )}
                          {season.duelChampion.canEditCup && (
                            <CupEditor entry={toDuelCupEntry(season, season.duelChampion)} />
                          )}
                        </div>
                      )}
                    </section>
                  )}

                  {showQuiniela && (
                    <section className="champions-hall__competition champions-hall__competition--quiniela">
                      <PodiumBlock
                        title="Podio de la Quiniela"
                        variant="quiniela"
                        entries={season.quinielaPodium}
                      />

                      {season.quinielaChampion && (
                        <div className="champions-hall__champion">
                          <ChampionCard
                            card={season.quinielaChampion}
                            variant="quiniela"
                            quinielaName={season.quinielaName}
                            seasonName={season.seasonName}
                          />
                          {season.quinielaChampion.punishmentText && (
                            <p className="champions-hall__punishment">
                              <Skull size={14} />
                              <span>{season.quinielaChampion.punishmentText}</span>
                            </p>
                          )}
                          {season.quinielaChampion.canEditCup && (
                            <QuinielaCupEditor
                              card={season.quinielaChampion}
                              quinielaId={season.quinielaId}
                              seasonId={season.seasonId}
                            />
                          )}
                        </div>
                      )}
                    </section>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
