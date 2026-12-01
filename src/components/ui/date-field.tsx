'use client';

import { useId, useRef, useState } from 'react';
import { DayPicker, type ClassNames } from '@daypicker/react';
import { es } from '@daypicker/react/locale';
import { formatIsoDate } from '@/lib/dates';
import { FieldShell } from './field-shell';
import { Icon } from './icon';

type DateFieldProps = {
  label: string;
  name: string;
  /** Primer día elegible (AAAA-MM-DD): los anteriores quedan deshabilitados. */
  min: string;
  defaultValue?: string;
};

// Estilos del calendario con las clases del sitio (no se usa la hoja de estilos de la librería).
const CALENDAR_CLASSES: Partial<ClassNames> = {
  root: 'relative',
  month_caption: 'flex h-9 items-center px-2',
  caption_label: 'text-sm font-medium text-ink capitalize',
  nav: 'absolute top-0 right-0 flex',
  button_previous:
    'flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-canvas disabled:opacity-30',
  button_next: 'flex size-9 cursor-pointer items-center justify-center rounded-md hover:bg-canvas disabled:opacity-30',
  chevron: 'size-4 fill-muted',
  month_grid: 'mt-1 w-full border-collapse',
  weekday: 'h-8 text-xs font-medium text-muted capitalize',
  day: 'p-0 text-center',
  day_button:
    'mx-auto flex size-9 cursor-pointer items-center justify-center rounded-md text-sm text-ink hover:bg-canvas disabled:cursor-not-allowed disabled:text-muted/40 disabled:hover:bg-transparent',
  today: '[&>button]:font-semibold [&>button]:text-accent',
  selected: '[&>button]:bg-accent [&>button]:text-white [&>button]:hover:bg-accent',
  outside: '[&>button]:text-muted/50',
};

/** «2026-12-15» ↔ fecha local del navegador: el calendario trabaja con días, sin horas ni zonas. */
const toDate = (isoDate: string) => {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(year, month - 1, day);
};
const toIsoDate = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, '0')).join('-');

/**
 * Campo de fecha con un calendario propio (el del navegador no se puede estilizar).
 * Se abre con el atributo popover (cierra con Escape o clic afuera) y se ubica debajo del campo con
 * posicionamiento por ancla. El valor viaja en un input oculto con el formato de siempre (AAAA-MM-DD).
 * La key lo vuelve a montar cuando cambia el valor inicial (por ejemplo, la fecha que volvió con un error).
 */
export function DateField(props: DateFieldProps) {
  return <DateFieldControl key={props.defaultValue ?? ''} {...props} />;
}

function DateFieldControl({ label, name, min, defaultValue }: DateFieldProps) {
  const [value, setValue] = useState(defaultValue ?? '');
  const popoverRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const popoverId = `${id}-calendar`;
  const anchorName = `--${id.replace(/\W/g, '')}-anchor`;
  const minDate = toDate(min);

  function handleSelect(date: Date | undefined) {
    if (!date) return;
    setValue(toIsoDate(date));
    popoverRef.current?.hidePopover();
  }

  return (
    <FieldShell label={label} controlId={id} error="" errorId="">
      <button
        id={id}
        type="button"
        popoverTarget={popoverId}
        className="input flex cursor-pointer items-center justify-between gap-2 text-left"
        style={{ anchorName }}
      >
        <span className={value ? undefined : 'text-muted'}>{value ? formatIsoDate(value) : 'Seleccionar fecha'}</span>
        <Icon name="calendar" size={16} />
      </button>
      <input type="hidden" name={name} value={value} />
      <div
        ref={popoverRef}
        id={popoverId}
        popover="auto"
        className="m-0 mt-1 rounded-[10px] border border-line bg-surface p-2 shadow-lg shadow-ink/10"
        // En línea y no en CSS: así ningún procesador de CSS descarta estas propiedades nuevas.
        style={{
          positionAnchor: anchorName,
          positionArea: 'bottom span-right',
          positionTryFallbacks: 'flip-block',
          inset: 'auto',
          minWidth: 'anchor-size(width)',
        }}
      >
        <DayPicker
          mode="single"
          locale={es}
          selected={value ? toDate(value) : undefined}
          onSelect={handleSelect}
          defaultMonth={value ? toDate(value) : minDate}
          startMonth={minDate}
          disabled={{ before: minDate }}
          today={minDate}
          classNames={CALENDAR_CLASSES}
        />
      </div>
    </FieldShell>
  );
}
