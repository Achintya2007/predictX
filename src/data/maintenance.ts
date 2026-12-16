export type MaintenanceType = 'Preventive' | 'Corrective' | 'Predictive' | 'Calibration';

export interface MaintenanceRecord {
  id: string;
  machineId: string;
  previousMaintenanceDate: string; // YYYY-MM-DD
  maintenanceType: MaintenanceType;
  issueDescription: string;
  maintenanceCost: number; // USD
  nextMaintenanceRecommendation: string;
}

export const INITIAL_MAINTENANCE_RECORDS: MaintenanceRecord[] = [
  {
    id: 'MNT-2026-014',
    machineId: 'MCH-1003',
    previousMaintenanceDate: '2026-11-18',
    maintenanceType: 'Corrective',
    issueDescription:
      'Hydraulic manifold seal weeping under 320 bar load; replaced primary O-ring kit and flushed oil.',
    maintenanceCost: 1840,
    nextMaintenanceRecommendation: '2026-12-20 · Immediate die wear & pressure valve overhaul',
  },
  {
    id: 'MNT-2026-013',
    machineId: 'MCH-1007',
    previousMaintenanceDate: '2026-11-24',
    maintenanceType: 'Predictive',
    issueDescription:
      'Elevated barrel heat differential flagged by thermal check; descaled secondary cooling channels.',
    maintenanceCost: 920,
    nextMaintenanceRecommendation: '2026-12-18 · Replace worn screw check ring & inspect chiller',
  },
  {
    id: 'MNT-2026-012',
    machineId: 'MCH-1001',
    previousMaintenanceDate: '2026-12-02',
    maintenanceType: 'Preventive',
    issueDescription:
      '500-hour scheduled spindle bearing lubrication, way cover cleaning, and coolant filtration swap.',
    maintenanceCost: 480,
    nextMaintenanceRecommendation: '2027-01-15 · Standard 500-hour preventive checklist',
  },
  {
    id: 'MNT-2026-011',
    machineId: 'MCH-1005',
    previousMaintenanceDate: '2026-11-29',
    maintenanceType: 'Calibration',
    issueDescription:
      'Ballbar circularity calibration and B-axis backlash compensation following heavy alloy batch.',
    maintenanceCost: 650,
    nextMaintenanceRecommendation: '2026-12-22 · Replace finishing inserts & verify spindle runout',
  },
  {
    id: 'MNT-2026-010',
    machineId: 'MCH-1004',
    previousMaintenanceDate: '2026-12-05',
    maintenanceType: 'Preventive',
    issueDescription:
      'Intake air filter cartridge replacement and intercooler condensate drain valve service.',
    maintenanceCost: 540,
    nextMaintenanceRecommendation: '2027-02-05 · Quarterly impeller vibration audit',
  },
  {
    id: 'MNT-2026-009',
    machineId: 'MCH-1010',
    previousMaintenanceDate: '2026-11-12',
    maintenanceType: 'Predictive',
    issueDescription:
      'Torque spike detected on downward stroke; adjusted slide gib clearances and replenished gear oil.',
    maintenanceCost: 1120,
    nextMaintenanceRecommendation: '2026-12-21 · Servo drive torque sensor verification',
  },
  {
    id: 'MNT-2026-008',
    machineId: 'MCH-1006',
    previousMaintenanceDate: '2026-12-08',
    maintenanceType: 'Calibration',
    issueDescription:
      'TCP (Tool Center Point) laser realignment and J3/J4 reducer grease sampling.',
    maintenanceCost: 410,
    nextMaintenanceRecommendation: '2027-02-10 · Semi-annual weld gun cable harness inspection',
  },
  {
    id: 'MNT-2026-007',
    machineId: 'MCH-1002',
    previousMaintenanceDate: '2026-11-30',
    maintenanceType: 'Preventive',
    issueDescription:
      'Turret index motor inspection, chuck jaw lubrication, and chip conveyor belt tensioning.',
    maintenanceCost: 590,
    nextMaintenanceRecommendation: '2027-01-12 · Routine turret hydraulic pressure check',
  },
];
