<?php

use App\Models\Company;
use App\Models\Creator;
use App\Models\User;
use App\Notifications\PlatformMelding;
use App\Services\Samenwerking;
use Carbon\CarbonImmutable;
use Database\Seeders\DemoSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

/* Feedbackrondes: o-laatste-ronde bij de start van de laatste ronde, t-max-rondes als het maximum bereikt is. */
uses(RefreshDatabase::class);

beforeEach(function () {
    Notification::fake();
    Storage::fake('local');
    $this->seed(DemoSeeder::class);
    config(['mebranding.drempels.feedback_rondes' => 3]);
    $d = $this->dienst = app(Samenwerking::class);
    $bloesem = Company::where('name', 'Lunchroom Bloesem')->first();
    $this->sanne = User::where('email', 'sanne@demo.mebranding.nl')->first();
    $this->eva = User::where('email', 'eva@demo.mebranding.nl')->first();
    $this->ruben = User::where('email', 'ruben@demo.mebranding.nl')->first();
    $this->marit = Creator::whereHas('user', fn ($q) => $q->where('email', 'marit@demo.mebranding.nl'))->first();

    $c = $d->aanvragen($bloesem, $this->sanne, ['location_id' => $bloesem->locations()->first()->id, 'title' => 'Soep', 'briefing' => 'X', 'creator_level' => 'bronze']);
    $d->uitnodigen($c, $this->marit, $this->eva);
    $d->accepteren($c->fresh()->invitations()->first(), $this->marit->user, 'Marit', '127.0.0.1');
    $moment = CarbonImmutable::tomorrow()->setTime(12, 0);
    $d->tijdvakKiezen($c->fresh(), $this->marit->user, $moment);
    $this->travelTo($moment);
    $d->inchecken($c->fresh(), $this->marit->user);
    $d->klaarMetFilmen($c->fresh(), $this->marit->user);
    $this->c = $c;
});

function rondeIndienen($test): void
{
    $test->dienst->indienen($test->c->fresh(), $test->marit->user, UploadedFile::fake()->create('v.mp4', 100, 'video/mp4'),
        'Betaalde samenwerking met Lunchroom Bloesem. Lekker!', ['label_platform' => true, 'label_beeld' => true]);
}

function rondeFeedback($test): void
{
    $test->dienst->feedbackSturen($test->c->fresh(), $test->ruben, [['timecode' => 2, 'body' => 'Logo eerder']]);
}

function rondeSjablonen(User $u): array
{
    return Notification::sent($u, PlatformMelding::class)->map(fn ($n) => $n->template->key)->values()->all();
}

test('na de tweede ronde de melding laatste ronde, na de derde het teamsignaal, elk één keer', function () {
    rondeIndienen($this);
    rondeFeedback($this);
    expect(rondeSjablonen($this->sanne))->not->toContain('o-laatste-ronde');

    rondeIndienen($this);
    rondeFeedback($this);
    expect(rondeSjablonen($this->sanne))->toContain('o-laatste-ronde')
        ->and(rondeSjablonen($this->eva))->toContain('o-laatste-ronde')
        ->and(rondeSjablonen($this->eva))->not->toContain('t-max-rondes');

    rondeIndienen($this);
    rondeFeedback($this);
    rondeIndienen($this);
    rondeFeedback($this);

    expect(collect(rondeSjablonen($this->eva))->countBy()->only(['o-laatste-ronde', 't-max-rondes'])->all())
        ->toBe(['o-laatste-ronde' => 1, 't-max-rondes' => 1])
        ->and(rondeSjablonen($this->marit->user))->not->toContain('t-max-rondes');
});
