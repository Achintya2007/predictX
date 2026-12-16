import { predictMachineFailure } from '../utils/predictionLogic';

export type HealthStatus = 'Healthy' | 'Warning' | 'High Risk';

export interface SensorHistoryPoint {
  date: string; // YYYY-MM-DD
  label: string; // e.g. Dec 01
  airTemperature: number;
  processTemperature: number;
  temperature: number; // Operating spindle/housing temperature °C
  rotationalSpeed: number;
  torque: number;
  toolWear: number;
  failureProbability: number;
  healthScore: number;
}

export interface MachineRecord {
  id: string;
  name: string;
  machineType:
    | 'CNC Mill'
    | 'Hydraulic Press'
    | 'Industrial Lathe'
    | 'Centrifugal Compressor'
    | 'Robotic Welder'
    | 'Injection Molder';
  qualityGrade: 'L' | 'M' | 'H';
  location: string;
  temperature: number; // Operating housing/spindle temp (°C)
  airTemperature: number; // Ambient bay air temp (°C)
  processTemperature: number; // Process core temp (°C)
  rotationalSpeed: number; // RPM
  torque: number; // Nm
  toolWear: number; // min
  healthScore: number; // 0 - 100
  failureProbability: number; // 0 - 99 (%)
  status: HealthStatus;
  operatingHours: number;
  lastUpdated: string;
  history: SensorHistoryPoint[];
}

interface MachineSeed {
  id: string;
  name: string;
  machineType: MachineRecord['machineType'];
  qualityGrade: 'L' | 'M' | 'H';
  location: string;
  temperature: number;
  airTemperature: number;
  processTemperature: number;
  rotationalSpeed: number;
  torque: number;
  toolWear: number;
  operatingHours: number;
  trendSlope: 'stable' | 'gradual' | 'degrading';
}

const MACHINE_SEEDS: MachineSeed[] = [
  {
    id: 'MCH-1001',
    name: 'Haas VF-4SS CNC Vertical Mill',
    machineType: 'CNC Mill',
    qualityGrade: 'H',
    location: 'Bay A · Line 01',
    temperature: 58.4,
    airTemperature: 24.6,
    processTemperature: 35.1,
    rotationalSpeed: 1680,
    torque: 36.2,
    toolWear: 54,
    operatingHours: 4120,
    trendSlope: 'stable',
  },
  {
    id: 'MCH-1002',
    name: 'DMG Mori NLX-2500 CNC Lathe',
    machineType: 'Industrial Lathe',
    qualityGrade: 'M',
    location: 'Bay A · Line 02',
    temperature: 61.2,
    airTemperature: 25.1,
    processTemperature: 35.9,
    rotationalSpeed: 1590,
    torque: 40.8,
    toolWear: 88,
    operatingHours: 5340,
    trendSlope: 'stable',
  },
  {
    id: 'MCH-1003',
    name: 'Schuler HPD-400 Hydraulic Press',
    machineType: 'Hydraulic Press',
    qualityGrade: 'L',
    location: 'Bay B · Line 01',
    temperature: 89.6,
    airTemperature: 32.1,
    processTemperature: 46.4,
    rotationalSpeed: 1170,
    torque: 68.4,
    toolWear: 224,
    operatingHours: 9280,
    trendSlope: 'degrading',
  },
  {
    id: 'MCH-1004',
    name: 'Atlas Copco ZH-350 Compressor',
    machineType: 'Centrifugal Compressor',
    qualityGrade: 'H',
    location: 'Utilities · East Wing',
    temperature: 63.8,
    airTemperature: 25.4,
    processTemperature: 36.3,
    rotationalSpeed: 1840,
    torque: 34.5,
    toolWear: 62,
    operatingHours: 6410,
    trendSlope: 'stable',
  },
  {
    id: 'MCH-1005',
    name: 'Mazak Integrex i-200S Multi-Task',
    machineType: 'CNC Mill',
    qualityGrade: 'M',
    location: 'Bay A · Line 03',
    temperature: 76.5,
    airTemperature: 29.8,
    processTemperature: 41.6,
    rotationalSpeed: 1320,
    torque: 56.8,
    toolWear: 184,
    operatingHours: 7850,
    trendSlope: 'gradual',
  },
  {
    id: 'MCH-1006',
    name: 'FANUC M-710iC Robotic Welder',
    machineType: 'Robotic Welder',
    qualityGrade: 'H',
    location: 'Bay C · Assembly 01',
    temperature: 56.1,
    airTemperature: 24.2,
    processTemperature: 34.6,
    rotationalSpeed: 1740,
    torque: 31.4,
    toolWear: 46,
    operatingHours: 3190,
    trendSlope: 'stable',
  },
  {
    id: 'MCH-1007',
    name: 'Engel Victory 330 Injection Molder',
    machineType: 'Injection Molder',
    qualityGrade: 'L',
    location: 'Bay D · Molding 02',
    temperature: 92.3,
    airTemperature: 31.4,
    processTemperature: 45.8,
    rotationalSpeed: 1210,
    torque: 65.9,
    toolWear: 218,
    operatingHours: 8910,
    trendSlope: 'degrading',
  },
  {
    id: 'MCH-1008',
    name: 'Okuma LB3000 EX II Turning Center',
    machineType: 'Industrial Lathe',
    qualityGrade: 'M',
    location: 'Bay A · Line 04',
    temperature: 74.2,
    airTemperature: 28.6,
    processTemperature: 39.2,
    rotationalSpeed: 1365,
    torque: 54.9,
    toolWear: 179,
    operatingHours: 6820,
    trendSlope: 'gradual',
  },
  {
    id: 'MCH-1009',
    name: 'Ingersoll Rand Centac C800',
    machineType: 'Centrifugal Compressor',
    qualityGrade: 'M',
    location: 'Utilities · West Wing',
    temperature: 60.4,
    airTemperature: 25.0,
    processTemperature: 35.7,
    rotationalSpeed: 1920,
    torque: 38.9,
    toolWear: 74,
    operatingHours: 4980,
    trendSlope: 'stable',
  },
  {
    id: 'MCH-1010',
    name: 'Komatsu H1F-200 Servo Press',
    machineType: 'Hydraulic Press',
    qualityGrade: 'M',
    location: 'Bay B · Line 02',
    temperature: 79.1,
    airTemperature: 30.2,
    processTemperature: 42.1,
    rotationalSpeed: 1295,
    torque: 58.2,
    toolWear: 191,
    operatingHours: 7430,
    trendSlope: 'gradual',
  },
  {
    id: 'MCH-1011',
    name: 'ABB IRB-6700 Spot Welder',
    machineType: 'Robotic Welder',
    qualityGrade: 'H',
    location: 'Bay C · Assembly 02',
    temperature: 54.8,
    airTemperature: 23.9,
    processTemperature: 34.1,
    rotationalSpeed: 1650,
    torque: 29.8,
    toolWear: 38,
    operatingHours: 2840,
    trendSlope: 'stable',
  },
  {
    id: 'MCH-1012',
    name: 'Arburg Allrounder 570A Molder',
    machineType: 'Injection Molder',
    qualityGrade: 'H',
    location: 'Bay D · Molding 01',
    temperature: 62.7,
    airTemperature: 25.8,
    processTemperature: 36.4,
    rotationalSpeed: 1710,
    torque: 42.1,
    toolWear: 96,
    operatingHours: 5110,
    trendSlope: 'stable',
  },
];

// Deterministic pseudo-random wave so charts remain reproducible across refreshes
function deterministicNoise(seedIdx: number, dayIdx: number): number {
  const x = Math.sin(seedIdx * 17.3 + dayIdx * 3.7) * 43758.5453;
  return x - Math.floor(x) - 0.5; // [-0.5, 0.5]
}

function buildMachineHistory(seed: MachineSeed, seedIdx: number): SensorHistoryPoint[] {
  const points: SensorHistoryPoint[] = [];
  const totalDays = 30;
  const anchorDate = new Date('2026-12-15T09:00:00Z');

  for (let i = totalDays - 1; i >= 0; i--) {
    const progress = (totalDays - 1 - i) / (totalDays - 1); // 0 -> 1 (today)
    const d = new Date(anchorDate);
    d.setUTCDate(anchorDate.getUTCDate() - i);

    const dateStr = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      timeZone: 'UTC',
    });

    const n = deterministicNoise(seedIdx + 1, i);
    const factor =
      seed.trendSlope === 'degrading'
        ? 0.68 + progress * 0.32
        : seed.trendSlope === 'gradual'
        ? 0.8 + progress * 0.2
        : 0.96 + progress * 0.04;

    const airTemperature = Number(
      (seed.airTemperature * (0.94 + progress * 0.06) + n * 1.4).toFixed(1)
    );
    const processTemperature = Number(
      (seed.processTemperature * (0.9 + progress * 0.1) + n * 1.6).toFixed(1)
    );
    const temperature = Number(
      (seed.temperature * factor + n * 2.4).toFixed(1)
    );
    const rotationalSpeed = Math.round(
      seed.rotationalSpeed * (seed.trendSlope === 'degrading' ? 1.15 - progress * 0.15 : 1) +
        n * 75
    );
    const torque = Number((seed.torque * factor + n * 3.2).toFixed(1));
    const toolWear = Math.max(
      4,
      Math.round(seed.toolWear * (0.55 + progress * 0.45))
    );

    const pred = predictMachineFailure({
      machineId: seed.id,
      type: seed.qualityGrade,
      airTemperature,
      processTemperature,
      rotationalSpeed,
      torque,
      toolWear,
    });

    points.push({
      date: dateStr,
      label,
      airTemperature,
      processTemperature,
      temperature,
      rotationalSpeed,
      torque,
      toolWear,
      failureProbability: pred.failureProbability,
      healthScore: Math.max(8, 100 - pred.failureProbability),
    });
  }

  return points;
}

export const INITIAL_MACHINES: MachineRecord[] = MACHINE_SEEDS.map((seed, idx) => {
  const evaluation = predictMachineFailure({
    machineId: seed.id,
    type: seed.qualityGrade,
    airTemperature: seed.airTemperature,
    processTemperature: seed.processTemperature,
    rotationalSpeed: seed.rotationalSpeed,
    torque: seed.torque,
    toolWear: seed.toolWear,
  });

  const status: HealthStatus =
    evaluation.riskLevel === 'High'
      ? 'High Risk'
      : evaluation.riskLevel === 'Medium'
      ? 'Warning'
      : 'Healthy';

  return {
    id: seed.id,
    name: seed.name,
    machineType: seed.machineType,
    qualityGrade: seed.qualityGrade,
    location: seed.location,
    temperature: seed.temperature,
    airTemperature: seed.airTemperature,
    processTemperature: seed.processTemperature,
    rotationalSpeed: seed.rotationalSpeed,
    torque: seed.torque,
    toolWear: seed.toolWear,
    failureProbability: evaluation.failureProbability,
    healthScore: Math.max(8, 100 - evaluation.failureProbability),
    status,
    operatingHours: seed.operatingHours,
    lastUpdated: '2026-12-15 09:42 UTC',
    history: buildMachineHistory(seed, idx),
  };
});

export const MACHINE_TYPES: Array<MachineRecord['machineType']> = [
  'CNC Mill',
  'Hydraulic Press',
  'Industrial Lathe',
  'Centrifugal Compressor',
  'Robotic Welder',
  'Injection Molder',
];
