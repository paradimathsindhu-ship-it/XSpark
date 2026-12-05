import { useState } from 'react';
import { PortalShell } from '../components/PortalShell';
import { SafeImage } from '../components/SafeImage';
import { PRESCRIPTION_SCAN_SAMPLE_IMG } from '../data/safemedSeed';
import type {
  AppScreen,
  DatabaseStatus,
  MedicineRecord,
  PrescriptionRecord,
  QuickLookupResult,
} from '../types/safemed';
import { downloadClinicalReport } from '../utils/reportExport';

interface ClinicalDashboardProps {
  activeRx: PrescriptionRecord;
  selectedMedicineId: string;
  databaseStatus: DatabaseStatus | null;
  onSelectMedicine: (medicineId: string) => void;
  onOpenMedicineDetails: (medicineId: string) => void;
  onOpenSqlMedicine: (medicine: MedicineRecord) => void;
  onToggleChecklist: (rxId: string, itemId: string) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function ClinicalDashboard({
  activeRx,
  selectedMedicineId,
  databaseStatus,
  onSelectMedicine,
  onOpenMedicineDetails,
  onOpenSqlMedicine,
  onToggleChecklist,
  onNavigate,
}: ClinicalDashboardProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [exportBannerVisible, setExportBannerVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [lookupResult, setLookupResult] = useState<QuickLookupResult | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const selectedMed: MedicineRecord =
    activeRx.medicines.find((m) => m.id === selectedMedicineId) || activeRx.medicines[0];

  const handleQuickLookup = async (value: string) => {
    setSearchQuery(value);
    setLookupError(null);
    const q = value.trim().toLowerCase();
    if (!q) {
      setLookupResult(null);
      return;
    }

    if (databaseStatus?.loaded && q.length >= 2) {
      try {
        const res = await fetch(`/api/database/search?q=${encodeURIComponent(value.trim())}&limit=1`);
        if (res.ok) {
          const data = (await res.json()) as { results?: MedicineRecord[] };
          const top = data.results?.[0];
          if (top) {
            const severity: 'warning' | 'error' | 'match' =
              top.statusTag === 'Pregnancy Risk'
                ? 'error'
                : top.statusTag === 'LASA Alert' || top.statusTag === 'Cannot Verify'
                  ? 'warning'
                  : 'match';
            setLookupResult({
              title: `${top.name} · ${top.genericSalt}`,
              description: `${top.strength} · ${top.routeForm} · ${top.lasaSummary}`,
              badge: `Team-checked · ${top.statusTag}`,
              severity,
              similarityPercent: top.lasaSimilarityScore,
              source: 'team-checked',
              matchedMedicine: top,
            });
            return;
          }
        }
      } catch {
        // Fall through to local/Enter lookup
      }
    }


    setLookupResult({
      title: `Database Check: ${value.trim()}`,
      description: databaseStatus?.loaded
        ? 'No team-checked match yet. Press Enter for a deterministic lookup result.'
        : 'Press Enter for a deterministic team-checked lookup (unknown names cannot be verified).',
      badge: 'Ready to Check',
      severity: 'warning',
      similarityPercent: 18,
    });
  };

  const handleSubmitLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    setLookupLoading(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/lookup-medicine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to look up medicine.');
      }
      setLookupResult(data);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Unable to reach the team-checked lookup.');
    } finally {
      setLookupLoading(false);
    }
  };

  const handleDownloadReport = () => {
    downloadClinicalReport(activeRx);
    setExportBannerVisible(true);
  };

  const riskDashOffset = Math.max(12, Math.round(201 - (selectedMed.riskScore / 100) * 201));
  const simBarWidth = `${Math.min(100, Math.max(12, selectedMed.lasaSimilarityScore))}%`;

  const riskColorClass =
    selectedMed.riskLevel === 'Elevated'
      ? 'text-light-error'
      : selectedMed.riskLevel === 'Moderate'
        ? 'text-warning'
        : 'text-light-tertiary';

  const simBarColorClass =
    selectedMed.lasaSimilarityScore >= 70
      ? 'bg-warning'
      : selectedMed.statusTag === 'Pregnancy Risk'
        ? 'bg-light-error'
        : 'bg-light-tertiary';

  const lasaFlaggedMed = activeRx.medicines.find((m) => m.statusTag === 'LASA Alert');
  const pregFlaggedMed = activeRx.medicines.find(
    (m) => m.statusTag === 'Pregnancy Risk' || m.pregnancyCategory.includes('X')
  );

  return (
    <PortalShell
      activeScreen="dashboard"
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
                  Prescription Safety Analysis
                </h1>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface tabular-nums whitespace-nowrap">
                  Rx #{activeRx.rxId}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Patient: {activeRx.patientName} ({activeRx.patientAge} yrs) · {activeRx.prescriberName} ·{' '}
                {activeRx.clinicName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <form onSubmit={handleSubmitLookup} className="relative">
              <span
                className="material-symbols-outlined text-light-on-surface-variant text-title-md absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="quick-search-input"
                type="search"
                value={searchQuery}
                onChange={(e) => handleQuickLookup(e.target.value)}
                placeholder="Check medicine name..."
                aria-label="Check medicine name for LASA similarity"
                className="pl-10 pr-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-body-sm font-body text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary w-56 sm:w-64"
              />
            </form>

            <button
              type="button"
              onClick={handleDownloadReport}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                download
              </span>
              <span className="font-label text-label-lg">Download Medical Report</span>
            </button>
          </div>
        </div>
      }
    >
      <main
        id="overview"
        className="flex-1 p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto"
      >
        {/* Export Toast Banner */}
        {exportBannerVisible && (
          <div
            role="status"
            className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-tertiary-container text-light-on-tertiary-container border border-light-tertiary/30"
          >
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-label text-label-lg">
                Clinical Safety Report #{activeRx.reportId} generated and ready for pharmacist sign-off.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExportBannerVisible(false)}
              aria-label="Dismiss notification"
              className="text-light-on-tertiary-container hover:opacity-80 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        {/* Quick Search Lookup Result */}
        {(lookupResult || lookupLoading || lookupError) && (
          <div className="p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-primary/40 shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-light-primary text-title-lg" aria-hidden="true">
                science
              </span>
              <div>
                <p className="font-title text-title-sm text-light-on-surface">
                  {lookupLoading ? 'Checking team-checked records...' : lookupResult?.title || 'Lookup Notice'}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {lookupError
                    ? lookupError
                    : lookupLoading
                      ? 'Checking exact/root brand records and near-name traps deterministically.'
                      : lookupResult?.description}
                </p>
              </div>
            </div>
            {lookupResult && !lookupLoading && (
              <div className="flex items-center gap-gutter-sm">
                {lookupResult.matchedMedicine && (
                  <button
                    type="button"
                    onClick={() => onOpenSqlMedicine(lookupResult.matchedMedicine!)}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                      medication
                    </span>
                    <span>Inspect Record</span>
                  </button>
                )}
                <span
                  className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${
                    lookupResult.severity === 'warning'
                      ? 'bg-warning-container text-on-warning-container'
                      : lookupResult.severity === 'error'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-tertiary-container text-light-on-tertiary-container'
                  }`}
                >
                  {lookupResult.badge}
                </span>
              </div>
            )}
          </div>
        )}

        {/* Top Glanceable KPI Row */}
        <section aria-label="Key safety metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-label text-label-md text-light-on-surface-variant whitespace-nowrap">
                Extracted Medicines
              </p>
              <div className="w-9 h-9 rounded-sm bg-glow-blue flex items-center justify-center text-light-primary shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  medication
                </span>
              </div>
            </div>
            <div>
              <p className="font-headline text-headline-md text-light-on-surface tabular-nums">
                {activeRx.medicines.length}
              </p>
              <p className="font-body text-body-sm text-light-tertiary">
                {activeRx.ocrConfidence > 0 ? `${activeRx.ocrConfidence}% sample confidence` : 'Names entered/confirmed; image OCR not run'}
              </p>
            </div>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-label text-label-md text-light-on-surface-variant whitespace-nowrap">
                LASA Alerts
              </p>
              <div className="w-9 h-9 rounded-sm bg-warning-container flex items-center justify-center text-on-warning-container shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  compare_arrows
                </span>
              </div>
            </div>
            <div>
              <p className="font-headline text-headline-md text-warning tabular-nums">
                {activeRx.lasaAlertCount}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {lasaFlaggedMed
                  ? `${lasaFlaggedMed.name.split(' ')[0]} (${lasaFlaggedMed.lasaSimilarityScore}%)`
                  : 'No LASA alerts'}
              </p>
            </div>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-label text-label-md text-light-on-surface-variant whitespace-nowrap">
                Pregnancy Flags
              </p>
              <div className="w-9 h-9 rounded-sm bg-light-error-container flex items-center justify-center text-light-on-error-container shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  pregnant_woman
                </span>
              </div>
            </div>
            <div>
              <p className="font-headline text-headline-md text-light-error tabular-nums">
                {activeRx.pregnancyFlagCount}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant truncate">
                {pregFlaggedMed
                  ? `${pregFlaggedMed.pregnancyCategory} · ${pregFlaggedMed.name.split(' ')[0]}`
                  : 'No Category X flags'}
              </p>
            </div>
          </article>

          <article className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <p className="font-label text-label-md text-light-on-surface-variant whitespace-nowrap">
                Overall Risk Score
              </p>
              <div className="w-9 h-9 rounded-sm bg-glow-teal flex items-center justify-center text-light-secondary shrink-0">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  speed
                </span>
              </div>
            </div>
            <div>
              <p className="font-headline text-headline-md text-light-primary tabular-nums">
                {activeRx.overallRiskScore} / 100
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {activeRx.overallRiskLevel} · {activeRx.status}
              </p>
            </div>
          </article>
        </section>

        {/* Primary 3-Column Clinical Workspace */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left Column: Uploaded Prescription Image Viewer */}
          <div
            id="prescription-viewer"
            className="lg:col-span-4 flex flex-col gap-gutter-md p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-md text-light-on-surface">Prescription Scan</h2>
              <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container text-light-on-tertiary-container">
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  document_scanner
                </span>
                <span className="font-label text-label-md">OCR Ready</span>
              </span>
            </div>

            <div className="rounded-md overflow-hidden border border-light-outline-variant/50 bg-light-surface-container-low">
              <SafeImage
                src={activeRx.imageUrl || PRESCRIPTION_SCAN_SAMPLE_IMG}
                alt="Uploaded prescription sheet showing handwritten medicine lines"
                className="w-full h-72 object-cover"
                fallbackIcon="document_scanner"
                fallbackLabel="Manual Prescription Intake"
              />
            </div>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/40 flex flex-col gap-gutter-xs">
              <p className="font-label text-label-md text-light-on-surface">Extracted OCR Lines</p>
              {activeRx.extractedOcrLines.map((line) => (
                <p key={line} className="font-mono text-mono-sm text-light-on-surface-variant">
                  {line}
                </p>
              ))}
            </div>
          </div>

          {/* Center Column: Medicine List & LASA Similarity Engine */}
          <div id="lasa-alerts" className="lg:col-span-4 flex flex-col gap-gutter-md">
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-title text-title-md text-light-on-surface">Medicine List</h2>
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Select to inspect
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {activeRx.medicines.map((med) => {
                  const isSelected = med.id === selectedMed.id;
                  const cardTone =
                    med.statusTag === 'LASA Alert'
                      ? 'bg-warning-container/40 border-warning/40 hover:bg-warning-container/60'
                      : med.statusTag === 'Pregnancy Risk'
                        ? 'bg-light-error-container/40 border-light-error/30 hover:bg-light-error-container/60'
                        : 'bg-light-surface-container-low border-light-outline-variant/50 hover:bg-light-surface-container';

                  const badgeTone =
                    med.statusTag === 'LASA Alert'
                      ? 'bg-warning-container text-on-warning-container'
                      : med.statusTag === 'Pregnancy Risk'
                        ? 'bg-light-error-container text-light-on-error-container'
                        : 'bg-light-tertiary-container text-light-on-tertiary-container';

                  return (
                    <button
                      key={med.id}
                      type="button"
                      onClick={() => onSelectMedicine(med.id)}
                      className={`text-left p-gutter-md rounded-md border transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary cursor-pointer ${cardTone} ${
                        isSelected ? 'ring-2 ring-light-primary/60' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                        <span className="font-label text-label-lg text-light-on-surface whitespace-nowrap truncate">
                          {med.name}
                        </span>
                        <span
                          className={`shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${badgeTone}`}
                        >
                          {med.statusTag}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {med.genericSalt} · {med.therapeuticClass}
                      </p>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => onOpenMedicineDetails(selectedMed.id)}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant hover:bg-light-surface-container font-label text-label-md transition-colors cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  medication
                </span>
                <span>Inspect Full Monograph: {selectedMed.name}</span>
              </button>
            </div>

            {/* LASA Similarity Comparison Card */}
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-xs">
                  <span className="material-symbols-outlined text-warning text-title-md" aria-hidden="true">
                    compare_arrows
                  </span>
                  <h3 className="font-title text-title-md text-light-on-surface">
                    Similarity Alert
                  </h3>
                </div>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container tabular-nums whitespace-nowrap">
                  {selectedMed.lasaSimilarityScore}% Match
                </span>
              </div>

              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                {selectedMed.lasaSummary}
              </p>

              <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                <div
                  className={`h-2 rounded-full transition-all duration-300 ${simBarColorClass}`}
                  style={{ width: simBarWidth }}
                />
              </div>
            </div>
          </div>

          {/* Right Column: Risk Gauge, Pregnancy Warning & Safety Recommendations */}
          <div id="safety-report" className="lg:col-span-4 flex flex-col gap-gutter-md">
            {/* Risk Score Gauge */}
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex items-center justify-between gap-gutter-md">
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                  Selected Medicine Risk
                </p>
                <p className={`font-headline text-headline-md tabular-nums ${riskColorClass}`}>
                  {selectedMed.riskLevel} · {selectedMed.riskScore}
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {selectedMed.riskReason}
                </p>
              </div>
              <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80" aria-hidden="true">
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    className="text-light-surface-variant"
                  />
                  <circle
                    cx="40"
                    cy="40"
                    r="32"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="7"
                    strokeDasharray="201"
                    strokeDashoffset={riskDashOffset}
                    strokeLinecap="round"
                    className={riskColorClass}
                  />
                </svg>
                <span className="absolute font-mono text-mono-md text-light-on-surface tabular-nums">
                  {selectedMed.riskScore}
                </span>
              </div>
            </div>

            {/* Pregnancy Warning Card */}
            <div className="p-gutter-lg rounded-lg bg-light-error-container/50 border border-light-error/30">
              <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                <span
                  className="material-symbols-outlined text-light-error text-title-md"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  pregnant_woman
                </span>
                <h3 className="font-title text-title-sm text-light-on-error-container whitespace-nowrap">
                  Pregnancy · {selectedMed.pregnancyCategory}
                </h3>
              </div>
              <p className="font-body text-body-sm text-light-on-error-container">
                {selectedMed.pregnancySummary}
              </p>
            </div>

            {/* Safety Recommendations Checklist */}
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-light-primary text-title-md" aria-hidden="true">
                  clinical_notes
                </span>
                <h3 className="font-title text-title-md text-light-on-surface">
                  Pharmacist Sign-Off
                </h3>
              </div>

              {activeRx.checklist.map((item) => (
                <label key={item.id} className="flex items-center gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleChecklist(activeRx.rxId, item.id)}
                    className="shrink-0 rounded-sm border-light-outline text-light-primary focus:ring-light-primary"
                  />
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {item.text}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </section>
      </main>
    </PortalShell>
  );
}
