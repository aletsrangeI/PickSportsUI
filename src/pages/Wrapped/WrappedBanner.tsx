import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Trophy } from 'lucide-react';
import { useGetWrappedAvailabilityQuery } from '../../services/api';
import './WrappedBanner.css';

interface WrappedBannerProps {
  quinielaId: number;
}

export const WrappedBanner: React.FC<WrappedBannerProps> = ({ quinielaId }) => {
  const { data: response } = useGetWrappedAvailabilityQuery(quinielaId, {
    skip: !quinielaId,
  });

  const availability = response?.data;
  if (!availability?.isAvailable || !availability.seasonId) {
    return null;
  }

  return (
    <Link
      to={`/wrapped/${quinielaId}/${availability.seasonId}`}
      className="wrapped-banner arena-banner"
    >
      <Trophy
        size={68}
        strokeWidth={1.5}
        className="arena-banner__watermark"
        aria-hidden="true"
      />
      <div className="wrapped-banner__body">
        <span className="wrapped-banner__kicker mono">EDICIÓN DE TEMPORADA</span>
        <span className="wrapped-banner__text">
          Tu PickSports Wrapped está listo
        </span>
      </div>
      <ChevronRight size={20} strokeWidth={1.75} className="wrapped-banner__chevron" aria-hidden="true" />
    </Link>
  );
};
