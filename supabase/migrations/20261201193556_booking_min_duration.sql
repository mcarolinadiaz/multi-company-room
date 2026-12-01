-- Una reserva dura como mínimo 15 minutos (y como máximo 12 horas, como antes).
alter table public.bookings drop constraint bookings_valid_range;

alter table public.bookings
  add constraint bookings_valid_range
    check (ends_at - starts_at between interval '15 minutes' and interval '12 hours');
