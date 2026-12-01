import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Resource, UserRole } from "../types";
import { CalendarEvent, formatLongDate, isPastSlot } from "../utils/calendar";
import { StatusBadge } from "./StatusBadge";

interface CalendarEventModalProps {
  event: CalendarEvent;
  resource: Resource | undefined; // para mostrar o local do recurso
  role: UserRole;
  onClose: () => void;
}

export function CalendarEventModal({ event, resource, role, onClose }: CalendarEventModalProps) {
  // Esc fecha a janela.
  useEffect(() => {
    function handleKeyDown(keyboardEvent: KeyboardEvent) {
      if (keyboardEvent.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const isBlock = event.kind === "bloqueio";
  const canRequestAgain = role === "user" && !isPastSlot(event.date, "23:59");

  function describeRequester(): string {
    if (event.is_mine) return "Você";
    return event.user_name ?? "Outro usuário";
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label="Detalhes do evento"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2>{event.resource_name}</h2>
          <StatusBadge status={event.status} />
        </div>

        <dl className="modal-details">
          <dt>Tipo</dt>
          <dd>{isBlock ? "Bloqueio de manutenção" : "Reserva"}</dd>

          <dt>Data</dt>
          <dd className="cal-capitalize">{formatLongDate(event.date)}</dd>

          <dt>Horário</dt>
          <dd>{event.start_time} às {event.end_time}</dd>

          {resource && (
            <>
              <dt>Local</dt>
              <dd>{resource.location}</dd>
            </>
          )}

          {isBlock ? (
            <>
              <dt>Motivo</dt>
              <dd>{event.reason}</dd>
            </>
          ) : (
            <>
              <dt>Solicitante</dt>
              <dd>{describeRequester()}</dd>
            </>
          )}
        </dl>

        {event.status === "pendente" && (
          <p className="form-hint">Esta reserva ainda aguarda a decisão de um administrador.</p>
        )}

        <div className="modal-actions">
          {role === "admin" && event.status === "pendente" && (
            <Link to="/admin/solicitacoes" className="btn btn-primary">Ver solicitações</Link>
          )}
          {role === "admin" && isBlock && (
            <Link to="/admin/manutencao" className="btn btn-primary">Gerenciar manutenção</Link>
          )}
          {canRequestAgain && (
            <Link
              to={`/nova-reserva?resource=${event.resource_id}&date=${event.date}`}
              className="btn btn-primary"
            >
              Solicitar reserva neste dia
            </Link>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClose}>Fechar</button>
        </div>
      </div>
    </div>
  );
}
