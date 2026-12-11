import { CircleHelp, Gift, MessagesSquare } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as ondernemer from '@/routes/ondernemer/communicatie';

/** Module communicatie: berichten, uitnodigen en help. */
export default [
    {
        title: 'Berichten',
        href: () => ondernemer.berichten.url(),
        icon: MessagesSquare,
        mobile: true,
        order: 30,
    },
    {
        title: 'Uitnodigen',
        href: () => ondernemer.uitnodigen.url(),
        icon: Gift,
        order: 80,
    },
    {
        title: 'Help',
        href: () => ondernemer.help.url(),
        icon: CircleHelp,
        order: 95,
    },
] satisfies NavItem[];
