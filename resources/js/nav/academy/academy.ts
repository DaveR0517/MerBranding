import { GraduationCap } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import { overzicht } from '@/routes/academy';

/** Mijn academy. */
export default [
    {
        title: 'Mijn academy',
        href: () => overzicht.url(),
        icon: GraduationCap,
        mobile: true,
        order: 10,
    },
] satisfies NavItem[];
