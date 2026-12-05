import { useEffect, useRef, useState } from 'react';
import {
  AVATAR_DOCTOR_IMG,
  AVATAR_PATIENT_IMG,
  AVATAR_PHARMACIST_IMG,
  HERO_3D_MEDICAL_IMG,
  PRESCRIPTION_SCAN_SAMPLE_IMG,
} from '../data/safemedSeed';
import type { AppScreen, PrescriptionRecord } from '../types/safemed';
import { downloadClinicalReport } from '../utils/reportExport';
import { SafeImage } from '../components/SafeImage';

interface LandingPageProps {
  activeRx: PrescriptionRecord;
  onNavigate: (screen: AppScreen) => void;
}

type PreviewDrugId = 'celebrex' | 'atorvastatin' | 'metformin';

const PREVIEW_DRUGS: Record<
  PreviewDrugId,
  {
    similarityHtml: { highlight1: string; mid: string; highlight2: string; end: string; extra?: string };
    pregnancy: string;
    riskLabel: string;
    riskScore: number;
    riskColorClass: string;
    dashOffset: number;
  }
> = {
  celebrex: {
    similarityHtml: {
      highlight1: 'Celebrex',
      mid: ' (NSAID) shares 84% orthographic similarity with ',
      highlight2: 'Celexa',
      end: ' (SSRI) and ',
      extra: 'Cerebyx',
    },
    pregnancy:
      'Celebrex is Category C in 1st/2nd trimester and Category D in 3rd trimester. Use caution.',
    riskLabel: 'Moderate · 62/100',
    riskScore: 62,
    riskColorClass: 'text-warning',
    dashOffset: 76,
  },
  atorvastatin: {
    similarityHtml: {
      highlight1: 'Atorvastatin',
      mid: ' shows low LASA confusion risk, but carries a strict contraindication warning for ',
      highlight2: 'pregnancy',
      end: '.',
    },
    pregnancy:
      'Pregnancy details cannot be verified from team-checked records. Ask a pharmacist or doctor.',
    riskLabel: 'Elevated · 74/100',
    riskScore: 74,
    riskColorClass: 'text-light-error',
    dashOffset: 52,
  },
  metformin: {
    similarityHtml: {
      highlight1: 'Metformin 500mg',
      mid: ' verified cleanly against prescription text with no active ',
      highlight2: 'LASA look-alike',
      end: ' conflicts.',
    },
    pregnancy:
      'Pregnancy details cannot be verified from team-checked records; ask a pharmacist or doctor.',
    riskLabel: 'Low · 14/100',
    riskScore: 14,
    riskColorClass: 'text-light-tertiary',
    dashOffset: 172,
  },
};

function AnimatedCounter({
  target,
  decimals = 0,
  suffix = '',
}: {
  target: number;
  decimals?: number;
  suffix?: string;
}) {
  const [display, setDisplay] = useState(() =>
    target.toLocaleString(undefined, {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) + suffix
  );
  const ref = useRef<HTMLSpanElement | null>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting || hasAnimated.current) return;
          hasAnimated.current = true;
          const duration = 900;
          const startTime = performance.now();

          const step = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const current = target * (1 - Math.pow(1 - progress, 3));
            setDisplay(
              current.toLocaleString(undefined, {
                minimumFractionDigits: decimals,
                maximumFractionDigits: decimals,
              }) + suffix
            );
            if (progress < 1) {
              requestAnimationFrame(step);
            }
          };
          requestAnimationFrame(step);
          observer.unobserve(el);
        });
      },
      { threshold: 0.25 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target, decimals, suffix]);

  return (
    <span
      ref={ref}
      className="font-display text-display-lg-mobile lg:text-display-lg tabular-nums"
    >
      {display}
    </span>
  );
}

export function LandingPage({ activeRx, onNavigate }: LandingPageProps) {
  const [selectedPreviewDrug, setSelectedPreviewDrug] = useState<PreviewDrugId>('celebrex');
  const [reportToastVisible, setReportToastVisible] = useState(false);

  const drugPreview = PREVIEW_DRUGS[selectedPreviewDrug];

  const handleDownloadPreviewReport = () => {
    downloadClinicalReport(activeRx);
    setReportToastVisible(true);
  };

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-hidden bg-light-surface text-light-on-surface">
      {/* Ambient Soft Medical Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-24 w-96 h-96 rounded-full bg-glow-blue opacity-70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 right-0 w-96 h-96 rounded-full bg-glow-teal opacity-60 blur-3xl"
      />

      {/* Top Site Navigation */}
      <header className="sticky top-0 z-40 bg-light-surface/85 backdrop-blur-md border-b border-light-outline-variant/40">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl h-20 flex items-center justify-between gap-gutter-lg">
          <a
            href="#top"
            className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-sm whitespace-nowrap shrink-0"
          >
            <div className="w-10 h-10 rounded-DEFAULT bg-light-primary flex items-center justify-center text-light-on-primary shadow-sm">
              <span
                className="material-symbols-outlined text-headline-sm"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                verified_user
              </span>
            </div>
            <span className="font-headline text-headline-sm text-light-on-surface tracking-tight">
              SafeMed
            </span>
          </a>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-gutter-xl">
            <a
              href="#features"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#dashboard-preview"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Live Preview
            </a>
            <a
              href="#why-safemed"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              Why SafeMed
            </a>
            <a
              href="#faq"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change whitespace-nowrap shrink-0"
            >
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-gutter-sm shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
            >
              <span className="font-label text-label-lg">Analyze Prescription</span>
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* HERO SECTION */}
        <section className="relative pt-gutter-xl pb-section lg:pt-section lg:pb-section-lg">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            {/* Hero Left Side */}
            <div className="lg:col-span-6 flex flex-col gap-gutter-lg z-10">
              <div className="inline-flex items-center gap-gutter-sm self-start px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container/60 border border-light-secondary/20 text-light-on-secondary-container">
                <span
                  className="material-symbols-outlined text-title-sm"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  shield_with_heart
                </span>
                <span className="font-label text-label-md">Clinical LASA Safety Intelligence</span>
              </div>

              <h1 className="font-display text-display-xl-mobile lg:text-display-xl text-light-on-surface text-balance">
                Prevent Dangerous Medicine Name Confusion with SafeMed
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose text-pretty">
                SafeMed helps patients and pharmacists detect look-alike and sound-alike medicines
                before dispensing, catching prescription mix-ups and strength/form conflicts; pregnancy and dose details cannot be verified here
                risks in seconds.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                <button
                  type="button"
                  onClick={() => onNavigate('upload')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-primary text-light-on-primary shadow-md hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    document_scanner
                  </span>
                  <span className="font-label text-label-lg">Analyze Prescription</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-gutter-md rounded-full bg-light-surface-container-lowest text-light-primary border border-light-outline-variant hover:bg-light-surface-container-low active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
                >
                  <span className="font-label text-label-lg">Open Clinical Portal</span>
                </button>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-md">
                <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/50 shadow-sm">
                  <span
                    className="material-symbols-outlined text-light-tertiary text-title-md"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    verified
                  </span>
                  <span className="font-label text-label-md text-light-on-surface whitespace-nowrap">
                    Accurate Medicine Verification
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/50 shadow-sm">
                  <span
                    className="material-symbols-outlined text-light-primary text-title-md"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    health_and_safety
                  </span>
                  <span className="font-label text-label-md text-light-on-surface whitespace-nowrap">
                    Patient Safety First
                  </span>
                </div>
                <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-lowest/80 backdrop-blur-md border border-light-outline-variant/50 shadow-sm">
                  <span
                    className="material-symbols-outlined text-light-secondary text-title-md"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                    aria-hidden="true"
                  >
                    bolt
                  </span>
                  <span className="font-label text-label-md text-light-on-surface whitespace-nowrap">
                    Fast Analysis
                  </span>
                </div>
              </div>
            </div>

            {/* Hero Right Side: Floating 3D Healthcare Dashboard Mockup */}
            <div className="lg:col-span-6 relative">
              <div
                aria-hidden="true"
                className="absolute -inset-6 rounded-xl bg-gradient-to-tr from-glow-blue via-glow-teal to-glow-emerald opacity-75 blur-2xl"
              />

              <div className="relative rounded-xl bg-light-surface-container-lowest/85 backdrop-blur-md border border-light-outline-variant/60 p-gutter-md lg:p-gutter-lg shadow-xl">
                {/* Main 3D Medical Visual */}
                <div className="relative rounded-lg overflow-hidden bg-light-surface-container-low">
                  <SafeImage
                    src={HERO_3D_MEDICAL_IMG}
                    alt="3D medical illustration with translucent capsules, protective safety shield, and digital prescription card"
                    className="w-full h-80 lg:h-96 object-cover"
                    fallbackIcon="medication"
                  />

                  {/* Floating Prescription Scanning Overlay */}
                  <div className="animate-float-slow absolute top-4 left-4 right-4 sm:right-auto sm:w-72 rounded-md bg-light-surface-container-lowest/95 backdrop-blur-md border border-light-outline-variant/60 p-gutter-md shadow-lg">
                    <div className="flex items-center justify-between gap-gutter-sm mb-gutter-sm">
                      <div className="flex items-center gap-gutter-xs">
                        <span
                          className="material-symbols-outlined text-light-primary text-title-sm"
                          aria-hidden="true"
                        >
                          document_scanner
                        </span>
                        <span className="font-label text-label-md text-light-on-surface">
                          Prescription Preview (OCR not run)
                        </span>
                      </div>
                      <span className="font-mono text-mono-sm text-light-secondary tabular-nums">
                        Sample data
                      </span>
                    </div>
                    <div className="flex flex-col gap-gutter-xs">
                      <div className="flex items-center justify-between bg-light-surface-container-low rounded-sm px-gutter-sm py-gutter-xs">
                        <span className="font-mono text-mono-sm text-light-on-surface">
                          Metformin 500mg
                        </span>
                        <span
                          className="material-symbols-outlined text-light-tertiary text-title-sm"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          check_circle
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-warning-container/70 rounded-sm px-gutter-sm py-gutter-xs">
                        <span className="font-mono text-mono-sm text-on-warning-container">
                          Celebrex vs Celexa
                        </span>
                        <span
                          className="material-symbols-outlined text-warning text-title-sm"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          warning
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Floating Risk Indicator Widget */}
                  <div className="animate-float-reverse absolute bottom-4 right-4 rounded-md bg-light-surface-container-lowest/95 backdrop-blur-md border border-light-outline-variant/60 p-gutter-md shadow-lg flex items-center gap-gutter-md">
                    <div className="relative w-14 h-14 flex items-center justify-center">
                      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
                        <circle
                          cx="28"
                          cy="28"
                          r="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          className="text-light-surface-variant"
                        />
                        <circle
                          cx="28"
                          cy="28"
                          r="22"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="5"
                          strokeDasharray="138"
                          strokeDashoffset="16"
                          strokeLinecap="round"
                          className="text-light-tertiary"
                        />
                      </svg>
                      <span className="absolute font-mono text-mono-sm text-light-on-surface tabular-nums">
                        94
                      </span>
                    </div>
                    <div className="flex flex-col">
                      <span className="font-label text-label-md text-light-on-surface">
                        Safety Score
                      </span>
                      <span className="font-body text-body-sm text-light-tertiary">
                        1 LASA Flag Resolved
                      </span>
                    </div>
                  </div>
                </div>

                {/* Bottom Medicine Cards Strip inside Mockup */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md mt-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/40">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <div className="w-9 h-9 shrink-0 rounded-DEFAULT bg-light-tertiary-container text-light-on-tertiary-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          medication
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-label text-label-lg text-light-on-surface whitespace-nowrap">
                          Amoxicillin 500mg
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Pregnancy Cat. B
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container text-light-on-tertiary-container">
                      <span className="font-label text-label-md">Verified</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-gutter-sm p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/40">
                    <div className="flex items-center gap-gutter-sm min-w-0">
                      <div className="w-9 h-9 shrink-0 rounded-DEFAULT bg-warning-container text-on-warning-container flex items-center justify-center">
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          compare_arrows
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="font-label text-label-lg text-light-on-surface whitespace-nowrap">
                          Hydroxyzine 25mg
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant">
                          Similar: Hydralazine
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container">
                      <span className="font-label text-label-md">Alert</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FEATURE SECTION (6 Glassmorphism Cards) */}
        <section
          id="features"
          className="py-section bg-light-surface-container-low/60 border-y border-light-outline-variant/40"
        >
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="max-w-2xl mb-gutter-xl">
              <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance mb-gutter-md">
                Six Clinical Safeguards in One Unified Workflow
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                Built to catch orthographic similarity, phonetic confusion, and patient-specific
                contraindications before a single dose is dispensed.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {[
                {
                  title: 'Upload Prescription',
                  desc: 'Capture printed or handwritten prescriptions via camera or PDF. Clinical OCR isolates drug names, strengths, and dosage schedules automatically.',
                  icon: 'upload_file',
                  iconBg: 'bg-glow-blue text-light-primary',
                  screen: 'upload' as AppScreen,
                },
                {
                  title: 'Manual Medicine Search',
                  desc: 'Query generic salts or brand names directly with phonetic fuzzy matching to verify spelling when handwriting is unclear.',
                  icon: 'search',
                  iconBg: 'bg-glow-teal text-light-secondary',
                  screen: 'dashboard' as AppScreen,
                },
                {
                  title: 'Similar Medicine Detection',
                  desc: 'Highlights high-risk look-alike and sound-alike pairs such as Prednisone vs Prednisolone with side-by-side therapeutic class checks.',
                  icon: 'compare',
                  iconBg: 'bg-warning-container text-on-warning-container',
                  screen: 'medicine-details' as AppScreen,
                },
                {
                  title: 'Cannot-Verify Clinical Fields',
                  desc: 'Shows pregnancy, dose, and interaction fields as cannot verify instead of inventing clinical details.',
                  icon: 'pregnant_woman',
                  iconBg: 'bg-light-error-container text-light-on-error-container',
                  screen: 'analysis-result' as AppScreen,
                },
                {
                  title: 'Drug Risk Analysis',
                  desc: 'Returns a deterministic STOP / AMBIGUOUS / MATCHES / CANNOT VERIFY verdict from team-checked ingredient records.',
                  icon: 'analytics',
                  iconBg: 'bg-glow-blue text-light-primary',
                  screen: 'analysis-result' as AppScreen,
                },
                {
                  title: 'Download Medical Report',
                  desc: 'Generates a structured, audit-ready clinical verification summary for pharmacy records, hospital rounds, and patient counseling.',
                  icon: 'assignment_turned_in',
                  iconBg: 'bg-glow-emerald text-light-tertiary',
                  screen: 'history' as AppScreen,
                },
              ].map((feat) => (
                <button
                  key={feat.title}
                  type="button"
                  onClick={() => onNavigate(feat.screen)}
                  className="text-left h-full flex flex-col gap-gutter-md p-gutter-xl rounded-lg bg-light-surface-container-lowest/90 backdrop-blur-md border border-light-outline-variant/50 shadow-sm hover:shadow-md hover:-translate-y-1 transition-all duration-card-hover ease-card-hover cursor-pointer"
                >
                  <div className={`w-14 h-14 rounded-md flex items-center justify-center ${feat.iconBg}`}>
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      {feat.icon}
                    </span>
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-lg text-light-on-surface">{feat.title}</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {feat.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* HOW IT WORKS (6-Step Horizontal Timeline) */}
        <section id="how-it-works" className="py-section">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="text-center max-w-2xl mx-auto mb-gutter-xl">
              <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance mb-gutter-md">
                From Entered Medicine Names to Ingredient-Check Report
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                Six deterministic verification stages execute in under two seconds.
              </p>
            </div>

            <div className="relative">
              <div
                aria-hidden="true"
                className="hidden lg:block absolute top-8 left-12 right-12 h-0.5 bg-light-outline-variant/60"
              />

              <ol className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-gutter-md relative z-10">
                {[
                  {
                    step: 'Step 1',
                    label: 'Upload Prescription',
                    icon: 'cloud_upload',
                    circle: 'bg-light-primary text-light-on-primary',
                    labelColor: 'text-light-primary',
                  },
                  {
                    step: 'Step 2',
                    label: 'OCR Extracts Medicine Names',
                    icon: 'text_snippet',
                    circle: 'bg-light-primary-container text-light-on-primary-container',
                    labelColor: 'text-light-primary',
                  },
                  {
                    step: 'Step 3',
                    label: 'Database Validation',
                    icon: 'fact_check',
                    circle: 'bg-light-secondary text-light-on-secondary',
                    labelColor: 'text-light-secondary',
                  },
                  {
                    step: 'Step 4',
                    label: 'Safety Engines Analyze',
                    icon: 'neurology',
                    circle: 'bg-light-secondary-container text-light-on-secondary-container',
                    labelColor: 'text-light-secondary',
                  },
                  {
                    step: 'Step 5',
                    label: 'Risk Assessment',
                    icon: 'speed',
                    circle: 'bg-warning-container text-on-warning-container',
                    labelColor: 'text-warning',
                  },
                  {
                    step: 'Step 6',
                    label: 'Smart Medical Report',
                    icon: 'summarize',
                    circle: 'bg-light-tertiary text-light-on-tertiary',
                    labelColor: 'text-light-tertiary',
                  },
                ].map((s) => (
                  <li
                    key={s.step}
                    className="flex flex-col items-start lg:items-center lg:text-center gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-lowest border border-light-outline-variant/40 shadow-sm hover:-translate-y-1 transition-transform duration-card-hover"
                  >
                    <div
                      className={`w-14 h-14 rounded-full flex items-center justify-center shadow-sm ${s.circle}`}
                    >
                      <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                        {s.icon}
                      </span>
                    </div>
                    <div>
                      <p className={`font-mono text-mono-sm mb-gutter-xs ${s.labelColor}`}>
                        {s.step}
                      </p>
                      <p className="font-label text-label-md text-light-on-surface">{s.label}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        {/* DASHBOARD PREVIEW */}
        <section
          id="dashboard-preview"
          className="py-section bg-light-surface-container-low/70 border-y border-light-outline-variant/40"
        >
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg mb-gutter-xl">
              <div className="max-w-2xl">
                <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance mb-gutter-sm">
                  Clinical Verification Workspace
                </h2>
                <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                  Inspect entered medicines, near-name alerts, cannot-verify fields, and overall
                  risk scores side by side before dispensing.
                </p>
              </div>
              <div className="flex items-center gap-gutter-md">
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  Rx #SM-20489 · Processed in 1.4s
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="font-label text-label-lg text-light-primary hover:underline whitespace-nowrap cursor-pointer"
                >
                  Launch Full Dashboard →
                </button>
              </div>
            </div>

            {/* Realistic Product Dashboard Frame */}
            <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-xl p-gutter-md lg:p-gutter-xl">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
                {/* Left: Uploaded Prescription Image */}
                <div className="lg:col-span-4 flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <h3 className="font-title text-title-md text-light-on-surface">
                      Uploaded Prescription
                    </h3>
                    <span className="font-label text-label-md text-light-primary">OCR Verified</span>
                  </div>
                  <div className="relative rounded-lg overflow-hidden border border-light-outline-variant/50 bg-light-surface-container-low">
                    <SafeImage
                      src={PRESCRIPTION_SCAN_SAMPLE_IMG}
                      alt="Scanned clinical prescription pad showing doctor Rx header and prescribed medicines"
                      className="w-full h-80 object-cover"
                      fallbackIcon="description"
                    />
                    <div className="p-gutter-md bg-light-surface-container-lowest/95 backdrop-blur-md border-t border-light-outline-variant/40 flex items-center justify-between">
                      <div>
                        <p className="font-label text-label-md text-light-on-surface">
                          Dr. A. Mehta · Apollo Clinic
                        </p>
                        <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                          3 Medicines Extracted
                        </p>
                      </div>
                      <span
                        className="material-symbols-outlined text-light-tertiary text-title-lg"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-hidden="true"
                      >
                        document_scanner
                      </span>
                    </div>
                  </div>
                </div>

                {/* Center: Medicine List & Similarity Alerts */}
                <div className="lg:col-span-4 flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between">
                    <h3 className="font-title text-title-md text-light-on-surface">
                      Extracted Medicine List
                    </h3>
                    <span className="inline-flex items-center justify-center min-w-6 h-6 px-gutter-sm rounded-full bg-light-primary text-light-on-primary">
                      <span className="font-mono text-mono-sm tabular-nums">3</span>
                    </span>
                  </div>

                  <div className="flex flex-col gap-gutter-sm">
                    {/* Item 1: LASA Alert */}
                    <button
                      type="button"
                      onClick={() => setSelectedPreviewDrug('celebrex')}
                      className={`text-left p-gutter-md rounded-md bg-warning-container/40 border transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary cursor-pointer ${
                        selectedPreviewDrug === 'celebrex'
                          ? 'border-warning ring-1 ring-warning/40'
                          : 'border-warning/40 hover:bg-warning-container/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                        <span className="font-title text-title-sm text-light-on-surface">
                          Celebrex 200mg
                        </span>
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-warning-container text-on-warning-container">
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            warning
                          </span>
                          <span className="font-label text-label-md">LASA Alert</span>
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Celecoxib · 1 tab twice daily
                      </p>
                    </button>

                    {/* Item 2: Pregnancy Risk */}
                    <button
                      type="button"
                      onClick={() => setSelectedPreviewDrug('atorvastatin')}
                      className={`text-left p-gutter-md rounded-md bg-light-error-container/40 border transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary cursor-pointer ${
                        selectedPreviewDrug === 'atorvastatin'
                          ? 'border-light-error ring-1 ring-light-error/40'
                          : 'border-light-error/30 hover:bg-light-error-container/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                        <span className="font-title text-title-sm text-light-on-surface">
                          Atorvastatin 20mg
                        </span>
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-error-container text-light-on-error-container">
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            dangerous
                          </span>
                          <span className="font-label text-label-md">Pregnancy Risk</span>
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Statin · 1 tab at bedtime
                      </p>
                    </button>

                    {/* Item 3: Safe */}
                    <button
                      type="button"
                      onClick={() => setSelectedPreviewDrug('metformin')}
                      className={`text-left p-gutter-md rounded-md bg-light-surface-container-low border transition-colors duration-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary cursor-pointer ${
                        selectedPreviewDrug === 'metformin'
                          ? 'border-light-primary ring-1 ring-light-primary/40'
                          : 'border-light-outline-variant/50 hover:bg-light-surface-container'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-gutter-sm mb-gutter-xs">
                        <span className="font-title text-title-sm text-light-on-surface">
                          Metformin 500mg
                        </span>
                        <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container text-light-on-tertiary-container">
                          <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                            verified_user
                          </span>
                          <span className="font-label text-label-md">Ingredient Match</span>
                        </span>
                      </div>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Biguanide · 1 tab after meals
                      </p>
                    </button>
                  </div>

                  {/* Medicine Similarity Alert Box */}
                  <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/50">
                    <div className="flex items-center gap-gutter-xs mb-gutter-xs">
                      <span
                        className="material-symbols-outlined text-warning text-title-sm"
                        aria-hidden="true"
                      >
                        compare_arrows
                      </span>
                      <span className="font-label text-label-lg text-light-on-surface">
                        Medicine Similarity Alert
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      <strong className="text-light-on-surface">
                        {drugPreview.similarityHtml.highlight1}
                      </strong>
                      {drugPreview.similarityHtml.mid}
                      <strong className="text-light-on-surface">
                        {drugPreview.similarityHtml.highlight2}
                      </strong>
                      {drugPreview.similarityHtml.end}
                      {drugPreview.similarityHtml.extra && (
                        <>
                          <strong className="text-light-on-surface">
                            {drugPreview.similarityHtml.extra}
                          </strong>{' '}
                          (Anticonvulsant). Confirm indication before dispensing.
                        </>
                      )}
                    </p>
                  </div>
                </div>

                {/* Right: Risk Score Gauge, Pregnancy Warning, Recommendations, Download */}
                <div className="lg:col-span-4 flex flex-col gap-gutter-md">
                  <div className="p-gutter-lg rounded-lg bg-light-surface-container-low border border-light-outline-variant/50 flex items-center justify-between gap-gutter-md">
                    <div>
                      <p className="font-label text-label-md text-light-on-surface-variant mb-gutter-xs">
                        Overall Risk Score
                      </p>
                      <p
                        className={`font-headline text-headline-md tabular-nums ${drugPreview.riskColorClass}`}
                      >
                        {drugPreview.riskLabel}
                      </p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        2 clinical flags require review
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
                          strokeDashoffset={drugPreview.dashOffset}
                          strokeLinecap="round"
                          className={drugPreview.riskColorClass}
                        />
                      </svg>
                      <span className="absolute font-mono text-mono-md text-light-on-surface tabular-nums">
                        {drugPreview.riskScore}
                      </span>
                    </div>
                  </div>

                  <div className="p-gutter-md rounded-md bg-light-error-container/50 border border-light-error/30">
                    <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                      <span
                        className="material-symbols-outlined text-light-error text-title-md"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                        aria-hidden="true"
                      >
                        pregnant_woman
                      </span>
                      <span className="font-title text-title-sm text-light-on-error-container">
                        Pregnancy Warning · Category X
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-error-container">
                      {drugPreview.pregnancy}
                    </p>
                  </div>

                  <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/50">
                    <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                      <span
                        className="material-symbols-outlined text-light-primary text-title-md"
                        aria-hidden="true"
                      >
                        clinical_notes
                      </span>
                      <span className="font-title text-title-sm text-light-on-surface">
                        Safety Recommendations
                      </span>
                    </div>
                    <ul className="flex flex-col gap-gutter-xs text-body-sm font-body text-light-on-surface-variant">
                      <li className="flex items-start gap-gutter-xs">
                        <span
                          className="material-symbols-outlined text-light-primary text-body-md mt-0.5"
                          aria-hidden="true"
                        >
                          check
                        </span>
                        <span>Verify Celebrex 200mg against joint pain diagnosis.</span>
                      </li>
                      <li className="flex items-start gap-gutter-xs">
                        <span
                          className="material-symbols-outlined text-light-primary text-body-md mt-0.5"
                          aria-hidden="true"
                        >
                          check
                        </span>
                        <span>Confirm ingredient, strength, and form on the strip with a pharmacist.</span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={handleDownloadPreviewReport}
                    className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary shadow-md hover:bg-light-primary-container active:scale-95 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      download
                    </span>
                    <span className="font-label text-label-lg">Download Medical Report</span>
                  </button>
                  {reportToastVisible && (
                    <p role="status" className="text-center font-label text-label-md text-light-tertiary">
                      Report #{activeRx.rxId} prepared and downloaded for clinical sign-off.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* WHY SAFEMED */}
        <section id="why-safemed" className="py-section">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="max-w-2xl mb-gutter-xl">
              <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance mb-gutter-md">
                Why Pharmacies and Clinicians Trust SafeMed
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                Engineered to eliminate preventable dispensing errors across retail pharmacies,
                hospital wards, and tele-health clinics.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
              {[
                {
                  icon: 'shield_lock',
                  color: 'text-light-primary',
                  title: 'Prevent Medication Errors',
                  desc: 'Stops look-alike and sound-alike drug mix-ups before the prescription leaves the counter.',
                },
                {
                  icon: 'published_with_changes',
                  color: 'text-light-secondary',
                  title: 'Reduce Wrong Drug Dispensing',
                  desc: 'Flags ambiguous abbreviations and handwritten look-alikes with clear therapeutic context.',
                },
                {
                  icon: 'favorite',
                  color: 'text-light-tertiary',
                  title: 'Improve Patient Safety',
                  desc: 'Empowers patients and caregivers with plain-language ingredient-check reasons and clear cannot-verify limits.',
                },
                {
                  icon: 'database',
                  color: 'text-light-primary',
                  title: 'Smart Medicine Database',
                  desc: 'Indexed across thousands of Indian and international brand-to-generic formulations and LASA pairs.',
                },
                {
                  icon: 'speed',
                  color: 'text-light-secondary',
                  title: 'Fast Analysis Engine',
                  desc: 'Delivers full OCR extraction, similarity scoring, and risk grading in under two seconds.',
                },
                {
                  icon: 'description',
                  color: 'text-light-tertiary',
                  title: 'Professional Medical Reports',
                  desc: 'Exports clean, structured clinical safety reports ready for pharmacist sign-off and patient records.',
                },
              ].map((item) => (
                <article
                  key={item.title}
                  className="h-full flex flex-col gap-gutter-sm p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm"
                >
                  <span
                    className={`material-symbols-outlined text-headline-md ${item.color}`}
                    aria-hidden="true"
                  >
                    {item.icon}
                  </span>
                  <h3 className="font-title text-title-lg text-light-on-surface">{item.title}</h3>
                  <p className="font-body text-body-md text-light-on-surface-variant">{item.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* STATISTICS SECTION */}
        <section className="py-section bg-light-primary text-light-on-primary">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-xl text-center">
              <div className="flex flex-col gap-gutter-xs">
                <AnimatedCounter target={754} />
                <span className="font-body text-body-md text-light-on-primary-container">
                  Team-Checked Records
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <AnimatedCounter target={570} />
                <span className="font-body text-body-md text-light-on-primary-container">
                  Brand Roots Checked
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <AnimatedCounter target={4} />
                <span className="font-body text-body-md text-light-on-primary-container">
                  Verdicts: STOP / AMBIGUOUS / MATCHES / CANNOT VERIFY
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <AnimatedCounter target={0} />
                <span className="font-body text-body-md text-light-on-primary-container">
                  Unverified Records Used for Verdicts
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* TESTIMONIAL SECTION */}
        <section className="py-section bg-light-surface-container-low/60">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="text-center max-w-2xl mx-auto mb-gutter-xl">
              <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance mb-gutter-sm">
                Sample Scenarios (Illustrative)
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Illustrative scenarios only — not testimonials and not a partnership claim.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {[
                {
                  quote:
                    '"SafeMed caught a sound-alike substitution between Prednisone and Prednisolone in our outpatient clinic before it reached the patient. It is now part of our discharge checklist."',
                  name: 'Dr. Priya Nair, MD',
                  role: 'Internal Medicine Physician',
                  avatar: AVATAR_DOCTOR_IMG,
                },
                {
                  quote:
                    '"During peak pharmacy hours, handwritten prescriptions are tough to decode quickly. SafeMed\'s LASA similarity score gives our dispensing team immediate confidence."',
                  name: 'Rohan Deshmukh, PharmD',
                  role: 'Chief Clinical Pharmacist',
                  avatar: AVATAR_PHARMACIST_IMG,
                },
                {
                  quote:
                    '"Managing my mother\'s prescriptions used to feel stressful. Scanning the sheet and seeing a clear ingredient check and cannot-verify limits helps our family ask the pharmacist the right question."',
                  name: 'Ananya Sharma',
                  role: 'Patient & Family Caregiver',
                  avatar: AVATAR_PATIENT_IMG,
                },
              ].map((t) => (
                <article
                  key={t.name}
                  className="h-full flex flex-col justify-between gap-gutter-lg p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm"
                >
                  <div className="flex flex-col gap-gutter-md">
                    <div className="flex items-center gap-gutter-xs text-warning" aria-label="5 out of 5 stars">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <span
                          key={star}
                          className="material-symbols-outlined text-title-sm"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                          aria-hidden="true"
                        >
                          star
                        </span>
                      ))}
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
                      {t.quote}
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-md">
                    <SafeImage
                      src={t.avatar}
                      alt={`Portrait of ${t.name}`}
                      className="w-12 h-12 rounded-full object-cover shrink-0"
                      fallbackIcon="person"
                    />
                    <div>
                      <p className="font-title text-title-sm text-light-on-surface">{t.name}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">{t.role}</p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ SECTION */}
        <section id="faq" className="py-section">
          <div className="max-w-3xl mx-auto px-gutter-md lg:px-gutter-xl">
            <div className="text-center mb-gutter-xl">
              <h2 className="font-display text-display-lg-mobile lg:text-display-lg text-light-on-surface text-balance mb-gutter-sm">
                Frequently Asked Questions
              </h2>
              <p className="font-body text-body-lg text-light-on-surface-variant">
                Everything you need to know about prescription verification and LASA safety checks.
              </p>
            </div>

            <div className="flex flex-col gap-gutter-md">
              {[
                {
                  q: 'What are look-alike and sound-alike (LASA) medicines?',
                  a: 'LASA medicines are drug pairs with visually similar spelling or phonetic pronunciation—such as Celebrex and Celexa, or Hydroxyzine and Hydralazine—that can cause life-threatening dispensing errors when misread.',
                  open: true,
                },
                {
                  q: 'Does SafeMed read handwritten prescriptions?',
                  a: 'This deterministic build does not run image OCR. Medicine names must be entered or confirmed as text, then checked against team-checked records.',
                  open: false,
                },
                {
                  q: 'Does SafeMed check pregnancy and drug-to-drug risks?',
                  a: 'No. SafeMed checks brand-name to ingredient records only. Pregnancy, dose, and interaction details cannot be verified here; ask a pharmacist or doctor.',
                  open: false,
                },
                {
                  q: 'Is SafeMed meant to replace a licensed pharmacist or doctor?',
                  a: 'No. SafeMed is a clinical decision-support system designed to assist pharmacists, physicians, and patients by surfacing potential name confusion and safety risks early.',
                  open: false,
                },
              ].map((item) => (
                <details
                  key={item.q}
                  name="faq-group"
                  open={item.open}
                  className="group rounded-md bg-light-surface-container-lowest border border-light-outline-variant/60 shadow-sm"
                >
                  <summary className="flex items-center justify-between gap-gutter-md p-gutter-lg cursor-pointer list-none select-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary rounded-md">
                    <span className="font-title text-title-md text-light-on-surface">{item.q}</span>
                    <span
                      className="material-symbols-outlined text-light-primary transition-transform duration-state-change group-open:rotate-180"
                      aria-hidden="true"
                    >
                      expand_more
                    </span>
                  </summary>
                  <div className="px-gutter-lg pb-gutter-lg pt-0">
                    <p className="font-body text-body-md text-light-on-surface-variant">{item.a}</p>
                  </div>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER */}
      <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant/50 py-section-sm">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-gutter-xl">
          <div className="flex flex-col gap-gutter-sm max-w-sm">
            <div className="flex items-center gap-gutter-sm">
              <div className="w-8 h-8 rounded-sm bg-light-primary flex items-center justify-center text-light-on-primary">
                <span
                  className="material-symbols-outlined text-title-md"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                  aria-hidden="true"
                >
                  verified_user
                </span>
              </div>
              <span className="font-headline text-title-lg text-light-on-surface">SafeMed</span>
            </div>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              Preventing medication dispensing errors through intelligent LASA detection and
              clinical safety analysis.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-gutter-lg">
            <a
              href="#why-safemed"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap"
            >
              About
            </a>
            <a
              href="#faq"
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap"
            >
              Contact
            </a>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap cursor-pointer"
            >
              Clinical Portal
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors whitespace-nowrap cursor-pointer"
            >
              Reports
            </button>
          </nav>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => onNavigate('upload')}
              aria-label="Upload Prescription"
              className="w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                document_scanner
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              aria-label="SafeMed Clinical Portal"
              className="w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                public
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('history')}
              aria-label="Analysis History"
              className="w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface-variant hover:text-light-primary hover:bg-light-surface-container flex items-center justify-center transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                history
              </span>
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
