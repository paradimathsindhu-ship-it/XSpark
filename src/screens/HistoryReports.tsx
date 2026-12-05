import { useState } from 'react';
import { PortalShell } from '../components/PortalShell';
import type {
  AppScreen,
  PrescriptionRecord,
  SummaryLanguage,
  TranslatedSummary,
} from '../types/safemed';
import { downloadClinicalReport } from '../utils/reportExport';

interface HistoryReportsProps {
  records: PrescriptionRecord[];
  activeRxId: string;
  onSelectRecord: (rxId: string) => void;
  onOpenFullResult: (rxId: string) => void;
  onSaveTranslation: (rxId: string, lang: SummaryLanguage, translation: TranslatedSummary) => void;
  onNavigate: (screen: AppScreen) => void;
}

type StatusFilter = 'all' | 'flagged' | 'match';

export function HistoryReports({
  records,
  activeRxId,
  onSelectRecord,
  onOpenFullResult,
  onSaveTranslation,
  onNavigate,
}: HistoryReportsProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [summaryLang, setSummaryLang] = useState<SummaryLanguage>('en');
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [toastText, setToastText] = useState<string | null>(null);

  const selectedRx = records.find((r) => r.rxId === activeRxId) || records[0];

  const filteredRecords = records.filter((rec) => {
    const isFlagged = rec.status !== 'Ingredient Match';
    if (statusFilter === 'flagged' && !isFlagged) return false;
    if (statusFilter === 'match' && isFlagged) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const hay = `${rec.rxId} ${rec.patientName} ${rec.prescriberName} ${rec.medicines
      .map((m) => m.name)
      .join(' ')}`.toLowerCase();
    return hay.includes(q);
  });

  const handleDownloadSelected = () => {
    downloadClinicalReport(selectedRx);
    setToastText(`Medical Report #${selectedRx.reportId} prepared for download.`);
  };

  const handleSetLanguage = async (lang: SummaryLanguage) => {
    setSummaryLang(lang);
    setTranslateError(null);
    if (selectedRx.aiTranslations[lang]) return;

    const baseEn = selectedRx.aiTranslations.en || {
      overviewLabel: 'Summary',
      actionLabel: 'Recommended Next Step',
      body: selectedRx.verdictSummary || selectedRx.findingsSummary,
      action: 'Confirm flagged medicines with a licensed pharmacist prior to dispensing.',
    };

    setTranslating(true);
    try {
      const res = await fetch('/api/translate-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body: baseEn.body,
          action: baseEn.action,
          targetLang: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Translation failed.');
      }
      onSaveTranslation(selectedRx.rxId, lang, data);
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : 'Unable to translate summary.');
    } finally {
      setTranslating(false);
    }
  };

  const currentTranslation: TranslatedSummary = selectedRx.aiTranslations[summaryLang] ||
    selectedRx.aiTranslations.en || {
      overviewLabel: 'Summary',
      actionLabel: 'Recommended Next Step',
      body: selectedRx.findingsSummary,
      action: 'Verify all clinical flags prior to dispensing.',
    };

  const getBadgeStyle = (status: PrescriptionRecord['status']) => {
    if (status === 'Ingredient Match') {
      return 'bg-light-tertiary-container text-light-on-tertiary-container';
    }
    if (status === 'Pregnancy Risk') {
      return 'bg-light-error-container text-light-on-error-container';
    }
    return 'bg-warning-container text-on-warning-container';
  };

  const getScoreTone = (score: number, status: PrescriptionRecord['status']) => {
    if (status === 'Ingredient Match') return 'text-light-tertiary';
    if (status === 'Pregnancy Risk' || score >= 80) return 'text-light-error';
    return 'text-warning';
  };

  return (
    <PortalShell
      activeScreen="history"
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
                  Analysis History &amp; Medical Reports
                </h1>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-high text-light-on-surface tabular-nums whitespace-nowrap">
                  {records.length} Records
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Audit past prescription safety runs and export clinical verification reports.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <div className="relative">
              <span
                className="material-symbols-outlined text-light-on-surface-variant text-title-md absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Rx ID or patient..."
                aria-label="Search analysis history"
                className="pl-10 pr-gutter-md py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-body-sm font-body text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-1 focus:ring-light-primary w-56 sm:w-64"
              />
            </div>

            <button
              type="button"
              onClick={handleDownloadSelected}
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
        id="history-reports"
        className="flex-1 p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto"
      >
        {/* Export Toast Banner */}
        {toastText && (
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
              <span className="font-label text-label-lg">{toastText}</span>
            </div>
            <button
              type="button"
              onClick={() => setToastText(null)}
              aria-label="Dismiss notification"
              className="text-light-on-tertiary-container hover:opacity-80 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left 7 Columns: Analysis History List */}
          <section
            aria-label="Prescription analysis history"
            className="lg:col-span-7 p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <h2 className="font-title text-title-lg text-light-on-surface">
                Recent Brand Roots Checked
              </h2>
              <div className="flex items-center gap-gutter-xs" role="group" aria-label="Filter by status">
                {[
                  { id: 'all' as StatusFilter, label: 'All' },
                  { id: 'flagged' as StatusFilter, label: 'Flagged' },
                  { id: 'match' as StatusFilter, label: 'Ingredient Match' },
                ].map((f) => {
                  const active = statusFilter === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setStatusFilter(f.id)}
                      className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-light-primary text-light-on-primary'
                          : 'bg-light-surface-container-low text-light-on-surface-variant hover:bg-light-surface-container'
                      }`}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {filteredRecords.length === 0 ? (
                <div className="p-gutter-xl rounded-md bg-light-surface-container-low text-center flex flex-col items-center gap-gutter-sm">
                  <p className="font-title text-title-sm text-light-on-surface">
                    No matching prescription records
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Clear your search filter or scan a new prescription.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setStatusFilter('all');
                      setSearchQuery('');
                    }}
                    className="px-gutter-md py-gutter-xs rounded-full bg-light-primary text-light-on-primary font-label text-label-md cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredRecords.map((rec) => {
                  const isSelected = rec.rxId === selectedRx.rxId;
                  return (
                    <button
                      key={rec.rxId}
                      type="button"
                      onClick={() => {
                        onSelectRecord(rec.rxId);
                        setTranslateError(null);
                      }}
                      className={`text-left p-gutter-md rounded-md bg-light-surface-container-low border hover:bg-light-surface-container transition-colors flex flex-wrap items-center justify-between gap-gutter-md cursor-pointer ${
                        isSelected ? 'border-light-primary/60 ring-1 ring-light-primary/30' : 'border-light-outline-variant/40'
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                          <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                            Rx #{rec.rxId}
                          </span>
                          <span className="font-title text-title-sm text-light-on-surface">
                            {rec.patientName}
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          {rec.prescriberName} · {rec.medicines.length} medicines · {rec.date}
                        </p>
                      </div>
                      <div className="flex items-center gap-gutter-sm">
                        <span
                          className={`font-mono text-mono-sm tabular-nums ${getScoreTone(
                            rec.overallRiskScore,
                            rec.status
                          )}`}
                        >
                          Score {rec.overallRiskScore}
                        </span>
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${getBadgeStyle(
                            rec.status
                          )}`}
                        >
                          {rec.status}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </section>

          {/* Right 5 Columns: Structured Medical Report Preview */}
          <aside
            aria-label="Selected medical report preview"
            className="lg:col-span-5 p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-md flex flex-col gap-gutter-md"
          >
            <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-light-outline-variant/40">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-light-primary text-title-lg" aria-hidden="true">
                  summarize
                </span>
                <div>
                  <h2 className="font-title text-title-md text-light-on-surface whitespace-nowrap">
                    Safety Report
                  </h2>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    #{selectedRx.reportId} · {selectedRx.date}
                  </p>
                </div>
              </div>
              <span
                className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${getBadgeStyle(
                  selectedRx.status
                )}`}
              >
                {selectedRx.status}
              </span>
            </div>

            <div className="p-gutter-md rounded-md bg-light-surface-container-low flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">Patient</span>
                <span className="font-label text-label-lg text-light-on-surface">
                  {selectedRx.patientName} ({selectedRx.patientAge} yrs)
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Prescriber
                </span>
                <span className="font-label text-label-md text-light-on-surface">
                  {selectedRx.prescriberName} · {selectedRx.clinicName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  Overall Risk Score
                </span>
                <span
                  className={`font-mono text-mono-md tabular-nums ${getScoreTone(
                    selectedRx.overallRiskScore,
                    selectedRx.status
                  )}`}
                >
                  {selectedRx.overallRiskScore} / 100
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <p className="font-label text-label-md text-light-on-surface-variant">
                Clinical Findings Summary
              </p>
              <p className="font-body text-body-sm text-light-on-surface text-pretty">
                {selectedRx.findingsSummary}
              </p>
            </div>

            <div className="p-gutter-md rounded-md bg-glow-blue/30 border border-light-primary/20 flex items-center justify-between gap-gutter-sm">
              <div>
                <p className="font-label text-label-md text-light-on-surface">Verified By</p>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {selectedRx.verifiedBy}
                </p>
              </div>
              <span
                className="material-symbols-outlined text-light-primary text-title-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                verified
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={handleDownloadSelected}
                className="flex-1 inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-sm hover:bg-light-primary-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                  download
                </span>
                <span>Download PDF Report</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFullResult(selectedRx.rxId)}
                className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-low text-light-primary border border-light-outline-variant font-label text-label-lg hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>Open Full Result</span>
              </button>
            </div>
          </aside>
        </div>

        {/* Bottom Section: AI Report Summary with Multi-Language Translation */}
        <section
          aria-label="AI Report Summary and Translation"
          className="p-gutter-xl rounded-lg bg-glow-blue/30 border border-light-primary/25 shadow-sm flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-light-primary text-title-lg"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                auto_awesome
              </span>
              <div>
                <h2 className="font-title text-title-lg text-light-on-surface">
                  AI Report Summary
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Plain-language patient &amp; pharmacist summary for #{selectedRx.reportId}
                </p>
              </div>
            </div>

            {/* Language Translation Switcher */}
            <div
              className="flex items-center gap-gutter-xs"
              role="group"
              aria-label="Translate AI report summary"
            >
              <span className="material-symbols-outlined text-light-primary text-title-sm mr-gutter-xs" aria-hidden="true">
                translate
              </span>
              {[
                { code: 'en' as SummaryLanguage, label: 'English' },
                { code: 'hi' as SummaryLanguage, label: 'हिन्दी' },
                { code: 'kn' as SummaryLanguage, label: 'ಕನ್ನಡ' },
              ].map((lang) => {
                const active = summaryLang === lang.code;
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => void handleSetLanguage(lang.code)}
                    className={`px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-lowest text-light-on-surface-variant border border-light-outline-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>

          {translateError && (
            <p role="alert" className="font-label text-label-md text-light-error">
              {translateError}
            </p>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md">
            <div className="lg:col-span-8 p-gutter-md rounded-md bg-light-surface-container-lowest/90 border border-light-outline-variant/40">
              <p className="font-label text-label-md text-light-primary mb-gutter-xs">
                {currentTranslation.overviewLabel}
              </p>
              <p className="font-body text-body-md text-light-on-surface text-pretty">
                {translating ? 'Translating clinical summary...' : currentTranslation.body}
              </p>
            </div>
            <div className="lg:col-span-4 p-gutter-md rounded-md bg-light-surface-container-lowest/90 border border-light-outline-variant/40">
              <p className="font-label text-label-md text-light-tertiary mb-gutter-xs">
                {currentTranslation.actionLabel}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
                {translating ? 'Preparing translated guidance...' : currentTranslation.action}
              </p>
            </div>
          </div>
        </section>
      </main>
    </PortalShell>
  );
}
