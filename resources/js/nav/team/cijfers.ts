import { BarChart3, Gauge, Wallet } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as team from '@/routes/team';

/** Module cijfers en geld. */
export default [
    {
        title: 'Dashboard',
        href: () => team.dashboard.url(),
        icon: Gauge,
        mobile: true,
        order: 5,
        permission: 'statistieken.bekijken',
    },
    {
        title: 'Cijfers',
        href: () => team.cijfers.url(),
        icon: BarChart3,
        order: 35,
        permission: 'samenwerkingen.bekijken',
    },
    {
        title: 'Financieel',
        href: () => team.financieel.url(),
        icon: Wallet,
        order: 70,
        permission: 'financieel.bekijken',
    },
] satisfies NavItem[];
