import { UserRoundSearch } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as screening from '@/routes/team/screening';

/** Module creator-profiel: screening van nieuwe creators. */
export default [
    {
        title: 'Screening',
        href: () => screening.index.url(),
        icon: UserRoundSearch,
        order: 45,
        permission: 'creators.screenen',
    },
] satisfies NavItem[];
