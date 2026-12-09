<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Creator;
use App\Models\CreatorProfiel;
use App\Models\Task;

/**
 * Welkom-wizard voor nieuwe creators: welkom, profiel, ervaring, afspraken en meldingen, klaar.
 * Eén bron voor welke stap af is (wat een creator al eerder invulde telt mee), het doorsturen (WelkomwizardEerst),
 * de matchlijst (Creator::wizardAf), de stand op het scherm Creators, de taak "voorbeeld sturen" en c-wizard-herinnering.
 */
class Welkomwizard
{
    /** De stappen in volgorde; daarna komt Klaar (stap 4). */
    public const STAPPEN = ['welkom' => 'Welkom', 'profiel' => 'Profiel', 'ervaring' => 'Ervaring', 'afspraken' => 'Afspraken'];

    public const KLAAR = 4;

    /** Antwoorden op "Heb je al eens gefilmd voor een bedrijf?". */
    public const ERVARING = ['nee' => 'Nee, nog niet', 'beetje' => 'Een beetje', 'ja' => 'Ja, vaker'];

    /** Bij deze antwoorden toont de wizard de filmgids en stuurt het team een voorbeeld (taak in de werkvoorraad). */
    public const HULP_NODIG = ['nee', 'beetje'];

    public const TAAK = 'voorbeeld-sturen';

    /** Help-artikel met de filmgids (HelpSeeder): de wizard en het menu tonen dezelfde tekst. */
    public const FILMGIDS = 'filmgids';

    /** Herinnering c-wizard-herinnering: zoveel dagen na het aanmaken van het account, één keer. */
    private const HERINNER_NA_DAGEN = 2;

    /** Hoe een open stap in de herinnering heet. */
    private const OPEN_TEKST = [
        'profiel' => 'je profielfoto en korte bio',
        'ervaring' => 'de vraag of je al eens voor een bedrijf filmde',
        'afspraken' => 'de raamovereenkomst tekenen',
    ];

    public function __construct(private Melder $melder) {}

    /**
     * Per stap of hij af is. Welkom telt als gezien zodra de creator verder ging, of al eerder iets invulde.
     *
     * @return array<string, bool>
     */
    public function stand(Creator $creator): array
    {
        $p = $this->profiel($creator);
        $profiel = filled($p->photo_path) && filled($p->bio) && filled($creator->city) && ! empty($creator->niches)
            && (filled($creator->instagram) || filled($creator->tiktok)) && ! empty($p->portfolio_links);
        $afspraken = $creator->user !== null && CreatorProfiel::raamGetekend($creator->user) !== null;

        return [
            'welkom' => $p->wizard_stap >= 1 || $profiel || $afspraken,
            'profiel' => $profiel,
            'ervaring' => filled($p->ervaring),
            'afspraken' => $afspraken,
        ];
    }

    public function af(Creator $creator): bool
    {
        return $this->profiel($creator)->wizard_af_at !== null;
    }

    /** Waar de creator verdergaat: de eerste open stap (0 tot 3), of Klaar (4). Alles ingevuld maar niet afgerond: de laatste stap. */
    public function eersteOpen(Creator $creator): int
    {
        if ($this->af($creator)) {
            return self::KLAAR;
        }
        $open = array_search(false, array_values($this->stand($creator)), true);

        return $open === false ? self::KLAAR - 1 : $open;
    }

    /** Voor het team: "Klaar" of "Wizard 2/4" (aantal stappen af). */
    public function label(Creator $creator): string
    {
        return $this->af($creator) ? 'Klaar' : 'Wizard '.count(array_filter($this->stand($creator))).'/'.count(self::STAPPEN);
    }

    /** Bewaart de verste stap die de creator bereikte (Start, Volgende). */
    public function naarStap(Creator $creator, int $stap): void
    {
        $p = $this->profiel($creator);
        $p->wizard_stap = max((int) $p->wizard_stap, min(self::KLAAR - 1, max(0, $stap)));
        $this->bewaar($creator, $p);
    }

    /** Antwoord op de ervaringsvraag. Bij nee of een beetje één keer een taak voor het team: een voorbeeld sturen. */
    public function ervaring(Creator $creator, string $antwoord): void
    {
        $p = $this->profiel($creator);
        $p->ervaring = $antwoord;
        $p->wizard_stap = max((int) $p->wizard_stap, 2);
        $this->bewaar($creator, $p);

        if (in_array($antwoord, self::HULP_NODIG, true)) {
            Task::firstOrCreate(['type' => self::TAAK, 'creator_id' => $creator->id], [
                'title' => 'Stuur een voorbeeld naar '.$creator->user->name,
                'permission' => 'creators.beheren',
                'due_at' => now()->addWeekdays(2),
            ]);
        }
    }

    /** Staat er een open taak om deze creator een voorbeeld te sturen? Alleen dan belooft de wizard contact. */
    public function voorbeeldOnderweg(Creator $creator): bool
    {
        return Task::open()->where('type', self::TAAK)->where('creator_id', $creator->id)->exists();
    }

    /** Rondt de wizard af als alle stappen af zijn. Daarna staat de creator in de matchlijst. */
    public function rondAf(Creator $creator): bool
    {
        if ($this->af($creator)) {
            return true;
        }
        if (in_array(false, $this->stand($creator), true)) {
            return false;
        }
        $p = $this->profiel($creator);
        $p->forceFill(['wizard_stap' => self::KLAAR, 'wizard_af_at' => now()]);
        $this->bewaar($creator, $p);
        ActivityLog::create([
            'user_id' => $creator->user_id, 'subject_type' => $creator->getMorphClass(), 'subject_id' => $creator->id,
            'event' => 'welkomwizard_afgerond', 'data' => ['ervaring' => $p->ervaring],
        ]);

        return true;
    }

    /** Open stappen met inhoud (zonder Welkom), voor de herinnering. @return list<string> */
    public function openStappen(Creator $creator): array
    {
        return array_keys(array_filter(array_diff_key($this->stand($creator), ['welkom' => true]), fn (bool $af) => ! $af));
    }

    /**
     * c-wizard-herinnering: twee dagen na het aanmaken van het account en de wizard is niet af. Eén keer per gebruiker.
     * Alleen voor een account in gebruik: wie nog geen wachtwoord koos, krijgt g-uitnodiging-verloopt.
     */
    public function herinner(): int
    {
        $aantal = 0;
        $creators = Creator::with(['user', 'profiel'])->where('status', 'actief')
            ->whereDoesntHave('profiel', fn ($q) => $q->whereNotNull('wizard_af_at'))
            ->whereHas('user', fn ($q) => $q->where('created_at', '<=', now()->subDays(self::HERINNER_NA_DAGEN)))
            ->get();

        foreach ($creators as $creator) {
            $user = $creator->user;
            $open = $this->openStappen($creator);
            if (! $user->inGebruik() || $open === [] || ! $user->markeerHerinnering('wizard-herinnering')) {
                continue;
            }
            $this->melder->stuur('c-wizard-herinnering', $user, ['nog' => count($open) === 1 ? '1 stap' : count($open).' stappen', 'stappen' => $this->opsomming($open)], route('creator.welkom'));
            $aantal++;
        }

        return $aantal;
    }

    /** @param  list<string>  $open */
    private function opsomming(array $open): string
    {
        $teksten = array_map(fn (string $s) => self::OPEN_TEKST[$s], $open);
        $laatste = array_pop($teksten);

        return $teksten === [] ? $laatste : implode(', ', $teksten).' en '.$laatste;
    }

    private function profiel(Creator $creator): CreatorProfiel
    {
        if (! $creator->relationLoaded('profiel') || ! $creator->profiel) {
            $creator->setRelation('profiel', CreatorProfiel::van($creator));
        }

        return $creator->profiel;
    }

    private function bewaar(Creator $creator, CreatorProfiel $p): void
    {
        $p->save();
        $creator->setRelation('profiel', $p);
    }
}
