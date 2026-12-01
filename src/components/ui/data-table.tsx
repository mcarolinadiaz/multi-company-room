import type { ReactNode } from 'react';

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
};

/** Tabla genérica: cada pantalla define sus columnas y le pasa las filas. */
export function DataTable<Row>({ caption, columns, rows, getRowKey, emptyMessage, footer }: DataTableProps<Row>) {
  return (
    // Alto fijo: todas las grillas y todas las páginas miden lo mismo, y el pie no cambia de lugar
    // aunque la última página tenga pocas filas. Las filas tienen scroll propio, con los encabezados fijos.
    <div className="card flex h-[70dvh] flex-col overflow-hidden p-0">
      <div className="table-scroll min-h-0 flex-1 overflow-auto">
        {rows.length === 0 ? (
          <p className="flex h-full items-center justify-center p-6 text-sm text-muted">{emptyMessage}</p>
        ) : (
          <Table caption={caption} columns={columns} rows={rows} getRowKey={getRowKey} />
        )}
      </div>
      {footer && <div className="border-t border-line px-4 py-3">{footer}</div>}
    </div>
  );
}

type TableProps<Row> = Pick<DataTableProps<Row>, 'caption' | 'columns' | 'rows' | 'getRowKey'>;

function Table<Row>({ caption, columns, rows, getRowKey }: TableProps<Row>) {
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
        {rows.map((row) => (
          <tr key={getRowKey(row)} className="border-t border-line first:border-t-0">
            {columns.map((column) => (
              <td
                key={column.header}
                className={`${CELL_CLASSES} ${align(column)} ${column.sticky ? STICKY_COLUMN_CLASSES : ''}`}
              >
                {column.cell(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
