import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    BellRing,
    Camera,
    Check,
    Clapperboard,
    PartyPopper,
    Smartphone,
    Sprout,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Artikeltekst } from '@/components/communicatie/opmaak';
import { Kaart, Pagina } from '@/components/pagina';
import { cn } from '@/lib/utils';
import {
    kiesLater,
    opWebappWijziging,
    openWebappVenster,
    pushStand,
} from '@/lib/webapp';
import type { PushStand } from '@/lib/webapp';
import { overzicht, welkom as welkomPagina } from '@/routes/creator';
import { filmgids } from '@/routes/creator/communicatie';
import * as profielRoutes from '@/routes/creator/profiel';
import welkom from '@/routes/creator/welkom';
import {
    Fout,
    Uitkomst,
    groteKnop,
    rustigeKnop,
    veld,
} from './_onderdelen/opmaak';

type ProfielData = {
    photo: File | null;
    bio: string;
    city: string;
    niches: string[];
    instagram: string;
    tiktok: string;
    work_link: string;
};

type Stappen = Record<'welkom' | 'profiel' | 'ervaring' | 'afspraken', boolean>;

type Props = {
    /** Waar de creator verdergaat: de eerste open stap (0 tot 3), of 4 als de wizard af is. */
    step: number;
    steps: Stappen;
    name: string;
    level: string;
    reward: string;
    profile: {
        photo_url: string | null;
        bio: string | null;
        city: string | null;
        niches: string[];
        instagram: string | null;
        tiktok: string | null;
        work_link: string | null;
    };
    niche_options: string[];
    experience: string | null;
    experience_options: { value: string; name: string }[];
    /** Er staat een taak bij het team om een voorbeeld te sturen: alleen dan beloven we contact. */
    example_coming: boolean;
    film_guide: { title: string; html: string } | null;
    agreement: {
        version: string;
        signed_at: string | null;
        signed_name: string | null;
        text: string[];
    };
};

const LABELS = ['Welkom', 'Profiel', 'Ervaring', 'Afspraken'];
const SLEUTELS: (keyof Stappen)[] = [
    'welkom',
    'profiel',
    'ervaring',
    'afspraken',
];
const HULP_NODIG = ['nee', 'beetje'];
const ICOON: Record<string, [LucideIcon, string]> = {
    nee: [Sprout, 'Dit wordt mijn eerste keer'],
    beetje: [Smartphone, 'Voor vrienden of een eigen account'],
    ja: [Clapperboard, 'Ik heb al voor bedrijven gefilmd'],
};

const naarBoven = () => window.scrollTo({ top: 0, behavior: 'smooth' });

/**
 * Welkom-wizard voor nieuwe creators: welkom, profiel, ervaring, afspraken en meldingen, klaar.
 * Elke stap slaat direct op; terugkomen gaat verder bij de eerste open stap (App\Services\Welkomwizard).
 */
export default function Welkom(props: Props) {
    const [stap, setStap] = useState(props.step);
    const voornaam = props.name.split(' ')[0];
    const ga = (n: number) => {
        setStap(n);
        naarBoven();
    };
    // Start en Volgende bewaren de verste stap op de server.
    const verder = (n: number) =>
        router.post(
            welkom.stap.url(),
            { step: n },
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => ga(n),
            },
        );

    return (
        <>
            <Head title="Welkom" />
            <Pagina smal>
                {stap < 4 && <Voortgang stap={stap} steps={props.steps} />}
                {stap === 0 && (
                    <StapWelkom
                        voornaam={voornaam}
                        level={props.level}
                        reward={props.reward}
                        verder={() => verder(1)}
                    />
                )}
                {stap === 1 && (
                    <StapProfiel
                        {...props}
                        terug={() => ga(0)}
                        klaar={() => ga(2)}
                    />
                )}
                {stap === 2 && (
                    <StapErvaring
                        {...props}
                        terug={() => ga(1)}
                        verder={() => verder(3)}
                    />
                )}
                {stap === 3 && (
                    <StapAfspraken
                        agreement={props.agreement}
                        naam={props.name}
                        terug={() => ga(2)}
                        klaar={() => ga(4)}
                    />
                )}
                {stap === 4 && <Klaar voornaam={voornaam} />}
            </Pagina>
        </>
    );
}

function Voortgang({ stap, steps }: { stap: number; steps: Stappen }) {
    return (
        <div className="space-y-2">
            <div
                className="h-2 overflow-hidden rounded-full bg-muted"
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={4}
                aria-valuenow={stap}
                aria-label="Voortgang van de wizard"
            >
                <div
                    className="h-full rounded-full bg-brand-gradient transition-all"
                    style={{ width: `${(stap / 4) * 100}%` }}
                />
            </div>
            <ol className="grid grid-cols-4 gap-1 text-center text-xs font-semibold">
                {LABELS.map((l, i) => (
                    <li
                        key={l}
                        aria-current={i === stap ? 'step' : undefined}
                        className={cn(
                            'truncate',
                            i === stap
                                ? 'text-violet'
                                : steps[SLEUTELS[i]]
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-muted-foreground',
                        )}
                    >
                        {steps[SLEUTELS[i]] && i !== stap && (
                            <Check
                                className="mr-0.5 inline size-3"
                                aria-label="klaar:"
                            />
                        )}
                        {l}
                    </li>
                ))}
            </ol>
        </div>
    );
}

/** Onderbalk van een stap: Terug en de hoofdknop, met wat er nog nodig is als de knop nog niet kan. */
function Knoppen({
    terug,
    knop,
    nodig,
    bezig = false,
    onClick,
}: {
    terug?: () => void;
    knop: ReactNode;
    nodig?: string | null;
    bezig?: boolean;
    onClick?: () => void;
}) {
    return (
        <div className="space-y-2">
            {nodig && (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                    Nog nodig: {nodig}
                </p>
            )}
            <div className="flex gap-3">
                {terug && (
                    <button
                        type="button"
                        onClick={terug}
                        className={`${rustigeKnop} w-auto`}
                    >
                        Terug
                    </button>
                )}
                <button
                    type={onClick ? 'button' : 'submit'}
                    onClick={onClick}
                    disabled={Boolean(nodig) || bezig}
                    className={groteKnop}
                >
                    {knop}
                </button>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ 0 Welkom */

function StapWelkom({
    voornaam,
    level,
    reward,
    verder,
}: {
    voornaam: string;
    level: string;
    reward: string;
    verder: () => void;
}) {
    const punten: [string, string][] = [
        [
            'Wij nodigen je uit',
            'voor klussen bij zaken in jouw buurt. Jij zegt ja of nee.',
        ],
        [
            'Jij gaat langs en filmt',
            `een korte video in je eigen stijl. Bij ${level}: ${reward.toLowerCase()}.`,
        ],
        ['Wij kijken mee', 'en daarna zet je de video online.'],
    ];

    return (
        <>
            <Kaart nadruk className="space-y-2">
                <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    Goedgekeurd, niveau {level}
                </span>
                <h1 className="font-heading text-2xl font-extrabold md:text-3xl">
                    Welkom, {voornaam}
                </h1>
                <p className="text-white/85">
                    Fijn dat je erbij bent. In 3 minuten is je profiel klaar
                    voor je eerste klus.
                </p>
            </Kaart>
            <ol className="space-y-3">
                {punten.map(([kop, tekst], i) => (
                    <li key={kop} className="flex gap-3">
                        <span
                            className="grid size-8 shrink-0 place-items-center rounded-full bg-violet/10 text-sm font-bold text-violet"
                            aria-hidden
                        >
                            {i + 1}
                        </span>
                        <p className="text-sm">
                            <span className="font-semibold">{kop}</span> {tekst}
                        </p>
                    </li>
                ))}
            </ol>
            <Knoppen knop="Start, 3 minuten" onClick={verder} />
        </>
    );
}

/* ------------------------------------------------------------------ 1 Profiel */

function StapProfiel({
    name,
    profile,
    niche_options,
    terug,
    klaar,
}: Props & { terug: () => void; klaar: () => void }) {
    const form = useForm<ProfielData>({
        photo: null,
        bio: profile.bio ?? '',
        city: profile.city ?? '',
        niches: profile.niches,
        instagram: profile.instagram ?? '',
        tiktok: profile.tiktok ?? '',
        work_link: profile.work_link ?? '',
    });
    const d = form.data;
    const ontbreekt =
        !d.city.trim() ||
        d.niches.length === 0 ||
        (!d.instagram.trim() && !d.tiktok.trim()) ||
        !d.work_link.trim();
    const aanmeldvelden = [
        'city',
        'niches',
        'instagram',
        'tiktok',
        'work_link',
    ];
    const [wijzigen, setWijzigen] = useState(ontbreekt);
    const open =
        wijzigen || aanmeldvelden.some((k) => k in form.errors) || ontbreekt;
    const [voorbeeld, setVoorbeeld] = useState(profile.photo_url);
    const nodig = !voorbeeld
        ? 'kies een foto van jezelf.'
        : !d.bio.trim()
          ? 'schrijf een korte bio.'
          : ontbreekt
            ? 'vul de gegevens uit je aanmelding aan.'
            : null;

    const wisselNiche = (n: string) =>
        form.setData(
            'niches',
            d.niches.includes(n)
                ? d.niches.filter((x) => x !== n)
                : [...d.niches, n],
        );

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                form.post(welkom.profiel.url(), {
                    forceFormData: true,
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: klaar,
                });
            }}
            className="space-y-5"
            data-test="wizard-profiel"
        >
            <div className="space-y-1">
                <h1 className="font-heading text-2xl font-extrabold">
                    Jouw profiel
                </h1>
                <p className="text-sm text-muted-foreground">
                    Nog twee dingen. De rest weten we al uit je aanmelding.
                </p>
            </div>

            <div className="flex items-center gap-4">
                {voorbeeld ? (
                    <img
                        src={voorbeeld}
                        alt={`Profielfoto van ${name}`}
                        className="size-20 shrink-0 rounded-full object-cover"
                    />
                ) : (
                    <span
                        className="grid size-20 shrink-0 place-items-center rounded-full bg-brand-gradient font-heading text-2xl font-extrabold text-white"
                        aria-hidden
                    >
                        {name[0]}
                    </span>
                )}
                <div className="space-y-1">
                    <label className={`${rustigeKnop} w-auto cursor-pointer`}>
                        <Camera className="size-5" aria-hidden />
                        {voorbeeld
                            ? 'Andere foto kiezen'
                            : 'Profielfoto kiezen'}
                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="sr-only"
                            onChange={(e) => {
                                const bestand = e.target.files?.[0] ?? null;
                                form.setData('photo', bestand);
                                if (bestand) {
                                    setVoorbeeld(URL.createObjectURL(bestand));
                                }
                            }}
                        />
                    </label>
                    <p className="text-xs text-muted-foreground">
                        Een duidelijke foto van jezelf.
                    </p>
                </div>
            </div>
            <Fout tekst={form.errors.photo} />

            <div>
                <label
                    htmlFor="bio"
                    className="mb-1 block text-sm font-semibold"
                >
                    Over jou
                </label>
                <textarea
                    id="bio"
                    rows={3}
                    maxLength={160}
                    value={d.bio}
                    onChange={(e) => form.setData('bio', e.target.value)}
                    className={veld}
                    placeholder="Bijvoorbeeld: foodie uit Franeker, ik film het liefst lunchplekken en nieuwe winkels."
                />
                <p className="mt-1 text-right text-xs text-muted-foreground">
                    {d.bio.length} van 160
                </p>
                <Fout tekst={form.errors.bio} />
            </div>

            <Kaart className="space-y-3 bg-muted/40">
                <div className="flex items-center justify-between gap-2">
                    <h2 className="font-heading text-base font-bold">
                        Uit je aanmelding
                    </h2>
                    {!ontbreekt && (
                        <button
                            type="button"
                            onClick={() => setWijzigen(!open)}
                            aria-expanded={open}
                            className="rounded-full border-2 border-border bg-card px-3 py-1 text-sm font-semibold hover:border-violet"
                        >
                            {open ? 'Klaar' : 'Wijzigen'}
                        </button>
                    )}
                </div>
                {open ? (
                    <AanmeldVelden
                        form={form}
                        niches={niche_options}
                        wisselNiche={wisselNiche}
                    />
                ) : (
                    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1.5 text-sm">
                        <dt className="text-muted-foreground">Woonplaats</dt>
                        <dd className="font-semibold">{d.city}</dd>
                        <dt className="text-muted-foreground">Filmt graag</dt>
                        <dd className="font-semibold">{d.niches.join(', ')}</dd>
                        <dt className="text-muted-foreground">Instagram</dt>
                        <dd className="font-semibold">
                            {d.instagram ? `@${d.instagram}` : 'niet opgegeven'}
                        </dd>
                        <dt className="text-muted-foreground">TikTok</dt>
                        <dd className="font-semibold">
                            {d.tiktok ? `@${d.tiktok}` : 'niet opgegeven'}
                        </dd>
                        <dt className="text-muted-foreground">Je werk</dt>
                        <dd className="font-semibold break-all">
                            {d.work_link.replace(/^https?:\/\//, '')}
                        </dd>
                    </dl>
                )}
            </Kaart>

            <Knoppen
                terug={terug}
                knop="Volgende"
                nodig={nodig}
                bezig={form.processing}
            />
        </form>
    );
}

function AanmeldVelden({
    form,
    niches,
    wisselNiche,
}: {
    form: ReturnType<typeof useForm<ProfielData>>;
    niches: string[];
    wisselNiche: (n: string) => void;
}) {
    return (
        <div className="space-y-4">
            <div>
                <label
                    htmlFor="city"
                    className="mb-1 block text-sm font-semibold"
                >
                    Woonplaats
                </label>
                <input
                    id="city"
                    autoComplete="address-level2"
                    value={form.data.city}
                    onChange={(e) => form.setData('city', e.target.value)}
                    className={veld}
                />
                <Fout tekst={form.errors.city} />
            </div>
            <fieldset>
                <legend className="mb-2 text-sm font-semibold">
                    Wat film je graag?
                </legend>
                <div className="flex flex-wrap gap-2">
                    {niches.map((n) => (
                        <label
                            key={n}
                            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-border bg-card px-3 text-sm font-semibold has-[:checked]:border-violet has-[:checked]:bg-violet/10 has-[:checked]:text-violet"
                        >
                            <input
                                type="checkbox"
                                checked={form.data.niches.includes(n)}
                                onChange={() => wisselNiche(n)}
                                className="size-4 accent-violet"
                            />
                            {n}
                        </label>
                    ))}
                </div>
                <Fout tekst={form.errors.niches} />
            </fieldset>
            {(['instagram', 'tiktok'] as const).map((k) => (
                <div key={k}>
                    <label
                        htmlFor={k}
                        className="mb-1 block text-sm font-semibold"
                    >
                        {k === 'instagram' ? 'Instagram' : 'TikTok'}
                    </label>
                    <div className="flex items-center gap-1">
                        <span
                            className="text-lg text-muted-foreground"
                            aria-hidden
                        >
                            @
                        </span>
                        <input
                            id={k}
                            autoCapitalize="none"
                            autoCorrect="off"
                            placeholder={k === 'tiktok' ? 'optioneel' : ''}
                            value={form.data[k]}
                            onChange={(e) =>
                                form.setData(
                                    k,
                                    e.target.value.replace(/^@/, ''),
                                )
                            }
                            className={veld}
                        />
                    </div>
                    <Fout tekst={form.errors[k]} />
                </div>
            ))}
            <div>
                <label
                    htmlFor="work_link"
                    className="mb-1 block text-sm font-semibold"
                >
                    Link naar je werk
                </label>
                <input
                    id="work_link"
                    inputMode="url"
                    autoCapitalize="none"
                    value={form.data.work_link}
                    onChange={(e) => form.setData('work_link', e.target.value)}
                    className={veld}
                    placeholder="https://www.instagram.com/reel/..."
                />
                <Fout tekst={form.errors.work_link} />
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ 2 Ervaring */

function StapErvaring({
    experience,
    experience_options,
    example_coming,
    film_guide,
    terug,
    verder,
}: Props & { terug: () => void; verder: () => void }) {
    const [keuze, setKeuze] = useState(experience);
    const [fout, setFout] = useState<string | null>(null);
    const kies = (k: string) => {
        setKeuze(k);
        router.post(
            welkom.ervaring.url(),
            { experience: k },
            {
                preserveScroll: true,
                preserveState: true,
                onError: (e) => setFout(e.experience ?? 'Opslaan lukte niet.'),
                onSuccess: () => setFout(null),
            },
        );
    };

    return (
        <>
            <div className="space-y-1">
                <h1 className="font-heading text-2xl font-extrabold">
                    Heb je al eens gefilmd voor een bedrijf?
                </h1>
                <p className="text-sm text-muted-foreground">
                    Er is geen fout antwoord. We helpen je op weg.
                </p>
            </div>
            <div
                className="grid gap-2"
                role="group"
                aria-label="Ervaring met filmen"
            >
                {experience_options.map((o) => {
                    const [Icoon, sub] = ICOON[o.value] ?? [Clapperboard, ''];

                    return (
                        <button
                            key={o.value}
                            type="button"
                            aria-pressed={keuze === o.value}
                            onClick={() => kies(o.value)}
                            className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-border bg-card px-4 py-3 text-left transition hover:border-violet aria-pressed:border-violet aria-pressed:bg-violet/5"
                        >
                            <Icoon
                                className="size-6 shrink-0 text-violet"
                                aria-hidden
                            />
                            <span>
                                <span className="block font-semibold">
                                    {o.name}
                                </span>
                                <span className="block text-sm text-muted-foreground">
                                    {sub}
                                </span>
                            </span>
                        </button>
                    );
                })}
            </div>
            <Fout tekst={fout} />

            {keuze && HULP_NODIG.includes(keuze) && (
                <Kaart className="space-y-3" id="filmgids">
                    {film_guide ? (
                        <>
                            <h2 className="font-heading text-lg font-bold">
                                {film_guide.title}
                            </h2>
                            <Artikeltekst html={film_guide.html} />
                        </>
                    ) : (
                        <Link
                            href={filmgids.url()}
                            className="font-semibold text-violet underline"
                        >
                            Lees de filmgids
                        </Link>
                    )}
                    {example_coming && (
                        <Uitkomst goed>
                            Eline neemt binnen twee werkdagen contact met je op
                            met een voorbeeld.
                        </Uitkomst>
                    )}
                </Kaart>
            )}
            {keuze === 'ja' && (
                <Uitkomst goed>
                    Mooi. De filmgids staat altijd in het menu, voor als je wilt
                    zien wat wij belangrijk vinden.
                </Uitkomst>
            )}

            <Knoppen
                terug={terug}
                knop="Volgende"
                nodig={keuze ? null : 'kies een antwoord.'}
                onClick={verder}
            />
        </>
    );
}

/* ------------------------------------------------------------------ 3 Afspraken en meldingen */

/** Stand van de pushmeldingen op dit apparaat; volgt de webapp-pop-up als die iets verandert. */
function useMeldingen(): PushStand | null {
    const [stand, setStand] = useState<PushStand | null>(null);
    useEffect(() => {
        const ververs = () => void pushStand().then(setStand);
        ververs();

        return opWebappWijziging(ververs);
    }, []);

    return stand;
}

function StapAfspraken({
    agreement,
    naam,
    terug,
    klaar,
}: {
    agreement: Props['agreement'];
    naam: string;
    terug: () => void;
    klaar: () => void;
}) {
    const form = useForm({ signed_name: '', akkoord: false });
    const meldingen = useMeldingen();
    const { errors } = usePage().props as unknown as {
        errors: Record<string, string>;
    };
    const getekend = Boolean(agreement.signed_at);
    const afronden = () =>
        router.post(
            welkom.afronden.url(),
            {},
            {
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => {
                    // De vraag om meldingen kwam al in deze stap: de pop-up komt daarna niet nog eens vanzelf.
                    if (meldingen !== 'aan') {
                        kiesLater();
                    }
                    klaar();
                },
            },
        );
    const nodig =
        getekend ||
        (form.data.signed_name.trim().length >= 3 && form.data.akkoord)
            ? null
            : 'teken met je naam en vink het akkoord aan.';

    return (
        <form
            onSubmit={(e) => {
                e.preventDefault();
                if (getekend) {
                    afronden();

                    return;
                }
                // De bestaande tekenroute van de raamovereenkomst, daarna afronden.
                form.post(profielRoutes.tekenen.url(), {
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: afronden,
                });
            }}
            className="space-y-5"
            data-test="wizard-afspraken"
        >
            <div className="space-y-1">
                <h1 className="font-heading text-2xl font-extrabold">
                    Afspraken en meldingen
                </h1>
                <p className="text-sm text-muted-foreground">
                    Laatste stap. Daarna kunnen we je uitnodigen.
                </p>
            </div>

            <section className="space-y-3" aria-labelledby="raam-kop">
                <h2 id="raam-kop" className="text-sm font-semibold">
                    Raamovereenkomst, versie {agreement.version}
                </h2>
                <div
                    className="max-h-56 space-y-2 overflow-y-auto rounded-xl bg-muted p-3 text-sm leading-relaxed"
                    tabIndex={0}
                    aria-label="Tekst van de raamovereenkomst"
                >
                    {agreement.text.map((alinea, i) => (
                        <p key={i}>{alinea}</p>
                    ))}
                </div>
                {getekend ? (
                    <Uitkomst goed>
                        Getekend door {agreement.signed_name} op{' '}
                        {new Date(agreement.signed_at!).toLocaleDateString(
                            'nl-NL',
                            { day: 'numeric', month: 'long', year: 'numeric' },
                        )}
                        .
                    </Uitkomst>
                ) : (
                    <>
                        <div>
                            <label
                                htmlFor="signed_name"
                                className="mb-1 block text-sm font-semibold"
                            >
                                Teken met je volledige naam
                            </label>
                            <input
                                id="signed_name"
                                autoComplete="name"
                                placeholder={naam}
                                value={form.data.signed_name}
                                onChange={(e) =>
                                    form.setData('signed_name', e.target.value)
                                }
                                className={`${veld} font-heading text-lg italic`}
                                aria-invalid={!!form.errors.signed_name}
                            />
                            <p className="mt-1 text-xs text-muted-foreground">
                                Typen is tekenen. We bewaren je naam, het
                                tijdstip en de versie.
                            </p>
                        </div>
                        <Fout tekst={form.errors.signed_name} />
                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border-2 border-border p-3 has-[:checked]:border-violet has-[:checked]:bg-violet/5">
                            <input
                                type="checkbox"
                                checked={form.data.akkoord}
                                onChange={(e) =>
                                    form.setData('akkoord', e.target.checked)
                                }
                                className="mt-0.5 size-5 shrink-0 accent-violet"
                            />
                            <span className="text-sm">
                                Ik heb de raamovereenkomst gelezen en ga
                                akkoord.
                            </span>
                        </label>
                        <Fout tekst={form.errors.akkoord} />
                    </>
                )}
            </section>

            <Kaart className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <BellRing className="size-6 shrink-0 text-violet" aria-hidden />
                <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                        Meldingen bij een nieuwe klus
                    </p>
                    <p className="text-sm text-muted-foreground">
                        Een klus bij jou in de buurt zie je zo als eerste.
                        Liever geen meldingen? Dan krijg je een mail.
                    </p>
                </div>
                {meldingen === 'aan' ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                        <Check className="size-4" aria-hidden />
                        Meldingen staan aan
                    </span>
                ) : (
                    <button
                        type="button"
                        onClick={openWebappVenster}
                        className={`${rustigeKnop} sm:w-auto`}
                    >
                        App installeren en meldingen aanzetten
                    </button>
                )}
            </Kaart>

            <Fout tekst={errors.wizard} />
            <Knoppen
                terug={terug}
                knop="Afronden"
                nodig={nodig}
                bezig={form.processing}
            />
        </form>
    );
}

/* ------------------------------------------------------------------ Klaar */

function Klaar({ voornaam }: { voornaam: string }) {
    const meldingen = useMeldingen();

    return (
        <>
            <div className="space-y-3 text-center">
                <span
                    className="mx-auto grid size-16 place-items-center rounded-2xl bg-brand-gradient text-white"
                    aria-hidden
                >
                    <PartyPopper className="size-8" />
                </span>
                <h1 className="font-heading text-2xl font-extrabold">
                    Je profiel is klaar
                </h1>
                <p className="text-muted-foreground">
                    Goed gedaan, {voornaam}. Je staat nu in de lijst voor
                    klussen in jouw buurt.
                </p>
            </div>
            <Kaart className="space-y-1">
                <h2 className="font-semibold">Wat nu?</h2>
                <p className="text-sm">
                    Zodra er een klus bij jou past, krijg je een{' '}
                    {meldingen === 'aan' ? 'pushmelding' : 'mail'}. Je leest de
                    briefing, zegt ja of nee en kiest een moment voor het
                    bezoek.
                </p>
            </Kaart>
            <Kaart className="space-y-1">
                <h2 className="font-semibold">Alvast oefenen?</h2>
                <p className="text-sm">
                    De{' '}
                    <Link
                        href={filmgids.url()}
                        className="font-semibold text-violet underline"
                    >
                        filmgids
                    </Link>{' '}
                    staat in het menu onder Hulp.
                </p>
            </Kaart>
            <Link href={overzicht.url()} className={groteKnop}>
                Naar mijn klussen
            </Link>
        </>
    );
}

Welkom.layout = {
    breadcrumbs: [{ title: 'Welkom', href: welkomPagina.url() }],
};
