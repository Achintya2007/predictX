import React, { createContext, useContext, useEffect, useState } from 'react';
import { INITIAL_MACHINES, type MachineRecord } from '../data/machines';
import { INITIAL_ALERTS, type AlertRecord } from '../data/alerts';
import {
  INITIAL_MAINTENANCE_RECORDS,
  type MaintenanceRecord,
} from '../data/maintenance';
import type { PredictionResult } from '../utils/predictionLogic';

export type ThemeMode = 'navy' | 'charcoal' | 'light';
export type TempUnit = 'C' | 'K';
export type DefaultTimeframe = '7d' | '14d' | '30d';

export interface AppSettings {
  theme: ThemeMode;
  tempUnit: TempUnit;
  defaultTimeframe: DefaultTimeframe;
  compactTables: boolean;
  highlightCriticalAlerts: boolean;
  warningThresholdAlerts: boolean;
  showNormalLogsByDefault: boolean;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: 'navy',
  tempUnit: 'C',
  defaultTimeframe: '14d',
  compactTables: false,
  highlightCriticalAlerts: true,
  warningThresholdAlerts: true,
  showNormalLogsByDefault: true,
};

const STORAGE_KEYS = {
  maintenance: 'predictx_maintenance_v1',
  alerts: 'predictx_alerts_v1',
  settings: 'predictx_settings_v1',
  predictions: 'predictx_predictions_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface AppContextValue {
  machines: MachineRecord[];
  alerts: AlertRecord[];
  maintenanceRecords: MaintenanceRecord[];
  recentPredictions: PredictionResult[];
  settings: AppSettings;
  toggleAcknowledgeAlert: (id: string) => void;
  addMaintenanceRecord: (record: Omit<MaintenanceRecord, 'id'>) => void;
  updateMaintenanceRecord: (record: MaintenanceRecord) => void;
  deleteMaintenanceRecord: (id: string) => void;
  addPredictionHistory: (result: PredictionResult) => void;
  clearPredictionHistory: () => void;
  updateSettings: (partial: Partial<AppSettings>) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [machines] = useState<MachineRecord[]>(INITIAL_MACHINES);

  const [alerts, setAlerts] = useState<AlertRecord[]>(() =>
    readStorage<AlertRecord[]>(STORAGE_KEYS.alerts, INITIAL_ALERTS)
  );

  const [maintenanceRecords, setMaintenanceRecords] = useState<MaintenanceRecord[]>(
    () =>
      readStorage<MaintenanceRecord[]>(
        STORAGE_KEYS.maintenance,
        INITIAL_MAINTENANCE_RECORDS
      )
  );

  const [recentPredictions, setRecentPredictions] = useState<PredictionResult[]>(
    () => readStorage<PredictionResult[]>(STORAGE_KEYS.predictions, [])
  );

  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<AppSettings>>(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  }));

  // Apply theme classes to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('dark', 'theme-charcoal');
    if (settings.theme === 'navy') {
      root.classList.add('dark');
    } else if (settings.theme === 'charcoal') {
      root.classList.add('dark', 'theme-charcoal');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(alerts));
    } catch {
      // Ignore
    }
  }, [alerts]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.maintenance,
        JSON.stringify(maintenanceRecords)
      );
    } catch {
      // Ignore
    }
  }, [maintenanceRecords]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.predictions,
        JSON.stringify(recentPredictions.slice(0, 20))
      );
    } catch {
      // Ignore
    }
  }, [recentPredictions]);

  const toggleAcknowledgeAlert = (id: string) => {
    setAlerts((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, acknowledged: !item.acknowledged } : item
      )
    );
  };

  const addMaintenanceRecord = (record: Omit<MaintenanceRecord, 'id'>) => {
    const nextNum = maintenanceRecords.length + 15;
    const newItem: MaintenanceRecord = {
      ...record,
      id: `MNT-2026-${String(nextNum).padStart(3, '0')}`,
    };
    setMaintenanceRecords((prev) => [newItem, ...prev]);
  };

  const updateMaintenanceRecord = (updated: MaintenanceRecord) => {
    setMaintenanceRecords((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const deleteMaintenanceRecord = (id: string) => {
    setMaintenanceRecords((prev) => prev.filter((item) => item.id !== id));
  };

  const addPredictionHistory = (result: PredictionResult) => {
    setRecentPredictions((prev) => [result, ...prev].slice(0, 20));
  };

  const clearPredictionHistory = () => {
    setRecentPredictions([]);
  };

  const updateSettings = (partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const resetDemoData = () => {
    setAlerts(INITIAL_ALERTS);
    setMaintenanceRecords(INITIAL_MAINTENANCE_RECORDS);
    setRecentPredictions([]);
    setSettings(DEFAULT_SETTINGS);
  };

  return (
    <AppContext.Provider
      value={{
        machines,
        alerts,
        maintenanceRecords,
        recentPredictions,
        settings,
        toggleAcknowledgeAlert,
        addMaintenanceRecord,
        updateMaintenanceRecord,
        deleteMaintenanceRecord,
        addPredictionHistory,
        clearPredictionHistory,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within AppProvider');
  }
  return ctx;
}
