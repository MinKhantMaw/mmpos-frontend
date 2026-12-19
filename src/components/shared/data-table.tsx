import type { Key, ReactNode } from 'react'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import { EmptyState } from './empty-state'
import { ErrorState } from './error-state'
import { LoadingState } from './loading-state'

export interface DataColumn<Row> {
  id: string
  header: ReactNode
  cell: (row: Row) => ReactNode
  className?: string
}

interface DataTableProps<Row> {
  label: string
  columns: readonly DataColumn<Row>[]
  rows: readonly Row[]
  rowKey: (row: Row) => Key
  loading?: boolean
  error?: string
  onRetry?: () => void
  emptyState?: ReactNode
}

export function DataTable<Row>({
  label, columns, rows, rowKey, loading, error, onRetry, emptyState,
}: DataTableProps<Row>) {
  return (
    <div className="min-w-0 overflow-hidden rounded-lg border bg-card text-card-foreground">
      <Table aria-label={label}>
        <TableHeader className="bg-muted/60">
          <TableRow>
            {columns.map(column => (
              <TableHead key={column.id} scope="col" className={column.className}>
                {column.header}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {!loading && error == null && rows.map(row => (
            <TableRow key={rowKey(row)}>
              {columns.map(column => (
                <TableCell key={column.id} className={column.className}>
                  {column.cell(row)}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {loading ? <LoadingState /> : error != null ? (
        <ErrorState message={error} onRetry={onRetry} />
      ) : rows.length === 0 && (emptyState ?? <EmptyState />)}
    </div>
  )
}
