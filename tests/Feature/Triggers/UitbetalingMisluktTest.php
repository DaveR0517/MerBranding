<?php

use App\Models\ActivityLog;
use App\Models\Collaboration;
use App\Models\Company;
use App\Models\Creator;
use App\Models\Payout;
use App\Models\Status;
use App\Models\User;
use App\Notifications\PlatformMelding;
use App\Services\Geld;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;

/* c-uitbetaling-mislukt: de bank meldt een uitbetaling terug; de vergoeding gaat mee in de volgende betaalrun. */
uses(RefreshDatabase::class);

beforeEach(function () {
    Notification::fake();
    $this->seed(DemoSeeder::class);
    $this->sophie = Creator::whereHas('user', fn ($q) => $q->where('email', 'sophie@demo.mebranding.nl'))->first();
    $this->sophie->forceFill(['payout_details' => 'NL00BANK0123456789'])->save();
    $this->financieel = User::factory()->create()->assignRole('Financieel');
    $bloesem = Company::where('name', 'Lunchroom Bloesem')->first();
    $c = Collaboration::create([
        'number' => 'P-1', 'company_id' => $bloesem->id, 'location_id' => $bloesem->locations()->value('id'), 'creator_id' => $this->sophie->id,
        'title' => 'Klus P-1', 'briefing' => 'Test', 'status' => Status::Live, 'points' => 8, 'creator_level' => 'elite',
        'fee_cents' => 15125, 'live_at' => now(), 'measure_until' => now()->addDays(14),
    ]);
    $this->payout = Payout::create(['creator_id' => $this->sophie->id, 'collaboration_id' => $c->id, 'amount_cents' => 15125, 'run_on' => Geld::vrijdag()]);
    $geld = app(Geld::class);
    $this->run = $geld->samenstellen(Geld::vrijdag(), $this->financieel);
    $geld->markeerUitbetaald($this->run, $this->financieel);
    Notification::fake();
});

test('financieel meldt een uitbetaling als mislukt: creator krijgt de reden, vergoeding weer opeisbaar voor de volgende run', function () {
    $this->actingAs($this->financieel)
        ->post('http://app.mebranding.test/team/financieel/vergoedingen/'.$this->payout->id.'/mislukt', ['reason' => 'rekeningnummer onbekend'])
        ->assertSessionHasNoErrors();

    $p = $this->payout->fresh();
    expect($p->status)->toBe('opeisbaar')->and($p->payout_run_id)->toBeNull()->and($p->paid_at)->toBeNull()
        ->and($this->run->fresh()->total_cents)->toBe(0)
        ->and(ActivityLog::where('event', 'vergoeding_mislukt')->sole()->reason)->toBe('rekeningnummer onbekend');

    Notification::assertSentTo($this->sophie->user, PlatformMelding::class, fn ($n) => $n->template->key === 'c-uitbetaling-mislukt'
        && $n->vars['bedrag'] === '€ 151,25' && $n->vars['reden'] === 'rekeningnummer onbekend' && str_contains($n->vars['datum'], 'vrijdag'));

    // De volgende betaalrun neemt hem weer mee.
    $volgende = app(Geld::class)->samenstellen(Geld::vrijdag(today()->addWeek()), $this->financieel);
    expect($volgende->payouts()->pluck('id')->all())->toContain($this->payout->id);
});

test('alleen met recht en alleen bij een uitbetaalde vergoeding', function () {
    $ander = User::where('email', 'eva@demo.mebranding.nl')->first();
    $this->actingAs($ander)->post('http://app.mebranding.test/team/financieel/vergoedingen/'.$this->payout->id.'/mislukt', ['reason' => 'x'])->assertForbidden();

    $this->payout->update(['status' => 'opeisbaar']);
    $this->actingAs($this->financieel)->post('http://app.mebranding.test/team/financieel/vergoedingen/'.$this->payout->id.'/mislukt', ['reason' => 'x'])
        ->assertSessionHasErrors('payout');
    Notification::assertNothingSent();
});
