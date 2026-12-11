import {
    Building2,
    ClipboardList,
    History,
    Inbox,
    Map as MapIcon,
    Users,
} from 'lucide-react';
import type { NavItem } from '@/lib/portaal';
import * as team from '@/routes/team';

/** De keten (samenwerkingen). */
export default [
    {
        title: 'Werkvoorraad',
        href: () => team.werkvoorraad.url(),
        icon: Inbox,
        mobile: true,
        order: 10,
    },
    {
        title: 'Samenwerkingen',
        href: () => team.samenwerkingen.url(),
        icon: ClipboardList,
        mobile: true,
        order: 20,
        permission: 'samenwerkingen.bekijken',
    },
    {
        title: 'Bedrijven',
        href: () => team.bedrijven.url(),
        icon: Building2,
        order: 40,
        permission: 'bedrijven.bekijken',
    },
    {
        title: 'Kaart',
        href: () => team.kaart.url(),
        icon: MapIcon,
        order: 41,
        permission: 'bedrijven.bekijken',
    },
    {
        title: 'Creators',
        href: () => team.creators.url(),
        icon: Users,
        mobile: true,
        order: 50,
        permission: 'creators.bekijken',
    },
    {
        title: 'Logboek',
        href: () => team.logboek.url(),
        icon: History,
        order: 90,
        permission: 'logboek.bekijken',
    },
] satisfies NavItem[];
