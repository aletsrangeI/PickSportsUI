import React from 'react';
import { Button, Dialog } from 'glisse';
import { RefreshCw } from 'lucide-react';
import './ForceUpdateModal.css';

interface ForceUpdateModalProps {
  localVersion: string;
  minSupportedVersion: string | null;
  onUpdate: () => void;
}

export const ForceUpdateModal: React.FC<ForceUpdateModalProps> = ({
  localVersion,
  minSupportedVersion,
  onUpdate,
}) => {
  return (
    <Dialog
      open={true}
      dismissible={false}
      className="force-update-dialog"
      title="Actualización Obligatoria"
      description="Hemos actualizado PickSports con mejoras estructurales y correcciones esenciales para tus pronósticos. Por favor, recarga la aplicación para continuar utilizándola sin interrupciones."
      actions={
        <Button variant="filled" onClick={onUpdate} icon={<RefreshCw size={16} />}>
          Recargar PickSports
        </Button>
      }
    >
      <p className="force-update-dialog__version">
        Tu versión: v{localVersion}
        {minSupportedVersion && ` • Requerida: v${minSupportedVersion}+`}
      </p>
    </Dialog>
  );
};
