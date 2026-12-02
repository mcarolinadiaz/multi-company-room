import { NavLink } from '@/components/nav-link';
import { SidebarMenu } from '@/components/sidebar-menu';
import { Icon } from '@/components/ui/icon';
import { APP_NAME, ROLE_LABELS } from '@/lib/constants';
import { navItemsFor } from '@/lib/nav';
import type { CurrentMember } from '@/lib/auth';
import { signOut } from '@/features/auth/actions';

const LOGO_ICON_SIZE = 20;

export function Sidebar({ member }: { member: CurrentMember }) {
  return (
    <aside className="flex flex-col gap-7 bg-sidebar px-4 py-4 text-sidebar-text md:w-60 md:shrink-0 md:py-6">
      <SidebarMenu
        brand={
          <div className="flex items-center gap-3 px-2">
            <span className="flex size-[38px] items-center justify-center rounded-[10px] bg-accent text-white">
              <Icon name="building" size={LOGO_ICON_SIZE} />
            </span>
            <div>
              <p className="font-display text-lg font-semibold text-white">{APP_NAME}</p>
              <p className="text-xs text-sidebar-muted">{member.companyName}</p>
            </div>
          </div>
        }
      >
        <nav className="flex flex-col gap-1">
          {navItemsFor(member.role).map((item) => (
            <NavLink key={item.href} item={item} />
          ))}
        </nav>

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/12 px-2 pt-4">
          <div>
            <p className="text-sm font-medium text-white">{member.fullName}</p>
            <p className="text-xs text-sidebar-muted">{ROLE_LABELS[member.role]}</p>
          </div>
          <form action={signOut}>
            <button type="submit" aria-label="Salir" title="Salir" className="nav-link cursor-pointer px-2.5">
              <Icon name="logout" />
            </button>
          </form>
        </div>
      </SidebarMenu>
    </aside>
  );
}
