import { FileText, Film, Receipt, TrendingUp } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as ondernemer from '@/routes/ondernemer';

/** Module cijfers en geld. */
export default [
    {
        title: 'Resultaten',
        href: () => ondernemer.resultaten.url(),
        icon: TrendingUp,
        mobile: true,
        order: 30,
    },
    {
        title: 'Mediabibliotheek',
        href: () => ondernemer.mediabibliotheek.url(),
        icon: Film,
        order: 40,
    },
    {
        title: 'Maandrapport',
        href: () => ondernemer.maandrapport.url(),
        icon: FileText,
        order: 45,
    },
    {
        title: 'Facturen',
        href: () => ondernemer.facturen.url(),
        icon: Receipt,
        order: 80,
    },
] satisfies NavItem[];
