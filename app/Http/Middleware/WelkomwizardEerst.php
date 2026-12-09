<?php

namespace App\Http\Middleware;

use App\Services\Welkomwizard;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Een creator zonder afgeronde welkom-wizard gaat eerst naar de wizard. Vrij: de wizard zelf, account, help en de filmgids
 * (uitloggen en de accountinstellingen liggen buiten de creatoromgeving). Alleen schermen (GET): opslaan blijft werken.
 */
class WelkomwizardEerst
{
    private const VRIJ = [
        'creator.welkom', 'creator.welkom.*', 'creator.profiel.account',
        'creator.communicatie.help', 'creator.communicatie.help.*', 'creator.communicatie.filmgids',
    ];

    public function __construct(private Welkomwizard $wizard) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (! $request->isMethod('GET') || $request->routeIs(...self::VRIJ)) {
            return $next($request);
        }
        $creator = $request->user()->creator;

        return $creator && ! $this->wizard->af($creator) ? to_route('creator.welkom') : $next($request);
    }
}
