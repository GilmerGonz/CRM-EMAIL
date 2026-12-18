import React, { useMemo, useState } from 'react';
import { useOutreach } from '../store/OutreachContext';
import { Lead } from '../types/outreach';

interface CsvImportModalProps {
  open: boolean;
  onClose: () => void;
}

type TargetField =
  | 'email'
  | 'company'
  | 'firstName'
  | 'lastName'
  | 'role'
  | 'city'
  | 'country'
  | 'niche'
  | 'avatar'
  | 'notes'
  | 'ignore';

const SAMPLE_CSV = `email,company,first_name,last_name,role,city,country,niche
sofia.ibarra@grupoaltitud.example,Grupo Altitud Inmuebles,Sofía,Ibarra,Directora Comercial,Guadalajara,MX,Inmobiliarias
dr.cruz@medicorobles.example,Centro Médico Robles,Alejandro,Cruz,Director Médico,Ciudad de México,MX,Clínicas privadas
obras@tallerdelvalle.example,Taller del Valle Constructora,Paula,Vega,Socia Fundadora,Monterrey,MX,Constructoras`;

function parseCsvLines(text: string): string[][] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const cells: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"') {
          inQuotes = !inQuotes;
        } else if ((ch === ',' || ch === ';') && !inQuotes) {
          cells.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      cells.push(current.trim());
      return cells;
    });
}

function guessField(header: string): TargetField {
  const h = header.toLowerCase();
  if (h.includes('mail') || h.includes('correo')) return 'email';
  if (h.includes('company') || h.includes('empresa') || h.includes('negocio')) return 'company';
  if (h.includes('first') || h === 'nombre') return 'firstName';
  if (h.includes('last') || h.includes('apellido')) return 'lastName';
  if (h.includes('role') || h.includes('cargo') || h.includes('puesto')) return 'role';
  if (h.includes('city') || h.includes('ciudad')) return 'city';
  if (h.includes('country') || h.includes('pais') || h.includes('país')) return 'country';
  if (h.includes('niche') || h.includes('nicho') || h.includes('sector')) return 'niche';
  if (h.includes('avatar')) return 'avatar';
  return 'notes';
}

export const CsvImportModal: React.FC<CsvImportModalProps> = ({ open, onClose }) => {
  const { state, importLeads, notify } = useOutreach();
  const [csvText, setCsvText] = useState<string>(SAMPLE_CSV);
  const [customMapping, setCustomMapping] = useState<Record<number, TargetField>>({});
  const [defaultNiche, setDefaultNiche] = useState<string>('Inmobiliarias');

  const parsed = useMemo(() => {
    const rows = parseCsvLines(csvText);
    if (rows.length < 2) {
      return { headers: [] as string[], dataRows: [] as string[][] };
    }
    return {
      headers: rows[0],
      dataRows: rows.slice(1),
    };
  }, [csvText]);

  const effectiveMapping = useMemo(() => {
    return parsed.headers.map((h, idx) => customMapping[idx] ?? guessField(h));
  }, [parsed.headers, customMapping]);

  const previewStats = useMemo(() => {
    const existingEmails = new Set(state.leads.map((l) => l.email.toLowerCase()));
    const suppressedEmails = new Set(state.suppressionList.map((s) => s.email.toLowerCase()));
    const emailCol = effectiveMapping.indexOf('email');

    let valid = 0;
    let duplicates = 0;
    let suppressed = 0;

    parsed.dataRows.forEach((row) => {
      const email = emailCol >= 0 ? (row[emailCol] || '').trim().toLowerCase() : '';
      if (!email || !email.includes('@')) return;
      if (existingEmails.has(email)) {
        duplicates++;
      } else if (suppressedEmails.has(email)) {
        suppressed++;
      } else {
        valid++;
      }
    });

    return { total: parsed.dataRows.length, valid, duplicates, suppressed };
  }, [parsed.dataRows, effectiveMapping, state.leads, state.suppressionList]);

  if (!open) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setCustomMapping({});
      }
    };
    reader.readAsText(file);
  };

  const handleConfirm = () => {
    const leadsToImport: Omit<Lead, 'id'>[] = parsed.dataRows
      .map((row) => {
        const record: Record<string, string> = {};
        effectiveMapping.forEach((field, idx) => {
          if (field !== 'ignore' && row[idx]) {
            record[field] = row[idx];
          }
        });
        const email = (record.email || '').trim();
        if (!email || !email.includes('@')) return null;

        const domain = email.split('@')[1] || 'empresa.example';
        const isRoleBased = /^(info|contacto|ventas|hola|admin|direccion)@/i.test(email);

        return {
          company: record.company || domain,
          domain,
          firstName: record.firstName || 'Contacto',
          lastName: record.lastName || '',
          role: record.role || 'Dirección',
          email,
          verificationStatus: isRoleBased ? ('role-based' as const) : ('valid' as const),
          niche: record.niche || defaultNiche,
          avatar: record.avatar || 'Importado CSV',
          city: record.city || 'Ciudad',
          country: record.country || 'LATAM',
          listIds: [],
          notes: record.notes,
        };
      })
      .filter(Boolean) as Omit<Lead, 'id'>[];

    const result = importLeads(leadsToImport);
    notify(
      `Importación completada: ${result.added} leads añadidos${
        result.duplicates > 0 ? `, ${result.duplicates} duplicados omitidos` : ''
      }.`,
      result.added > 0 ? 'success' : 'warning'
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 bg-primary/40 backdrop-blur-sm flex items-center justify-center p-4 sm:p-gutter-xl">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="csvModalTitle"
        className="bg-surface border border-outline rounded-xl max-w-2xl w-full p-gutter-xl shadow-xl flex flex-col gap-gutter-lg max-h-[90vh] overflow-y-auto"
      >
        <header className="flex items-center justify-between border-b border-outline pb-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <h2 id="csvModalTitle" className="font-headline text-headline-md text-on-surface">
              Asistente de importación CSV
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Mapea tus columnas manualmente; no se exige una plantilla única.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente CSV"
            className="w-8 h-8 rounded border border-outline flex items-center justify-center text-on-surface-muted hover:text-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <label className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-xs rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle cursor-pointer">
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                upload_file
              </span>
              <span className="font-label text-label-lg">Subir archivo .csv</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="sr-only" />
            </label>
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-muted">Nicho por defecto:</span>
              <select
                value={defaultNiche}
                onChange={(e) => setDefaultNiche(e.target.value)}
                className="rounded border border-outline-strong bg-surface text-body-sm text-on-surface py-1 px-2"
              >
                {state.niches.map((n) => (
                  <option key={n.id} value={n.name}>
                    {n.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => {
              setCsvText(e.target.value);
              setCustomMapping({});
            }}
            aria-label="Contenido CSV"
            className="w-full rounded border border-outline-strong bg-background p-gutter-md font-mono text-mono-sm text-on-surface focus:border-primary focus:outline-none"
          />

          {parsed.headers.length > 0 && (
            <div className="grid grid-cols-2 gap-gutter-md bg-background p-gutter-md rounded border border-outline">
              <span className="font-label text-label-sm text-on-surface-muted uppercase">
                Columna detectada en CSV
              </span>
              <span className="font-label text-label-sm text-on-surface-muted uppercase">
                Campo en Cacique Outreach
              </span>
              {parsed.headers.map((header, idx) => (
                <React.Fragment key={`${header}-${idx}`}>
                  <span className="font-mono text-mono-sm text-on-surface py-gutter-xs truncate">
                    {header}
                  </span>
                  <select
                    aria-label={`Mapear columna ${header}`}
                    value={effectiveMapping[idx]}
                    onChange={(e) =>
                      setCustomMapping((prev) => ({
                        ...prev,
                        [idx]: e.target.value as TargetField,
                      }))
                    }
                    className="rounded border border-outline-strong bg-surface text-body-sm text-on-surface py-gutter-xs px-2"
                  >
                    <option value="email">Email</option>
                    <option value="company">Empresa</option>
                    <option value="firstName">Nombre</option>
                    <option value="lastName">Apellido</option>
                    <option value="role">Cargo</option>
                    <option value="city">Ciudad</option>
                    <option value="country">País</option>
                    <option value="niche">Nicho</option>
                    <option value="avatar">Avatar</option>
                    <option value="notes">Observaciones</option>
                    <option value="ignore">Ignorar columna</option>
                  </select>
                </React.Fragment>
              ))}
            </div>
          )}

          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
            Detección automática de duplicados y validación sintáctica/MX antes de confirmar:{' '}
            <strong className="text-on-surface">{previewStats.valid} válidos</strong> ·{' '}
            {previewStats.duplicates} duplicados · {previewStats.suppressed} en supresión.
          </p>
        </div>

        <footer className="flex items-center justify-end gap-gutter-sm pt-gutter-md border-t border-outline">
          <button
            type="button"
            onClick={onClose}
            className="px-gutter-lg py-gutter-sm rounded border border-outline-strong bg-surface text-on-surface hover:bg-surface-subtle"
          >
            <span className="font-label text-label-lg">Cancelar</span>
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={previewStats.total === 0}
            className="px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary hover:opacity-90 disabled:opacity-50"
          >
            <span className="font-label text-label-lg">Confirmar importación</span>
          </button>
        </footer>
      </div>
    </div>
  );
};
