import { Request, Response } from "express";
import db from "../database/db";
import { CalendarBlock, CalendarReservation } from "../types";
import { isValidDate } from "../utils/time";

// Limite de dias por consulta. A visão mensal pede no máximo 6 semanas
// (42 dias); o limite maior só protege o servidor de consultas enormes.
const MAX_RANGE_DAYS = 62;

function daysBetween(start: string, end: string): number {
  const diff = Date.parse(end + "T12:00:00") - Date.parse(start + "T12:00:00");
  return Math.round(diff / (24 * 60 * 60 * 1000));
}

/**
 * GET /api/calendar?start=YYYY-MM-DD&end=YYYY-MM-DD[&resource_id=N]
 *
 * Devolve, num único JSON, tudo o que o calendário precisa desenhar no
 * intervalo (inclusive nas duas pontas): reservas e bloqueios de manutenção.
 *
 * Quem vê o quê:
 * - Reservas APROVADAS: todos os usuários autenticados veem, para saber
 *   quando o recurso está ocupado. Só o admin e o dono veem o nome de quem
 *   reservou.
 * - Reservas PENDENTES: o admin vê todas; o usuário comum só as suas.
 * - Recusadas, canceladas e em espera não aparecem: não ocupam o recurso.
 */
export function getCalendar(req: Request, res: Response) {
  const start = String(req.query.start ?? "");
  const end = String(req.query.end ?? "");
  const resourceIdParam = req.query.resource_id;

  if (!isValidDate(start) || !isValidDate(end)) {
    return res.status(400).json({ error: "Informe start e end no formato YYYY-MM-DD." });
  }

  if (end < start) {
    return res.status(400).json({ error: "A data final não pode ser anterior à data inicial." });
  }

  if (daysBetween(start, end) > MAX_RANGE_DAYS) {
    return res.status(400).json({ error: `O período não pode passar de ${MAX_RANGE_DAYS} dias.` });
  }

  let resourceId: number | null = null;
  if (resourceIdParam !== undefined && resourceIdParam !== "") {
    resourceId = Number(resourceIdParam);
    if (!Number.isInteger(resourceId) || resourceId <= 0) {
      return res.status(400).json({ error: "resource_id inválido." });
    }
  }

  const userId = req.user!.id;
  const isAdmin = req.user!.role === "admin";

  // Os pedaços de SQL que mudam conforme o perfil e o filtro de recurso
  // são montados aqui, junto com os parâmetros, na mesma ordem dos "?".
  const reservationParams: (string | number)[] = [start, end];
  let statusFilter = "reservations.status IN ('aprovada', 'pendente')";
  if (!isAdmin) {
    statusFilter = "(reservations.status = 'aprovada' OR (reservations.status = 'pendente' AND reservations.user_id = ?))";
    reservationParams.push(userId);
  }

  const blockParams: (string | number)[] = [start, end];
  let reservationResourceFilter = "";
  let blockResourceFilter = "";
  if (resourceId !== null) {
    reservationResourceFilter = "AND reservations.resource_id = ?";
    blockResourceFilter = "AND maintenance_blocks.resource_id = ?";
    reservationParams.push(resourceId);
    blockParams.push(resourceId);
  }

  const rows = db
    .prepare(
      `SELECT reservations.id, reservations.resource_id, resources.name as resource_name,
              reservations.date, reservations.start_time, reservations.end_time,
              reservations.status, reservations.user_id, users.name as user_name
       FROM reservations
       JOIN resources ON resources.id = reservations.resource_id
       JOIN users ON users.id = reservations.user_id
       WHERE reservations.date BETWEEN ? AND ?
         AND ${statusFilter}
         ${reservationResourceFilter}
       ORDER BY reservations.date, reservations.start_time`
    )
    .all(...reservationParams) as unknown as {
    id: number;
    resource_id: number;
    resource_name: string;
    date: string;
    start_time: string;
    end_time: string;
    status: "aprovada" | "pendente";
    user_id: number;
    user_name: string;
  }[];

  const reservations: CalendarReservation[] = rows.map((row) => {
    const isMine = row.user_id === userId;
    return {
      id: row.id,
      resource_id: row.resource_id,
      resource_name: row.resource_name,
      date: row.date,
      start_time: row.start_time,
      end_time: row.end_time,
      status: row.status,
      is_mine: isMine,
      user_name: isAdmin || isMine ? row.user_name : null,
    };
  });

  const blocks = db
    .prepare(
      `SELECT maintenance_blocks.id, maintenance_blocks.resource_id, resources.name as resource_name,
              maintenance_blocks.date, maintenance_blocks.start_time, maintenance_blocks.end_time,
              maintenance_blocks.reason
       FROM maintenance_blocks
       JOIN resources ON resources.id = maintenance_blocks.resource_id
       WHERE maintenance_blocks.date BETWEEN ? AND ?
         ${blockResourceFilter}
       ORDER BY maintenance_blocks.date, maintenance_blocks.start_time`
    )
    .all(...blockParams) as unknown as CalendarBlock[];

  return res.json({ reservations, blocks });
}
