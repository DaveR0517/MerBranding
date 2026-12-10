import {
    CalendarHeart,
    FolderOpen,
    LayoutTemplate,
    Palette,
    ShieldCheck,
} from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import studio from '@/routes/team/studio';

/** MeStudio: eigen marketing van MEBRANDING. Eigen afdeling bovenaan het teammenu (zie SECTIES in lib/portaal). */
export default [
    {
        title: 'Ontwerpen',
        href: () => studio.ontwerpen.index.url(),
        icon: Palette,
        order: 1,
        permission: 'studio.gebruiken',
    },
    {
        title: 'Sjablonen',
        href: () => studio.sjablonen.index.url(),
        icon: LayoutTemplate,
        order: 2,
        permission: 'studio.gebruiken',
    },
    {
        title: 'Feedplanner',
        href: () => studio.feedplanner.index.url(),
        icon: CalendarHeart,
        order: 3,
        permission: 'studio.gebruiken',
    },
    {
        title: 'Mediatheek',
        href: () => studio.mediatheek.index.url(),
        icon: FolderOpen,
        order: 4,
        permission: 'studio.gebruiken',
    },
    {
        title: 'Merkkit',
        href: () => studio.merkkit.index.url(),
        icon: ShieldCheck,
        order: 5,
        permission: 'studio.gebruiken',
    },
] satisfies NavItem[];
