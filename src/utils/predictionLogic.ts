/**
 * PredictX — Rule-Driven Demonstration Prediction Engine
 *
 * IMPORTANT NOTICE:
 * This module implements transparent, heuristic rule-based failure risk scoring
 * for demonstration and educational portfolio purposes ONLY. It is NOT a trained
 * machine learning model.
 *
 * FUTURE ML INTEGRATION GUIDE:
 * To connect a trained Python Scikit-learn (Random Forest) or XGBoost REST API,
 * replace the body of `predictMachineFailure` / `predictBatchRecords` with an
 * async `fetch('/api/predict', ...)` call while keeping the exact same
 * `SensorInput` and `PredictionResult` contracts.
 */

export type RiskLevel = 'Low' | 'Medium' | 'High';

export interface SensorInput {
  machineId: string;
  type: string; // e.g. 'L' | 'M' | 'H' or machine category
  airTemperature: number; // °C (or Kelvin if > 150, auto-normalized)
  processTemperature: number; // °C (or Kelvin if > 150, auto-normalized)
  rotationalSpeed: number; // RPM
  torque: number; // Nm
  toolWear: number; // minutes
}

export interface ParameterContribution {
  parameter: string;
  key: 'toolWear' | 'torque' | 'temperature' | 'rotationalSpeed' | 'powerStrain';
  observedValue: string;
  thresholdNote: string;
  impactScore: number; // 0 - 100 normalized severity for this parameter
  weightedPoints: number; // contribution to total failure probability
  severity: RiskLevel;
}

export interface PredictionResult {
  machineId: string;
  type: string;
  failureProbability: number; // 0 - 99 (%)
  riskLevel: RiskLevel;
  predictedStatus:
    | 'No Immediate Failure Expected'
    | 'Preventive Inspection Advised'
    | 'Potential Failure Predicted';
  primaryFailureMode: string;
  calculatedPowerWatts: number;
  tempDifferentialC: number;
  normalizedAirTempC: number;
  normalizedProcessTempC: number;
  contributions: ParameterContribution[];
  recommendations: string[];
  evaluatedAt: string;
  isDemonstration: true;
  methodologyLabel: string;
}

export interface HeuristicWeightSpec {
  feature: string;
  weightPercent: number;
  unit: string;
  nominalRange: string;
  warningThreshold: string;
  criticalThreshold: string;
  rationale: string;
}

/**
 * Shared heuristic weight specification used both in scoring and on the
 * Model Information page so documentation stays synchronized with code.
 */
export const HEURISTIC_WEIGHTS: HeuristicWeightSpec[] = [
  {
    feature: 'Tool Wear',
    weightPercent: 28,
    unit: 'min',
    nominalRange: '0 – 160 min',
    warningThreshold: '> 175 min',
    criticalThreshold: '> 210 min',
    rationale: 'Cumulative cutting/contact wear directly precedes tool fracture and surface defects.',
  },
  {
    feature: 'Torque Load',
    weightPercent: 25,
    unit: 'Nm',
    nominalRange: '22 – 52 Nm',
    warningThreshold: '> 54 Nm',
    criticalThreshold: '> 64 Nm',
    rationale: 'Sustained over-torque stresses drive shafts, bearings, and spindle couplings.',
  },
  {
    feature: 'Thermal Profile (Air & Process Temp)',
    weightPercent: 20,
    unit: '°C / K',
    nominalRange: 'ΔT ≥ 9.0°C, Proc ≤ 40°C',
    warningThreshold: 'ΔT < 8.6°C or Proc > 41°C',
    criticalThreshold: 'ΔT < 7.8°C or Proc > 45°C',
    rationale: 'Low air-to-process thermal gradient or overheating signals poor heat dissipation.',
  },
  {
    feature: 'Mechanical Power & Overstrain',
    weightPercent: 17,
    unit: 'W / Nm·min',
    nominalRange: '3,500 – 8,800 W',
    warningThreshold: '> 8,800 W or Strain > 10,000',
    criticalThreshold: '> 9,500 W or Strain > 11,500',
    rationale: 'Combines angular velocity, torque, and wear (Torque × Tool Wear) to detect structural overstrain.',
  },
  {
    feature: 'Rotational Speed',
    weightPercent: 10,
    unit: 'RPM',
    nominalRange: '1,300 – 2,200 RPM',
    warningThreshold: '< 1,280 or > 2,350 RPM',
    criticalThreshold: '< 1,180 or > 2,650 RPM',
    rationale: 'Abnormal spindle bogging under load or excessive overspeed accelerates bearing fatigue.',
  },
];

export function normalizeTempToCelsius(value: number): number {
  if (!Number.isFinite(value)) return 25;
  // Support both Kelvin (e.g., 298.5 K from AI4I datasets) and Celsius (e.g., 25.4 °C)
  return value > 150 ? Number((value - 273.15).toFixed(2)) : Number(value.toFixed(2));
}

export function formatTemperature(celsius: number, unit: 'C' | 'K' = 'C'): string {
  if (unit === 'K') {
    return `${(celsius + 273.15).toFixed(1)} K`;
  }
  return `${celsius.toFixed(1)} °C`;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function classifyScore(score: number): RiskLevel {
  if (score >= 65) return 'High';
  if (score >= 35) return 'Medium';
  return 'Low';
}

/**
 * Evaluate a single machine's sensor readings using transparent industrial rules.
 */
export function predictMachineFailure(input: SensorInput): PredictionResult {
  const airC = normalizeTempToCelsius(Number(input.airTemperature));
  const processC = normalizeTempToCelsius(Number(input.processTemperature));
  const rpm = Math.max(0, Number(input.rotationalSpeed) || 0);
  const torque = Math.max(0, Number(input.torque) || 0);
  const toolWear = Math.max(0, Number(input.toolWear) || 0);

  const tempDiff = Number((processC - airC).toFixed(2));
  // Mechanical power in Watts: P = Torque (Nm) * Angular Velocity (rad/s)
  const powerWatts = Math.round(torque * ((rpm * 2 * Math.PI) / 60));

  // Quality grade overstrain limit (L = 11,000, M = 12,000, H = 13,000 Nm*min)
  const normalizedType = String(input.type || 'M').trim().toUpperCase();
  const overstrainLimit =
    normalizedType === 'L' || normalizedType.includes('LOW')
      ? 11000
      : normalizedType === 'H' || normalizedType.includes('HIGH')
      ? 13000
      : 12000;
  const overstrainProduct = torque * toolWear;

  // 1. Tool Wear Risk (0 - 100)
  let wearScore = 0;
  if (toolWear > 210) {
    wearScore = clamp(72 + ((toolWear - 210) / 40) * 28, 72, 100);
  } else if (toolWear > 175) {
    wearScore = 38 + ((toolWear - 175) / 35) * 34;
  } else if (toolWear > 130) {
    wearScore = 15 + ((toolWear - 130) / 45) * 23;
  } else {
    wearScore = (toolWear / 130) * 15;
  }

  // 2. Torque Load Risk (0 - 100)
  let torqueScore = 0;
  if (torque > 64) {
    torqueScore = clamp(74 + ((torque - 64) / 16) * 26, 74, 100);
  } else if (torque > 54) {
    torqueScore = 40 + ((torque - 54) / 10) * 34;
  } else if (torque > 44) {
    torqueScore = 16 + ((torque - 44) / 10) * 24;
  } else if (torque < 14 && rpm > 1800) {
    // Possible belt slip / decoupled load anomaly
    torqueScore = 35;
  } else {
    torqueScore = (torque / 44) * 16;
  }

  // 3. Thermal Profile Risk (Heat dissipation + absolute process heat)
  let thermalScore = 0;
  let thermalNote = 'Nominal thermal gradient';
  if (tempDiff < 8.6 && rpm < 1380) {
    const gapPenalty = clamp(((8.6 - tempDiff) / 2.2) * 55 + 40, 45, 96);
    thermalScore = Math.max(thermalScore, gapPenalty);
    thermalNote = `Low ΔT (${tempDiff.toFixed(1)}°C) with low cooling RPM`;
  }
  if (processC > 45) {
    thermalScore = Math.max(thermalScore, clamp(75 + (processC - 45) * 4, 75, 100));
    thermalNote = `Elevated process temperature (${processC.toFixed(1)}°C)`;
  } else if (processC > 41) {
    thermalScore = Math.max(thermalScore, 36 + ((processC - 41) / 4) * 36);
    thermalNote = `Warm process temperature (${processC.toFixed(1)}°C)`;
  } else if (tempDiff < 8.2) {
    thermalScore = Math.max(thermalScore, 48);
    thermalNote = `Narrow air-to-process gradient (${tempDiff.toFixed(1)}°C)`;
  } else {
    thermalScore = Math.max(thermalScore, clamp(((processC - 32) / 10) * 18, 4, 20));
  }

  // 4. Mechanical Power & Overstrain Risk (0 - 100)
  let powerStrainScore = 0;
  let powerNote = `${powerWatts.toLocaleString()} W nominal envelope`;
  if (overstrainProduct > overstrainLimit) {
    powerStrainScore = Math.max(
      powerStrainScore,
      clamp(74 + ((overstrainProduct - overstrainLimit) / 3000) * 26, 74, 100)
    );
    powerNote = `Overstrain product ${Math.round(overstrainProduct).toLocaleString()} Nm·min exceeds limit`;
  } else if (overstrainProduct > overstrainLimit * 0.82) {
    powerStrainScore = Math.max(powerStrainScore, 42 + ((overstrainProduct - overstrainLimit * 0.82) / (overstrainLimit * 0.18)) * 30);
    powerNote = `Approaching overstrain threshold (${Math.round(overstrainProduct).toLocaleString()} Nm·min)`;
  }

  if (powerWatts > 9200) {
    powerStrainScore = Math.max(powerStrainScore, clamp(76 + ((powerWatts - 9200) / 1800) * 24, 76, 100));
    powerNote = `Power overload (${powerWatts.toLocaleString()} W > 9,200 W)`;
  } else if (powerWatts < 3300 && rpm > 0) {
    powerStrainScore = Math.max(powerStrainScore, 52);
    powerNote = `Under-power / stall region (${powerWatts.toLocaleString()} W < 3,300 W)`;
  } else if (powerStrainScore < 15) {
    powerStrainScore = clamp(((powerWatts - 3500) / 5500) * 18, 5, 22);
  }

  // 5. Rotational Speed Risk (0 - 100)
  let rpmScore = 0;
  let rpmNote = 'Within nominal 1,300 – 2,200 RPM';
  if (rpm < 1180) {
    rpmScore = clamp(68 + ((1180 - rpm) / 250) * 32, 68, 100);
    rpmNote = 'Severe speed drop / heavy load bogging';
  } else if (rpm < 1280) {
    rpmScore = 36 + ((1280 - rpm) / 100) * 32;
    rpmNote = 'Below optimal cooling RPM';
  } else if (rpm > 2650) {
    rpmScore = clamp(72 + ((rpm - 2650) / 400) * 28, 72, 100);
    rpmNote = 'Excessive overspeed condition';
  } else if (rpm > 2350) {
    rpmScore = 36 + ((rpm - 2350) / 300) * 34;
    rpmNote = 'Elevated spindle RPM';
  } else {
    rpmScore = clamp(Math.abs(rpm - 1650) / 700 * 14, 4, 15);
  }

  const weightedWear = (wearScore * 28) / 100;
  const weightedTorque = (torqueScore * 25) / 100;
  const weightedThermal = (thermalScore * 20) / 100;
  const weightedPower = (powerStrainScore * 17) / 100;
  const weightedRpm = (rpmScore * 10) / 100;

  let baseProbability =
    weightedWear + weightedTorque + weightedThermal + weightedPower + weightedRpm;

  // Amplify probability if any single critical failure threshold is severely breached
  const maxFactor = Math.max(wearScore, torqueScore, thermalScore, powerStrainScore, rpmScore);
  if (maxFactor >= 80) {
    baseProbability = Math.max(baseProbability, 68 + (maxFactor - 80) * 1.1);
  } else if (maxFactor >= 65) {
    baseProbability = Math.max(baseProbability, 52 + (maxFactor - 65) * 0.9);
  }

  const failureProbability = Math.round(clamp(baseProbability, 3, 98));
  const riskLevel = classifyScore(failureProbability);

  const contributions: ParameterContribution[] = [
    {
      parameter: 'Tool Wear',
      key: 'toolWear',
      observedValue: `${toolWear.toFixed(0)} min`,
      thresholdNote: toolWear > 210 ? 'Critical wear limit exceeded' : toolWear > 175 ? 'Approaching replacement limit' : 'Nominal wear',
      impactScore: Math.round(wearScore),
      weightedPoints: Number(weightedWear.toFixed(1)),
      severity: classifyScore(wearScore),
    },
    {
      parameter: 'Torque Load',
      key: 'torque',
      observedValue: `${torque.toFixed(1)} Nm`,
      thresholdNote: torque > 64 ? 'High mechanical torque strain' : torque > 54 ? 'Above typical load band' : 'Nominal torque',
      impactScore: Math.round(torqueScore),
      weightedPoints: Number(weightedTorque.toFixed(1)),
      severity: classifyScore(torqueScore),
    },
    {
      parameter: 'Thermal Profile',
      key: 'temperature',
      observedValue: `${processC.toFixed(1)}°C (ΔT ${tempDiff.toFixed(1)}°C)`,
      thresholdNote: thermalNote,
      impactScore: Math.round(thermalScore),
      weightedPoints: Number(weightedThermal.toFixed(1)),
      severity: classifyScore(thermalScore),
    },
    {
      parameter: 'Power & Overstrain',
      key: 'powerStrain',
      observedValue: `${powerWatts.toLocaleString()} W`,
      thresholdNote: powerNote,
      impactScore: Math.round(powerStrainScore),
      weightedPoints: Number(weightedPower.toFixed(1)),
      severity: classifyScore(powerStrainScore),
    },
    {
      parameter: 'Rotational Speed',
      key: 'rotationalSpeed',
      observedValue: `${Math.round(rpm).toLocaleString()} RPM`,
      thresholdNote: rpmNote,
      impactScore: Math.round(rpmScore),
      weightedPoints: Number(weightedRpm.toFixed(1)),
      severity: classifyScore(rpmScore),
    },
  ];
  contributions.sort((a, b) => b.impactScore - a.impactScore);

  // Determine primary failure mode
  const topFactor = contributions[0];
  const highCount = contributions.filter((c) => c.impactScore >= 60).length;
  let primaryFailureMode = 'Normal Operating Envelope';
  if (riskLevel !== 'Low') {
    if (highCount >= 2) {
      primaryFailureMode = 'Multi-Factor Mechanical & Thermal Stress';
    } else if (topFactor.key === 'toolWear') {
      primaryFailureMode = 'Tool Wear Failure (TWF) Risk';
    } else if (topFactor.key === 'torque') {
      primaryFailureMode = 'Torque Overstrain Risk';
    } else if (topFactor.key === 'temperature') {
      primaryFailureMode = 'Heat Dissipation Failure (HDF) Risk';
    } else if (topFactor.key === 'powerStrain') {
      primaryFailureMode = 'Power Envelope / Overstrain (OSF) Risk';
    } else {
      primaryFailureMode = 'Spindle Speed & Bearing Fatigue Risk';
    }
  }

  // Generate tailored maintenance recommendations
  const recommendations: string[] = [];
  if (wearScore >= 40) {
    recommendations.push(
      wearScore >= 70
        ? 'Schedule immediate tool insert/head replacement before next production cycle.'
        : 'Inspect cutting edges and queue preventive tool replacement within 24 hours.'
    );
  }
  if (torqueScore >= 40) {
    recommendations.push(
      'Check drive coupling alignment, spindle bearings, and feed rate load parameters to reduce peak torque.'
    );
  }
  if (thermalScore >= 40) {
    recommendations.push(
      'Inspect coolant flow rate, heat exchanger fins, and ambient bay ventilation to restore thermal differential.'
    );
  }
  if (powerStrainScore >= 40) {
    recommendations.push(
      'Audit combined torque-wear load profile and consider reducing cycle feed speed until inspection completes.'
    );
  }
  if (rpmScore >= 40) {
    recommendations.push(
      rpm < 1280
        ? 'Investigate motor drive torque sag and check VFD frequency response under load.'
        : 'Verify spindle speed controller limits and perform vibration check on high-speed bearings.'
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      'Continue standard scheduled preventive maintenance intervals; all sensor parameters sit inside nominal bounds.'
    );
  }

  const predictedStatus =
    riskLevel === 'High'
      ? 'Potential Failure Predicted'
      : riskLevel === 'Medium'
      ? 'Preventive Inspection Advised'
      : 'No Immediate Failure Expected';

  return {
    machineId: input.machineId || 'CUSTOM-UNIT',
    type: input.type || 'M',
    failureProbability,
    riskLevel,
    predictedStatus,
    primaryFailureMode,
    calculatedPowerWatts: powerWatts,
    tempDifferentialC: tempDiff,
    normalizedAirTempC: airC,
    normalizedProcessTempC: processC,
    contributions,
    recommendations,
    evaluatedAt: new Date().toISOString(),
    isDemonstration: true,
    methodologyLabel: 'Rule-Based Demonstration Engine (Non-ML)',
  };
}

export function predictBatchRecords(records: SensorInput[]): PredictionResult[] {
  return records.map((record) => predictMachineFailure(record));
}
