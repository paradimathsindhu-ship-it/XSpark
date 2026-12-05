import { useEffect, useState } from 'react';
import { SEED_PRESCRIPTIONS } from './data/safemedSeed';
import { AnalysisResult } from './screens/AnalysisResult';
import { ClinicalDashboard } from './screens/ClinicalDashboard';
import { DatabaseManager } from './screens/DatabaseManager';
import { HistoryReports } from './screens/HistoryReports';
import { LandingPage } from './screens/LandingPage';
import { MedicineDetails } from './screens/MedicineDetails';
import { UploadPrescription } from './screens/UploadPrescription';
import type {
  AppScreen,
  DatabaseStatus,
  MedicineRecord,
  PrescriptionRecord,
  SummaryLanguage,
  TranslatedSummary,
} from './types/safemed';

const STORAGE_KEY = 'safemed_records_v2_deterministic';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('landing');
  const [records, setRecords] = useState<PrescriptionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as PrescriptionRecord[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return SEED_PRESCRIPTIONS;
  });

  const [activeRxId, setActiveRxId] = useState<string>(SEED_PRESCRIPTIONS[0].rxId);
  const [selectedMedicineId, setSelectedMedicineId] = useState<string>(
    SEED_PRESCRIPTIONS[0].medicines[0].id
  );
  const [customMedicine, setCustomMedicine] = useState<MedicineRecord | null>(null);
  const [databaseStatus, setDatabaseStatus] = useState<DatabaseStatus | null>(null);

  useEffect(() => {
    fetch('/api/database/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: DatabaseStatus | null) => {
        if (data) setDatabaseStatus(data);
      })
      .catch(() => {
        // Ignore initial status load error
      });
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors
    }
  }, [records]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen]);

  const activeRx = records.find((r) => r.rxId === activeRxId) || records[0];

  const handleNavigate = (nextScreen: AppScreen) => {
    if (nextScreen !== 'medicine-details') {
      setCustomMedicine(null);
    }
    setScreen(nextScreen);
  };

  const handleAnalysisComplete = (newRecord: PrescriptionRecord) => {
    setRecords((prev) => [newRecord, ...prev]);
    setActiveRxId(newRecord.rxId);
    if (newRecord.medicines[0]) {
      setSelectedMedicineId(newRecord.medicines[0].id);
    }
    setCustomMedicine(null);
  };

  const handleOpenMedicineDetails = (medicineId: string) => {
    setSelectedMedicineId(medicineId);
    setCustomMedicine(null);
    setScreen('medicine-details');
  };

  const handleOpenSqlMedicine = (medicine: MedicineRecord) => {
    setCustomMedicine(medicine);
    setScreen('medicine-details');
  };

  const handleToggleChecklist = (rxId: string, itemId: string) => {
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.rxId !== rxId) return rec;
        return {
          ...rec,
          checklist: rec.checklist.map((item) =>
            item.id === itemId ? { ...item, checked: !item.checked } : item
          ),
        };
      })
    );
  };

  const handleSignOffRx = (rxId: string, signOffState: 'approved' | 'flagged') => {
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.rxId !== rxId) return rec;
        return {
          ...rec,
          signOffState,
          status: signOffState === 'approved' ? 'Ingredient Match' : 'Review Required',
        };
      })
    );
  };

  const handleSaveTranslation = (
    rxId: string,
    lang: SummaryLanguage,
    translation: TranslatedSummary
  ) => {
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.rxId !== rxId) return rec;
        return {
          ...rec,
          aiTranslations: {
            ...rec.aiTranslations,
            [lang]: translation,
          },
        };
      })
    );
  };

  if (screen === 'landing') {
    return <LandingPage activeRx={activeRx} onNavigate={handleNavigate} />;
  }

  if (screen === 'dashboard') {
    return (
      <ClinicalDashboard
        activeRx={activeRx}
        selectedMedicineId={selectedMedicineId}
        databaseStatus={databaseStatus}
        onSelectMedicine={setSelectedMedicineId}
        onOpenMedicineDetails={handleOpenMedicineDetails}
        onOpenSqlMedicine={handleOpenSqlMedicine}
        onToggleChecklist={handleToggleChecklist}
        onNavigate={handleNavigate}
      />
    );
  }

  if (screen === 'upload') {
    return (
      <UploadPrescription
        onAnalysisComplete={handleAnalysisComplete}
        onNavigate={handleNavigate}
      />
    );
  }

  if (screen === 'analysis-result') {
    return (
      <AnalysisResult
        activeRx={activeRx}
        onOpenMedicineDetails={handleOpenMedicineDetails}
        onSignOffRx={handleSignOffRx}
        onNavigate={handleNavigate}
      />
    );
  }

  if (screen === 'medicine-details') {
    return (
      <MedicineDetails
        activeRx={activeRx}
        selectedMedicineId={selectedMedicineId}
        customMedicine={customMedicine}
        databaseStatus={databaseStatus}
        onSelectMedicine={setSelectedMedicineId}
        onCustomMedicineLoaded={setCustomMedicine}
        onNavigate={handleNavigate}
      />
    );
  }

  if (screen === 'database') {
    return (
      <DatabaseManager
        databaseStatus={databaseStatus}
        onDatabaseUpdated={setDatabaseStatus}
        onOpenSqlMedicine={handleOpenSqlMedicine}
        onNavigate={handleNavigate}
      />
    );
  }

  return (
    <HistoryReports
      records={records}
      activeRxId={activeRxId}
      onSelectRecord={(rxId) => {
        setActiveRxId(rxId);
        const found = records.find((r) => r.rxId === rxId);
        if (found?.medicines[0]) {
          setSelectedMedicineId(found.medicines[0].id);
        }
      }}
      onOpenFullResult={(rxId) => {
        setActiveRxId(rxId);
        const found = records.find((r) => r.rxId === rxId);
        if (found?.medicines[0]) {
          setSelectedMedicineId(found.medicines[0].id);
        }
        setScreen('analysis-result');
      }}
      onSaveTranslation={handleSaveTranslation}
      onNavigate={handleNavigate}
    />
  );
}
