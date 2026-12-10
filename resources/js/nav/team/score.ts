import { Trophy } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as team from '@/routes/team';

/** Module score-en-klassement. */
export default [
    {
        title: 'Klassement',
        href: () => team.klassement.url(),
        icon: Trophy,
        order: 55,
        permission: 'creators.bekijken',
    },
] satisfies NavItem[];
