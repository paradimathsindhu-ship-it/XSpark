import { useState } from 'react';
import { PortalShell } from '../components/PortalShell';
import type { AppScreen, PrescriptionRecord } from '../types/safemed';
import { downloadClinicalReport } from '../utils/reportExport';

interface AnalysisResultProps {
  activeRx: PrescriptionRecord;
  onOpenMedicineDetails: (medicineId: string) => void;
  onSignOffRx: (rxId: string, state: 'approved' | 'flagged') => void;
  onNavigate: (screen: AppScreen) => void;
}

export function AnalysisResult({
  activeRx,
  onOpenMedicineDetails,
  onSignOffRx,
  onNavigate,
}: AnalysisResultProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerText, setBannerText] = useState<string | null>(null);

  const handleAction = (type: 'flag' | 'approve' | 'report') => {
    if (type === 'flag') {
      onSignOffRx(activeRx.rxId, 'flagged');
      setBannerText(
        `Prescription #${activeRx.rxId} flagged for prescriber clarification on clinical safety alerts.`
      );
    } else if (type === 'approve') {
      onSignOffRx(activeRx.rxId, 'approved');
      setBannerText(
        `Prescription #${activeRx.rxId} ingredient records noted by ${activeRx.verifiedBy}. Confirm with a pharmacist before dispensing.`
      );
    } else {
      downloadClinicalReport(activeRx);
      setBannerText(`Medical Safety Report #${activeRx.reportId} compiled and downloaded.`);
    }
  };

  const overallOffset = Math.max(12, Math.round(201 - (activeRx.overallRiskScore / 100) * 201));
  const overallColor =
    activeRx.overallRiskLevel === 'Elevated'
      ? 'text-light-error'
      : activeRx.overallRiskLevel === 'Moderate'
        ? 'text-warning'
        : 'text-light-tertiary';

  const totalFlags = activeRx.lasaAlertCount + activeRx.pregnancyFlagCount;

  return (
    <PortalShell
      activeScreen="analysis-result"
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
                  Prescription Analysis Result
                </h1>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface tabular-nums whitespace-nowrap">
                  Rx #{activeRx.rxId}
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Completed in {activeRx.processingSeconds}s · Patient: {activeRx.patientName} (
                {activeRx.patientAge} yrs) · {activeRx.prescriberName}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low font-label text-label-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                upload_file
              </span>
              <span>New Scan</span>
            </button>

            <button
              type="button"
              onClick={() => handleAction('report')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                download
              </span>
              <span className="font-label text-label-lg">Download Report</span>
            </button>
          </div>
        </div>
      }
    >
      <main
        id="result-overview"
        className="flex-1 p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto"
      >
        {/* Action Confirmation Banner */}
        {bannerText && (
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
              <span className="font-label text-label-lg">{bannerText}</span>
            </div>
            <button
              type="button"
              onClick={() => setBannerText(null)}
              aria-label="Dismiss notification"
              className="text-light-on-tertiary-container hover:opacity-80 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        {/* Hero Verdict Banner */}
        <section className="p-gutter-xl rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-md grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center">
          <div className="lg:col-span-8 flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span
                className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${
                  totalFlags > 0
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-light-tertiary-container text-light-on-tertiary-container'
                }`}
              >
                <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                  {totalFlags > 0 ? 'warning' : 'verified'}
                </span>
                <span>
                  {activeRx.status} · {totalFlags} Clinical {totalFlags === 1 ? 'Flag' : 'Flags'}
                </span>
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {activeRx.medicines.length} Medicines Analyzed
              </span>
            </div>

            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-light-on-surface text-balance">
              {activeRx.headlineVerdict}
            </h2>

            <p className="font-body text-body-md text-light-on-surface-variant max-w-prose text-pretty">
              {activeRx.verdictSummary}
            </p>
          </div>

          <div className="lg:col-span-4 flex items-center justify-start lg:justify-end gap-gutter-lg">
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 flex items-center gap-gutter-md">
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
                    strokeDashoffset={overallOffset}
                    strokeLinecap="round"
                    className={overallColor}
                  />
                </svg>
                <span className="absolute font-mono text-mono-md text-light-on-surface tabular-nums">
                  {activeRx.overallRiskScore}
                </span>
              </div>
              <div>
                <p className="font-label text-label-md text-light-on-surface-variant">
                  Overall Risk Score
                </p>
                <p className={`font-headline text-title-lg whitespace-nowrap ${overallColor}`}>
                  {activeRx.overallRiskLevel} ({activeRx.overallRiskScore}/100)
                </p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {activeRx.overallRiskScore >= 40
                    ? 'Pharmacist review advised'
                    : 'Cleared for dispensing'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Medicine-by-Medicine Analysis Result Cards */}
        <section aria-label="Medicine analysis results" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Medicine-by-Medicine Breakdown
            </h2>
            <span className="font-body text-body-sm text-light-on-surface-variant">
              Ordered by risk severity
            </span>
          </div>

          {activeRx.medicines.map((med, idx) => {
            const isLasa = med.statusTag === 'LASA Alert';
            const isPreg = med.statusTag === 'Pregnancy Risk';

            const borderTone = isLasa
              ? 'border-warning/40'
              : isPreg
                ? 'border-light-error/30'
                : 'border-light-outline-variant/50';

            const iconBoxTone = isLasa
              ? 'bg-warning-container text-on-warning-container'
              : isPreg
                ? 'bg-light-error-container text-light-on-error-container'
                : 'bg-light-tertiary-container text-light-on-tertiary-container';

            const badgeTone = isLasa
              ? 'bg-warning-container text-on-warning-container'
              : isPreg
                ? 'bg-light-error-container text-light-on-error-container'
                : 'bg-light-tertiary-container text-light-on-tertiary-container';

            const actionCardTone = isLasa
              ? 'bg-warning-container/30 border border-warning/30'
              : isPreg
                ? 'bg-light-error-container/30 border border-light-error/30'
                : 'bg-glow-emerald/40 border border-light-tertiary/20';

            const actionLabelTone = isLasa
              ? 'text-on-warning-container'
              : isPreg
                ? 'text-light-on-error-container'
                : 'text-light-tertiary';

            return (
              <article
                key={med.id}
                className={`p-gutter-xl rounded-lg bg-light-surface-container-lowest border ${borderTone} shadow-sm flex flex-col gap-gutter-md`}
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-md">
                    <div
                      className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${iconBoxTone}`}
                    >
                      <span
                        className="material-symbols-outlined text-title-lg"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-hidden="true"
                      >
                        {isLasa ? 'compare_arrows' : isPreg ? 'pregnant_woman' : 'verified_user'}
                      </span>
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <h3 className="font-title text-title-lg text-light-on-surface">
                          {idx + 1}. {med.name}
                        </h3>
                        <span
                          className={`font-mono text-mono-sm ${
                            isLasa || isPreg ? 'text-light-primary' : 'text-light-tertiary'
                          }`}
                        >
                          {med.tallManName} ({med.genericSalt})
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Dosage: {med.dosageSchedule} · {med.therapeuticClass}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-sm">
                    <span
                      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${badgeTone}`}
                    >
                      <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                        {isLasa ? 'warning' : isPreg ? 'dangerous' : 'check_circle'}
                      </span>
                      <span>
                        {isLasa
                          ? `LASA Alert · ${med.lasaSimilarityScore}% Match`
                          : isPreg
                            ? med.pregnancyCategory
                            : 'Ingredient Match'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenMedicineDetails(med.id)}
                      className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary hover:bg-light-surface-container font-label text-label-md whitespace-nowrap cursor-pointer"
                    >
                      View Monograph
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md pt-gutter-xs">
                  <div className="p-gutter-md rounded-md bg-light-surface-container-low">
                    <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                      Look-Alike / Sound-Alike
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface">{med.lasaSummary}</p>
                  </div>
                  <div className="p-gutter-md rounded-md bg-light-surface-container-low">
                    <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                      Pregnancy &amp; Dosage
                    </p>
                    <p
                      className={`font-body text-body-sm ${
                        isPreg ? 'text-light-error' : 'text-light-on-surface'
                      }`}
                    >
                      {med.pregnancyCategory}. {med.pregnancySummary}
                    </p>
                  </div>
                  <div className={`p-gutter-md rounded-md ${actionCardTone}`}>
                    <p className={`font-label text-label-md mb-gutter-xs ${actionLabelTone}`}>
                      Recommended Action
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface">
                      {med.recommendedAction}
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </section>

        {/* Final Sign-Off & Action Bar */}
        <section className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-wrap items-center justify-between gap-gutter-md">
          <div>
            <p className="font-title text-title-sm text-light-on-surface">
              Ready for Clinical Sign-Off
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Export the full HTML/PDF summary or flag this prescription for prescriber clarification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => handleAction('flag')}
              className="px-gutter-lg py-gutter-sm rounded-full bg-warning-container text-on-warning-container font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              Flag for Prescriber
            </button>
            <button
              type="button"
              onClick={() => handleAction('approve')}
              className="px-gutter-lg py-gutter-sm rounded-full bg-light-tertiary text-light-on-tertiary font-label text-label-lg hover:opacity-90 transition-opacity whitespace-nowrap cursor-pointer"
            >
              Approve &amp; Dispense
            </button>
          </div>
        </section>
      </main>
    </PortalShell>
  );
}
