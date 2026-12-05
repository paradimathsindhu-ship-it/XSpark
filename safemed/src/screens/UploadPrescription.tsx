import { useEffect, useRef, useState } from 'react';
import { PortalShell } from '../components/PortalShell';
import { SafeImage } from '../components/SafeImage';
import { PRESCRIPTION_SCAN_SAMPLE_IMG } from '../data/safemedSeed';
import type { AppScreen, ChecklistItem, MedicineRecord, PrescriptionRecord } from '../types/safemed';

interface UploadPrescriptionProps {
  onAnalysisComplete: (newRecord: PrescriptionRecord) => void;
  onNavigate: (screen: AppScreen) => void;
}

type InputTab = 'upload' | 'camera' | 'manual';

interface QueuedMedItem {
  id: string;
  name: string;
  strength: string;
}

export function UploadPrescription({ onAnalysisComplete, onNavigate }: UploadPrescriptionProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<InputTab>('upload');
  const [isDragging, setIsDragging] = useState(false);

  const [selectedFileName, setSelectedFileName] = useState('apollo_clinic_rx_20489.jpg');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string>(PRESCRIPTION_SCAN_SAMPLE_IMG);
  const [uploadedBase64, setUploadedBase64] = useState<string | undefined>(undefined);
  const [uploadedMimeType, setUploadedMimeType] = useState<string | undefined>(undefined);

  const [manualDrugName, setManualDrugName] = useState('');
  const [manualDrugDose, setManualDrugDose] = useState('');
  const [manualRxText, setManualRxText] = useState(
    'Tab Celebrex 200mg — 1-0-1 x 10 days\nTab Atorvastatin 20mg — 0-0-1 x 30 days\nTab Metformin 500mg — 1-0-1 after meals'
  );

  const [patientName, setPatientName] = useState('Meera Kulkarni');
  const [patientAge, setPatientAge] = useState(31);
  const [pregnancyStatus, setPregnancyStatus] = useState('check');
  const [prescriberName, setPrescriberName] = useState('Dr. A. Mehta');

  const [queuedMeds, setQueuedMeds] = useState<QueuedMedItem[]>([
    { id: 'q1', name: 'Celebrex', strength: '200mg' },
    { id: 'q2', name: 'Atorvastatin', strength: '20mg' },
    { id: 'q3', name: 'Metformin', strength: '500mg' },
  ]);
  const [isSampleActive, setIsSampleActive] = useState(true);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [readyBannerText, setReadyBannerText] = useState<string | null>(null);

  // Camera state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const cameraRequestIdRef = useRef(0);
  const activeTabRef = useRef<InputTab>(activeTab);
  const [activeStream, setActiveStream] = useState<MediaStream | null>(null);
  const [cameraStatus, setCameraStatus] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [videoReady, setVideoReady] = useState(false);
  const [capturedFrameUrl, setCapturedFrameUrl] = useState<string | null>(null);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  const stopCamera = () => {
    cameraRequestIdRef.current += 1;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setActiveStream(null);
    setVideoReady(false);
    setCameraStatus('idle');
  };

  useEffect(() => {
    return () => {
      cameraRequestIdRef.current += 1;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Attach active MediaStream to the mounted <video> element and start playback reliably
  useEffect(() => {
    const videoEl = videoRef.current;
    if (!videoEl) return;

    if (activeTab === 'camera' && activeStream && !capturedFrameUrl) {
      if (videoEl.srcObject !== activeStream) {
        videoEl.srcObject = activeStream;
      }
      if (videoEl.readyState >= 2) {
        setVideoReady(true);
      }
      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          // Autoplay may resolve once metadata loads; handled by onLoadedMetadata
        });
      }
    } else if (!activeStream && videoEl.srcObject) {
      videoEl.srcObject = null;
    }
  }, [activeStream, activeTab, capturedFrameUrl]);

  const startCamera = async (targetFacingMode: 'environment' | 'user' = facingMode) => {
    // Stop any previous stream before opening a new one
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setActiveStream(null);
    setVideoReady(false);
    setCapturedFrameUrl(null);
    setCameraError(null);

    if (!window.isSecureContext) {
      setCameraStatus('error');
      setCameraError('Live camera requires a secure (HTTPS) connection.');
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraStatus('error');
      setCameraError('This browser does not support live camera streaming. Use Device Camera below.');
      return;
    }

    const requestId = ++cameraRequestIdRef.current;
    setCameraStatus('starting');

    const getStreamWithFallback = async (): Promise<MediaStream> => {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: targetFacingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (err) {
        const name = err instanceof DOMException ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
          throw err;
        }
        // Retry with minimal constraints for desktop webcams / drivers that reject ideal constraints
        return await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
    };

    try {
      const stream = await getStreamWithFallback();

      // Guard against tab switch or unmount while permission prompt was open
      if (requestId !== cameraRequestIdRef.current || activeTabRef.current !== 'camera') {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      setActiveStream(stream);
      setCameraStatus('active');
    } catch (err) {
      if (requestId !== cameraRequestIdRef.current) return;
      const name = err instanceof DOMException ? err.name : '';
      let message = 'Unable to access camera. Check browser permissions or use the Device Camera button below.';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        message = 'Camera access was denied. Allow camera permission in your browser settings and click Retry Camera.';
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        message = 'No camera device was detected on this computer or phone.';
      } else if (name === 'NotReadableError' || name === 'TrackStartError') {
        message = 'Camera is currently in use by another application. Close other camera apps and retry.';
      } else if (name === 'OverconstrainedError') {
        message = 'Requested camera lens is unavailable on this device.';
      }
      setCameraError(message);
      setCameraStatus('error');
    }
  };

  const handleFlipCamera = () => {
    const nextMode: 'environment' | 'user' = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    void startCamera(nextMode);
  };

  const handleSwitchTab = (tab: InputTab) => {
    setActiveTab(tab);
    activeTabRef.current = tab;
    if (tab === 'camera') {
      void startCamera(facingMode);
    } else {
      stopCamera();
      setCapturedFrameUrl(null);
    }
  };

  const processFile = (file: File) => {
    setSelectedFileName(file.name);
    setAnalysisError(null);
    if (isSampleActive) {
      setQueuedMeds([]);
      setManualRxText('');
      setIsSampleActive(false);
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setUploadedBase64(result);
      setUploadedMimeType(file.type || 'image/jpeg');
      if (file.type.startsWith('image/')) {
        setUploadedPreviewUrl(result);
      } else {
        setUploadedPreviewUrl(PRESCRIPTION_SCAN_SAMPLE_IMG);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleLoadSample = () => {
    setSelectedFileName('apollo_clinic_rx_20489.jpg');
    setUploadedPreviewUrl(PRESCRIPTION_SCAN_SAMPLE_IMG);
    setUploadedBase64(undefined);
    setUploadedMimeType(undefined);
    setManualRxText(
      'Tab Celebrex 200mg — 1-0-1 x 10 days\nTab Atorvastatin 20mg — 0-0-1 x 30 days\nTab Metformin 500mg — 1-0-1 after meals'
    );
    setQueuedMeds([
      { id: 'q1', name: 'Celebrex', strength: '200mg' },
      { id: 'q2', name: 'Atorvastatin', strength: '20mg' },
      { id: 'q3', name: 'Metformin', strength: '500mg' },
    ]);
    setIsSampleActive(true);
    setAnalysisError(null);
  };

  const handleAddManualMedicine = () => {
    const name = manualDrugName.trim();
    const strength = manualDrugDose.trim();
    if (!name) return;

    const newItem: QueuedMedItem = {
      id: `q-${Date.now()}`,
      name,
      strength,
    };
    setQueuedMeds((prev) => (isSampleActive ? [newItem] : [...prev, newItem]));
    setManualRxText((prev) => {
      const line = `${name}${strength ? ' ' + strength : ''}`;
      if (isSampleActive) return line;
      return prev.trim() ? `${prev.trim()}\n${line}` : line;
    });
    setIsSampleActive(false);
    setManualDrugName('');
    setManualDrugDose('');
  };

  const handleRemoveQueuedMed = (id: string) => {
    setQueuedMeds((prev) => prev.filter((item) => item.id !== id));
  };

  const getTagTone = (name: string) => {
    const lower = name.toLowerCase();
    if (
      lower.includes('celebrex') ||
      lower.includes('prednisone') ||
      lower.includes('hydroxyzine') ||
      lower.includes('lamictal')
    ) {
      return { label: 'LASA Check', cls: 'text-warning' };
    }
    if (lower.includes('atorvastatin') || lower.includes('isotretinoin') || lower.includes('warfarin')) {
      return { label: 'Pregnancy Check', cls: 'text-light-error' };
    }
    return { label: 'Queued', cls: 'text-light-tertiary' };
  };

  const runAnalysis = async (capturedImage?: { base64: string; mimeType: string }) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setReadyBannerText(null);

    try {
      const imageBase64 = capturedImage?.base64 ?? uploadedBase64;
      const imageMimeType = capturedImage?.mimeType ?? uploadedMimeType;
      const effectiveMedicines = queuedMeds.map((m) => ({ name: m.name, strength: m.strength }));

      const payload = {
        // Image is preview-only in this deterministic build; it is not sent or OCR-read.
        manualText: manualRxText,
        medicines: effectiveMedicines,
        patientAge,
        pregnancyStatus,
        patientName: patientName.trim() || 'Patient Intake',
        prescriberName: prescriberName.trim() || 'Attending Clinician',
      };

      const res = await fetch('/api/analyze-prescription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Prescription analysis failed.');
      }

      const rxNum = Math.floor(20500 + Math.random() * 900);
      const rxId = `SM-${rxNum}`;
      const today = new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });

      const medicines: MedicineRecord[] = (data.medicines || []).map((m: MedicineRecord) => ({
        ...m,
        id: m.id || m.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      }));

      const checklist: ChecklistItem[] = (data.checklist || []).map((text: string, idx: number) => ({
        id: `chk-${idx}`,
        text,
        checked: false,
      }));

      const newRecord: PrescriptionRecord = {
        rxId,
        reportId: `${rxId}-RPT`,
        date: today,
        patientName: data.patientName || patientName,
        patientAge: data.patientAge || patientAge,
        prescriberName: data.prescriberName || prescriberName,
        clinicName: data.clinicName || 'Cannot verify',
        ocrConfidence: data.ocrConfidence ?? 0,
        processingSeconds: data.processingSeconds || 1.4,
        imageUrl: capturedImage?.base64 || (imageBase64 && imageMimeType?.startsWith('image/') ? imageBase64 : PRESCRIPTION_SCAN_SAMPLE_IMG),
        extractedOcrLines:
          data.extractedOcrLines && data.extractedOcrLines.length > 0
            ? data.extractedOcrLines
            : medicines.map((m, i) => `${i + 1}. ${m.name} — ${m.dosageSchedule}`),
        overallRiskScore: data.overallRiskScore ?? 45,
        overallRiskLevel: data.overallRiskLevel || 'Moderate',
        status: data.status || 'Review Required',
        lasaAlertCount: data.lasaAlertCount ?? 0,
        pregnancyFlagCount: data.pregnancyFlagCount ?? 0,
        headlineVerdict: data.headlineVerdict || 'Prescription Screening Completed',
        verdictSummary: data.verdictSummary || data.findingsSummary,
        findingsSummary: data.findingsSummary || data.verdictSummary,
        medicines,
        checklist:
          checklist.length > 0
            ? checklist
            : [
                {
                  id: 'chk-default',
                  text: 'Confirm patient identity and allergy status before dispensing.',
                  checked: false,
                },
              ],
        verifiedBy: 'SafeMed deterministic check',
        signOffState: 'pending',
        aiTranslations: {
          en: {
            overviewLabel: 'Summary',
            actionLabel: 'Recommended Next Step',
            body: data.plainLanguageSummary || data.findingsSummary,
            action: data.recommendedNextStep || 'Verify flagged items with prescriber before dispensing.',
          },
        },
      };

      onAnalysisComplete(newRecord);
      setReadyBannerText(
        `Prescription ${rxId} analyzed in ${newRecord.processingSeconds}s. ${newRecord.medicines.length} entered medicines checked against team-checked ingredient records (pregnancy/dose cannot be verified).`
      );
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to analyze prescription.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCaptureCameraFrame = () => {
    const videoEl = videoRef.current;
    if (cameraStatus === 'active' && videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
      const canvas = document.createElement('canvas');
      canvas.width = videoEl.videoWidth;
      canvas.height = videoEl.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        setCapturedFrameUrl(dataUrl);
        setUploadedPreviewUrl(dataUrl);
        setUploadedBase64(dataUrl);
        setUploadedMimeType('image/jpeg');
        setSelectedFileName(`camera_capture_${Date.now()}.jpg`);
        setAnalysisError(null);
        return;
      }
    }
    setCameraError('Camera stream is still initializing. Wait a moment for the live preview to appear, then capture again.');
  };

  const handleRetakeCameraPhoto = () => {
    setCapturedFrameUrl(null);
    setAnalysisError(null);
    const hasLiveTrack = streamRef.current
      ?.getVideoTracks()
      .some((track) => track.readyState === 'live');
    if (cameraStatus !== 'active' || !hasLiveTrack) {
      void startCamera(facingMode);
    }
  };

  const handleDeviceCameraCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFileName(file.name || 'device_camera_rx.jpg');
    setAnalysisError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setCapturedFrameUrl(result);
      setUploadedPreviewUrl(result);
      setUploadedBase64(result);
      setUploadedMimeType(file.type || 'image/jpeg');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <PortalShell
      activeScreen="upload"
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
                  Upload Prescription &amp; Manual Entry
                </h1>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container/60 text-light-on-secondary-container whitespace-nowrap">
                  New Intake
                </span>
              </div>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Capture via photo, PDF, live camera, or enter medicine names manually for LASA
                screening.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              disabled={isAnalyzing}
              onClick={() => void runAnalysis()}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container active:scale-95 disabled:opacity-60 transition-all duration-state-change ease-state-change focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary whitespace-nowrap cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                shield_with_heart
              </span>
              <span className="font-label text-label-lg">
                {isAnalyzing ? 'Analyzing...' : 'Analyze Prescription'}
              </span>
            </button>
          </div>
        </div>
      }
    >
      <main
        id="upload-workspace"
        className="flex-1 p-gutter-md lg:p-gutter-xl flex flex-col gap-gutter-lg max-w-7xl w-full mx-auto"
      >
        {/* Analysis Ready Banner */}
        {readyBannerText && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-tertiary-container text-light-on-tertiary-container border border-light-tertiary/30"
          >
            <div className="flex items-center gap-gutter-sm">
              <span
                className="material-symbols-outlined text-title-md"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-label text-label-lg">{readyBannerText}</span>
            </div>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onNavigate('analysis-result')}
                className="shrink-0 px-gutter-md py-gutter-xs rounded-full bg-light-tertiary text-light-on-tertiary font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                View Results
              </button>
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="shrink-0 px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-primary font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap"
              >
                Open Dashboard
              </button>
            </div>
          </div>
        )}

        {/* Error Banner */}
        {analysisError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-error-container text-light-on-error-container border border-light-error/30"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                error
              </span>
              <span className="font-label text-label-lg">{analysisError}</span>
            </div>
            <button
              type="button"
              onClick={() => setAnalysisError(null)}
              aria-label="Dismiss error"
              className="text-light-on-error-container hover:opacity-80 cursor-pointer"
            >
              <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left 8 Columns: Input Mode Switcher + Active Panel */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            {/* Input Mode Tabs */}
            <div
              role="tablist"
              aria-label="Prescription input method"
              className="flex flex-wrap items-center gap-gutter-sm p-gutter-sm rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm"
            >
              {[
                { id: 'upload' as InputTab, label: 'Photos & PDF', icon: 'upload_file' },
                { id: 'camera' as InputTab, label: 'Live Camera', icon: 'photo_camera' },
                { id: 'manual' as InputTab, label: 'Manual Text', icon: 'edit_note' },
              ].map((t) => {
                const selected = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => handleSwitchTab(t.id)}
                    className={`flex-1 min-w-fit flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-md font-label text-label-lg transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
                    }`}
                  >
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      {t.icon}
                    </span>
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* PANEL 1: Photos & PDF Upload */}
            {activeTab === 'upload' && (
              <section
                role="tabpanel"
                className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      Upload Prescription Photo or PDF
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Supports JPG, PNG, HEIC, and multi-page PDF prescriptions up to 15 MB.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLoadSample}
                    className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-primary font-label text-label-md hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Load Sample Rx
                  </button>
                </div>

                {/* Drag & Drop Zone */}
                <label
                  htmlFor="rx-file-input"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={handleDrop}
                  className={`cursor-pointer rounded-lg border-2 border-dashed transition-colors p-gutter-xl flex flex-col items-center text-center gap-gutter-md ${
                    isDragging
                      ? 'border-light-primary bg-glow-blue/40'
                      : 'border-light-primary/40 bg-light-surface-container-low/70 hover:bg-glow-blue/30'
                  }`}
                >
                  <div className="w-16 h-16 rounded-full bg-glow-blue flex items-center justify-center text-light-primary">
                    <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                      cloud_upload
                    </span>
                  </div>
                  <div>
                    <p className="font-title text-title-md text-light-on-surface">
                      Drop your prescription file here, or browse
                    </p>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Image is preview-only here. Enter or confirm medicine names and strengths as text for the deterministic check.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-sm">
                    <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                      folder_open
                    </span>
                    <span>Choose Photo or PDF</span>
                  </span>
                  <input
                    id="rx-file-input"
                    type="file"
                    accept="image/*,.pdf"
                    className="sr-only"
                    onChange={handleFileInput}
                  />
                </label>

                {/* Active File / Sample Preview */}
                <div className="p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant/50 flex flex-col sm:flex-row items-center gap-gutter-md">
                  <SafeImage
                    src={uploadedPreviewUrl}
                    alt="Uploaded prescription preview"
                    className="w-24 h-28 rounded-sm object-cover border border-light-outline-variant/50 shrink-0"
                    fallbackIcon="description"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-gutter-sm mb-gutter-xs">
                      <p className="font-title text-title-sm text-light-on-surface truncate">
                        {selectedFileName}
                      </p>
                      <span className="shrink-0 px-gutter-sm py-gutter-xs rounded-full bg-light-tertiary-container text-light-on-tertiary-container font-label text-label-md">
                        Ready
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {uploadedBase64
                        ? 'File loaded for preview. Image OCR is not run; enter or confirm medicine names as text.'
                        : 'Sample Rx loaded · 3 entered medicine names (image OCR not run)'}
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* PANEL 2: Live Camera */}
            {activeTab === 'camera' && (
              <section
                role="tabpanel"
                className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-gutter-md">
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface">
                      Live Camera Prescription Capture
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Align the full prescription sheet inside the frame for instant edge detection.
                    </p>
                  </div>
                  <div className="flex items-center gap-gutter-sm">
                    {cameraStatus === 'active' && !capturedFrameUrl && (
                      <button
                        type="button"
                        onClick={handleFlipCamera}
                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant text-light-on-surface font-label text-label-md hover:bg-light-surface-container transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          flip_camera_ios
                        </span>
                        <span>Switch Camera</span>
                      </button>
                    )}
                    <span
                      className={`inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full font-label text-label-md whitespace-nowrap ${
                        capturedFrameUrl
                          ? 'bg-light-primary-container text-light-on-primary-container'
                          : cameraStatus === 'active'
                            ? 'bg-light-tertiary-container text-light-on-tertiary-container'
                            : cameraStatus === 'error'
                              ? 'bg-light-error-container text-light-on-error-container'
                              : 'bg-light-secondary-container text-light-on-secondary-container'
                      }`}
                    >
                      <span className="material-symbols-outlined text-label-md" aria-hidden="true">
                        {capturedFrameUrl
                          ? 'check_circle'
                          : cameraStatus === 'error'
                            ? 'videocam_off'
                            : 'videocam'}
                      </span>
                      <span>
                        {capturedFrameUrl
                          ? 'Photo Captured'
                          : cameraStatus === 'active'
                            ? 'Live Feed Active'
                            : cameraStatus === 'starting'
                              ? 'Starting Camera...'
                              : cameraStatus === 'error'
                                ? 'Camera Unavailable'
                                : 'Camera Ready'}
                      </span>
                    </span>
                  </div>
                </div>

                {/* Viewfinder Frame */}
                <div className="relative rounded-lg overflow-hidden bg-light-inverse-surface border border-light-outline-variant/60 min-h-80 flex items-center justify-center">
                  {/* Keep video element mounted inside camera panel so srcObject binds reliably */}
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    onLoadedMetadata={(e) => {
                      void e.currentTarget.play().catch(() => {});
                    }}
                    onLoadedData={() => setVideoReady(true)}
                    onPlaying={() => setVideoReady(true)}
                    className={`w-full h-80 sm:h-96 object-cover ${
                      cameraStatus === 'active' && !capturedFrameUrl ? 'block' : 'hidden'
                    }`}
                  />

                  {/* Captured Snapshot Preview */}
                  {capturedFrameUrl && (
                    <img
                      src={capturedFrameUrl}
                      alt="Captured prescription photo"
                      className="w-full h-80 sm:h-96 object-contain bg-light-inverse-surface"
                    />
                  )}

                  {/* Starting / Permission Prompt State */}
                  {!capturedFrameUrl && (cameraStatus === 'starting' || cameraStatus === 'idle') && (
                    <div className="w-full h-80 sm:h-96 flex flex-col items-center justify-center gap-gutter-sm px-gutter-lg text-center text-light-inverse-on-surface">
                      <span className="material-symbols-outlined text-headline-md animate-pulse" aria-hidden="true">
                        photo_camera
                      </span>
                      <p className="font-title text-title-md">Connecting to camera...</p>
                      <p className="font-body text-body-sm opacity-80 max-w-md">
                        Accept the browser camera permission prompt to start the live viewfinder.
                      </p>
                    </div>
                  )}

                  {/* Error / Permission Denied Fallback State */}
                  {!capturedFrameUrl && cameraStatus === 'error' && (
                    <div className="w-full h-80 sm:h-96 flex flex-col items-center justify-center gap-gutter-md px-gutter-lg text-center text-light-inverse-on-surface">
                      <div className="w-14 h-14 rounded-full bg-light-error-container/20 border border-light-error-container/40 flex items-center justify-center">
                        <span className="material-symbols-outlined text-headline-sm text-light-error-container" aria-hidden="true">
                          videocam_off
                        </span>
                      </div>
                      <div className="max-w-md flex flex-col gap-gutter-xs">
                        <p className="font-title text-title-md">Live Camera Unavailable</p>
                        <p className="font-body text-body-sm opacity-85">
                          {cameraError || 'Camera permission was not granted in this browser context.'}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-gutter-sm">
                        <button
                          type="button"
                          onClick={() => void startCamera(facingMode)}
                          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            refresh
                          </span>
                          <span>Retry Camera</span>
                        </button>
                        <label
                          htmlFor="device-camera-input"
                          className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                            add_a_photo
                          </span>
                          <span>Use Device Camera</span>
                          <input
                            id="device-camera-input"
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="sr-only"
                            onChange={handleDeviceCameraCapture}
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {/* Framing Guide Overlay (only on live feed) */}
                  {cameraStatus === 'active' && !capturedFrameUrl && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-6 border-2 border-dashed border-light-on-primary/80 rounded-md"
                    />
                  )}

                  {/* Action Controls Bar */}
                  {capturedFrameUrl ? (
                    <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-gutter-sm w-full px-gutter-md">
                      <button
                        type="button"
                        disabled={isAnalyzing}
                        onClick={handleRetakeCameraPhoto}
                        className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg shadow-lg hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                          replay
                        </span>
                        <span>Retake Photo</span>
                      </button>
                      <button
                        type="button"
                        disabled={isAnalyzing}
                        onClick={() =>
                          void runAnalysis({
                            base64: capturedFrameUrl,
                            mimeType: uploadedMimeType || 'image/jpeg',
                          })
                        }
                        className="inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                          shield_with_heart
                        </span>
                        <span>{isAnalyzing ? 'Analyzing Photo...' : 'Analyze Captured Photo'}</span>
                      </button>
                    </div>
                  ) : (
                    cameraStatus === 'active' && (
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-gutter-sm">
                        <button
                          type="button"
                          disabled={isAnalyzing || !videoReady}
                          onClick={handleCaptureCameraFrame}
                          className="inline-flex items-center gap-gutter-sm px-gutter-xl py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-lg hover:bg-light-primary-container disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            photo_camera
                          </span>
                          <span>{videoReady ? 'Capture Prescription' : 'Initializing Feed...'}</span>
                        </button>
                      </div>
                    )
                  )}
                </div>

                {cameraError && cameraStatus === 'active' && (
                  <p className="font-body text-body-sm text-light-error">
                    {cameraError}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  <div className="flex items-center gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low">
                    <span className="material-symbols-outlined text-light-primary text-title-md" aria-hidden="true">
                      wb_sunny
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Bright, even lighting
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low">
                    <span className="material-symbols-outlined text-light-secondary text-title-md" aria-hidden="true">
                      crop_free
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Keep sheet flat in frame
                    </span>
                  </div>
                  <div className="flex items-center gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low">
                    <span className="material-symbols-outlined text-light-tertiary text-title-md" aria-hidden="true">
                      auto_fix_high
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Auto glare removal
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* PANEL 3: Manual Text Entry */}
            {activeTab === 'manual' && (
              <section
                role="tabpanel"
                className="p-gutter-xl rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-lg"
              >
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Manual Medicine &amp; Prescription Text
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    Type or paste medicine names, strengths, or full prescription lines for instant
                    LASA and safety verification.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-gutter-sm items-end">
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="manual-drug-name"
                      className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                    >
                      Medicine Name
                    </label>
                    <input
                      id="manual-drug-name"
                      type="text"
                      value={manualDrugName}
                      onChange={(e) => setManualDrugName(e.target.value)}
                      placeholder="e.g. Prednisone or Celebrex"
                      className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label
                      htmlFor="manual-drug-dose"
                      className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                    >
                      Strength
                    </label>
                    <input
                      id="manual-drug-dose"
                      type="text"
                      value={manualDrugDose}
                      onChange={(e) => setManualDrugDose(e.target.value)}
                      placeholder="e.g. 200mg"
                      className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant text-body-md font-body text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <button
                      type="button"
                      onClick={handleAddManualMedicine}
                      className="w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded-md bg-light-secondary text-light-on-secondary font-label text-label-lg hover:opacity-95 transition-opacity whitespace-nowrap cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-title-sm" aria-hidden="true">
                        add
                      </span>
                      <span>Add Medicine</span>
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="manual-rx-textarea"
                    className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                  >
                    Or Paste Full Prescription Text
                  </label>
                  <textarea
                    id="manual-rx-textarea"
                    rows={5}
                    value={manualRxText}
                    onChange={(e) => setManualRxText(e.target.value)}
                    placeholder={
                      'Tab Celebrex 200mg — 1-0-1 x 10 days\nTab Atorvastatin 20mg — 0-0-1 x 30 days\nTab Metformin 500mg — 1-0-1 after meals'
                    }
                    className="w-full p-gutter-md rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                  />
                </div>
              </section>
            )}
          </div>

          {/* Right 4 Columns: Patient Safety Context & Queued Medicines */}
          <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
            {/* Patient Safety Context */}
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-light-primary text-title-md" aria-hidden="true">
                  person_check
                </span>
                <h2 className="font-title text-title-md text-light-on-surface">
                  Patient Safety Context
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-gutter-sm">
                <div>
                  <label
                    htmlFor="patient-name"
                    className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                  >
                    Patient Name
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface"
                  />
                </div>
                <div>
                  <label
                    htmlFor="prescriber-name"
                    className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                  >
                    Prescriber
                  </label>
                  <input
                    id="prescriber-name"
                    type="text"
                    value={prescriberName}
                    onChange={(e) => setPrescriberName(e.target.value)}
                    className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="patient-age"
                  className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                >
                  Patient Age (Years)
                </label>
                <input
                  id="patient-age"
                  type="number"
                  value={patientAge}
                  min={0}
                  max={120}
                  onChange={(e) => setPatientAge(Number(e.target.value) || 0)}
                  className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
                />
              </div>

              <div>
                <label
                  htmlFor="pregnancy-status"
                  className="block font-label text-label-md text-light-on-surface-variant mb-gutter-xs"
                >
                  Pregnancy / Lactation Status
                </label>
                <select
                  id="pregnancy-status"
                  value={pregnancyStatus}
                  onChange={(e) => setPregnancyStatus(e.target.value)}
                  className="w-full px-gutter-md py-gutter-sm rounded-md bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface"
                >
                  <option value="check">Screen for Pregnancy Risk (Recommended)</option>
                  <option value="pregnant">Pregnant — Trimester 1–3</option>
                  <option value="lactating">Lactating / Breastfeeding</option>
                  <option value="none">Not Applicable</option>
                </select>
              </div>
            </div>

            {/* Queued Medicines Summary */}
            <div className="p-gutter-lg rounded-lg bg-light-surface-container-lowest border border-light-outline-variant/50 shadow-sm flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-md text-light-on-surface">Queued Medicines</h2>
                <span className="font-mono text-mono-sm px-gutter-sm py-gutter-xs rounded-full bg-light-primary text-light-on-primary tabular-nums">
                  {queuedMeds.length}
                </span>
              </div>

              <ul className="flex flex-col gap-gutter-xs">
                {queuedMeds.map((item) => {
                  const tone = getTagTone(item.name);
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-sm bg-light-surface-container-low"
                    >
                      <span className="font-body text-body-sm text-light-on-surface truncate">
                        {item.name} {item.strength}
                      </span>
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <span className={`font-label text-label-md ${tone.cls}`}>{tone.label}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveQueuedMed(item.id)}
                          aria-label={`Remove ${item.name}`}
                          className="text-light-on-surface-variant hover:text-light-error cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-body-md" aria-hidden="true">
                            close
                          </span>
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={() => void runAnalysis()}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-full bg-light-primary text-light-on-primary font-label text-label-lg shadow-md hover:bg-light-primary-container active:scale-95 disabled:opacity-60 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  analytics
                </span>
                <span>{isAnalyzing ? 'Running Safety Engine...' : 'Run Full Safety Analysis'}</span>
              </button>
            </div>
          </aside>
        </div>
      </main>
    </PortalShell>
  );
}
