import { Link2 } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import creator from '@/routes/creator/content';

/** Module content en koppelingen. */
export default [
    {
        title: 'Koppelingen',
        href: () => creator.koppelingen.url(),
        icon: Link2,
        order: 60,
    },
] satisfies NavItem[];
