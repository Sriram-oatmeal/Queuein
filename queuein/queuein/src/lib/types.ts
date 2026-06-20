export type QueueTypeKind = "trial_room" | "billing";

export type EntryStatus =
  | "waiting"
  | "called"
  | "serving"
  | "done"
  | "no_show"
  | "left";

export interface Store {
  id: string;
  owner_id: string;
  name: string;
  address: string | null;
  created_at: string;
}

export interface QueueType {
  id: string;
  store_id: string;
  type: QueueTypeKind;
  label: string;
  num_stations: number;
  active_stations: number;
  avg_service_minutes: number;
  created_at: string;
}

export interface QueueEntry {
  id: string;
  queue_type_id: string;
  customer_name: string;
  client_token: string;
  status: EntryStatus;
  joined_at: string;
  called_at: string | null;
  served_at: string | null;
}
