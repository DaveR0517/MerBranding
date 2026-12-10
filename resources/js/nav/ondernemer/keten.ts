import { LayoutGrid, PlusCircle } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as ondernemer from '@/routes/ondernemer';

/** De keten (samenwerkingen). */
export default [
    {
        title: 'Overzicht',
        href: () => ondernemer.overzicht.url(),
        icon: LayoutGrid,
        mobile: true,
        order: 10,
    },
    {
        title: 'Aanvragen',
        href: () => ondernemer.aanvragen.url(),
        icon: PlusCircle,
        mobile: true,
        order: 20,
    },
] satisfies NavItem[];
