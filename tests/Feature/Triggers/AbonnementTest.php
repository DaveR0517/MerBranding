<?php

use App\Models\ActivityLog;
use App\Models\Company;
use App\Models\Invoice;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\User;
use App\Notifications\PlatformMelding;
use App\Services\Geld;
use Carbon\CarbonImmutable;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;

/* Het team wijzigt of beëindigt een abonnement: o-abonnement, en t-opgezegd bij opzeggen of een goedkoper pakket. */
uses(RefreshDatabase::class);

beforeEach(function () {
    Notification::fake();
    $this->seed(DemoSeeder::class);
    $this->travelTo(CarbonImmutable::parse('2026-11-30 10:00'));
    $this->bloesem = Company::where('name', 'Lunchroom Bloesem')->first();
    $this->sanne = User::where('email', 'sanne@demo.mebranding.nl')->first();
    $this->eva = User::where('email', 'eva@demo.mebranding.nl')->first();
    $this->admin = User::factory()->create()->assignRole('Super Admin');
    $this->bloesem->subscriptions()->update(['starts_on' => '2026-01-01']);
    $this->url = 'http://app.mebranding.test/team/bedrijven/'.$this->bloesem->id.'/abonnement';
});

function aboSjablonen(User $u): array
{
    return Notification::sent($u, PlatformMelding::class)->map(fn ($n) => $n->template->key)->values()->all();
}

test('duurder pakket per 1 januari: oud stopt op 31 december, nieuw begint op 1 januari, alleen o-abonnement', function () {
    $huidig = $this->bloesem->subscriptions()->with('planVersion.plan')->first();
    $duurder = Plan::all()->first(fn ($p) => $p->currentVersion()->price_cents > $huidig->planVersion->price_cents);

    $this->actingAs($this->eva)->post($this->url, ['plan_id' => $duurder->id, 'per' => '2027-01'])->assertSessionHasNoErrors();

    expect($huidig->fresh()->cancels_on->toDateString())->toBe('2026-12-31')
        ->and($this->bloesem->subscriptions()->latest('starts_on')->first()->starts_on->toDateString())->toBe('2027-01-01')
        ->and(aboSjablonen($this->sanne))->toBe(['o-abonnement'])
        ->and(aboSjablonen($this->eva))->toBe(['o-abonnement'])
        ->and(aboSjablonen($this->admin))->toBe([])
        ->and(ActivityLog::where('event', 'abonnement_gewijzigd')->sole()->data['nieuw'])->toBe($duurder->name);
    Notification::assertSentTo($this->sanne, PlatformMelding::class, fn ($n) => $n->vars['oud'] === $huidig->planVersion->plan->name && $n->vars['nieuw'] === $duurder->name && str_contains($n->vars['datum'], '1 januari 2027'));

    // Per maand één factuur: december het oude pakket, januari het nieuwe.
    $geld = app(Geld::class);
    $geld->maandelijks(CarbonImmutable::parse('2026-12-01'));
    $geld->maandelijks(CarbonImmutable::parse('2027-01-01'));
    $facturen = Invoice::where('company_id', $this->bloesem->id)->orderBy('period_start')->get();
    expect($facturen->pluck('subtotal_cents')->all())->toBe([$huidig->planVersion->price_cents, $duurder->currentVersion()->price_cents]);
});

test('opzeggen: o-abonnement voor de eigenaren en t-opgezegd voor accountmanager en Super Admin', function () {
    $this->actingAs($this->eva)->post($this->url, ['plan_id' => null, 'per' => '2027-02'])->assertSessionHasNoErrors();

    expect(Subscription::where('company_id', $this->bloesem->id)->sole()->cancels_on->toDateString())->toBe('2027-01-31')
        ->and(aboSjablonen($this->sanne))->toBe(['o-abonnement'])
        ->and(aboSjablonen($this->eva))->toContain('t-opgezegd')
        ->and(aboSjablonen($this->admin))->toBe(['t-opgezegd']);
    Notification::assertSentTo($this->sanne, PlatformMelding::class, fn ($n) => $n->vars['nieuw'] === 'Opgezegd');
});

test('goedkoper pakket geeft t-opgezegd; zonder recht of met hetzelfde pakket kan het niet', function () {
    $huidig = $this->bloesem->subscriptions()->with('planVersion.plan')->first();
    $goedkoper = Plan::all()->first(fn ($p) => $p->currentVersion()->price_cents < $huidig->planVersion->price_cents)
        ?? tap(Plan::create(['name' => 'Mini']), fn ($p) => $p->versions()->create(['valid_from' => '2026-01-01', 'price_cents' => 100, 'points_per_month' => 1, 'is_proposal' => true]));

    $this->actingAs($this->sanne)->post($this->url, ['plan_id' => $goedkoper->id, 'per' => '2027-01'])->assertForbidden();
    $this->actingAs($this->eva)->post($this->url, ['plan_id' => $huidig->planVersion->plan_id, 'per' => '2027-01'])->assertSessionHasErrors('plan_id');

    $this->actingAs($this->eva)->post($this->url, ['plan_id' => $goedkoper->id, 'per' => '2027-01'])->assertSessionHasNoErrors();
    expect(aboSjablonen($this->admin))->toBe(['t-opgezegd']);
});

test('een ingeplande wijziging kan nog worden vervangen of met een eerdere opzegging vervallen; deze maand kan niet', function () {
    $huidig = $this->bloesem->subscriptions()->with('planVersion.plan')->first();
    [$a, $b] = Plan::all()->reject(fn ($p) => $p->id === $huidig->planVersion->plan_id)->values()->all();

    $this->actingAs($this->eva)->post($this->url, ['plan_id' => $a->id, 'per' => '2027-03'])->assertSessionHasNoErrors();
    $this->actingAs($this->eva)->post($this->url, ['plan_id' => $b->id, 'per' => '2027-03'])->assertSessionHasNoErrors();
    expect(Subscription::where('company_id', $this->bloesem->id)->where('status', 'actief')->whereDate('starts_on', '2027-03-01')->sole()->planVersion->plan_id)->toBe($b->id);

    $this->actingAs($this->eva)->post($this->url, ['plan_id' => null, 'per' => '2027-01'])->assertSessionHasNoErrors();
    $actief = Subscription::where('company_id', $this->bloesem->id)->where('status', 'actief')->get();
    expect($actief)->toHaveCount(1)->and($actief->first()->cancels_on->toDateString())->toBe('2026-12-31');

    $this->actingAs($this->eva)->post($this->url, ['plan_id' => $a->id, 'per' => '2026-11'])->assertSessionHasErrors('per');
});

test('de accountmanager krijgt o-abonnement met een link naar het teamportaal', function () {
    $huidig = $this->bloesem->subscriptions()->with('planVersion.plan')->first();
    $ander = Plan::all()->first(fn ($p) => $p->id !== $huidig->planVersion->plan_id);
    $this->actingAs($this->admin)->post($this->url, ['plan_id' => $ander->id, 'per' => '2027-01'])->assertSessionHasNoErrors();

    Notification::assertSentTo($this->eva, PlatformMelding::class, fn ($n) => $n->template->key === 'o-abonnement' && str_contains($n->url, '/team/bedrijven/'));
    Notification::assertSentTo($this->sanne, PlatformMelding::class, fn ($n) => $n->template->key === 'o-abonnement' && str_contains($n->url, '/ondernemer/abonnement'));
});
