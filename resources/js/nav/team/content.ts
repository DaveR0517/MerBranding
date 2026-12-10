import { CalendarDays, CalendarRange, Plug, Radar } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import team from '@/routes/team/content';

/** Module content, koppelingen en planning. */
export default [
    {
        title: 'Planning',
        href: () => team.planning.url(),
        icon: CalendarRange,
        order: 30,
        permission: 'planning.beheren',
    },
    {
        title: 'Content per bedrijf',
        href: () => team.bedrijf.url(),
        icon: CalendarDays,
        order: 45,
        permission: 'bedrijven.bekijken',
    },
    {
        title: 'API-status',
        href: () => team.koppelingen.url(),
        icon: Plug,
        order: 70,
        permission: 'koppelingen.beheren',
    },
    {
        title: 'Radar',
        href: () => team.radar.url(),
        icon: Radar,
        order: 80,
        permission: 'sales.beheren',
    },
] satisfies NavItem[];
