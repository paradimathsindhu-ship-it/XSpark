import { useState } from 'react';
import { PortalShell } from '../components/PortalShell';
import type { AppScreen, DatabaseStatus, MedicineRecord, PrescriptionRecord } from '../types/safemed';

interface MedicineDetailsProps {
  activeRx: PrescriptionRecord;
  selectedMedicineId: string;
  customMedicine: MedicineRecord | null;
  databaseStatus: DatabaseStatus | null;
  onSelectMedicine: (medicineId: string) => void;
  onCustomMedicineLoaded: (medicine: MedicineRecord | null) => void;
  onNavigate: (screen: AppScreen) => void;
}

export function MedicineDetails({
  activeRx,
  selectedMedicineId,
  customMedicine,
  databaseStatus,
  onSelectMedicine,
  onCustomMedicineLoaded,
  onNavigate,
}: MedicineDetailsProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [verifyToastText, setVerifyToastText] = useState<string | null>(null);
  const [lookupInput, setLookupInput] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);

  const rxMed =
    activeRx.medicines.find((m) => m.id === selectedMedicineId) || activeRx.medicines[0];
  const med = customMedicine || rxMed;

  const handleSelectRxMedicine = (id: string) => {
    onCustomMedicineLoaded(null);
    onSelectMedicine(id);
    setVerifyToastText(null);
  };

  const handleLookupMonograph = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = lookupInput.trim();
    if (!query) return;

    setIsLookingUp(true);
    setLookupError(null);
    try {
      const res = await fetch('/api/medicine-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicineName: query }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to check medicine in team-checked records.');
      }
      onCustomMedicineLoaded(data);
      setVerifyToastText(null);
    } catch (err) {
      setLookupError(err instanceof Error ? err.message : 'Team-checked lookup failed.');
    } finally {
      setIsLookingUp(false);
    }
  };

  const handleConfirmVerify = () => {
    setVerifyToastText(`${med.name} ingredient record noted for Rx #${activeRx.rxId}. Confirm with a pharmacist before dispensing.`);
  };

  const pregAttrTone = med.pregnancyCategory.includes('X')
    ? 'text-light-error'
    : med.pregnancyCategory.includes('B')
      ? 'text-light-tertiary'
      : 'text-warning';

  return (
    <PortalShell
      activeScreen="medicine-details"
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
            <button
              type="button"
              onClick={() => onNavigate('analysis-result')}
              aria-label="Back to Analysis Result"
              className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_back
              </span>
            </button>
            <div>
              <div className="flex items-center gap-gutter-sm">
                <h1 className="font-headline text-headline-sm text-light-on-surface">
                  {med.name}
                </h1>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface whitespace-nowrap">
                  Rx #{activeRx.rxId}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Team-checked ingredient record, near-name traps, and cannot-verify clinical fields.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <form onSubmit={handleLookupMonograph} className="relative">
              <span
                className="material-symbols-outlined text-light-on-surface-variant text-title-md absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={lookupInput}
                onChange={(e) => setLookupInput(e.target.value)}
                placeholder="Lookup any medicine..."
                aria-label="Lookup medicine in team-checked records"
                className="pl-10 pr-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-body-sm font-body text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary w-52 sm:w-60"
              />
            </form>

            <button
              type="button"
              onClick={handleConfirmVerify}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                verified
              </span>
              <span className="font-label text-label-lg">Confirm Ingredient Record</span>
            </button>
          </div>
        </div>
      }
    >
      <main
        id="medicine-detail"
        className="flex-1 p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto"
      >
        {/* Verification Toast */}
        {verifyToastText && (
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
              <span className="font-label text-label-lg">{verifyToastText}</span>
            </div>
            <button
              type="button"
              onClick={() => setVerifyToastText(null)}
              aria-label="Dismiss notification"
              className="text-light-on-tertiary-container hover:opacity-80 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        {/* Loading or Error Banner for Custom Lookup */}
        {isLookingUp && (
          <div
            role="status"
            className="p-gutter-md rounded-md bg-glow-blue/40 border border-light-primary/30 font-label text-label-lg text-light-primary"
          >
            {`Checking team-checked records for "${lookupInput}"...`}
          </div>
        )}

        {lookupError && (
          <div
            role="alert"
            className="p-gutter-md rounded-md bg-light-error-container text-light-on-error-container font-label text-label-lg"
          >
            {lookupError}
          </div>
        )}

        {/* Medicine Identity & Tall-Man Card */}
        <section className="p-gutter-xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm flex flex-col gap-gutter-lg">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <div className="w-16 h-16 rounded-lg bg-glow-blue text-light-primary flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  medication
                </span>
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-gutter-sm mb-gutter-xs">
                  <h2 className="font-headline text-headline-md text-light-on-surface">
                    {med.name}
                  </h2>
                  <span className="font-mono text-mono-md px-gutter-sm py-gutter-xs rounded-sm bg-light-surface-container-low text-light-primary">
                    {med.tallManName}
                  </span>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Generic Salt: {med.genericSalt} · {med.therapeuticClass} · {med.routeForm}
                </p>
              </div>
            </div>

            {/* Quick Switcher between Rx Medicines */}
            <div
              className="flex flex-wrap items-center gap-gutter-xs"
              role="tablist"
              aria-label="Switch prescribed medicine"
            >
              {activeRx.medicines.map((item) => {
                const isSelected = !customMedicine && item.id === med.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectRxMedicine(item.id)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Key Clinical Attributes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/40">
            <div className="p-gutter-md rounded-md bg-light-surface-container-low">
              <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                Prescribed Dosage
              </p>
              <p className="font-title text-title-sm text-light-on-surface">{med.dosageSchedule}</p>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low">
              <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                Max Daily Limit
              </p>
              <p className="font-title text-title-sm text-light-on-surface tabular-nums">
                {med.maxDailyLimit}
              </p>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low">
              <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                Pregnancy Category
              </p>
              <p className={`font-title text-title-sm ${pregAttrTone}`}>
                {med.pregnancyCategory}
              </p>
            </div>
            <div className="p-gutter-md rounded-md bg-light-surface-container-low">
              <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                Administration
              </p>
              <p className="font-title text-title-sm text-light-on-surface">{med.administration}</p>
            </div>
          </div>
        </section>

        {/* Two-Column Deep Clinical Reference */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left 7 Columns: LASA Pairs + Interactions & Counseling */}
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Look-Alike & Sound-Alike Pairs */}
            <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined text-warning text-title-lg" aria-hidden="true">
                    compare_arrows
                  </span>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    LASA Confusion Pairs
                  </h2>
                </div>
                <span className="px-gutter-md py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap">
                  {med.lasaPairs.length}{' '}
                  {med.lasaPairs.length === 1 ? 'Identified Pair' : 'High-Risk Pairs'}
                </span>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                {med.lasaPairs.map((pair, idx) => (
                  <div
                    key={pair.name}
                    className={`p-gutter-md rounded-md border flex flex-wrap items-center justify-between gap-gutter-md ${
                      idx === 0 && pair.matchPercent >= 70
                        ? 'bg-warning-container/30 border-warning/30'
                        : 'bg-light-surface-container-low border-light-outline-variant/40'
                    }`}
                  >
                    <div className="max-w-lg">
                      <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                        <span className="font-title text-title-sm text-light-on-surface">
                          {pair.name}
                        </span>
                        <span
                          className={`font-mono text-mono-sm ${
                            pair.matchPercent >= 70 ? 'text-warning' : 'text-light-primary'
                          }`}
                        >
                          {pair.tallMan}
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {pair.description}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full tabular-nums whitespace-nowrap ${
                        pair.matchPercent >= 70
                          ? 'bg-warning-container text-on-warning-container'
                          : 'bg-light-surface-container-high text-light-on-surface'
                      }`}
                    >
                      {pair.matchPercent}% Match
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* Drug Interactions & Counseling */}
            <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div>
                <h3 className="font-title text-title-md text-light-on-surface mb-gutter-sm">
                  Major Drug Interactions
                </h3>
                <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-surface-variant">
                  {med.interactions.map((inter) => (
                    <li key={inter.drug} className="flex items-start gap-gutter-xs">
                      <span
                        className="material-symbols-outlined text-warning text-title-sm shrink-0"
                        aria-hidden="true"
                      >
                        bolt
                      </span>
                      <span>
                        <strong className="text-light-on-surface">{inter.drug}:</strong> {inter.note}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="font-title text-title-md text-light-on-surface mb-gutter-sm">
                  Patient Counseling
                </h3>
                <ul className="flex flex-col gap-gutter-xs font-body text-body-sm text-light-on-surface-variant">
                  {med.counseling.map((point) => (
                    <li key={point} className="flex items-start gap-gutter-xs">
                      <span
                        className="material-symbols-outlined text-light-tertiary text-title-sm shrink-0"
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Right 5 Columns: Pregnancy, Lactation & Organ Safety */}
          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <section className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-light-error text-title-lg"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  pregnant_woman
                </span>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  Pregnancy &amp; Organ Safety
                </h2>
              </div>

              <div className="flex flex-col gap-gutter-sm">
                <div className="p-gutter-md rounded-md bg-light-surface-container-low flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    1st &amp; 2nd Trimester
                  </span>
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${
                      med.pregnancyT12.includes('Contraindicated') || med.pregnancyT12.includes('X')
                        ? 'bg-light-error-container text-light-on-error-container'
                        : med.pregnancyT12.includes('Safe')
                          ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                          : 'bg-warning-container text-on-warning-container'
                    }`}
                  >
                    {med.pregnancyT12}
                  </span>
                </div>

                <div className="p-gutter-md rounded-md bg-light-error-container/40 border border-light-error/30 flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-error-container">
                    3rd Trimester
                  </span>
                  <span
                    className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${
                      med.pregnancyT3.includes('Safe')
                        ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    {med.pregnancyT3}
                  </span>
                </div>

                <div className="p-gutter-md rounded-md bg-light-surface-container-low flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">Lactation</span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface font-label text-label-md whitespace-nowrap">
                    {med.lactation}
                  </span>
                </div>

                <div className="p-gutter-md rounded-md bg-light-surface-container-low flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-lg text-light-on-surface">
                    Renal / Hepatic
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container font-label text-label-md whitespace-nowrap">
                    {med.renalHepatic}
                  </span>
                </div>
              </div>
            </section>

            {/* AI Clinical Summary (Corner Card) */}
            <section
              aria-label="AI Clinical Summary"
              className="p-gutter-xl rounded-lg bg-glow-blue/35 border border-light-primary/25 shadow-sm flex flex-col gap-gutter-md"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-light-primary text-title-lg"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    auto_awesome
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface whitespace-nowrap">
                    AI Summary
                  </h2>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-md border border-light-primary/20 whitespace-nowrap">
                  Pharmacist Brief
                </span>
              </div>

              {/* Database Verification or AI Fallback Note */}
              {med.databaseSource && !med.isFallbackAiSummary ? (
                <div
                  role="note"
                  className="px-gutter-md py-gutter-sm rounded-md bg-light-tertiary-container/60 border border-light-tertiary/30 flex items-start gap-gutter-sm"
                >
                  <span
                    className="material-symbols-outlined text-light-tertiary text-title-sm shrink-0 mt-0.5"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    database
                  </span>
                  <p className="font-label text-label-md text-light-on-tertiary-container text-pretty">
                    Verified SQL Database Record loaded directly from{' '}
                    <span className="font-mono">{med.databaseSource}</span>.
                  </p>
                </div>
              ) : (
                <div
                  role="note"
                  className="px-gutter-md py-gutter-sm rounded-md bg-light-error-container/35 border border-light-error/30 flex items-start gap-gutter-sm"
                >
                  <span
                    className="material-symbols-outlined text-light-error text-title-sm shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    info
                  </span>
                  <p className="font-label text-label-md text-light-error text-pretty">
                    Note: If the prescribed medicine is not present in our database, this AI summary
                    is generated as a fallback — please verify with a licensed pharmacist before
                    dispensing.
                  </p>
                </div>
              )}

              <p className="font-body text-body-sm text-light-on-surface text-pretty">
                {med.aiSummary}
              </p>

              <div className="grid grid-cols-2 gap-gutter-sm pt-gutter-xs border-t border-light-primary/15">
                <div className="p-gutter-sm rounded-md bg-light-surface-container-lowest/80">
                  <p className="font-label text-label-md text-light-on-surface-variant">Half-Life</p>
                  <p className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {med.halfLife}
                  </p>
                </div>
                <div className="p-gutter-sm rounded-md bg-light-surface-container-lowest/80">
                  <p className="font-label text-label-md text-light-on-surface-variant">Onset</p>
                  <p className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                    {med.onset}
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </PortalShell>
  );
}
