export type AlertSeverity = 'Critical' | 'Warning' | 'Normal';

export interface AlertRecord {
  id: string;
  machineId: string;
  machineName: string;
  severity: AlertSeverity;
  timestamp: string;
  parameter: string;
  observedReading: string;
  recommendedAction: string;
  acknowledged: boolean;
}

export const INITIAL_ALERTS: AlertRecord[] = [
  {
    id: 'ALT-9041',
    machineId: 'MCH-1003',
    machineName: 'Schuler HPD-400 Hydraulic Press',
    severity: 'Critical',
    timestamp: '2026-12-15 09:38 UTC',
    parameter: 'Tool Wear & Torque Overstrain',
    observedReading: '224 min · 68.4 Nm',
    recommendedAction:
      'Halt press at cycle end, replace worn die inserts, and inspect hydraulic ram pressure relief valves.',
    acknowledged: false,
  },
  {
    id: 'ALT-9040',
    machineId: 'MCH-1007',
    machineName: 'Engel Victory 330 Injection Molder',
    severity: 'Critical',
    timestamp: '2026-12-15 09:15 UTC',
    parameter: 'Process Temperature & Tool Wear',
    observedReading: '45.8 °C · 218 min',
    recommendedAction:
      'Verify barrel cooling water circuit, clean heat exchanger strainers, and replace screw tip assembly.',
    acknowledged: false,
  },
  {
    id: 'ALT-9039',
    machineId: 'MCH-1010',
    machineName: 'Komatsu H1F-200 Servo Press',
    severity: 'Warning',
    timestamp: '2026-12-15 08:47 UTC',
    parameter: 'Torque Load',
    observedReading: '58.2 Nm (limit 54.0 Nm)',
    recommendedAction:
      'Inspect servo drive lubrication and recalibrate tonnage monitoring sensor during scheduled shift change.',
    acknowledged: false,
  },
  {
    id: 'ALT-9038',
    machineId: 'MCH-1005',
    machineName: 'Mazak Integrex i-200S Multi-Task',
    severity: 'Warning',
    timestamp: '2026-12-15 07:52 UTC',
    parameter: 'Tool Wear',
    observedReading: '184 min (warning > 175 min)',
    recommendedAction:
      'Queue carbide insert replacement and check spindle coolant nozzle alignment within 24 hours.',
    acknowledged: false,
  },
  {
    id: 'ALT-9037',
    machineId: 'MCH-1008',
    machineName: 'Okuma LB3000 EX II Turning Center',
    severity: 'Warning',
    timestamp: '2026-12-14 22:14 UTC',
    parameter: 'Tool Wear & Torque',
    observedReading: '179 min · 54.9 Nm',
    recommendedAction:
      'Schedule turret tool indexing inspection and verify chuck clamping balance.',
    acknowledged: false,
  },
  {
    id: 'ALT-9036',
    machineId: 'MCH-1001',
    machineName: 'Haas VF-4SS CNC Vertical Mill',
    severity: 'Normal',
    timestamp: '2026-12-14 18:05 UTC',
    parameter: 'Thermal Profile',
    observedReading: '35.1 °C (ΔT 10.5 °C)',
    recommendedAction:
      'Operating within nominal parameters. Continue standard weekly coolant concentration check.',
    acknowledged: true,
  },
  {
    id: 'ALT-9035',
    machineId: 'MCH-1004',
    machineName: 'Atlas Copco ZH-350 Compressor',
    severity: 'Normal',
    timestamp: '2026-12-14 14:20 UTC',
    parameter: 'Rotational Speed',
    observedReading: '1,840 RPM',
    recommendedAction:
      'Post-service vibration and RPM verification passed nominal thresholds.',
    acknowledged: true,
  },
  {
    id: 'ALT-9034',
    machineId: 'MCH-1006',
    machineName: 'FANUC M-710iC Robotic Welder',
    severity: 'Normal',
    timestamp: '2026-12-13 16:40 UTC',
    parameter: 'Torque Load',
    observedReading: '31.4 Nm',
    recommendedAction:
      'Axis servo torque calibration completed cleanly; no intervention required.',
    acknowledged: true,
  },
];
