import { TrendingUp } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as creator from '@/routes/creator';

/** Module cijfers en geld. */
export default [
    {
        title: 'Cijfers',
        href: () => creator.cijfers.url(),
        icon: TrendingUp,
        mobile: true,
        order: 30,
    },
] satisfies NavItem[];
