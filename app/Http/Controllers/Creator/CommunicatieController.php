<?php

namespace App\Http\Controllers\Creator;

use App\Http\Controllers\Communicatie\CommunicatieBasis;
use App\Http\Presenters\CommunicatiePresenter;
use App\Models\Collaboration;
use App\Models\HelpArtikel;
use App\Models\User;
use App\Services\Welkomwizard;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

/** Berichten, help, support en vriend uitnodigen voor de creator. Alleen klussen waaraan de creator gekoppeld is. */
class CommunicatieController extends CommunicatieBasis
{
    /** De filmgids als eigen menupunt: hetzelfde help-artikel dat de welkom-wizard toont. */
    public function filmgids(): Response|RedirectResponse
    {
        $artikel = HelpArtikel::voor('creator')->where('slug', Welkomwizard::FILMGIDS)->first();

        // Nog niet geladen (HelpSeeder draait bij elke deploy): dan het helpcentrum.
        return $artikel
            ? Inertia::render('creator/communicatie/filmgids', ['article' => CommunicatiePresenter::artikel($artikel)])
            : to_route('creator.communicatie.help');
    }

    protected function omgeving(): string
    {
        return 'creator';
    }

    protected function samenwerkingen(User $user): Builder
    {
        return Collaboration::query()->where('creator_id', $user->creator?->id ?? 0);
    }

    protected function samenwerkingUrl(Collaboration $c): string
    {
        return route('creator.klus', $c);
    }
}
