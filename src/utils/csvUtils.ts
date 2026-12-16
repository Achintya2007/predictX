import type { SensorInput } from './predictionLogic';

export const REQUIRED_CSV_COLUMNS = [
  'Machine_ID',
  'Type',
  'Air_temperature',
  'Process_temperature',
  'Rotational_speed',
  'Torque',
  'Tool_wear',
] as const;

export interface CsvRowError {
  rowNumber: number;
  message: string;
}

export interface CsvParseResult {
  valid: boolean;
  records: SensorInput[];
  missingColumns: string[];
  rowErrors: CsvRowError[];
  totalRows: number;
  fileError?: string;
}

/**
 * Splits a single CSV line safely, respecting double-quoted values.
 */
function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parse and strictly validate uploaded CSV text against required PredictX sensor columns.
 */
export function parseAndValidateSensorCsv(csvText: string): CsvParseResult {
  const cleaned = csvText.replace(/^\uFEFF/, '').trim();
  if (!cleaned) {
    return {
      valid: false,
      records: [],
      missingColumns: [],
      rowErrors: [],
      totalRows: 0,
      fileError: 'The uploaded CSV file is empty.',
    };
  }

  const lines = cleaned
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      valid: false,
      records: [],
      missingColumns: [],
      rowErrors: [],
      totalRows: 0,
      fileError: 'CSV must include a header row and at least one sensor data row.',
    };
  }

  const headers = splitCsvLine(lines[0]);
  const headerIndexMap = new Map<string, number>();
  headers.forEach((h, idx) => {
    headerIndexMap.set(h.trim().toLowerCase(), idx);
  });

  const missingColumns = REQUIRED_CSV_COLUMNS.filter(
    (col) => !headerIndexMap.has(col.toLowerCase())
  );

  if (missingColumns.length > 0) {
    return {
      valid: false,
      records: [],
      missingColumns: [...missingColumns],
      rowErrors: [],
      totalRows: lines.length - 1,
      fileError: `Missing required column(s): ${missingColumns.join(', ')}`,
    };
  }

  const records: SensorInput[] = [];
  const rowErrors: CsvRowError[] = [];

  for (let i = 1; i < lines.length; i++) {
    const rowNum = i + 1;
    const cells = splitCsvLine(lines[i]);

    const getVal = (colName: string) => {
      const idx = headerIndexMap.get(colName.toLowerCase());
      return idx !== undefined ? (cells[idx] ?? '').trim() : '';
    };

    const machineId = getVal('Machine_ID');
    const type = getVal('Type');
    const airRaw = getVal('Air_temperature');
    const procRaw = getVal('Process_temperature');
    const rpmRaw = getVal('Rotational_speed');
    const torqueRaw = getVal('Torque');
    const wearRaw = getVal('Tool_wear');

    const issues: string[] = [];
    if (!machineId) issues.push('Machine_ID is required');
    if (!type) issues.push('Type is required');

    const airTemperature = Number(airRaw);
    const processTemperature = Number(procRaw);
    const rotationalSpeed = Number(rpmRaw);
    const torque = Number(torqueRaw);
    const toolWear = Number(wearRaw);

    if (!airRaw || Number.isNaN(airTemperature) || airTemperature < -40 || airTemperature > 450) {
      issues.push(`Invalid Air_temperature ("${airRaw}")`);
    }
    if (!procRaw || Number.isNaN(processTemperature) || processTemperature < -20 || processTemperature > 500) {
      issues.push(`Invalid Process_temperature ("${procRaw}")`);
    }
    if (!rpmRaw || Number.isNaN(rotationalSpeed) || rotationalSpeed < 0 || rotationalSpeed > 10000) {
      issues.push(`Invalid Rotational_speed ("${rpmRaw}")`);
    }
    if (!torqueRaw || Number.isNaN(torque) || torque < 0 || torque > 500) {
      issues.push(`Invalid Torque ("${torqueRaw}")`);
    }
    if (!wearRaw || Number.isNaN(toolWear) || toolWear < 0 || toolWear > 1000) {
      issues.push(`Invalid Tool_wear ("${wearRaw}")`);
    }

    if (issues.length > 0) {
      rowErrors.push({ rowNumber: rowNum, message: issues.join('; ') });
    } else {
      records.push({
        machineId,
        type,
        airTemperature,
        processTemperature,
        rotationalSpeed,
        torque,
        toolWear,
      });
    }
  }

  return {
    valid: records.length > 0 && rowErrors.length === 0,
    records,
    missingColumns: [],
    rowErrors,
    totalRows: lines.length - 1,
    fileError:
      records.length === 0
        ? 'No valid sensor records could be parsed from the uploaded file.'
        : undefined,
  };
}

/**
 * Generates a realistic sample CSV dataset so evaluators can immediately test batch upload.
 */
export function buildSampleSensorCsv(): string {
  const header = REQUIRED_CSV_COLUMNS.join(',');
  const rows = [
    'MCH-1001,M,25.2,35.4,1580,38.4,48',
    'MCH-1002,H,26.1,36.8,1710,41.2,92',
    'MCH-1003,L,31.8,44.2,1260,61.5,196',
    'MCH-1004,M,24.8,34.9,1640,36.1,64',
    'MCH-1005,L,33.4,46.8,1160,71.8,228',
    'MCH-1006,M,28.9,39.7,1420,52.4,168',
    'MCH-1007,H,25.6,35.8,1890,34.8,42',
    'MCH-1008,L,30.2,38.1,1290,58.9,214',
    'MCH-1009,M,27.0,37.4,1510,45.6,122',
    'MCH-1010,H,298.8,309.4,1620,40.5,85',
  ];
  return [header, ...rows].join('\n');
}
