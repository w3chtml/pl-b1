import { Table } from '@mantine/core'
import type { Topic } from '../types'

export type FormTableData = NonNullable<Topic['formTable']>

/** Cheat-sheet table shown under "Next" after answering. A row is a label +
 *  forms; a short row's last cell spans the remaining columns. A cell may hold
 *  alternatives separated by " · " (szedłem · poszedłem). Cells equal to
 *  `highlight` (or containing it as an alternative) are marked green. */
export function FormTable({ table, highlight }: { table: FormTableData; highlight?: string }) {
  const cols = table.head.length
  const hit = (cell: string) =>
    !!highlight && (cell === highlight || cell.split(' · ').includes(highlight))
  const style = (cell: string) =>
    hit(cell) ? { fw: 700, bg: 'var(--mantine-color-green-light)' } : {}

  return (
    <Table withTableBorder withColumnBorders mt="sm" w="auto" fz="md" ta="center">
      <Table.Thead>
        <Table.Tr>
          {table.head.map((h, i) => (
            <Table.Th key={i} ta="center">
              {h}
            </Table.Th>
          ))}
        </Table.Tr>
      </Table.Thead>
      <Table.Tbody>
        {table.rows.map(([label, ...cells], r) => (
          <Table.Tr key={r}>
            <Table.Td c={hit(label) ? undefined : 'dimmed'} {...style(label)}>
              {label}
            </Table.Td>
            {cells.map((cell, i) => (
              <Table.Td
                key={i}
                colSpan={i === cells.length - 1 ? cols - cells.length : 1}
                {...style(cell)}
              >
                {cell}
              </Table.Td>
            ))}
          </Table.Tr>
        ))}
      </Table.Tbody>
    </Table>
  )
}
