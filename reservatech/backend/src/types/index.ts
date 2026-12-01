export type UserRole = "user" | "admin";

export interface User {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: UserRole;
  created_at: string;
}

export type ResourceType = "sala" | "laboratorio" | "projetor" | "notebook" | "outro";
export type ResourceStatus = "ativo" | "inativo" | "manutencao";

export interface Resource {
  id: number;
  name: string;
  type: ResourceType;
  location: string;
  description: string | null;
  status: ResourceStatus;
  created_at: string;
}

export type ReservationStatus = "pendente" | "aprovada" | "recusada" | "cancelada" | "espera";

export interface Reservation {
  id: number;
  user_id: number;
  resource_id: number;
  date: string;
  start_time: string;
  end_time: string;
  status: ReservationStatus;
  reason: string | null;
  series_id: number | null;
  created_at: string;
}

export interface ReservationSeries {
  id: number;
  user_id: number;
  resource_id: number;
  start_date: string;
  end_date: string;
  start_time: string;
  end_time: string;
  created_at: string;
}

export type ReservationAction = "aprovada" | "recusada" | "cancelada";

export interface ReservationLog {
  id: number;
  reservation_id: number;
  performed_by: number;
  performed_by_name?: string;
  action: ReservationAction;
  reason: string | null;
  created_at: string;
}

export interface MaintenanceBlock {
  id: number;
  resource_id: number;
  date: string;
  start_time: string;
  end_time: string;
  reason: string;
  created_at: string;
}

// Payload que colocamos dentro do JWT
export interface AuthTokenPayload {
  id: number;
  role: UserRole;
}

// ---- Calendário visual ----
// Reserva como o calendário a devolve. user_name só vem para o admin ou
// para o dono da reserva; para os demais usuários o horário aparece como
// ocupado, sem revelar quem reservou.
export interface CalendarReservation {
  id: number;
  resource_id: number;
  resource_name: string;
  date: string;
  start_time: string;
  end_time: string;
  status: "aprovada" | "pendente";
  is_mine: boolean;
  user_name: string | null;
}

export interface CalendarBlock {
  id: number;
  resource_id: number;
  resource_name: string;
  date: string;
  start_time: string;
  end_time: string;
  reason: string;
}
