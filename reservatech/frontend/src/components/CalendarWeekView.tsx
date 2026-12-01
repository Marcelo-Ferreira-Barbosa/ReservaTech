import {
  CalendarEvent,
  EVENT_COLORS,
  HOUR_HEIGHT,
  WEEKDAY_NAMES,
  dayNumber,
  getHours,
  hourLabel,
  isPastSlot,
  layoutDayEvents,
  parseISODate,
  slotEndTime,
  timeToMinutes,
  todayISO,
} from "../utils/calendar";

interface CalendarWeekViewProps {
  days: string[]; // as 7 datas da semana
  events: CalendarEvent[];
  canRequest: boolean; // só o usuário comum solicita reservas
  onEventClick: (event: CalendarEvent) => void;
  onSlotClick: (date: string, startTime: string, endTime: string) => void;
}

export function CalendarWeekView({ days, events, canRequest, onEventClick, onSlotClick }: CalendarWeekViewProps) {
  const today = todayISO();
  const weekEvents = events.filter((event) => days.includes(event.date));
  const hours = getHours(weekEvents);
  const firstMinute = hours[0] * 60;

  return (
    <div className="cal-box cal-scroll">
      <div className="cal-week">
        <div className="cal-week-head">
          <div />
          {days.map((date) => (
            <div key={date} className={`cal-day-head${date === today ? " today" : ""}`}>
              {WEEKDAY_NAMES[parseISODate(date).getDay()]}
              <strong>{dayNumber(date)}</strong>
            </div>
          ))}
        </div>

        <div className="cal-week-body">
          <div>
            {hours.map((hour) => (
              <div key={hour} className="cal-hour-label" style={{ height: HOUR_HEIGHT }}>
                {hourLabel(hour)}
              </div>
            ))}
          </div>

          {days.map((date) => {
            const positioned = layoutDayEvents(weekEvents.filter((event) => event.date === date));

            return (
              <div key={date} className={`cal-day-col${date === today ? " today" : ""}`}>
                {hours.map((hour) => {
                  const end = slotEndTime(hour);
                  const requestable = canRequest && !isPastSlot(date, end);
                  const past = isPastSlot(date, end);

                  return (
                    <div
                      key={hour}
                      className={`cal-slot${requestable ? " requestable" : ""}${past ? " past" : ""}`}
                      style={{ height: HOUR_HEIGHT }}
                      title={requestable ? `Solicitar reserva às ${hourLabel(hour)}` : undefined}
                      onClick={requestable ? () => onSlotClick(date, hourLabel(hour), end) : undefined}
                    />
                  );
                })}

                {positioned.map(({ event, lane, lanes }) => {
                  const startMinutes = timeToMinutes(event.start_time);
                  const endMinutes = timeToMinutes(event.end_time);
                  const top = ((startMinutes - firstMinute) / 60) * HOUR_HEIGHT;
                  const height = Math.max(((endMinutes - startMinutes) / 60) * HOUR_HEIGHT - 2, 18);
                  const timeText = `${event.start_time}–${event.end_time}`;

                  return (
                    <button
                      key={event.key}
                      type="button"
                      className={`cal-event ${EVENT_COLORS[event.status]}${event.is_mine ? " cal-mine" : ""}`}
                      style={{
                        top,
                        height,
                        left: `calc(${(lane / lanes) * 100}% + 1px)`,
                        width: `calc(${100 / lanes}% - 2px)`,
                      }}
                      title={`${event.resource_name} — ${timeText}`}
                      onClick={() => onEventClick(event)}
                    >
                      <strong>{event.resource_name}</strong>
                      {height >= 34 && <span>{event.kind === "bloqueio" ? `Manutenção · ${timeText}` : timeText}</span>}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
