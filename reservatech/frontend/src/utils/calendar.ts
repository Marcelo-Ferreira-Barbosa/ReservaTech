import { CalendarData } from "../types";

export type CalendarView = "semana" | "mes";
export type CalendarEventStatus = "aprovada" | "pendente" | "manutencao";

// Reservas e bloqueios chegam separados da API; para desenhar, tratamos
// os dois como "eventos" com o mesmo formato.
export interface CalendarEvent {
  key: string;
  kind: "reserva" | "bloqueio";
  status: CalendarEventStatus;
  resource_id: number;
  resource_name: string;
  date: string;
  start_time: string;
  end_time: string;
  is_mine: boolean;
  user_name: string | null;
  reason: string | null; // motivo do bloqueio de manutenção
}

// Mesmas cores dos badges (StatusBadge): aprovada = verde,
// pendente = amarelo, manutenção = laranja.
export const EVENT_COLORS: Record<CalendarEventStatus, string> = {
  aprovada: "cal-green",
  pendente: "cal-yellow",
  manutencao: "cal-orange",
};

export const WEEKDAY_NAMES = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

// Altura de uma hora na visão semanal, em pixels.
export const HOUR_HEIGHT = 48;
const DEFAULT_START_HOUR = 7;
const DEFAULT_END_HOUR = 22;

export function toEvents(data: CalendarData): CalendarEvent[] {
  const reservations = data.reservations.map(
    (r): CalendarEvent => ({
      key: `reserva-${r.id}`,
      kind: "reserva",
      status: r.status,
      resource_id: r.resource_id,
      resource_name: r.resource_name,
      date: r.date,
      start_time: r.start_time,
      end_time: r.end_time,
      is_mine: r.is_mine,
      user_name: r.user_name,
      reason: null,
    })
  );

  const blocks = data.blocks.map(
    (b): CalendarEvent => ({
      key: `bloqueio-${b.id}`,
      kind: "bloqueio",
      status: "manutencao",
      resource_id: b.resource_id,
      resource_name: b.resource_name,
      date: b.date,
      start_time: b.start_time,
      end_time: b.end_time,
      is_mine: false,
      user_name: null,
      reason: b.reason,
    })
  );

  return [...reservations, ...blocks].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start_time.localeCompare(b.start_time)
  );
}

// ---------- Datas ----------
// Trabalhamos com datas como texto "YYYY-MM-DD" (igual ao resto do projeto)
// e só criamos um Date quando precisamos de calendário. Usamos meio-dia
// para o horário de verão nunca mudar o dia.

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string): Date {
  return new Date(value + "T12:00:00");
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

// Vai para o dia 1 do mês de destino (evita cair em dia que não existe,
// como 31 de um mês de 30 dias).
export function shiftMonth(value: string, months: number): string {
  const date = parseISODate(value);
  return toISODate(new Date(date.getFullYear(), date.getMonth() + months, 1, 12));
}

// A semana começa no domingo, como no calendário brasileiro.
export function startOfWeek(value: string): string {
  return addDays(value, -parseISODate(value).getDay());
}

export function getWeekDays(anchor: string): string[] {
  const start = startOfWeek(anchor);
  return Array.from({ length: 7 }, (_, index) => addDays(start, index));
}

// Todos os dias exibidos na grade do mês, incluindo os dias do mês
// anterior/seguinte que completam as semanas da primeira e da última linha.
export function getMonthDays(anchor: string): string[] {
  const date = parseISODate(anchor);
  const firstOfMonth = toISODate(new Date(date.getFullYear(), date.getMonth(), 1, 12));
  const lastOfMonth = toISODate(new Date(date.getFullYear(), date.getMonth() + 1, 0, 12));

  const end = addDays(startOfWeek(lastOfMonth), 6);
  const days: string[] = [];
  for (let current = startOfWeek(firstOfMonth); current <= end; current = addDays(current, 1)) {
    days.push(current);
  }
  return days;
}

// Intervalo que precisa ser pedido à API para a visão atual.
export function getRange(view: CalendarView, anchor: string): { start: string; end: string } {
  const days = view === "semana" ? getWeekDays(anchor) : getMonthDays(anchor);
  return { start: days[0], end: days[days.length - 1] };
}

export function formatPeriodLabel(view: CalendarView, anchor: string): string {
  if (view === "mes") {
    return parseISODate(anchor).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  }

  const days = getWeekDays(anchor);
  const first = parseISODate(days[0]);
  const last = parseISODate(days[6]);
  const sameYear = first.getFullYear() === last.getFullYear();

  const firstLabel = first.toLocaleDateString(
    "pt-BR",
    sameYear ? { day: "numeric", month: "short" } : { day: "numeric", month: "short", year: "numeric" }
  );
  const lastLabel = last.toLocaleDateString("pt-BR", { day: "numeric", month: "short", year: "numeric" });
  return `${firstLabel} – ${lastLabel}`;
}

export function formatLongDate(date: string): string {
  return parseISODate(date).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function dayNumber(date: string): number {
  return Number(date.slice(8, 10));
}

// ---------- Horários ----------

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function hourLabel(hour: number): string {
  return `${pad(hour)}:00`;
}

// Fim de um "quadradinho" de uma hora na visão semanal.
export function slotEndTime(hour: number): string {
  return hour >= 23 ? "23:59" : hourLabel(hour + 1);
}

// Mesma regra do backend (isInThePast): o que vale é o horário de término
// já ter passado.
export function isPastSlot(date: string, endTime: string): boolean {
  const today = todayISO();
  if (date !== today) return date < today;
  const now = new Date();
  return endTime <= `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

// Horas exibidas na visão semanal: das 07h às 22h por padrão, ampliando
// só se algum evento da semana ficar fora desse intervalo.
export function getHours(events: CalendarEvent[]): number[] {
  let start = DEFAULT_START_HOUR;
  let end = DEFAULT_END_HOUR;

  for (const event of events) {
    start = Math.min(start, Math.floor(timeToMinutes(event.start_time) / 60));
    end = Math.max(end, Math.ceil(timeToMinutes(event.end_time) / 60));
  }

  return Array.from({ length: end - start }, (_, index) => start + index);
}

// ---------- Eventos que se sobrepõem ----------

export interface PositionedEvent {
  event: CalendarEvent;
  lane: number; // coluna dentro do grupo de eventos sobrepostos
  lanes: number; // quantas colunas o grupo tem (define a largura de cada evento)
}

// Distribui os eventos de UM dia em "faixas" lado a lado quando os horários
// se sobrepõem (ex: duas salas reservadas ao mesmo tempo na visão "todos os
// recursos"). Quem não se sobrepõe a ninguém ocupa a largura toda.
export function layoutDayEvents(events: CalendarEvent[]): PositionedEvent[] {
  const sorted = [...events].sort(
    (a, b) => a.start_time.localeCompare(b.start_time) || b.end_time.localeCompare(a.end_time)
  );

  const result: PositionedEvent[] = [];
  let group: { event: CalendarEvent; lane: number }[] = [];
  let laneEnds: string[] = []; // horário em que cada faixa do grupo fica livre
  let groupEnd = "";

  function closeGroup() {
    for (const item of group) {
      result.push({ ...item, lanes: laneEnds.length });
    }
    group = [];
    laneEnds = [];
  }

  for (const event of sorted) {
    // Começa depois do fim do grupo atual: não há mais sobreposição.
    if (group.length > 0 && event.start_time >= groupEnd) {
      closeGroup();
    }

    let lane = laneEnds.findIndex((end) => end <= event.start_time);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(event.end_time);
    } else {
      laneEnds[lane] = event.end_time;
    }

    group.push({ event, lane });
    groupEnd = group.length === 1 || event.end_time > groupEnd ? event.end_time : groupEnd;
  }

  closeGroup();
  return result;
}
