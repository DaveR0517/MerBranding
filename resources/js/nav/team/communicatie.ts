import { CircleHelp, HandCoins, LifeBuoy, MessagesSquare } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as team from '@/routes/team/communicatie';

/** Module communicatie en sales: berichten, sales-pipeline, support en help. */
export default [
    {
        title: 'Berichten',
        href: () => team.berichten.url(),
        icon: MessagesSquare,
        order: 25,
        permission: 'samenwerkingen.bekijken',
    },
    {
        title: 'Sales',
        href: () => team.sales.url(),
        icon: HandCoins,
        order: 60,
        permission: 'sales.beheren',
    },
    {
        title: 'Support',
        href: () => team.support.url(),
        icon: LifeBuoy,
        order: 70,
        permission: 'support.beheren',
    },
    {
        title: 'Help',
        href: () => team.help.url(),
        icon: CircleHelp,
        order: 95,
    },
] satisfies NavItem[];
