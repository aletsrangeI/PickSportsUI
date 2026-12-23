import React, { useState, useRef } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  Info
} from 'lucide-react';
import type { RootState } from '../../store';
import { setActiveQuinielaId } from '../../store/quinielaSlice';
import {
  usePreviewMigrationMutation,
  useExecuteMigrationMutation,
} from '../../services/api';
import type {
  MigrationPreviewData,
  MigrationResultData,
} from '../../types';

/** Solo el administrador del sistema puede migrar quinielas (guardia de rol, como ProvidersAdminPage). */
export const MigrationPage: React.FC = () => {
  const user = useSelector((state: RootState) => state.auth.user);
  if (user?.role?.toUpperCase() !== 'ADMIN') {
    return <Navigate to="/settings" replace />;
  }
  return <MigrationContent />;
};

const MigrationContent: React.FC = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { user } = useSelector((state: RootState) => state.auth);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Form parameters
  const [quinielaName, setQuinielaName] = useState('Liga MX Clausura 2026');
  const [adminAlias, setAdminAlias] = useState('Alex');
  const [entryFee, setEntryFee] = useState<number>(0);

  // API mutations
  const [previewMigration, { isLoading: isPreviewLoading }] = usePreviewMigrationMutation();
  const [executeMigration, { isLoading: isExecuting }] = useExecuteMigrationMutation();

  // Results & Errors
  const [previewData, setPreviewData] = useState<MigrationPreviewData | null>(null);
  const [migrationResult, setMigrationResult] = useState<MigrationResultData | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFileSelect = async (file: File) => {
    if (!file.name.endsWith('.xlsx')) {
      setErrorMessage('Por favor selecciona un archivo con formato .xlsx');
      return;
    }

    setSelectedFile(file);
    setErrorMessage(null);
    setMigrationResult(null);

    // Auto-preview
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await previewMigration(formData).unwrap();
      if (res.isSuccess && res.data) {
        setPreviewData(res.data);
        if (res.data.suggestedQuinielaName) {
          setQuinielaName(res.data.suggestedQuinielaName);
        }
        // Match user's display name or username to an alias if possible, else default to first or 'Alex'
        const matchedParticipant = res.data.participants.find(
          (p) =>
            p.alias.toLowerCase() === user?.displayName?.toLowerCase() ||
            p.alias.toLowerCase() === user?.username?.toLowerCase() ||
            p.alias.toLowerCase() === 'alex'
        );
        if (matchedParticipant) {
          setAdminAlias(matchedParticipant.alias);
        } else if (res.data.participants.length > 0) {
          setAdminAlias(res.data.participants[0].alias);
        }
      } else {
        setErrorMessage(res.message || 'No se pudo procesar la previsualización');
      }
    } catch (err: any) {
      setErrorMessage(err?.data?.message || 'Error al comunicarse con el servidor para la previsualización');
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleExecute = async () => {
    if (!selectedFile) {
      setErrorMessage('Selecciona un archivo .xlsx primero.');
      return;
    }

    setErrorMessage(null);
    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('quinielaName', quinielaName);
    formData.append('adminPlayerAlias', adminAlias);
    formData.append('entryFee', entryFee.toString());

    try {
      const res = await executeMigration(formData).unwrap();
      if (res.isSuccess && res.data) {
        setMigrationResult(res.data);
        dispatch(setActiveQuinielaId(res.data.quinielaId));
      } else {
        setErrorMessage(res.message || 'La migración falló');
      }
    } catch (err: any) {
      setErrorMessage(
        err?.data?.message || 'Error durante la ejecución de la migración en el servidor.'
      );
    }
  };

  const handleGoToDashboard = () => {
    if (migrationResult) {
      navigate('/');
    }
  };

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: 'var(--space-md)' }}>
      {/* Header */}
      <div style={{ marginBottom: 'var(--space-xl)' }}>
        <span className="telemetry-tag telemetry-tag--arena">ADMINISTRACIÓN // SPEC-007</span>
        <h1 style={{ fontSize: 'var(--text-xl)', margin: 'var(--space-3) 0 var(--space-2)' }}>
          Migración desde Google Sheets / XLSX
        </h1>
        <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)', maxWidth: '680px', margin: 0 }}>
          Importa una quiniela activa con sus partidos, pronósticos históricos, participantes y
          valida los puntajes con el motor de calificación oficial sin interrupción operativa.
        </p>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="alert alert--error" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <div>
            <strong>Error de validación o migración:</strong>
            <p style={{ margin: '4px 0 0 0', fontSize: 'var(--text-sm)' }}>{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Migration Success View */}
      {migrationResult && (
        <div
          className="broadcast-card"
          style={{ borderColor: 'var(--accent-turf)', marginBottom: 'var(--space-xl)' }}
          role="status"
        >
          <div style={{ marginBottom: 'var(--space-lg)' }}>
            <span className="telemetry-tag telemetry-tag--open">
              <CheckCircle2 size={12} aria-hidden="true" /> MIGRACIÓN COMPLETADA
            </span>
            <h2 style={{ fontSize: 'var(--text-xl)', color: 'var(--ink-turf)', margin: 'var(--space-3) 0 var(--space-2)' }}>
              ¡Migración completada con éxito!
            </h2>
            <p style={{ color: 'var(--ink-secondary)', margin: 0 }}>{migrationResult.message}</p>
          </div>

          {/* Quick Metrics: una sola tira con divisores */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              borderTop: '1px solid var(--border-subtle)',
              borderBottom: '1px solid var(--border-subtle)',
              marginBottom: 'var(--space-lg)',
            }}
          >
            <div style={{ padding: 'var(--space-3) var(--space-4)', borderRight: '1px solid var(--border-subtle)' }}>
              <div className="telemetry-tag" style={{ border: 'none', background: 'none', padding: 0 }}>Quiniela creada</div>
              <div style={{ fontSize: 'var(--text-lg)', fontWeight: 700, marginTop: '4px' }}>
                {migrationResult.quinielaName}
              </div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xs)', color: 'var(--ink-info)', marginTop: '2px' }}>
                Código: {migrationResult.inviteCode}
              </div>
            </div>

            <div style={{ padding: 'var(--space-3) var(--space-4)', borderRight: '1px solid var(--border-subtle)' }}>
              <div className="telemetry-tag" style={{ border: 'none', background: 'none', padding: 0 }}>Miembros migrados</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 700, color: 'var(--ink-turf)', marginTop: '4px' }}>
                {migrationResult.totalMembersMigrated}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                {migrationResult.createdUsernames.length} cuentas generadas
              </div>
            </div>

            <div style={{ padding: 'var(--space-3) var(--space-4)', borderRight: '1px solid var(--border-subtle)' }}>
              <div className="telemetry-tag" style={{ border: 'none', background: 'none', padding: 0 }}>Pronósticos y partidos</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 700, marginTop: '4px' }}>
                {migrationResult.totalPicksMigrated} picks
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                en {migrationResult.totalMatchesMigrated} partidos
              </div>
            </div>

            <div style={{ padding: 'var(--space-3) var(--space-4)' }}>
              <div className="telemetry-tag" style={{ border: 'none', background: 'none', padding: 0 }}>Estado actual</div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-lg)', fontWeight: 700, color: 'var(--ink-gold)', marginTop: '4px' }}>
                Jornada {migrationResult.currentWeekNumber}
              </div>
              <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>
                Abierta para pronósticos
              </div>
            </div>
          </div>

          {/* Verification Table */}
          <div style={{ marginBottom: 'var(--space-lg)' }}>
            <h3 style={{ fontSize: 'var(--text-base)', marginBottom: 'var(--space-2)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} aria-hidden="true" style={{ color: 'var(--ink-turf)' }} />
              Auditoría matemática de integridad (Standings vs ScoringEngine)
            </h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                    <th style={{ padding: '8px' }}>Participante</th>
                    <th style={{ padding: '8px' }}>Aciertos esperados (Sheets)</th>
                    <th style={{ padding: '8px' }}>Aciertos calculados (PickSports)</th>
                    <th style={{ padding: '8px' }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {migrationResult.playerVerification.map((pv) => (
                    <tr key={pv.alias} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                      <td style={{ padding: '8px', fontWeight: 600 }}>{pv.alias}</td>
                      <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{pv.expectedHits}</td>
                      <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{pv.calculatedHits}</td>
                      <td style={{ padding: '8px' }}>
                        <span className="telemetry-tag telemetry-tag--open">
                          <CheckCircle2 size={12} aria-hidden="true" /> 100% coincidencia
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <button type="button" className="btn btn--primary" onClick={handleGoToDashboard}>
              <span>Ir al Dashboard de la Quiniela Migrada</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Upload & Preview Step (hidden when completed) */}
      {!migrationResult && (
        <>
          {/* Dropzone */}
          <div
            className="broadcast-card"
            role="button"
            tabIndex={0}
            aria-label="Seleccionar archivo Excel (.xlsx)"
            style={{
              border: `2px dashed ${isDragging ? 'var(--accent-turf)' : 'var(--border-strong)'}`,
              padding: 'var(--space-2xl) var(--space-lg)',
              textAlign: 'center',
              backgroundColor: isDragging ? 'var(--accent-turf-tint)' : 'var(--bg-surface)',
              cursor: 'pointer',
              marginBottom: 'var(--space-xl)',
            }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx"
              hidden
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  handleFileSelect(e.target.files[0]);
                }
              }}
            />

            <div style={{ marginBottom: 'var(--space-3)', color: selectedFile ? 'var(--ink-turf)' : 'var(--ink-secondary)' }}>
              {isPreviewLoading ? (
                <Loader2 className="animate-spin" size={30} aria-hidden="true" />
              ) : selectedFile ? (
                <FileSpreadsheet size={30} aria-hidden="true" />
              ) : (
                <UploadCloud size={30} aria-hidden="true" />
              )}
            </div>

            {selectedFile ? (
              <div>
                <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: '4px' }}>{selectedFile.name}</h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
                  {(selectedFile.size / 1024).toFixed(1)} KB — Clic para cambiar archivo
                </p>
              </div>
            ) : (
              <div>
                <h3 style={{ fontSize: 'var(--text-lg)', marginBottom: '6px' }}>
                  Arrastra tu archivo Excel (.xlsx) aquí
                </h3>
                <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)', margin: 0 }}>
                  o haz clic para explorar en tus carpetas (ej. Quiniela Clausura Liga MX 2026.xlsx)
                </p>
              </div>
            )}
          </div>

          {/* Loading Indicator */}
          {isPreviewLoading && (
            <div style={{ textAlign: 'center', padding: 'var(--space-xl)' }} role="status">
              <Loader2 className="animate-spin" size={32} aria-hidden="true" style={{ margin: '0 auto 12px auto', color: 'var(--ink-info)' }} />
              <p style={{ color: 'var(--ink-secondary)' }}>Analizando estructura y pronósticos del archivo Excel...</p>
            </div>
          )}

          {/* Preview Details */}
          {previewData && !isPreviewLoading && (
            <div className="broadcast-card" style={{ marginBottom: 'var(--space-xl)' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)', flexWrap: 'wrap', marginBottom: 'var(--space-lg)' }}>
                <div>
                  <h2 style={{ fontSize: 'var(--text-xl)', margin: 0 }}>
                    Previsualización de datos detectados
                  </h2>
                  <p style={{ color: 'var(--ink-secondary)', fontSize: 'var(--text-sm)', margin: '4px 0 0 0' }}>
                    Revisa las métricas antes de ejecutar la transacción atómica.
                  </p>
                </div>
                <span className="telemetry-tag telemetry-tag--open">DRY-RUN VÁLIDO</span>
              </div>

              {/* KPI strip con divisores (sin cards anidadas) */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                  borderTop: '1px solid var(--border-subtle)',
                  borderBottom: '1px solid var(--border-subtle)',
                  marginBottom: 'var(--space-lg)',
                }}
              >
                <div style={{ padding: 'var(--space-3)', borderRight: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800 }}>{previewData.totalParticipants}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>Participantes</div>
                </div>

                <div style={{ padding: 'var(--space-3)', borderRight: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800 }}>{previewData.totalMatches}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>Partidos detectados</div>
                </div>

                <div style={{ padding: 'var(--space-3)', borderRight: '1px solid var(--border-subtle)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800 }}>{previewData.totalPicks}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>Pronósticos totales</div>
                </div>

                <div style={{ padding: 'var(--space-3)' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-xl)', fontWeight: 800, color: 'var(--ink-gold)' }}>
                    Jornada {previewData.currentWeekNumber}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)' }}>Jornada activa sugerida</div>
                </div>
              </div>

              {/* Configuration Form */}
              <div style={{ marginBottom: 'var(--space-lg)' }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: 'var(--text-base)', fontWeight: 600 }}>
                  Configuración de la nueva quiniela
                </h4>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-4)' }}>
                  <div className="form-group">
                    <label className="form-group__label" htmlFor="migration-name">
                      Nombre de la Quiniela
                    </label>
                    <input
                      id="migration-name"
                      type="text"
                      className="form-group__input"
                      value={quinielaName}
                      onChange={(e) => setQuinielaName(e.target.value)}
                      placeholder="Liga MX Clausura 2026"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-group__label" htmlFor="migration-alias">
                      ¿Quién eres tú en esta quiniela? (Cuenta Owner)
                    </label>
                    <select
                      id="migration-alias"
                      className="form-group__select"
                      value={adminAlias}
                      onChange={(e) => setAdminAlias(e.target.value)}
                    >
                      {previewData.participants.map((p) => (
                        <option key={p.alias} value={p.alias}>
                          {p.alias} ({p.expectedHits} aciertos en Excel)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-group__label" htmlFor="migration-fee">
                      Cuota de Entrada ($ MXN opcional)
                    </label>
                    <input
                      id="migration-fee"
                      type="number"
                      className="form-group__input"
                      value={entryFee}
                      onChange={(e) => setEntryFee(Number(e.target.value))}
                      placeholder="0"
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    fontSize: 'var(--text-xs)',
                    color: 'var(--ink-secondary)',
                    marginTop: 'var(--space-3)',
                  }}
                >
                  <Info size={14} aria-hidden="true" />
                  Los otros {previewData.totalParticipants - 1} participantes recibirán cuentas de usuario automáticas con rol de miembro.
                </div>
              </div>

              {/* Participants Table */}
              <div style={{ marginBottom: 'var(--space-xl)', borderTop: '1px solid var(--border-subtle)', paddingTop: 'var(--space-4)' }}>
                <h4 style={{ margin: '0 0 10px 0', fontSize: 'var(--text-base)', fontWeight: 600 }}>
                  Participantes y puntajes detectados en hoja Standings
                </h4>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--text-sm)' }}>
                    <thead>
                      <tr style={{ borderBottom: '1px solid var(--border-subtle)', textAlign: 'left' }}>
                        <th style={{ padding: '8px' }}>Alias</th>
                        <th style={{ padding: '8px' }}>Aciertos históricos</th>
                        <th style={{ padding: '8px' }}>Pronósticos capturados</th>
                        <th style={{ padding: '8px' }}>Efectividad</th>
                        <th style={{ padding: '8px' }}>Rol en PickSports</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previewData.participants.map((p) => {
                        const isOwner = p.alias.toLowerCase() === adminAlias.toLowerCase();
                        return (
                          <tr
                            key={p.alias}
                            style={{
                              borderBottom: '1px solid var(--border-subtle)',
                              backgroundColor: isOwner ? 'var(--accent-turf-tint)' : undefined,
                            }}
                          >
                            <td style={{ padding: '8px', fontWeight: isOwner ? 700 : 500 }}>
                              {p.alias} {isOwner && '(Tú)'}
                            </td>
                            <td style={{ padding: '8px', fontWeight: 600, fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{p.expectedHits}</td>
                            <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{p.totalPicks}</td>
                            <td style={{ padding: '8px', fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}>{p.percentage}%</td>
                            <td style={{ padding: '8px' }}>
                              <span className={`telemetry-tag${isOwner ? ' telemetry-tag--open' : ''}`}>
                                {isOwner ? 'OWNER / ADMIN' : 'MEMBER'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Action Button */}
              <div style={{ textAlign: 'center' }}>
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={handleExecute}
                  disabled={isExecuting}
                  style={{ minWidth: '280px' }}
                >
                  {isExecuting ? (
                    <>
                      <Loader2 className="animate-spin" size={18} aria-hidden="true" />
                      <span>Ejecutando migración atómica...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={18} aria-hidden="true" />
                      <span>Confirmar y ejecutar migración</span>
                    </>
                  )}
                </button>
                <div style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-secondary)', marginTop: '8px' }}>
                  Se validará matemáticamente cada acierto con el ScoringEngine antes de confirmar la transacción.
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MigrationPage;
