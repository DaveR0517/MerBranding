<?php

use App\Models\Creator;
use App\Models\CreatorProfiel;
use App\Models\Lead;
use App\Models\MessageTemplate;
use App\Models\Task;
use App\Models\User;
use App\Notifications\PlatformMelding;
use App\Services\Matchlijst;
use App\Services\Screening;
use App\Services\Welkomwizard;
use Database\Seeders\DemoSeeder;
use Database\Seeders\HelpSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

const WZ_APP = 'http://app.mebranding.test';

beforeEach(function () {
    config(['mail.default' => 'log']);
    $this->seed(DemoSeeder::class);
    $this->seed(HelpSeeder::class);
    $this->wie = fn (string $naam) => User::where('email', "{$naam}@demo.mebranding.nl")->first();

    // Lotte meldt zich aan via de website en wordt goedgekeurd: een nieuwe creator die de wizard nog moet doen.
    $this->nieuw = function (array $data = [], string $email = 'lotte@voorbeeld.nl'): Creator {
        $lead = Lead::create(['type' => Lead::TYPE_CREATOR, 'name' => 'Lotte Kramer', 'email' => $email, 'city' => 'Harlingen', 'data' => $data + [
            'soort' => 'ugc', 'geboortedatum' => '2000-05-01', 'instagram-naam' => 'lotte.film', 'tiktok-naam' => '@lotte.tt',
            'niches' => ['eten', 'uitjes'], 'werk-link' => 'https://www.tiktok.com/@lotte.tt/video/1',
        ]]);
        $creator = app(Screening::class)->goedkeuren($lead->fresh(), ($this->wie)('ruben'), 'bronze', 'Mooi werk');
        $creator->user->markEmailAsVerified(); // wachtwoord gekozen via de link

        return $creator->fresh();
    };
});

test('link naar werk gaat van het aanmeldformulier via de screening naar het profiel', function () {
    $this->post('http://mebranding.test/aanmelden-creator', [
        'voornaam' => 'Lotte', 'achternaam' => 'Kramer', 'email' => 'lotte@voorbeeld.nl', 'woonplaats' => 'Harlingen',
        'geboortedatum' => now()->subYears(25)->toDateString(), 'werk-link' => 'www.tiktok.com/@lotte/video/9', 'akkoord' => '1',
    ])->assertSessionHasNoErrors();
    $lead = Lead::sole();
    expect($lead->data['werk-link'])->toBe('https://www.tiktok.com/@lotte/video/9');

    // Het team ziet de link op het screeningscherm.
    $this->actingAs(($this->wie)('ruben'))->get(WZ_APP."/team/screening/{$lead->id}")
        ->assertInertia(fn ($p) => $p->where('lead.work_link', 'https://www.tiktok.com/@lotte/video/9'));

    $creator = app(Screening::class)->goedkeuren($lead->fresh(), ($this->wie)('ruben'), 'bronze', 'Mooi werk');
    expect(CreatorProfiel::van($creator)->portfolio_links)->toBe(['https://www.tiktok.com/@lotte/video/9']);
});

test('zonder afgeronde wizard gaat de creator naar de wizard, behalve account, help en de filmgids', function () {
    $lotte = ($this->nieuw)()->user;

    foreach (['/creator', '/creator/start', '/creator/profiel', '/creator/agenda'] as $pad) {
        $this->actingAs($lotte)->get(WZ_APP.$pad)->assertRedirect(WZ_APP.'/creator/welkom');
    }
    foreach (['/creator/welkom', '/creator/account', '/creator/help', '/creator/filmgids'] as $pad) {
        $this->actingAs($lotte)->get(WZ_APP.$pad)->assertOk();
    }
    $this->actingAs($lotte)->get(WZ_APP.'/creator/filmgids')->assertInertia(fn ($p) => $p->where('article.slug', 'filmgids'));

    // De webapp-pop-up komt niet vanzelf op zolang de wizard loopt.
    $this->actingAs($lotte)->get(WZ_APP.'/creator/welkom')->assertInertia(fn ($p) => $p->where('auth.wizard_open', true));

    // Een creator met afgeronde wizard opent het portaal gewoon, ook de startpagina met de checklist.
    $sophie = ($this->wie)('sophie');
    $this->actingAs($sophie)->get(WZ_APP.'/creator')->assertOk()->assertInertia(fn ($p) => $p->where('auth.wizard_open', false));
    $this->actingAs($sophie)->get(WZ_APP.'/creator/start')->assertOk();
});

test('de wizard toont de gegevens uit de aanmelding voorgevuld', function () {
    $lotte = ($this->nieuw)()->user;

    $this->actingAs($lotte)->get(WZ_APP.'/creator/welkom')->assertOk()->assertInertia(fn ($p) => $p->component('creator/welkom')
        ->where('step', 0)
        ->where('level', 'Bronze')
        ->where('profile.city', 'Harlingen')
        ->where('profile.niches', ['Eten en drinken', 'Uitjes en cultuur'])
        ->where('profile.instagram', 'lotte.film')
        ->where('profile.tiktok', 'lotte.tt')
        ->where('profile.work_link', 'https://www.tiktok.com/@lotte.tt/video/1')
        ->where('film_guide.slug', 'filmgids')
        ->where('agreement.signed_at', null));
});

test('elke stap slaat direct op en terugkomen gaat verder bij de eerste open stap', function () {
    Storage::fake('public');
    $creator = ($this->nieuw)();
    $lotte = $creator->user;
    $stap = fn () => $this->actingAs($lotte)->get(WZ_APP.'/creator/welkom')->assertOk()->inertiaProps('step');

    // 0 Welkom: Start.
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/stap', ['step' => 1])->assertSessionHasNoErrors();
    expect($stap())->toBe(1);

    // 1 Profiel: foto en bio verplicht, bio hooguit 160 tekens.
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/profiel', ['bio' => str_repeat('a', 161), 'city' => 'Harlingen', 'niches' => ['Eten en drinken'], 'instagram' => 'lotte.film', 'work_link' => 'https://x.nl'])
        ->assertSessionHasErrors(['photo', 'bio']);
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/profiel', [
        'photo' => UploadedFile::fake()->image('lotte.jpg'), 'bio' => 'Ik film lunchplekken in Harlingen.', 'city' => 'Franeker',
        'niches' => ['Eten en drinken'], 'instagram' => '@lotte.film', 'tiktok' => '', 'work_link' => 'instagram.com/reel/2',
    ])->assertSessionHasNoErrors();
    $profiel = CreatorProfiel::van($creator->fresh());
    expect($profiel->bio)->toBe('Ik film lunchplekken in Harlingen.')
        ->and($profiel->photo_path)->not->toBeNull()
        ->and($profiel->portfolio_links)->toBe(['https://instagram.com/reel/2'])
        ->and($creator->fresh()->city)->toBe('Franeker')
        ->and($creator->fresh()->tiktok)->toBeNull()
        ->and($stap())->toBe(2);

    // 2 Ervaring.
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/ervaring', ['experience' => 'ja'])->assertSessionHasNoErrors();
    expect($stap())->toBe(3);

    // 3 Afronden zonder handtekening kan niet; met de bestaande tekenroute wel.
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/afronden')->assertSessionHasErrors('wizard');
    $this->actingAs($lotte)->get(WZ_APP.'/creator')->assertRedirect(WZ_APP.'/creator/welkom');
    $this->actingAs($lotte)->post(WZ_APP.'/creator/raamovereenkomst', ['signed_name' => 'Lotte Kramer', 'akkoord' => '1'])->assertSessionHasNoErrors();
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/afronden')->assertSessionHasNoErrors();

    expect($stap())->toBe(Welkomwizard::KLAAR)
        ->and(app(Welkomwizard::class)->label($creator->fresh()))->toBe('Klaar');
    $this->actingAs($lotte->fresh())->get(WZ_APP.'/creator')->assertOk(); // een nieuw verzoek laadt de gebruiker opnieuw
});

test('een bestaande creator begint bij de eerste open stap; wat al ingevuld is telt mee', function () {
    $sophie = ($this->wie)('sophie');
    $creator = $sophie->creator;
    Storage::fake('public');
    CreatorProfiel::van($creator)->forceFill([
        'photo_path' => 'creators/1/foto.jpg', 'bio' => 'Foodie uit Leeuwarden.', 'portfolio_links' => ['https://voorbeeld.nl/sophie'],
        'ervaring' => null, 'wizard_stap' => 0, 'wizard_af_at' => null,
    ])->save();
    CreatorProfiel::teken($sophie, 'Sophie de Vries', '127.0.0.1');

    $this->actingAs($sophie)->get(WZ_APP.'/creator')->assertRedirect(WZ_APP.'/creator/welkom');
    $this->actingAs($sophie)->get(WZ_APP.'/creator/welkom')->assertInertia(fn ($p) => $p->where('step', 2)
        ->where('steps', ['welkom' => true, 'profiel' => true, 'ervaring' => false, 'afspraken' => true]));
    expect(app(Welkomwizard::class)->label($creator->fresh()))->toBe('Wizard 3/4');
});

test('bij nee of een beetje komt er één keer een taak in de werkvoorraad, en het team ziet de stand', function () {
    $creator = ($this->nieuw)();
    $lotte = $creator->user;

    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/ervaring', ['experience' => 'nee'])->assertSessionHasNoErrors();
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/ervaring', ['experience' => 'beetje'])->assertSessionHasNoErrors();
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/ervaring', ['experience' => 'nee'])->assertSessionHasNoErrors();

    $taak = Task::where('type', Welkomwizard::TAAK)->sole();
    expect($taak->title)->toBe('Stuur een voorbeeld naar Lotte Kramer')
        ->and($taak->creator_id)->toBe($creator->id)
        ->and($taak->permission)->toBe('creators.beheren');
    $this->actingAs($lotte)->get(WZ_APP.'/creator/welkom')->assertInertia(fn ($p) => $p->where('example_coming', true)->where('experience', 'nee'));

    // Ja geeft geen taak.
    $ander = ($this->nieuw)([], 'jesse@voorbeeld.nl');
    $this->actingAs($ander->user)->post(WZ_APP.'/creator/welkom/ervaring', ['experience' => 'ja']);
    expect(Task::where('type', Welkomwizard::TAAK)->count())->toBe(1);

    // Het team ziet de wizardstand en het antwoord, en vinkt de taak af; daarna komt er geen nieuwe.
    $ruben = ($this->wie)('ruben');
    $this->actingAs($ruben)->get(WZ_APP.'/team/creators')->assertInertia(fn ($p) => $p->where('creators', fn ($rijen) => collect($rijen)
        ->contains(fn ($r) => $r['name'] === 'Lotte Kramer' && $r['wizard'] === 'Wizard 2/4' && $r['experience'] === 'Nee, nog niet' && $r['example_open'] === true)));
    $this->actingAs($ruben)->get(WZ_APP.'/team')->assertInertia(fn ($p) => $p->where('tasks', fn ($taken) => collect($taken)
        ->contains(fn ($t) => $t['type'] === Welkomwizard::TAAK && str_ends_with($t['url'], '/team/creators'))));
    $this->actingAs($ruben)->post(WZ_APP."/team/creators/{$creator->id}/voorbeeld-gestuurd")->assertSessionHasNoErrors();
    expect($taak->fresh()->closed_at)->not->toBeNull();
    $this->actingAs($lotte)->post(WZ_APP.'/creator/welkom/ervaring', ['experience' => 'beetje']);
    expect(Task::where('type', Welkomwizard::TAAK)->count())->toBe(1);
});

test('de matchlijst toont alleen creators met een afgeronde wizard', function () {
    $creator = ($this->nieuw)();
    $namen = fn () => collect(app(Matchlijst::class)->voorOndernemer())->pluck('name')->all();

    expect($namen())->toContain('Sophie de Vries')->not->toContain('Lotte Kramer');

    CreatorProfiel::van($creator)->forceFill(['ervaring' => 'ja', 'wizard_af_at' => now()])->save();
    expect($namen())->toContain('Lotte Kramer');
});

test('de herinnering gaat twee dagen na het aanmaken van het account één keer, en niet bij een afgeronde wizard', function () {
    Notification::fake();
    $creator = ($this->nieuw)();
    $lotte = $creator->user;
    $wizard = app(Welkomwizard::class);

    // Na een dag nog niet.
    $this->travel(1)->days();
    expect($wizard->herinner())->toBe(0);

    $this->travel(2)->days();
    expect($wizard->herinner())->toBe(1)
        ->and($wizard->herinner())->toBe(0);
    Notification::assertSentTo($lotte, PlatformMelding::class, fn (PlatformMelding $n) => $n->template->key === 'c-wizard-herinnering'
        && $n->vars['nog'] === '3 stappen'
        && $n->vars['stappen'] === 'je profielfoto en korte bio, de vraag of je al eens voor een bedrijf filmde en de raamovereenkomst tekenen'
        && str_ends_with($n->url, '/creator/welkom'));
    Notification::assertSentToTimes($lotte, PlatformMelding::class, 2); // c-welkom bij goedkeuren en deze herinnering

    // De democreators hebben de wizard af: geen herinnering.
    Notification::assertNotSentTo(($this->wie)('sophie'), PlatformMelding::class);

    // De mail rendert met de voorbeeldwaarden.
    $html = (string) (new PlatformMelding(MessageTemplate::where('key', 'c-wizard-herinnering')->sole(), ['voornaam' => 'Lotte', 'nog' => '2 stappen', 'stappen' => 'je profielfoto en korte bio en de raamovereenkomst tekenen'], WZ_APP.'/creator/welkom'))
        ->toMail($lotte)->render();
    expect($html)->toContain('Nog 2 stappen tot je eerste klus')->toContain('eline@mebranding.nl')->not->toMatch('/\{[a-z]+\}/');
});
