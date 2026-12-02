import { Fragment, type ReactNode } from 'react';

const ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const;

// Las líneas divisorias de las celdas fijas son sombras internas: con border-collapse, los bordes
// de una celda sticky no se ven al desplazar la tabla.
const CELL_CLASSES = 'px-4 py-3 whitespace-nowrap';
// Encabezados: fijos arriba al desplazar la tabla en vertical.
const HEADER_CLASSES = 'sticky top-0 z-10 bg-surface font-medium text-muted shadow-[inset_0_-1px_0_var(--color-line)]';
// Encabezado de la columna fija: arriba y a la derecha, por encima del resto.
const HEADER_CORNER_CLASSES =
  'sticky top-0 right-0 z-20 bg-surface font-medium text-muted shadow-[inset_1px_0_0_var(--color-line),inset_0_-1px_0_var(--color-line)]';
// Columna fija a la derecha al desplazar la tabla en horizontal (acciones).
const STICKY_COLUMN_CLASSES = 'sticky right-0 bg-surface shadow-[inset_1px_0_0_var(--color-line)]';

// Fila de título de un grupo (por ejemplo, «Diciembre 2026» en el reporte).
const GROUP_HEADER_CLASSES = 'bg-canvas/60 px-4 py-2 text-left text-[13px] font-semibold text-ink/80';

export type Column<Row> = {
  header: string;
  cell: (row: Row) => ReactNode;
  align?: keyof typeof ALIGN_CLASSES;
  /** Para la columna de acciones: siempre visible aunque la tabla tenga scroll horizontal. */
  sticky?: boolean;
};

type DataTableProps<Row> = {
  /** Describe la tabla para lectores de pantalla; no se ve. */
  caption: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  getRowKey: (row: Row) => string;
  emptyMessage: string;
  /** Pie de la tarjeta, por ejemplo la paginación. */
  footer?: ReactNode;
  /** Agrupa filas consecutivas con una fila de título cuando cambia el valor (por ejemplo, el mes). */
  groupBy?: (row: Row) => string;
};

/** Tabla genérica: cada pantalla define sus columnas y le pasa las filas. */
export function DataTable<Row>({
  caption,
  columns,
  rows,
  getRowKey,
  emptyMessage,
  footer,
  groupBy,
}: DataTableProps<Row>) {
  // Sin filas no hay nada que paginar: no se muestra el pie.
  const showFooter = Boolean(footer) && rows.length > 0;

  return (
    // Con paginación (pie), alto fijo: todas las páginas miden lo mismo y el pie no cambia de lugar aunque
    // la última tenga pocas filas. Sin paginación, la grilla mide lo que su contenido, con el mismo tope.
    // Las filas tienen scroll propio, con los encabezados fijos.
    <div className={`card flex flex-col overflow-hidden p-0 ${showFooter ? 'h-[70dvh]' : 'max-h-[70dvh]'}`}>
      {/* La key cambia con la primera fila: al pasar de página, las filas vuelven a mostrarse desde arriba. */}
      <div key={rows[0] ? getRowKey(rows[0]) : 'empty'} className="table-scroll min-h-0 flex-1 overflow-auto">
        {rows.length === 0 ? (
          <p className="flex h-full items-center justify-center p-6 text-sm text-muted">{emptyMessage}</p>
        ) : (
          <Table caption={caption} columns={columns} rows={rows} getRowKey={getRowKey} groupBy={groupBy} />
        )}
      </div>
      {showFooter && <div className="border-t border-line px-4 py-3">{footer}</div>}
    </div>
  );
}

type TableProps<Row> = Pick<DataTableProps<Row>, 'caption' | 'columns' | 'rows' | 'getRowKey' | 'groupBy'>;

function Table<Row>({ caption, columns, rows, getRowKey, groupBy }: TableProps<Row>) {
  const align = (column: Column<Row>) => ALIGN_CLASSES[column.align ?? 'left'];

  return (
    <table className="w-full border-collapse text-sm">
      <caption className="sr-only">{caption}</caption>
      <thead>
        <tr>
          {columns.map((column) => (
            <th
              key={column.header}
              scope="col"
              className={`${CELL_CLASSES} ${align(column)} ${column.sticky ? HEADER_CORNER_CLASSES : HEADER_CLASSES}`}
            >
              {column.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => {
          const group = groupBy?.(row);
          const startsGroup = group !== undefined && (index === 0 || groupBy?.(rows[index - 1]) !== group);
          return (
            <Fragment key={getRowKey(row)}>
              {startsGroup && (
                <tr className="border-t border-line first:border-t-0">
                  <th colSpan={columns.length} scope="colgroup" className={GROUP_HEADER_CLASSES}>
                    {group}
                  </th>
                </tr>
              )}
              <tr className="border-t border-line first:border-t-0">
                {columns.map((column) => (
                  <td
                    key={column.header}
                    className={`${CELL_CLASSES} ${align(column)} ${column.sticky ? STICKY_COLUMN_CLASSES : ''}`}
                  >
                    {column.cell(row)}
                  </td>
                ))}
              </tr>
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
