export type EntryType = "inflow" | "outflow";

export interface ForecastEntry {
  id: string;
  /** ISO date string: YYYY-MM-DD */
  date: string;
  type: EntryType;
  title: string;
  amount: number;
  /** Insertion timestamp, used to keep schedule ordering stable. */
  createdAt: number;
}

export interface CreateEntriesInput {
  dates: string[];
  type: EntryType;
  title: string;
  amount: number;
}

export interface UpdateEntryInput {
  id: string;
  date: string;
  type: EntryType;
  title: string;
  amount: number;
}

export type SaveEntryVariables =
  | ({ mode: "create" } & CreateEntriesInput)
  | ({ mode: "update" } & UpdateEntryInput);

export interface DescriptionSummary {
  title: string;
  inflow: number;
  outflow: number;
  net: number;
}

export interface ScheduleRow extends ForecastEntry {
  signedAmount: number;
  balance: number;
}

export interface ForecastView {
  rows: ScheduleRow[];
  openingBalance: number;
  totalInflow: number;
  totalOutflow: number;
  totalMovement: number;
  netPosition: number;
  byDescription: DescriptionSummary[];
  month: string | null;
  hasEntries: boolean;
}
