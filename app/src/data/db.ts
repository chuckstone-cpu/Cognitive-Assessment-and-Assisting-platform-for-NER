import Dexie, { type Table } from "dexie";
import type {
  AbilityRow,
  AcousticRow,
  AlertRow,
  BundleRow,
  ConsentRow,
  FamilyPhotoRow,
  GuardianRow,
  LessonReadRow,
  PatientRow,
  SessionRow,
  SettingRow,
} from "./types";

// Local database (01_BUILD_SPEC section 10.1). Everything stays on the device.
export class XoworoniDb extends Dexie {
  patients!: Table<PatientRow, string>;
  guardians!: Table<GuardianRow, string>;
  sessions!: Table<SessionRow, string>;
  abilities!: Table<AbilityRow, string>;
  acoustics!: Table<AcousticRow, string>;
  alerts!: Table<AlertRow, string>;
  consents!: Table<ConsentRow, string>;
  bundles!: Table<BundleRow, string>;
  familyPhotos!: Table<FamilyPhotoRow, string>;
  lessonsRead!: Table<LessonReadRow, [string, string]>;
  settings!: Table<SettingRow, string>;

  constructor() {
    super("xoworoni");
    this.version(1).stores({
      patients: "id",
      guardians: "id, patientId",
      sessions: "id, patientId, date, [patientId+date]",
      abilities: "id, sessionId, patientId, [patientId+date]",
      acoustics: "id, sessionId, patientId, [patientId+date]",
      alerts: "id, patientId, status",
      consents: "id, patientId, at",
      bundles: "id, patientId, holder",
      familyPhotos: "id, patientId",
      lessonsRead: "[patientId+lessonId], patientId",
      settings: "key",
    });
  }
}

export const db = new XoworoniDb();

export const TABLE_NAMES = [
  "patients",
  "guardians",
  "sessions",
  "abilities",
  "acoustics",
  "alerts",
  "consents",
  "bundles",
  "familyPhotos",
  "lessonsRead",
  "settings",
] as const;

export type TableName = (typeof TABLE_NAMES)[number];

export async function tableCounts(): Promise<Record<TableName, number>> {
  const counts = await Promise.all(TABLE_NAMES.map((name) => db.table(name).count()));
  return Object.fromEntries(TABLE_NAMES.map((name, i) => [name, counts[i]])) as Record<TableName, number>;
}

export async function clearAll(): Promise<void> {
  await db.transaction("rw", TABLE_NAMES.map((n) => db.table(n)), async () => {
    for (const name of TABLE_NAMES) await db.table(name).clear();
  });
}
