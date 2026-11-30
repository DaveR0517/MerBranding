<?php

use App\Models\Creator;
use App\Models\Signature;
use App\Models\SocialAccount;
use App\Models\User;
use App\Notifications\PlatformMelding;
use App\Services\Bewaking;
use App\Services\Kanalen\EigenKanalen;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;

/* t-sync (eigen kanalen 3 keer op rij niet bij te werken) en t-juridisch (raamovereenkomst te lang niet getekend). */
uses(RefreshDatabase::class);

beforeEach(function () {
    Notification::fake();
    $this->seed(DemoSeeder::class);
    $this->baas = User::factory()->create()->assignRole('Super Admin');
});

function syncSjablonen(User $u): array
{
    return Notification::sent($u, PlatformMelding::class)->map(fn ($n) => $n->template->key)->values()->all();
}

test('na 3 mislukte rondes op rij één t-sync; na een geslaagde ronde begint de telling opnieuw', function () {
    config(['services.instagram.client_id' => 'ig-app', 'services.instagram.client_secret' => 'ig-geheim']);
    $ig = SocialAccount::create([
        'owner_type' => SocialAccount::EIGEN, 'owner_id' => 0, 'platform' => 'instagram', 'status' => 'gekoppeld', 'handle' => '@mebranding',
        'external_id' => '1789', 'access_token' => 'IG-TOKEN', 'expires_at' => now()->addDays(55), 'token_expires_at' => now()->addDays(55),
        'scopes' => config('kanalen.scopes.instagram'),
    ]);
    Http::fake(['*' => Http::response(['error' => ['message' => 'Service temporarily unavailable', 'code' => 2]], 503)]);
    $k = app(EigenKanalen::class);

    $k->ververs($ig->fresh());
    $k->ververs($ig->fresh());
    expect(syncSjablonen($this->baas))->toBe([]);
    $k->ververs($ig->fresh());
    $k->ververs($ig->fresh());

    expect(syncSjablonen($this->baas))->toBe(['t-sync'])
        ->and($ig->fresh()->sync_fouten)->toBe(4)
        ->and($ig->fresh()->status)->toBe('gekoppeld');
    Notification::assertSentTo($this->baas, PlatformMelding::class, fn ($n) => $n->vars['platform'] === 'Instagram' && $n->vars['aantal'] === '1');
});

test('t-juridisch: pas na 14 dagen zonder handtekening, één keer per creator per versie, met het aantal', function () {
    config(['mebranding.framework_version' => '2.0']);
    $actief = Creator::where('status', 'actief')->with('user')->get();
    $getekend = $actief->first();
    Signature::create(['user_id' => $getekend->user_id, 'agreement' => 'raamovereenkomst', 'version' => '2.0', 'signed_name' => 'X', 'ip' => '127.0.0.1']);
    $b = app(Bewaking::class);

    expect($b->juridisch())->toBe(0);
    $this->travel(13)->days();
    expect($b->juridisch())->toBe(0);
    $this->travel(2)->days();
    expect($b->juridisch())->toBe($actief->count() - 1)
        ->and($b->juridisch())->toBe(0)
        ->and(syncSjablonen($this->baas))->toBe(['t-juridisch']);
    Notification::assertSentTo($this->baas, PlatformMelding::class, fn ($n) => $n->vars['aantal'] === (string) ($actief->count() - 1));
});
