<?php

namespace App\Http\Controllers\Creator;

use App\Http\Controllers\Controller;
use App\Http\Presenters\CommunicatiePresenter;
use App\Models\Creator;
use App\Models\CreatorProfiel;
use App\Models\HelpArtikel;
use App\Services\Welkomwizard;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Welkom-wizard voor nieuwe creators (App\Services\Welkomwizard): elke stap slaat direct op, terugkomen gaat verder
 * bij de eerste open stap. De raamovereenkomst tekent via de bestaande route creator.profiel.tekenen.
 */
class WelkomController extends Controller
{
    public function __construct(private Welkomwizard $wizard) {}

    public function toon(Request $request): Response
    {
        $creator = $this->creator($request);
        $profiel = CreatorProfiel::van($creator);
        $handtekening = CreatorProfiel::raamGetekend($request->user());
        $filmgids = HelpArtikel::firstWhere('slug', Welkomwizard::FILMGIDS);

        return Inertia::render('creator/welkom', [
            'step' => $this->wizard->eersteOpen($creator),
            'steps' => $this->wizard->stand($creator),
            'name' => $request->user()->name,
            'level' => $creator->levelName(),
            'reward' => $creator->beloning(),
            'profile' => [
                'photo_url' => $profiel->fotoUrl(),
                'bio' => $profiel->bio,
                'city' => $creator->city,
                'niches' => $creator->niches ?? [],
                'instagram' => $creator->instagram ? ltrim($creator->instagram, '@') : null,
                'tiktok' => $creator->tiktok ? ltrim($creator->tiktok, '@') : null,
                'work_link' => $profiel->portfolio_links[0] ?? null,
            ],
            'niche_options' => array_values(CreatorProfiel::NICHES),
            'experience' => $profiel->ervaring,
            'experience_options' => collect(Welkomwizard::ERVARING)->map(fn ($n, $k) => ['value' => $k, 'name' => $n])->values(),
            'example_coming' => $this->wizard->voorbeeldOnderweg($creator),
            'film_guide' => $filmgids ? CommunicatiePresenter::artikel($filmgids) : null,
            'agreement' => [
                'version' => CreatorProfiel::raamVersie(),
                'signed_at' => $handtekening?->created_at?->toIso8601String(),
                'signed_name' => $handtekening?->signed_name,
                'text' => CreatorProfiel::raamTekst(),
            ],
        ]);
    }

    /** Start of Volgende: de verste stap bewaren. */
    public function stap(Request $request): RedirectResponse
    {
        $data = $request->validate(['step' => ['required', 'integer', 'min:0', 'max:'.(Welkomwizard::KLAAR - 1)]]);
        $this->wizard->naarStap($this->creator($request), $data['step']);

        return back();
    }

    /** Stap 1: foto en bio, plus de gegevens uit de aanmelding als de creator die wijzigde. */
    public function profiel(Request $request): RedirectResponse
    {
        $creator = $this->creator($request);
        $profiel = CreatorProfiel::van($creator);
        $request->merge(['work_link' => CreatorProfiel::link($request->input('work_link'))]);
        $handle = ['nullable', 'string', 'max:60', 'regex:/^@?[A-Za-z0-9._]+$/'];
        $data = $request->validate([
            'photo' => [$profiel->photo_path ? 'nullable' : 'required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
            'bio' => ['required', 'string', 'max:160'],
            'city' => ['required', 'string', 'max:120'],
            'niches' => ['required', 'array', 'min:1', 'max:7'],
            'niches.*' => [Rule::in(array_values(CreatorProfiel::NICHES))],
            'instagram' => [...$handle, 'required_without:tiktok'],
            'tiktok' => $handle,
            'work_link' => ['required', 'url:https,http', 'max:255'],
        ], [
            'photo.required' => 'Kies een foto van jezelf.', 'photo.image' => 'Kies een foto (jpg, png of webp).', 'photo.max' => 'De foto mag maximaal 5 MB zijn.',
            'bio.required' => 'Schrijf een korte bio.', 'bio.max' => 'Je bio mag maximaal 160 tekens zijn.',
            'city.required' => 'Vul je woonplaats in.', 'niches.required' => 'Kies wat je graag filmt.',
            'instagram.required_without' => 'Vul je Instagram of TikTok in.',
            'instagram.regex' => 'Alleen je gebruikersnaam, zonder link.', 'tiktok.regex' => 'Alleen je gebruikersnaam, zonder link.',
            'work_link.required' => 'Vul een link naar je werk in.', 'work_link.url' => 'Vul een volledige link in, bijvoorbeeld naar een video.',
        ]);

        if ($request->hasFile('photo')) {
            $profiel->vervangFoto($request->file('photo'));
        }
        $overig = array_slice($profiel->portfolio_links ?? [], 1);
        $profiel->fill([
            'bio' => $data['bio'],
            'portfolio_links' => array_values(array_unique([$data['work_link'], ...$overig])),
        ])->save();
        $creator->update([
            'city' => $data['city'], 'niches' => array_values($data['niches']),
            'instagram' => CreatorProfiel::handle($data['instagram'] ?? null), 'tiktok' => CreatorProfiel::handle($data['tiktok'] ?? null),
        ]);
        $this->wizard->naarStap($creator->setRelation('profiel', $profiel), 2);

        return back();
    }

    /** Stap 2: heb je al eens gefilmd voor een bedrijf? */
    public function ervaring(Request $request): RedirectResponse
    {
        $data = $request->validate(['experience' => ['required', Rule::in(array_keys(Welkomwizard::ERVARING))]], ['experience.required' => 'Kies een antwoord.']);
        $this->wizard->ervaring($this->creator($request), $data['experience']);

        return back();
    }

    /** Stap 3 afronden, na het tekenen. Ontbreekt er nog iets, dan zegt de wizard wat. */
    public function afronden(Request $request): RedirectResponse
    {
        $creator = $this->creator($request);
        if (! $this->wizard->rondAf($creator)) {
            $open = array_map(fn ($s) => Welkomwizard::STAPPEN[$s], $this->wizard->openStappen($creator));

            return back()->withErrors(['wizard' => 'Nog niet klaar: '.implode(', ', $open).'.']);
        }

        return back();
    }

    private function creator(Request $request): Creator
    {
        return $request->user()->creator()->firstOrFail();
    }
}
