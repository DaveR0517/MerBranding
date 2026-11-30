<?php

use App\Models\MessageTemplate;
use App\Models\PushAbonnement;
use App\Models\User;
use App\Notifications\Testbericht;
use App\Services\Webpush;
use Database\Seeders\MessageTemplateSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;

/* mebranding:testberichten: elk sjabloon één keer als test naar één adres, per mail en push, zonder in-app-melding. */
uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(MessageTemplateSeeder::class);
    $this->davey = User::factory()->create(['name' => 'Davey Roeleven', 'email' => 'davey@example.test']);
    $this->push = [];
    $log = &$this->push;
    app()->instance(Webpush::class, new class($log) extends Webpush
    {
        public function __construct(public array &$log) {}

        public function stuur(User $user, string $titel, string $tekst, string $url): int
        {
            $this->log[] = [$user->id, $titel, $tekst];

            return 1;
        }
    });
});

test('stuurt elk sjabloon als mail en, met een aangemeld apparaat, als push', function () {
    Notification::fake();
    PushAbonnement::create(['user_id' => $this->davey->id, 'endpoint' => 'https://push.test/1', 'public_key' => 'a', 'auth_token' => 'b']);

    $this->artisan('mebranding:testberichten', ['email' => 'davey@example.test', '--pauze' => 0])->assertSuccessful();

    $aantal = MessageTemplate::count();
    Notification::assertSentOnDemandTimes(Testbericht::class, $aantal);
    expect($this->push)->toHaveCount($aantal)
        ->and(collect($this->push)->every(fn ($p) => str_starts_with($p[1], '[Test] ')))->toBeTrue()
        ->and($this->davey->notifications()->count())->toBe(0);
});

test('zonder aangemeld apparaat geen push, wel mail; alleen gekozen sjablonen', function () {
    Notification::fake();

    $this->artisan('mebranding:testberichten', ['email' => 'davey@example.test', '--sjabloon' => ['c-welkom', 'c-uitnodiging'], '--pauze' => 0])
        ->expectsOutputToContain('Push wordt overgeslagen')
        ->assertSuccessful();

    Notification::assertSentOnDemandTimes(Testbericht::class, 2);
    expect($this->push)->toBeEmpty();
});

test('de testmail vult alle gegevens in, ook het e-mailadres', function () {
    Notification::fake();

    $this->artisan('mebranding:testberichten', ['email' => 'davey@example.test', '--sjabloon' => ['c-welkom'], '--kanaal' => 'mail', '--pauze' => 0])->assertSuccessful();

    Notification::assertSentOnDemand(Testbericht::class, function ($melding, $kanalen, AnonymousNotifiable $aan) {
        $html = (string) $melding->toMail($aan)->render();

        return str_contains($melding->toMail($aan)->subject, '[Test]')
            && str_contains($html, 'davey@example.test')
            && ! preg_match('/\{\w+\}/', strip_tags($html));
    });
});

test('alleen push zonder aangemeld apparaat stopt meteen met uitleg', function () {
    Notification::fake();

    $this->artisan('mebranding:testberichten', ['email' => 'davey@example.test', '--kanaal' => 'push', '--pauze' => 0])
        ->expectsOutputToContain('Profiel, Account')
        ->assertSuccessful();

    Notification::assertNothingSent();
});
