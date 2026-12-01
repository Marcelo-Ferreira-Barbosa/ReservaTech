import {
  CalendarEvent,
  EVENT_COLORS,
  WEEKDAY_NAMES,
  dayNumber,
  isPastSlot,
  parseISODate,
  todayISO,
} from "../utils/calendar";

// Quantos eventos cabem em cada dia antes de virar "+N mais".
const MAX_CHIPS_PER_DAY = 3;

interface CalendarMonthViewProps {
  days: string[]; // todos os dias da grade (semanas completas)
  anchor: string; // qualquer data do mês exibido, para destacar os dias "de fora"
  events: CalendarEvent[];
  canRequest: boolean;
  onEventClick: (event: CalendarEvent) => void;
  onDayClick: (date: string) => void; // abre a semana daquele dia
  onRequest: (date: string) => void;
}

export function CalendarMonthView({
  days,
  anchor,
  events,
  canRequest,
  onEventClick,
  onDayClick,
  onRequest,
}: CalendarMonthViewProps) {
  const today = todayISO();
  const shownMonth = parseISODate(anchor).getMonth();

  return (
    <div className="cal-box cal-scroll">
      <div className="cal-month">
        <div className="cal-month-head">
          {WEEKDAY_NAMES.map((name) => (
            <div key={name}>{name}</div>
          ))}
        </div>

        <div className="cal-month-grid">
          {days.map((date) => {
            const dayEvents = events.filter((event) => event.date === date);
            const hidden = dayEvents.length - MAX_CHIPS_PER_DAY;
            const outside = parseISODate(date).getMonth() !== shownMonth;
            const canRequestDay = canRequest && !isPastSlot(date, "23:59");

            return (
              <div key={date} className={`cal-cell${outside ? " outside" : ""}`}>
                <div className="cal-cell-top">
                  <button
                    type="button"
                    className={`cal-cell-day${date === today ? " today" : ""}`}
                    title="Ver a semana deste dia"
                    onClick={() => onDayClick(date)}
                  >
                    {dayNumber(date)}
                  </button>
                  {canRequestDay && (
                    <button
                      type="button"
                      className="cal-add"
                      title="Solicitar reserva neste dia"
                      aria-label={`Solicitar reserva em ${date}`}
                      onClick={() => onRequest(date)}
                    >
                      +
                    </button>
                  )}
                </div>

                {dayEvents.slice(0, MAX_CHIPS_PER_DAY).map((event) => (
                  <button
                    key={event.key}
                    type="button"
                    className={`cal-chip ${EVENT_COLORS[event.status]}${event.is_mine ? " cal-mine" : ""}`}
                    title={`${event.resource_name} — ${event.start_time}–${event.end_time}`}
                    onClick={() => onEventClick(event)}
                  >
                    {event.start_time} {event.resource_name}
                  </button>
                ))}

                {hidden > 0 && (
                  <button type="button" className="cal-more" onClick={() => onDayClick(date)}>
                    +{hidden} mais
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
