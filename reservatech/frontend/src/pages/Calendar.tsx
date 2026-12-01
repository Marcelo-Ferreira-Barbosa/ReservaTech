import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { CalendarEventModal } from "../components/CalendarEventModal";
import { CalendarMonthView } from "../components/CalendarMonthView";
import { CalendarWeekView } from "../components/CalendarWeekView";
import { StatusBadge } from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { api, getErrorMessage } from "../services/api";
import { CalendarData, Resource } from "../types";
import {
  CalendarEvent,
  CalendarView,
  addDays,
  formatPeriodLabel,
  getMonthDays,
  getRange,
  getWeekDays,
  shiftMonth,
  toEvents,
  todayISO,
} from "../utils/calendar";

// Página acessível a usuário comum e admin. O backend decide o que cada
// perfil enxerga (GET /api/calendar); aqui só desenhamos o resultado.
export function Calendar() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isUser = user?.role === "user";

  const [view, setView] = useState<CalendarView>("semana");
  const [anchor, setAnchor] = useState(todayISO()); // qualquer data dentro do período exibido
  const [resourceId, setResourceId] = useState(""); // "" = todos os recursos
  const [resources, setResources] = useState<Resource[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [selected, setSelected] = useState<CalendarEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<Resource[]>("/resources")
      .then((res) => setResources(res.data))
      .catch((err) => setError(getErrorMessage(err)));
  }, []);

  // Busca de novo sempre que muda a visão, o período ou o recurso. A flag
  // "ignore" descarta respostas antigas se o usuário navegar rápido demais.
  useEffect(() => {
    let ignore = false;
    const { start, end } = getRange(view, anchor);

    setLoading(true);
    setError("");
    api
      .get<CalendarData>("/calendar", { params: { start, end, resource_id: resourceId || undefined } })
      .then((res) => {
        if (!ignore) setEvents(toEvents(res.data));
      })
      .catch((err) => {
        if (!ignore) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [view, anchor, resourceId]);

  function goPrevious() {
    setAnchor(view === "semana" ? addDays(anchor, -7) : shiftMonth(anchor, -1));
  }

  function goNext() {
    setAnchor(view === "semana" ? addDays(anchor, 7) : shiftMonth(anchor, 1));
  }

  function openWeekOf(date: string) {
    setAnchor(date);
    setView("semana");
  }

  // Atalho: abre "Nova reserva" já preenchida com o que foi clicado.
  function requestReservation(date: string, startTime?: string, endTime?: string) {
    const params = new URLSearchParams({ date });
    if (startTime && endTime) {
      params.set("start", startTime);
      params.set("end", endTime);
    }
    if (resourceId) params.set("resource", resourceId);
    navigate(`/nova-reserva?${params.toString()}`);
  }

  const selectedResource = selected ? resources.find((r) => r.id === selected.resource_id) : undefined;

  return (
    <div className="page">
      <div className="page-header">
        <h1>Calendário</h1>
        {isUser && <Link to="/nova-reserva" className="btn btn-primary">Solicitar reserva</Link>}
      </div>

      <div className="cal-toolbar">
        <div className="cal-nav">
          <button type="button" className="btn btn-ghost btn-small" onClick={goPrevious} aria-label="Período anterior">
            ←
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={() => setAnchor(todayISO())}>
            Hoje
          </button>
          <button type="button" className="btn btn-ghost btn-small" onClick={goNext} aria-label="Próximo período">
            →
          </button>
          <strong className="cal-title">{formatPeriodLabel(view, anchor)}</strong>
        </div>

        <div className="cal-controls">
          <select value={resourceId} onChange={(e) => setResourceId(e.target.value)} aria-label="Filtrar por recurso">
            <option value="">Todos os recursos</option>
            {resources.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>

          <div className="cal-view-switch">
            <button type="button" className={view === "semana" ? "active" : ""} onClick={() => setView("semana")}>
              Semana
            </button>
            <button type="button" className={view === "mes" ? "active" : ""} onClick={() => setView("mes")}>
              Mês
            </button>
          </div>
        </div>
      </div>

      <ul className="cal-legend">
        <li><StatusBadge status="aprovada" /></li>
        <li><StatusBadge status="pendente" /> {isUser ? "(só as suas)" : ""}</li>
        <li><StatusBadge status="manutencao" /></li>
        {isUser && <li><span className="cal-legend-mine">Contorno azul</span> = sua reserva</li>}
        {loading && <li className="cal-status">Carregando...</li>}
      </ul>

      {error && <div className="alert alert-error">{error}</div>}

      {view === "semana" ? (
        <CalendarWeekView
          days={getWeekDays(anchor)}
          events={events}
          canRequest={isUser}
          onEventClick={setSelected}
          onSlotClick={requestReservation}
        />
      ) : (
        <CalendarMonthView
          days={getMonthDays(anchor)}
          anchor={anchor}
          events={events}
          canRequest={isUser}
          onEventClick={setSelected}
          onDayClick={openWeekOf}
          onRequest={requestReservation}
        />
      )}

      {selected && user && (
        <CalendarEventModal
          event={selected}
          resource={selectedResource}
          role={user.role}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  );
}
