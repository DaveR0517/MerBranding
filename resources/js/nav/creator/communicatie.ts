import { CircleHelp, Clapperboard, Gift, MessagesSquare } from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as creator from '@/routes/creator/communicatie';

/** Module communicatie: berichten, vriend uitnodigen, filmgids en help. */
export default [
    {
        title: 'Berichten',
        href: () => creator.berichten.url(),
        icon: MessagesSquare,
        mobile: true,
        order: 25,
    },
    {
        title: 'Vriend uitnodigen',
        href: () => creator.uitnodigen.url(),
        icon: Gift,
        order: 80,
    },
    {
        title: 'Filmgids',
        href: () => creator.filmgids.url(),
        icon: Clapperboard,
        order: 90,
    },
    {
        title: 'Help',
        href: () => creator.help.url(),
        icon: CircleHelp,
        order: 95,
    },
] satisfies NavItem[];
