<?php

use App\Models\ActivityLog;
use App\Models\Collaboration;
use App\Models\Company;
use App\Models\Creator;
use App\Models\User;
use App\Notifications\PlatformMelding;
use App\Services\Samenwerking;
use Carbon\CarbonImmutable;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

/* Bezoek verzetten (status 4): o-, c- en t-bezoek-gewijzigd, steeds naar de andere partijen. */
uses(RefreshDatabase::class);

const TRIG_APP = 'http://app.mebranding.test';

beforeEach(function () {
    Notification::fake();
    $this->seed(DemoSeeder::class);
    $this->travelTo(CarbonImmutable::parse('next monday 09:00'));
    $this->dienst = app(Samenwerking::class);
    $this->bloesem = Company::where('name', 'Lunchroom Bloesem')->first();
    $this->sanne = User::where('email', 'sanne@demo.mebranding.nl')->first();
    $this->eva = User::where('email', 'eva@demo.mebranding.nl')->first();
    $this->marit = Creator::whereHas('user', fn ($q) => $q->where('email', 'marit@demo.mebranding.nl'))->first();

    $c = $this->dienst->aanvragen($this->bloesem, $this->sanne, [
        'location_id' => $this->bloesem->locations()->first()->id, 'title' => 'Lunch', 'briefing' => 'X', 'creator_level' => 'bronze',
    ]);
    $this->dienst->uitnodigen($c, $this->marit, $this->eva);
    $this->dienst->accepteren($c->fresh()->invitations()->first(), $this->marit->user, 'Marit', '127.0.0.1');
    $this->dienst->tijdvakKiezen($c->fresh(), $this->marit->user, CarbonImmutable::parse('tuesday 12:00'));
    $this->c = $c->fresh();
    Notification::fake();
});

function verzetGestuurd(string $key): array
{
    $aan = [];
    foreach (User::all() as $u) {
        foreach (Notification::sent($u, PlatformMelding::class) as $n) {
            if ($n->template->key === $key) {
                $aan[] = $u->email;
            }
        }
    }

    return $aan;
}

test('creator verzet: zaak en accountmanager krijgen bericht, de creator zelf niet, en de herinneringen gaan opnieuw', function () {
    $this->c->forceFill(['herinneringen' => ['bezoek-morgen' => now()->toIso8601String(), 'reageer-1' => now()->toIso8601String()]])->save();

    $this->actingAs($this->marit->user)
        ->post(TRIG_APP."/creator/klussen/{$this->c->id}/verzetten", ['moment' => CarbonImmutable::parse('wednesday 14:30')->format('Y-m-d\TH:i')])
        ->assertSessionHasNoErrors();

    $c = $this->c->fresh();
    expect($c->visit_at->format('l H:i'))->toBe('Wednesday 14:30')
        ->and(array_keys($c->herinneringen))->toBe(['reageer-1'])
        ->and(verzetGestuurd('o-bezoek-gewijzigd'))->toContain('sanne@demo.mebranding.nl')
        ->and(verzetGestuurd('t-bezoek-gewijzigd'))->toBe(['eva@demo.mebranding.nl'])
        ->and(verzetGestuurd('c-bezoek-gewijzigd'))->toBe([])
        ->and(ActivityLog::where('event', 'bezoek_verzet')->sole()->data['door'])->toBe('creator');

    Notification::assertSentTo($this->eva, PlatformMelding::class, function ($n) {
        return $n->template->key === 't-bezoek-gewijzigd' && $n->vars['wie'] === 'Marit Postma' && str_contains($n->vars['datum'], 'woensdag');
    });
});

test('ondernemer verzet binnen de bezoektijden: creator en accountmanager krijgen bericht', function () {
    $this->actingAs($this->sanne)
        ->post(TRIG_APP."/ondernemer/samenwerkingen/{$this->c->id}/verzetten", ['moment' => CarbonImmutable::parse('thursday 10:00')->format('Y-m-d\TH:i')])
        ->assertSessionHasNoErrors();

    expect(verzetGestuurd('c-bezoek-gewijzigd'))->toBe(['marit@demo.mebranding.nl'])
        ->and(verzetGestuurd('t-bezoek-gewijzigd'))->toBe(['eva@demo.mebranding.nl'])
        ->and(verzetGestuurd('o-bezoek-gewijzigd'))->toBe([]);
    Notification::assertSentTo($this->eva, PlatformMelding::class, fn ($n) => $n->template->key === 't-bezoek-gewijzigd' && $n->vars['wie'] === 'de vestiging');
});

test('team verzet met reden, ook buiten de bezoektijden: creator en zaak krijgen bericht, geen teamsignaal', function () {
    $planner = User::factory()->create()->assignRole('Planning');
    $this->actingAs($planner)
        ->post(TRIG_APP."/team/samenwerkingen/{$this->c->id}/verzetten", ['moment' => CarbonImmutable::parse('thursday 18:00')->format('Y-m-d\TH:i'), 'reason' => 'Op verzoek van de zaak'])
        ->assertSessionHasNoErrors();

    expect(verzetGestuurd('c-bezoek-gewijzigd'))->toBe(['marit@demo.mebranding.nl'])
        ->and(verzetGestuurd('o-bezoek-gewijzigd'))->toContain('sanne@demo.mebranding.nl')
        ->and(verzetGestuurd('t-bezoek-gewijzigd'))->toBe([]);

    $this->actingAs($this->eva)->post(TRIG_APP."/team/samenwerkingen/{$this->c->id}/verzetten", ['moment' => CarbonImmutable::parse('friday 12:00'), 'reason' => 'x'])->assertForbidden();
    $this->actingAs($planner)->post(TRIG_APP."/team/samenwerkingen/{$this->c->id}/verzetten", ['moment' => CarbonImmutable::parse('friday 12:00')->format('Y-m-d\TH:i')])
        ->assertSessionHasErrors('reason');
});

test('buiten de bezoektijden, in het verleden of in een andere status kan niet; een andere creator mag niet', function () {
    expect(fn () => $this->dienst->bezoekVerzetten($this->c, $this->marit->user, CarbonImmutable::parse('wednesday 19:00'), 'creator'))->toThrow(ValidationException::class)
        ->and(fn () => $this->dienst->bezoekVerzetten($this->c, $this->sanne, CarbonImmutable::parse('last monday 12:00'), 'ondernemer'))->toThrow(ValidationException::class);

    $ander = Creator::whereHas('user', fn ($q) => $q->where('email', 'sophie@demo.mebranding.nl'))->first();
    $this->actingAs($ander->user)->post(TRIG_APP."/creator/klussen/{$this->c->id}/verzetten", ['moment' => CarbonImmutable::parse('wednesday 12:00')->format('Y-m-d\TH:i')])->assertForbidden();

    Notification::assertNothingSent();
    expect(Collaboration::find($this->c->id)->visit_at->format('l H:i'))->toBe('Tuesday 12:00');
});
