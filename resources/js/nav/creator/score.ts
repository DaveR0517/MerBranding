import { Gauge } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as creator from '@/routes/creator';

/** Module score-en-klassement. */
export default [
    {
        title: 'Score',
        href: () => creator.score.url(),
        icon: Gauge,
        mobile: true,
        order: 40,
    },
] satisfies NavItem[];
