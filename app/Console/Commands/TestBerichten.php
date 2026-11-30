<?php

namespace App\Console\Commands;

use App\Models\MessageTemplate;
use App\Models\PushAbonnement;
use App\Models\User;
use App\Notifications\Testbericht;
use App\Services\Webpush;
use Illuminate\Console\Attributes\Description;
use Illuminate\Console\Attributes\Signature;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Throwable;

/**
 * Stuurt elk berichtsjabloon één keer als test naar één adres, met de voorbeeldwaarden uit database/data/berichtsjablonen.json.
 * Mail gaat via de gewone mailer (op de server: Gmail API, afzender MAIL_FROM_ADDRESS), push naar elk apparaat waarop
 * deze gebruiker meldingen heeft aangezet. Niets komt in het portaal (geen in-app-melding) en er verandert geen gegeven.
 */
#[Signature('mebranding:testberichten {email : ontvanger} {--kanaal=alles : alles, mail of push} {--sjabloon=* : alleen deze sjablonen (bijv. c-welkom)} {--rol= : alleen sjablonen voor deze rol (o, c, t, a, g)} {--pauze=1 : seconden tussen twee berichten}')]
#[Description('Stuur alle berichtsjablonen als test (mail en push) naar één adres')]
class TestBerichten extends Command
{
    public function handle(Webpush $webpush): int
    {
        $email = Str::lower($this->argument('email'));
        $kanaal = $this->option('kanaal');
        if (! in_array($kanaal, ['alles', 'mail', 'push'], true)) {
            $this->error('--kanaal moet alles, mail of push zijn.');

            return self::FAILURE;
        }

        $user = User::firstWhere('email', $email);
        $naam = $user?->name ?? 'Test';
        $apparaten = $user ? PushAbonnement::where('user_id', $user->id)->count() : 0;
        $metPush = $kanaal !== 'mail';
        $metMail = $kanaal !== 'push';

        $this->info("Ontvanger: {$email}".($user ? " (account: {$naam})" : ' (geen account in het portaal)'));
        $this->line('Afzender mail: '.config('mail.from.address').' via mailer '.config('mail.default'));
        if ($metPush) {
            $this->line("Apparaten met pushmeldingen: {$apparaten}");
            if ($apparaten === 0) {
                $this->warn('Push wordt overgeslagen: deze gebruiker heeft nog geen apparaat aangemeld. Creator: Profiel, Account, "Meldingen aanzetten" (op de iPhone eerst de app op het beginscherm zetten en vanaf daar openen). Team en ondernemer: Account, Profiel, onderaan "App en meldingen".');
                if (! $metMail) {
                    // Geen FAILURE: Forge toont de uitvoer van een mislukt commando niet, en dan is deze uitleg weg.
                    return self::SUCCESS;
                }
                $metPush = false;
            }
        }

        $bron = collect(json_decode((string) file_get_contents(database_path('data/berichtsjablonen.json')), true)['sjablonen'] ?? [])->keyBy('id');
        $sjablonen = MessageTemplate::query()->orderBy('key')
            ->when($this->option('sjabloon'), fn ($q, $keys) => $q->whereIn('key', $keys))
            ->when($this->option('rol'), fn ($q, $rol) => $q->where('role', $rol))
            ->get();

        $rijen = [];
        foreach ($sjablonen as $i => $sjabloon) {
            $vars = array_map('strval', $bron[$sjabloon->key]['voorbeeld'] ?? []) + ['voornaam' => Str::before($naam, ' '), 'email' => $email];
            $url = route('start');
            $melding = new Testbericht($sjabloon, $vars, $url);
            $mail = $push = '-';

            if ($metMail) {
                try {
                    Notification::route('mail', [$email => $naam])->notifyNow($melding);
                    $mail = 'verstuurd';
                } catch (Throwable $e) {
                    $mail = 'FOUT: '.Str::limit($e->getMessage(), 120);
                }
            }
            if ($metPush && $user) {
                $bericht = $melding->toWebpush($user);
                try {
                    $gelukt = $webpush->stuur($user, '[Test] '.$bericht['title'], $bericht['body'], $url);
                    $push = "{$gelukt} van {$apparaten}";
                } catch (Throwable $e) {
                    $push = 'FOUT: '.Str::limit($e->getMessage(), 120);
                }
            }

            $rijen[] = [$sjabloon->key, Str::limit(MessageTemplate::vulIn($sjabloon->subject, $vars), 45), $this->kanaalregel($sjabloon), $mail, $push];
            $this->line(sprintf('%3d/%d %-26s mail: %-10s push: %s', $i + 1, $sjablonen->count(), $sjabloon->key, Str::limit($mail, 10, ''), $push));

            if ((int) $this->option('pauze') > 0 && $i < $sjablonen->count() - 1) {
                sleep((int) $this->option('pauze'));
            }
        }

        $this->newLine();
        $this->table(['Sjabloon', 'Onderwerp', 'Normaal', 'Mail', 'Push'], $rijen);
        $fouten = collect($rijen)->filter(fn ($r) => str_starts_with($r[3], 'FOUT') || str_starts_with($r[4], 'FOUT'))->count();
        $this->info("Klaar: {$sjablonen->count()} sjablonen, {$fouten} met een fout.");

        return $fouten ? self::FAILURE : self::SUCCESS;
    }

    /** Hoe dit bericht in het echt verstuurd wordt, in het kort. */
    private function kanaalregel(MessageTemplate $s): string
    {
        $mail = match ($s->channels['email'] ?? 'uit') {
            'verplicht', 'aan' => 'mail',
            'vangnet' => 'mail zonder push',
            'samenvatting' => 'dagoverzicht',
            default => 'geen mail',
        };

        return $mail.($s->wants('push') ? ' + push' : '');
    }
}
