<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * HSTS: de browser onthoudt een jaar lang dat mebranding.nl alleen via https mag.
 * Alleen in productie en alleen op https-verzoeken; over http negeert de browser de header toch.
 * Zonder includeSubDomains, zodat subdomeinen zonder certificaat (zoals een toekomstige demo) niet op slot gaan.
 */
class StrictTransportSecurity
{
    public const WAARDE = 'max-age=31536000';

    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        if ($request->isSecure() && app()->isProduction()) {
            $response->headers->set('Strict-Transport-Security', self::WAARDE);
        }

        return $response;
    }
}
