import type { ReactNode } from 'react';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { DataTable, type Column } from '@/components/ui/data-table';
import { ROLE_LABELS, type Role } from '@/lib/constants';
import type { MemberListItem } from './queries';

const ROLE_TONES: Record<Role, BadgeTone> = {
  admin: 'accent',
  collaborator: 'neutral',
};

const COLUMNS: Column<MemberListItem>[] = [
  { header: 'Nombre', cell: (member) => <span className="font-medium">{member.fullName}</span> },
  { header: 'Correo', cell: (member) => member.email },
  { header: 'Área', cell: (member) => member.area },
  { header: 'Rol', cell: (member) => <Badge tone={ROLE_TONES[member.role]}>{ROLE_LABELS[member.role]}</Badge> },
];

export function MembersTable({ members, footer }: { members: readonly MemberListItem[]; footer?: ReactNode }) {
  return (
    <DataTable
      caption="Usuarios"
      columns={COLUMNS}
      rows={members}
      getRowKey={(member) => member.id}
      emptyMessage="Todavía no hay usuarios."
      footer={footer}
    />
  );
}
