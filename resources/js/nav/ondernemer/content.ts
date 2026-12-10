import {
    CalendarDays,
    FileBadge,
    Lightbulb,
    Link2,
    Telescope,
} from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import ondernemer from '@/routes/ondernemer/content';

/** Module content, koppelingen en zichtbaarheid. */
export default [
    {
        title: 'Contentkalender',
        href: () => ondernemer.kalender.url(),
        icon: CalendarDays,
        order: 30,
    },
    {
        title: 'Video-ideeën',
        href: () => ondernemer.ideeen.url(),
        icon: Lightbulb,
        order: 40,
    },
    {
        title: 'Gebruiksrechten',
        href: () => ondernemer.rechten.url(),
        icon: FileBadge,
        order: 50,
    },
    {
        title: 'Koppelingen',
        href: () => ondernemer.koppelingen.url(),
        icon: Link2,
        order: 60,
    },
    {
        title: 'Zichtbaarheid',
        href: () => ondernemer.zichtbaarheid.url(),
        icon: Telescope,
        order: 70,
    },
] satisfies NavItem[];
