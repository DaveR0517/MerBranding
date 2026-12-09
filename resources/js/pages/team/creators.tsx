import { Head, router, useForm } from '@inertiajs/react';
import { ProfielLink } from '@/components/social/profiel-link';
import { Button } from '@/components/ui/button';
import * as team from '@/routes/team';
import {
    opslaan as opslaanRoute,
    voorbeeldGestuurd,
} from '@/routes/team/creators';
import { Leeg, Pagina, PaginaKop } from '@/components/pagina';
import {
    InloggenAls,
    Label,
    Paneel,
    Veld,
    initialen,
    invoer,
} from './_onderdelen/basis';

type CreatorRij = {
    id: number;
    user_id: number;
    name: string;
    email: string;
    level: string;
    city: string | null;
    instagram: string | null;
    tiktok: string | null;
    status: string;
    age: number | null;
    jobs: number;
    /** Welkom-wizard: "Klaar" of "Wizard 2/4". */
    wizard: string;
    /** Antwoord op "Heb je al eens gefilmd voor een bedrijf?". */
    experience: string | null;
    /** Open taak: een voorbeeld sturen (ervaring nee of een beetje). */
    example_open: boolean;
};
type Niveau = { value: string; name: string };
type Aanmelding = {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    city: string | null;
    data: Record<string, unknown> | null;
};

const statusKleur: Record<string, 'groen' | 'amber' | 'grijs' | 'rood'> = {
    actief: 'groen',
    screening: 'amber',
    gepauzeerd: 'grijs',
    geblokkeerd: 'rood',
};

/** Stand van de welkom-wizard en het ervaringsantwoord, met de knop om de taak "voorbeeld sturen" af te vinken. */
function Wizardstand({ c, beheren }: { c: CreatorRij; beheren: boolean }) {
    return (
        <span className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
            <Label kleur={c.wizard === 'Klaar' ? 'groen' : 'amber'}>
                {c.wizard}
            </Label>
            {c.experience && (
                <span className="text-muted-foreground">
                    Gefilmd: {c.experience.toLowerCase()}
                </span>
            )}
            {c.example_open && beheren && (
                <button
                    type="button"
                    onClick={() =>
                        router.post(
                            voorbeeldGestuurd.url(c.id),
                            {},
                            { preserveScroll: true },
                        )
                    }
                    className="font-semibold text-violet underline"
                >
                    Voorbeeld gestuurd
                </button>
            )}
        </span>
    );
}

const handle = (h: string | null) => (h ? `@${h.replace(/^@/, '')}` : null);

/** Gebruikersnaam uit het websiteformulier (veld "instagram-naam"), zonder @. */
function uitData(
    data: Record<string, unknown> | null,
    sleutel: string,
): string {
    const waarde = data?.[sleutel];

    return typeof waarde === 'string' ? waarde.trim() : '';
}

export default function Creators({
    creators,
    levels,
    leads,
    can,
}: {
    creators: CreatorRij[];
    levels: Niveau[];
    leads: Aanmelding[];
    can: { beheren: boolean };
}) {
    const form = useForm({
        name: '',
        email: '',
        level: levels[0]?.value ?? '',
        birthdate: '',
        city: '',
        instagram: '',
        tiktok: '',
        lead_id: '',
    });

    const overnemen = (l: Aanmelding) => {
        form.setData({
            ...form.data,
            name: l.name,
            email: l.email,
            city: l.city ?? '',
            birthdate: uitData(l.data, 'geboortedatum'),
            instagram: uitData(l.data, 'instagram-naam').replace(/^@/, ''),
            tiktok: uitData(l.data, 'tiktok-naam').replace(/^@/, ''),
            lead_id: String(l.id),
        });
        document
            .getElementById('creator-toevoegen')
            ?.scrollIntoView({ behavior: 'smooth' });
    };

    const opslaan = (e: React.FormEvent) => {
        e.preventDefault();
        form.post(opslaanRoute.url(), {
            preserveScroll: true,
            onSuccess: () => form.reset(),
        });
    };

    const veld = (
        naam: Exclude<keyof typeof form.data, 'level' | 'lead_id'>,
        label: string,
        opties: { type?: string; verplicht?: boolean; hint?: string } = {},
    ) => (
        <Veld
            label={`${label}${opties.verplicht ? '' : ' (optioneel)'}`}
            htmlFor={`c-${naam}`}
            fout={form.errors[naam]}
            hint={opties.hint}
        >
            <input
                id={`c-${naam}`}
                name={naam}
                type={opties.type ?? 'text'}
                required={opties.verplicht}
                value={form.data[naam]}
                onChange={(e) => form.setData(naam, e.target.value)}
                className={invoer}
            />
        </Veld>
    );

    const gekozenLead = leads.find((l) => String(l.id) === form.data.lead_id);

    return (
        <>
            <Head title="Creators" />
            <Pagina breed>
                <PaginaKop
                    titel="Creators"
                    omschrijving={`${creators.length} ${creators.length === 1 ? 'creator' : 'creators'}`}
                    acties={
                        can.beheren && (
                            // Op een kleiner scherm staat het formulier onder de tabel, zodat de tabel de hele breedte krijgt.
                            <Button asChild className="@7xl:hidden">
                                <a href="#creator-toevoegen">
                                    Creator toevoegen
                                </a>
                            </Button>
                        )
                    }
                />

                <div className="grid grid-cols-1 gap-5 @7xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)]">
                    {/* Tabel of kaartjes volgt de breedte van deze kolom, niet die van het scherm (ontwerpregel 2b). */}
                    <div className="@container min-w-0">
                        {creators.length === 0 ? (
                            <Leeg titel="Nog geen creators." />
                        ) : (
                            <>
                                <ul
                                    className="space-y-2 @3xl:hidden"
                                    data-test="creators"
                                >
                                    {creators.map((c) => (
                                        <li
                                            key={c.id}
                                            className="flex items-start gap-3 rounded-xl border bg-card p-4"
                                        >
                                            <span
                                                className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-gradient font-heading text-sm font-bold text-white"
                                                aria-hidden
                                            >
                                                {initialen(c.name)}
                                            </span>
                                            <div className="min-w-0 flex-1 text-sm">
                                                <p className="flex flex-wrap items-center gap-1.5">
                                                    <span className="font-semibold">
                                                        {c.name}
                                                    </span>
                                                    <Label>{c.level}</Label>
                                                    <Label
                                                        kleur={
                                                            statusKleur[
                                                                c.status
                                                            ] ?? 'grijs'
                                                        }
                                                    >
                                                        {c.status}
                                                    </Label>
                                                </p>
                                                <Wizardstand
                                                    c={c}
                                                    beheren={can.beheren}
                                                />
                                                <p className="mt-0.5 text-muted-foreground">
                                                    {[
                                                        c.city,
                                                        c.age !== null
                                                            ? `${c.age} jaar`
                                                            : null,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </p>
                                                <p className="flex flex-wrap items-center gap-x-3 text-muted-foreground">
                                                    {c.instagram && (
                                                        <ProfielLink
                                                            platform="instagram"
                                                            handle={c.instagram}
                                                        />
                                                    )}
                                                    {c.tiktok && (
                                                        <ProfielLink
                                                            platform="tiktok"
                                                            handle={c.tiktok}
                                                        />
                                                    )}
                                                    {!c.instagram &&
                                                        !c.tiktok &&
                                                        'Geen kanalen'}
                                                </p>
                                                <p className="mt-0.5">
                                                    {c.jobs}{' '}
                                                    {c.jobs === 1
                                                        ? 'klus'
                                                        : 'klussen'}
                                                </p>
                                                <div className="mt-2">
                                                    <InloggenAls
                                                        userId={c.user_id}
                                                        naam={c.name}
                                                    />
                                                </div>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                                <div className="hidden overflow-x-auto rounded-xl border bg-card @3xl:block">
                                    <table className="w-full text-sm">
                                        <thead className="bg-muted/60 text-left text-xs tracking-wide text-muted-foreground uppercase">
                                            <tr>
                                                <th className="px-3 py-3 font-semibold">
                                                    Naam
                                                </th>
                                                <th className="px-3 py-3 font-semibold">
                                                    Niveau
                                                </th>
                                                <th className="px-3 py-3 font-semibold">
                                                    Plaats
                                                </th>
                                                <th className="px-3 py-3 font-semibold">
                                                    Kanalen
                                                </th>
                                                <th className="px-3 py-3 text-right font-semibold">
                                                    Klussen
                                                </th>
                                                <th className="px-3 py-3 font-semibold">
                                                    Status
                                                </th>
                                                <th className="px-3 py-3">
                                                    <span className="sr-only">
                                                        Acties
                                                    </span>
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {creators.map((c) => (
                                                <tr key={c.id}>
                                                    <td className="px-3 py-3">
                                                        <span className="font-semibold">
                                                            {c.name}
                                                        </span>
                                                        <span
                                                            className="block max-w-56 truncate text-xs text-muted-foreground"
                                                            title={c.email}
                                                        >
                                                            {c.email}
                                                        </span>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <Label>{c.level}</Label>
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        {c.city ?? '-'}
                                                        {c.age !== null && (
                                                            <span className="block text-xs text-muted-foreground">
                                                                {c.age} jaar
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td className="px-3 py-3 text-xs">
                                                        {c.instagram && (
                                                            <ProfielLink
                                                                platform="instagram"
                                                                handle={
                                                                    c.instagram
                                                                }
                                                                className="flex"
                                                            />
                                                        )}
                                                        {c.tiktok && (
                                                            <ProfielLink
                                                                platform="tiktok"
                                                                handle={
                                                                    c.tiktok
                                                                }
                                                                className="flex"
                                                            />
                                                        )}
                                                        {!c.instagram &&
                                                            !c.tiktok && (
                                                                <span className="text-muted-foreground">
                                                                    Geen
                                                                </span>
                                                            )}
                                                    </td>
                                                    <td className="px-3 py-3 text-right font-mono">
                                                        {c.jobs}
                                                    </td>
                                                    <td className="px-3 py-3">
                                                        <Label
                                                            kleur={
                                                                statusKleur[
                                                                    c.status
                                                                ] ?? 'grijs'
                                                            }
                                                        >
                                                            {c.status}
                                                        </Label>
                                                        <Wizardstand
                                                            c={c}
                                                            beheren={
                                                                can.beheren
                                                            }
                                                        />
                                                    </td>
                                                    <td className="px-3 py-3 text-right">
                                                        <InloggenAls
                                                            userId={c.user_id}
                                                            naam={c.name}
                                                        />
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </>
                        )}
                    </div>

                    <div className="space-y-5">
                        {leads.length > 0 && (
                            <Paneel
                                titel="Aanmeldingen van de website"
                                sub="Neem een aanmelding over om het formulier te vullen."
                            >
                                <ul className="divide-y" data-test="leads">
                                    {leads.map((l) => (
                                        <li
                                            key={l.id}
                                            className="flex items-center justify-between gap-3 py-2.5 text-sm"
                                        >
                                            <span className="min-w-0">
                                                <span className="block font-semibold">
                                                    {l.name}
                                                </span>
                                                <span className="block truncate text-muted-foreground">
                                                    {[
                                                        l.city,
                                                        uitData(
                                                            l.data,
                                                            'instagram-naam',
                                                        ) &&
                                                            `Instagram ${handle(uitData(l.data, 'instagram-naam'))}`,
                                                        uitData(
                                                            l.data,
                                                            'tiktok-naam',
                                                        ) &&
                                                            `TikTok ${handle(uitData(l.data, 'tiktok-naam'))}`,
                                                    ]
                                                        .filter(Boolean)
                                                        .join(' · ')}
                                                </span>
                                            </span>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => overnemen(l)}
                                            >
                                                Overnemen
                                            </Button>
                                        </li>
                                    ))}
                                </ul>
                            </Paneel>
                        )}

                        {can.beheren && (
                            <Paneel
                                id="creator-toevoegen"
                                titel="Creator toevoegen"
                                sub="De creator krijgt een uitnodiging per e-mail om zelf een wachtwoord te kiezen en staat daarna direct op actief."
                            >
                                {gekozenLead && (
                                    <p className="mb-3 flex items-center justify-between gap-2 rounded-xl bg-violet/5 p-3 text-sm">
                                        <span>
                                            Overgenomen van de aanmelding van{' '}
                                            <strong>{gekozenLead.name}</strong>.
                                        </span>
                                        <button
                                            type="button"
                                            className="text-xs underline"
                                            onClick={() =>
                                                form.setData('lead_id', '')
                                            }
                                        >
                                            Loskoppelen
                                        </button>
                                    </p>
                                )}
                                <form
                                    onSubmit={opslaan}
                                    className="space-y-3"
                                    data-test="creator-formulier"
                                >
                                    {veld('name', 'Naam', { verplicht: true })}
                                    {veld('email', 'E-mail', {
                                        type: 'email',
                                        verplicht: true,
                                    })}
                                    <Veld
                                        label="Niveau"
                                        htmlFor="c-level"
                                        fout={form.errors.level}
                                    >
                                        <select
                                            id="c-level"
                                            value={form.data.level}
                                            onChange={(e) =>
                                                form.setData(
                                                    'level',
                                                    e.target.value,
                                                )
                                            }
                                            className={invoer}
                                            required
                                        >
                                            {levels.map((l) => (
                                                <option
                                                    key={l.value}
                                                    value={l.value}
                                                >
                                                    {l.name}
                                                </option>
                                            ))}
                                        </select>
                                    </Veld>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {veld('birthdate', 'Geboortedatum', {
                                            type: 'date',
                                            verplicht: true,
                                            hint: 'Minimaal 18 jaar.',
                                        })}
                                        {veld('city', 'Woonplaats')}
                                    </div>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        {veld('instagram', 'Instagram', {
                                            hint: 'Gebruikersnaam zonder @',
                                        })}
                                        {veld('tiktok', 'TikTok', {
                                            hint: 'Gebruikersnaam zonder @',
                                        })}
                                    </div>
                                    <Button
                                        type="submit"
                                        className="w-full bg-violet text-white hover:bg-violet/90"
                                        disabled={form.processing}
                                    >
                                        {form.processing
                                            ? 'Bezig...'
                                            : 'Creator toevoegen en uitnodigen'}
                                    </Button>
                                    {form.recentlySuccessful && (
                                        <p className="text-sm text-emerald-700">
                                            Creator toegevoegd.
                                        </p>
                                    )}
                                </form>
                            </Paneel>
                        )}
                    </div>
                </div>
            </Pagina>
        </>
    );
}

Creators.layout = {
    breadcrumbs: [{ title: 'Creators', href: team.creators.url() }],
};
