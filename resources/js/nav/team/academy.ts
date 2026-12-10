import { GraduationCap } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import { cursusdagen } from '@/routes/team/academy';

/** Academybeheer: Cursusdagen (met tabbladen). */
export default [
    {
        title: 'Cursusdagen',
        href: () => cursusdagen.url(),
        icon: GraduationCap,
        order: 58,
        permission: 'academy.beheren',
    },
] satisfies NavItem[];
