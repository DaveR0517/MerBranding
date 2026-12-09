import { Head, Link } from '@inertiajs/react';
import { Artikeltekst } from '@/components/communicatie/opmaak';
import type { Artikel } from '@/components/communicatie/types';
import { Kaart, Pagina, PaginaKop } from '@/components/pagina';
import communicatie from '@/routes/creator/communicatie';

/** De filmgids als menupunt: hetzelfde help-artikel dat de welkom-wizard toont (slug filmgids). */
export default function Filmgids({ article }: { article: Artikel }) {
    return (
        <>
            <Head title="Filmgids" />
            <Pagina smal>
                <PaginaKop
                    titel={article.title}
                    omschrijving="Wat wij belangrijk vinden in een video, in 3 minuten."
                />
                <Kaart>
                    <Artikeltekst html={article.html} />
                </Kaart>
                <p className="text-sm text-muted-foreground">
                    Meer vragen?{' '}
                    <Link
                        href={communicatie.help.url()}
                        className="font-semibold text-violet underline"
                    >
                        Naar het helpcentrum
                    </Link>
                </p>
            </Pagina>
        </>
    );
}

Filmgids.layout = {
    breadcrumbs: [{ title: 'Filmgids', href: communicatie.filmgids.url() }],
};
