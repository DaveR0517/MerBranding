import type { LucideIcon } from 'lucide-react';
import { Bell } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { meldingen } from '@/routes';
import type { Portal } from '@/types/auth';

export type PortaalLink = {
    title: string;
    href: string;
    icon: LucideIcon;
    mobile?: boolean;
    sectie: string;
};

/**
 * Menu-indeling per omgeving: welke link in welke sectie staat. Modules leveren de links (resources/js/nav),
 * dit is de ene plek die de structuur bepaalt. Een link die hier niet staat, komt onder "Overig".
 */
const SECTIES: Partial<
    Record<Exclude<Portal, 'geen'>, Record<string, string[]>>
> = {
    ondernemer: {
        Samenwerkingen: ['Overzicht', 'Aanvragen', 'Berichten', 'Resultaten'],
        Content: [
            'Contentkalender',
            'Mediabibliotheek',
            'Video-ideeën',
            'Gebruiksrechten',
            'Maandrapport',
        ],
        Bedrijf: [
            'Vestigingen',
            'Gebruikers',
            'Abonnement',
            'Facturen',
            'Koppelingen',
            'Zichtbaarheid',
        ],
        'Hulp en account': ['Aan de slag', 'Uitnodigen', 'Help', 'Account'],
    },
    team: {
        MeStudio: [
            'Ontwerpen',
            'Sjablonen',
            'Feedplanner',
            'Mediatheek',
            'Eigen kanalen',
            'Merkkit',
        ],
        Dagelijks: [
            'Dashboard',
            'Werkvoorraad',
            'Mail',
            'Samenwerkingen',
            'Berichten',
            'Planning',
        ],
        Relaties: [
            'Bedrijven',
            'Kaart',
            'Content per bedrijf',
            'Creators',
            'Screening',
            'Klassement',
            'Cursusdagen',
            'Sales',
        ],
        'Cijfers en geld': ['Cijfers', 'Financieel'],
        Beheer: [
            'Support',
            'API-status',
            'Radar',
            'Logboek',
            'Team en rechten',
            'Instellingen',
            'Pakketten en prijzen',
            'Berichtsjablonen',
            'Help',
        ],
    },
    creator: {
        Werk: ['Mijn klussen', 'Agenda', 'Berichten', 'Cijfers'],
        'Over mij': [
            'Score',
            'Vergoedingen',
            'Profiel',
            'Account en uitbetaling',
            'Koppelingen',
            'Mijn academy',
        ],
        Hulp: ['Vriend uitnodigen', 'Filmgids', 'Help'],
    },
};

function sectieVan(portal: Portal | null, titel: string): string {
    const indeling = portal && portal !== 'geen' ? SECTIES[portal] : undefined;

    return (
        Object.entries(indeling ?? {}).find(([, titels]) =>
            titels.includes(titel),
        )?.[0] ?? 'Overig'
    );
}

/** Secties die in het menu extra opvallen (eigen afdeling). */
export const UITGELICHTE_SECTIES = ['MeStudio'];

/** Secties in vaste volgorde, met hun links. */
export function secties(
    links: PortaalLink[],
    portal: Portal | null,
): { naam: string; links: PortaalLink[] }[] {
    const volgorde = [
        ...Object.keys((portal && portal !== 'geen' && SECTIES[portal]) || {}),
        'Overig',
    ];

    return volgorde
        .map((naam) => ({
            naam,
            links: links.filter((l) => l.sectie === naam),
        }))
        .filter((g) => g.links.length > 0);
}

export type NavItem = {
    title: string;
    href: () => string;
    icon: LucideIcon;
    /** Ook in de onderbalk op de telefoon (de eerste 3 op volgorde, plus Meldingen). */
    mobile?: boolean;
    /** Volgorde in het menu: lager staat hoger. */
    order: number;
    /** Alleen tonen met dit recht (Spatie-permissie) of deze rol. */
    permission?: string;
};

type Omgeving = Exclude<Portal, 'geen'>;

/**
 * De menu-items per omgeving staan in resources/js/nav/<omgeving>/<module>.ts. Een nieuwe module voegt
 * alleen een eigen bestand toe. Ze laden per omgeving: een creator haalt zo niet het menu en de routes
 * van het team op. app.tsx laadt de omgeving van de eerste pagina vóór de eerste weergave; wisselt
 * iemand van omgeving, dan laadt useNavigatie die erbij.
 */
const bestanden = import.meta.glob<{ default: NavItem[] }>('../nav/*/*.ts');

const geladen = new Map<Omgeving, NavItem[]>();
const bezig = new Map<Omgeving, Promise<void>>();
const luisteraars = new Set<() => void>();

function isOmgeving(portal: Portal | null | undefined): portal is Omgeving {
    return !!portal && portal !== 'geen';
}

/** Laad de menu-items van een omgeving (eenmalig; daarna uit het geheugen). */
export function laadNavigatie(
    portal: Portal | null | undefined,
): Promise<void> {
    if (!isOmgeving(portal) || geladen.has(portal)) {
        return Promise.resolve();
    }

    const lopend = bezig.get(portal);

    if (lopend) {
        return lopend;
    }

    const laden = Promise.all(
        Object.entries(bestanden)
            .filter(([pad]) => pad.startsWith(`../nav/${portal}/`))
            .map(([, laad]) => laad()),
    )
        .then((modules) => {
            geladen.set(
                portal,
                modules.flatMap((m) => m.default),
            );
            luisteraars.forEach((l) => l());
        })
        .finally(() => bezig.delete(portal));

    bezig.set(portal, laden);

    return laden;
}

/** Navigatie per omgeving. Elke omgeving heeft eigen schermen in resources/js/pages/<omgeving>. */
export function navigatie(
    portal: Portal | null,
    permissions: string[] = [],
): PortaalLink[] {
    const items = isOmgeving(portal) ? (geladen.get(portal) ?? []) : [];

    const zichtbaar = items
        .filter((i) => !i.permission || permissions.includes(i.permission))
        .sort((a, b) => a.order - b.order);
    let mobiel = 0;

    return [
        ...zichtbaar.map((i) => ({
            title: i.title,
            href: i.href(),
            icon: i.icon,
            mobile: i.mobile && ++mobiel <= 3,
            sectie: sectieVan(portal, i.title),
        })),
        {
            title: 'Meldingen',
            href: meldingen.url(),
            icon: Bell,
            mobile: true,
            sectie: 'Meldingen',
        },
    ];
}

function abonneer(luisteraar: () => void): () => void {
    luisteraars.add(luisteraar);

    return () => luisteraars.delete(luisteraar);
}

/** navigatie() als hook: laadt de omgeving als dat nog niet gebeurd is en geeft daarna de links. */
export function useNavigatie(
    portal: Portal | null,
    permissions: string[] = [],
): PortaalLink[] {
    // Opnieuw weergeven zodra de omgeving geladen is.
    useSyncExternalStore(abonneer, () =>
        isOmgeving(portal) ? geladen.has(portal) : true,
    );

    useEffect(() => {
        void laadNavigatie(portal);
    }, [portal]);

    return navigatie(portal, permissions);
}

/** Is deze link de huidige pagina (of een onderliggende pagina)? Startpagina's alleen bij exacte match. */
export function isActief(href: string, huidigeUrl: string): boolean {
    const doel = new URL(href, window.location.href).pathname.replace(
        /\/$/,
        '',
    );
    const nu = new URL(huidigeUrl, window.location.href).pathname.replace(
        /\/$/,
        '',
    );
    const startpagina = /\/(team|creator|ondernemer|academy)$/.test(doel);

    return startpagina ? nu === doel : nu === doel || nu.startsWith(`${doel}/`);
}

/**
 * Rode teller bij een menulink: Meldingen telt ongelezen meldingen, andere links de open taken
 * die de server per pagina meestuurt (HandleInertiaRequests::tellers, sleutel is het pad).
 */
export function tellerVan(
    link: Pick<PortaalLink, 'title' | 'href'>,
    tellers: Record<string, number> | undefined,
    unread: number,
): number {
    if (link.title === 'Meldingen') {
        return unread;
    }
    try {
        return (
            tellers?.[new URL(link.href, window.location.origin).pathname] ?? 0
        );
    } catch {
        return 0;
    }
}

/** Een teller past in een bolletje: boven de 99 wordt het 99+. */
export function tellerTekst(aantal: number): string {
    return aantal > 99 ? '99+' : String(aantal);
}
