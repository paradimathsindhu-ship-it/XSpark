import { useEffect, useState } from 'react';
import { PortalShell } from '../components/PortalShell';
import type { AppScreen, DatabaseStatus, MedicineRecord } from '../types/safemed';

interface DatabaseManagerProps {
  databaseStatus: DatabaseStatus | null;
  onDatabaseUpdated: (status: DatabaseStatus) => void;
  onOpenSqlMedicine: (medicine: MedicineRecord) => void;
  onNavigate: (screen: AppScreen) => void;
}

interface TablePreviewData {
  columns: string[];
  rows: Record<string, string | number | boolean | null>[];
  total: number;
}

export function DatabaseManager({
  databaseStatus,
  onDatabaseUpdated,
  onOpenSqlMedicine,
  onNavigate,
}: DatabaseManagerProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [medSearch, setMedSearch] = useState('');
  const [medResults, setMedResults] = useState<MedicineRecord[]>([]);
  const [searchingMeds, setSearchingMeds] = useState(false);

  const [selectedTable, setSelectedTable] = useState<string>('');
  const [tableSearch, setTableSearch] = useState('');
  const [tablePreview, setTablePreview] = useState<TablePreviewData | null>(null);
  const [loadingTable, setLoadingTable] = useState(false);

  // Keep selectedTable in sync when a database is loaded
  useEffect(() => {
    if (databaseStatus?.loaded && databaseStatus.tables.length > 0) {
      setSelectedTable((prev) =>
        databaseStatus.tables.some((t) => t.name === prev) ? prev : databaseStatus.tables[0].name
      );
    } else {
      setSelectedTable('');
      setTablePreview(null);
      setMedResults([]);
    }
  }, [databaseStatus]);

  // Search indexed medicines from SQL database
  useEffect(() => {
    if (!databaseStatus?.loaded) {
      setMedResults([]);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setSearchingMeds(true);
      try {
        const res = await fetch(
          `/api/database/search?q=${encodeURIComponent(medSearch.trim())}&limit=24`
        );
        if (!res.ok) return;
        const data = (await res.json()) as { results?: MedicineRecord[] };
        if (!cancelled) {
          setMedResults(data.results || []);
        }
      } catch {
        // Ignore transient search errors
      } finally {
        if (!cancelled) setSearchingMeds(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [databaseStatus?.loaded, databaseStatus?.importedAt, medSearch]);

  // Fetch raw SQL table preview
  useEffect(() => {
    if (!databaseStatus?.loaded || !selectedTable) {
      setTablePreview(null);
      return;
    }

    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingTable(true);
      try {
        const res = await fetch(
          `/api/database/table/${encodeURIComponent(selectedTable)}?q=${encodeURIComponent(
            tableSearch.trim()
          )}&limit=30`
        );
        if (!res.ok) return;
        const data = (await res.json()) as TablePreviewData;
        if (!cancelled) setTablePreview(data);
      } catch {
        // Ignore transient errors
      } finally {
        if (!cancelled) setLoadingTable(false);
      }
    }, 150);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [databaseStatus?.loaded, databaseStatus?.importedAt, selectedTable, tableSearch]);

  const roleBadgeLabel = (role: string) => {
    if (role === 'medicines') return 'Medicines';
    if (role === 'lasa_pairs') return 'LASA Pairs';
    if (role === 'interactions') return 'Interactions';
    if (role === 'pregnancy') return 'Pregnancy';
    return 'Reference';
  };

  return (
    <PortalShell
      activeScreen="database"
      onNavigate={onNavigate}
      mobileMenuOpen={mobileMenuOpen}
      header={
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                menu
              </span>
            </button>
            <div>
              <div className="flex items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-sm text-light-on-surface">
                  Team-Checked Records
                </h1>
                <span
                  className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full whitespace-nowrap ${
                    databaseStatus?.loaded
                      ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                      : 'bg-light-secondary-container/60 text-light-on-secondary-container'
                  }`}
                >
                  {databaseStatus?.loaded ? 'Read-Only Dataset' : 'Loading Dataset'}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Read-only compact extract of team-checked records. Raw SQL and unverified
                discovery records are not bundled and never decide a verdict.
              </p>
            </div>
          </div>

          <span className="font-label text-label-md text-light-on-surface-variant">
            No import · no raw SQL · unverified never verdict
          </span>
        </div>
      }
    >
      <main className="flex-1 p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto">
        <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-lg text-light-on-surface">How this dataset is used</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Only the team-checked records below may decide STOP / AMBIGUOUS / MATCHES / CANNOT VERIFY.
            Unknown names cannot be verified. Ingredient match is not a safety guarantee.
          </p>
        </section>

        {/* Team-checked dataset KPIs */}
        {databaseStatus?.loaded && (
          <>
            <section
              aria-label="Imported database metrics"
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md"
            >
              <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-xs">
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Dataset
                </p>
                <p
                  className="font-title text-title-md text-light-on-surface truncate"
                  title={databaseStatus.sourceFileName || ''}
                >
                  {databaseStatus.sourceFileName}
                </p>
                <p className="font-body text-body-sm text-light-tertiary">
                  Compact factual extract
                </p>
              </article>

              <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-xs">
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Indexed Medicines
                </p>
                <p className="font-headline text-headline-md text-light-primary tabular-nums">
                  {databaseStatus.medicineCount.toLocaleString()}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Searchable across SafeMed
                </p>
              </article>

              <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-xs">
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Tables &amp; Rows
                </p>
                <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                  {databaseStatus.totalTables} · {databaseStatus.totalRows.toLocaleString()}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Team-checked records only
                </p>
              </article>

              <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-xs">
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Ambiguous Brand Names
                </p>
                <p className="font-headline text-headline-md text-warning tabular-nums">
                  {(databaseStatus.lasaPairCount + databaseStatus.interactionCount).toLocaleString()}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Same name, multiple ingredient sets · interactions cannot verify
                </p>
              </article>
            </section>

            {/* Searchable Medicine Directory */}
            <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Search Team-Checked Medicines
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Click any medicine to open its team-checked ingredient record and near-name traps.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <span
                    className="material-symbols-outlined text-light-on-surface-variant text-title-md absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={medSearch}
                    onChange={(e) => setMedSearch(e.target.value)}
                    placeholder="Filter by brand, salt, or class..."
                    className="w-full pl-10 pr-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant text-body-sm font-body text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </div>

              {searchingMeds ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-gutter-md">
                  Searching team-checked records...
                </p>
              ) : medResults.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-gutter-md">
                  No matching medicines found for &ldquo;{medSearch}&rdquo;.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
                  {medResults.map((med) => {
                    const badgeCls =
                      med.statusTag === 'Pregnancy Risk'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : med.statusTag === 'LASA Alert'
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-light-tertiary-container text-light-on-tertiary-container';

                    return (
                      <button
                        key={med.id}
                        type="button"
                        onClick={() => onOpenSqlMedicine(med)}
                        className="text-left p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/50 hover:border-light-primary/60 hover:bg-glow-blue/15 transition-colors flex flex-col justify-between gap-gutter-sm cursor-pointer"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-gutter-sm mb-gutter-xs">
                            <span className="font-title text-title-sm text-light-on-surface">
                              {med.name}
                            </span>
                            <span
                              className={`shrink-0 px-gutter-sm py-0.5 rounded-full font-label text-label-md whitespace-nowrap ${badgeCls}`}
                            >
                              {med.statusTag}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-light-on-surface-variant line-clamp-2">
                            {med.genericSalt} · {med.therapeuticClass}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant/40 text-body-sm">
                          <span className="font-mono text-mono-sm text-light-primary">
                            {med.tallManName}
                          </span>
                          <span className="font-label text-label-md text-light-on-surface-variant">
                            {med.strength} · {med.routeForm}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Raw SQL Table Inspector */}
            <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Team-Checked Table
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Inspect factual fields extracted for the deterministic API.
                  </p>
                </div>
                <input
                  type="search"
                  value={tableSearch}
                  onChange={(e) => setTableSearch(e.target.value)}
                  placeholder="Filter rows in selected table..."
                  className="px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant text-body-sm font-body text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary w-full sm:w-64"
                />
              </div>

              <div className="flex flex-wrap gap-gutter-xs" role="tablist" aria-label="Dataset tables">
                {databaseStatus.tables.map((tbl) => {
                  const active = tbl.name === selectedTable;
                  return (
                    <button
                      key={tbl.name}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedTable(tbl.name)}
                      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md transition-colors cursor-pointer ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                      }`}
                    >
                      <span className="font-mono">{tbl.name}</span>
                      <span className="opacity-80">({tbl.rowCount.toLocaleString()})</span>
                      <span className="text-[11px] opacity-75">· {roleBadgeLabel(tbl.role)}</span>
                    </button>
                  );
                })}
              </div>

              {loadingTable ? (
                <p className="font-body text-body-sm text-light-on-surface-variant py-gutter-md">
                  Loading table rows...
                </p>
              ) : tablePreview && tablePreview.columns.length > 0 ? (
                <div className="overflow-x-auto rounded-md border border-light-outline-variant/50">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-light-surface-container-low border-b border-light-outline-variant/50">
                        {tablePreview.columns.slice(0, 10).map((col) => (
                          <th
                            key={col}
                            className="px-gutter-md py-gutter-sm font-mono text-mono-sm text-light-on-surface whitespace-nowrap"
                          >
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-outline-variant/40">
                      {tablePreview.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-light-surface-container-low/50">
                          {tablePreview.columns.slice(0, 10).map((col) => (
                            <td
                              key={col}
                              className="px-gutter-md py-gutter-sm font-body text-body-sm text-light-on-surface-variant max-w-xs truncate"
                              title={row[col] !== null && row[col] !== undefined ? String(row[col]) : ''}
                            >
                              {row[col] !== null && row[col] !== undefined ? String(row[col]) : '—'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Select a table to inspect its rows.
                </p>
              )}
            </section>
          </>
        )}
      </main>
    </PortalShell>
  );
}
