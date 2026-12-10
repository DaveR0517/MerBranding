import {
    CalendarDays,
    CircleUserRound,
    ShieldCheck,
    Wallet,
} from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as profiel from '@/routes/creator/profiel';

/** Module creator-profiel: agenda, vergoedingen, profiel en account. */
export default [
    {
        title: 'Agenda',
        href: () => profiel.agenda.url(),
        icon: CalendarDays,
        mobile: true,
        order: 20,
    },
    {
        title: 'Vergoedingen',
        href: () => profiel.vergoedingen.url(),
        icon: Wallet,
        order: 30,
    },
    {
        title: 'Profiel',
        href: () => profiel.index.url(),
        icon: CircleUserRound,
        mobile: true,
        order: 40,
    },
    {
        title: 'Account en uitbetaling',
        href: () => profiel.account.url(),
        icon: ShieldCheck,
        order: 50,
    },
] satisfies NavItem[];
