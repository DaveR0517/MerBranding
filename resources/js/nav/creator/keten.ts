import { Clapperboard } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as creator from '@/routes/creator';

/** De keten (samenwerkingen). */
export default [
    {
        title: 'Mijn klussen',
        href: () => creator.overzicht.url(),
        icon: Clapperboard,
        mobile: true,
        order: 10,
    },
] satisfies NavItem[];
