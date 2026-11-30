# Overzicht berichten: wanneer gaat welke mail en push

Gegenereerd uit `database/data/berichtsjablonen.json` en de code (30-11-2026). Kolom Mail volgt de kanaalregel van 25-11-2026: *altijd*, *alleen zonder push* (vangnet: alleen als de ontvanger geen pushmeldingen aan heeft), *in dagoverzicht* (team, één mail op werkdagen om 07:47) of *nee*. Push gaat alleen naar apparaten waarop de ontvanger meldingen heeft aangezet.

Status: **aangesloten** = de code verstuurt hem; **getest** = een test laat de echte trigger lopen; **niet aangesloten** = sjabloon bestaat, maar nog geen trigger.

Alles testen naar één adres (op de server, Forge, Commands):

```
php artisan mebranding:testberichten davey.roeleven95@gmail.com
```

Opties: `--kanaal=mail` of `--kanaal=push`, `--rol=c`, `--sjabloon=c-welkom --sjabloon=c-uitnodiging`. Er komt niets in het portaal en er verandert geen gegeven.

## Iedereen (account)

| Sjabloon | Onderwerp | Wanneer | Ontvanger | Mail | Push | Status |
|---|---|---|---|---|---|---|
| `g-uitnodiging` | {naam} nodigt je uit voor {zaak} | Uitnodiging (gebruiker, medewerker, creator). Bij uitnodigen | Genodigde | altijd | nee | getest |
| `g-uitnodiging-verloopt` | Je uitnodiging verloopt bijna | Uitnodiging verloopt over 2 dagen. 5 dagen na uitnodigen | Genodigde | altijd | nee | getest |
| `g-toegevoegd` | Je hebt toegang tot {zaak} | Bestaand account krijgt toegang tot een zaak of omgeving (geen nieuwe wachtwoordlink). Bij uitnodigen | Genodigde met een actief account | altijd | nee | getest |
| `g-bevestig-email` | Bevestig je e-mailadres | E-mail bevestigen. Bij aanmaken account of wijzigen e-mailadres | Gebruiker | altijd | nee | getest |
| `g-wachtwoord-vergeten` | Stel je wachtwoord opnieuw in | Wachtwoord vergeten. Na aanvraag op het inlogscherm | Gebruiker | altijd | nee | getest |
| `g-beveiliging` | Je wachtwoord is gewijzigd | Wachtwoord, tweestaps, herstelcode, nieuw apparaat, rol gewijzigd. Direct na de wijziging (ook in stille uren) | Gebruiker | altijd | ja | getest |
| `g-nieuw-apparaat` | Nieuwe inlog op {apparaat} | Inloggen op een nieuw apparaat. Direct (ook in stille uren) | Gebruiker | altijd | ja | getest |

## Ondernemer

| Sjabloon | Onderwerp | Wanneer | Ontvanger | Mail | Push | Status |
|---|---|---|---|---|---|---|
| `o-aangevraagd` | Samenwerking ontvangen | Samenwerking aangevraagd (status 1). Direct na versturen van de aanvraag | Eigenaar en leden van de vestiging | altijd | ja | getest |
| `o-vraag` | Vraag over je samenwerking | Vraag van MEBRANDING. Als het team iets nodig heeft om verder te kunnen | Eigenaar of aanvrager | alleen zonder push | ja | getest |
| `o-creator-gekozen` | Creator gevonden: {creator} | Creator heeft ja gezegd (status 3). Zodra de creator de uitnodiging accepteert (besluit W1) | Eigenaar en leden van de vestiging | alleen zonder push | ja | getest |
| `o-bezoek-bevestigen` | Bevestig het bezoek van {creator} | Bezoek voorgesteld (alleen bij instelling "zelf bevestigen"). Na keuze tijdvak door de creator. Zonder reactie binnen 24 uur staat het bezoek vast (W2) | Eigenaar en bedrijfsleider van de vestiging | alleen zonder push | ja | aangesloten, geen test |
| `o-bezoek-vast` | Bezoek {creator} op {datum} | Bezoek staat vast (status 4). Direct na keuze tijdvak, of na bevestiging | Eigenaar en bedrijfsleider van de vestiging | altijd | ja | getest |
| `o-bezoek-morgen` | Morgen: bezoek bij {vestiging} | Herinnering bezoek, 1 dag vooraf. Dag voor het bezoek, 09:00 | Eigenaar en bedrijfsleider van de vestiging | alleen zonder push | ja | getest |
| `o-bezoek-gewijzigd` | Bezoek gewijzigd: {vestiging} | Bezoek verzet of geannuleerd. Direct na de wijziging | Eigenaar en bedrijfsleider, ook de creator en planning | altijd | ja | niet aangesloten |
| `o-niet-verschenen` | Over het bezoek van {datum} | Niet verschenen. Na vastleggen door het team | Eigenaar (bij creator die niet kwam), planning | altijd | ja | getest |
| `o-content-keuren` | Keur de content van {creator} | Content aangeleverd (alleen bij instelling A: ondernemer keurt). Na aanlevering; herinnering na 3 en 6 werkdagen, daarna neemt MEBRANDING over (W3) | Eigenaar of aangewezen keurder | alleen zonder push | ja | niet aangesloten |
| `o-meekijken` | Video in controle: {samenwerking} | Video ter controle bij MEBRANDING (standaard, optie B). Na aanlevering door de creator (W3: het team keurt, de ondernemer kijkt mee) | Eigenaar | nee | ja | getest |
| `o-laatste-ronde` | Laatste feedbackronde: {samenwerking} | Laatste feedbackronde. Bij start van de laatste toegestane ronde | Eigenaar, ook de accountmanager | alleen zonder push | ja | niet aangesloten |
| `o-goedgekeurd` | Goedgekeurd: {samenwerking} | Goedgekeurd met publicatiedatum (status 9). Na goedkeuring door het team | Eigenaar | altijd | ja | getest |
| `o-live` | Live: {creator} over {zaak} | Live (status 10). Zodra de creator de postlink koppelt | Eigenaar en leden van de vestiging | alleen zonder push | ja | getest |
| `o-eerste-cijfers` | Eerste cijfers: {views} views voor {samenwerking} | Eerste cijfers. 24 uur na Live | Eigenaar | nee | ja | getest |
| `o-beoordelen` | Hoe ging het met {creator}? | Afgerond (status 11), beoordeling gevraagd. Na de meetperiode van 14 dagen | Eigenaar | alleen zonder push | ja | getest |
| `o-gestopt` | Samenwerking gestopt: {samenwerking} | Samenwerking geannuleerd. Na annuleren door ondernemer of team | Eigenaar van het bedrijf | altijd | ja | getest |
| `o-concept` | Je aanvraag staat nog klaar | Concept-aanvraag niet afgemaakt. 3 dagen na opslaan als concept | Aanvrager | alleen zonder push | ja | niet aangesloten |
| `o-maandoverzicht` | Je maand bij MEBRANDING: {aantal} posts live, {views} views | Maandoverzicht. Eerste werkdag van de maand, 08:00 (alleen als er iets liep) | Eigenaar en leden | altijd (uit te zetten) | nee | getest |
| `o-rechten` | Rechten op {aantal} video's verlopen op {datum} | Gebruiksrechten verlopen. 30 en 7 dagen voor de einddatum | Eigenaar | altijd (uit te zetten) | nee | getest |
| `o-koppeling-verloopt` | Je {platform}-koppeling verloopt op {datum} | Koppeling verloopt binnenkort. 7 dagen vooraf | Eigenaar van het account | alleen zonder push | ja | aangesloten, geen test |
| `o-koppeling-weg` | Koppel {platform} opnieuw | Koppeling verlopen of verbroken. Direct | Eigenaar van het account, ook de accountmanager | alleen zonder push | ja | getest |
| `o-factuur` | Factuur {nummer} van MEBRANDING | Factuur beschikbaar. Bij aanmaken van de factuur (1e van de maand) | Eigenaar en factuurcontact | altijd | ja | getest |
| `o-factuur-vervallen` | Herinnering: factuur {nummer} | Factuur vervallen. Dag na de vervaldatum, daarna na 7 dagen | Eigenaar en factuurcontact, ook de accountmanager | altijd | ja | getest |
| `o-tegoed` | Nog {n} samenwerkingen deze maand | Tegoed bijna op. Bij 1 resterende samenwerking | Eigenaar | nee | ja | getest |
| `o-betaalmethode` | Rond je betaalmethode af | Betaalmethode ontbreekt of eerste betaling mislukt. Direct | Eigenaar, ook Financieel | altijd | ja | niet aangesloten |
| `o-abonnement` | Je abonnement is gewijzigd | Abonnement gewijzigd of opgezegd. Direct na de wijziging | Eigenaar, ook de accountmanager | altijd | ja | niet aangesloten |
| `o-welkom` | Welkom bij MEBRANDING, {zaak} | Ondernemer goedgekeurd: account voor de eigenaar aangemaakt. Direct na goedkeuring van de kennismaking | Eigenaar van het bedrijf | altijd | nee | getest |
| `o-kennismaking` | We hebben je aanvraag ontvangen | Kennismaking aangevraagd via de website. Direct na versturen van het kennismakingsformulier op de website | Aanvrager (heeft nog geen account) | altijd | nee | getest |
| `o-zaak-afwezig` | Over het bezoek van {datum} | Niet verschenen: de zaak was er niet toen de creator kwam. Na vastleggen door het team | Eigenaar van het bedrijf | altijd | ja | getest |

## Creator

| Sjabloon | Onderwerp | Wanneer | Ontvanger | Mail | Push | Status |
|---|---|---|---|---|---|---|
| `c-uitnodiging` | Nieuwe samenwerking: {zaak} in {plaats} | Uitnodiging voor een samenwerking (creator toegewezen). Bij uitnodigen; status 3 begint pas bij acceptatie (W1) | Creator | alleen zonder push | ja | getest |
| `c-herinnering-reageer` | Herinnering: reageer op {zaak} | Geen reactie op uitnodiging. {aantal} uur na de uitnodiging | Creator, ook planning | alleen zonder push | ja | getest |
| `c-tijdvak` | Kies je bezoekmoment bij {zaak} | Kies een tijdvak. Direct na accepteren (W2: tijdvak kiezen staat direct vast) | Creator | alleen zonder push | ja | getest |
| `c-bezoek-vast` | Bezoek {zaak} op {datum} | Bezoek staat vast (status 4). Na keuze tijdvak of bevestiging | Creator | altijd | ja | getest |
| `c-bezoek-morgen` | Morgen: bezoek bij {vestiging} | Herinnering bezoek, 1 dag vooraf. Dag voor het bezoek, 09:00 | Creator | alleen zonder push | ja | getest |
| `c-bezoek-gewijzigd` | Bezoek gewijzigd: {vestiging} | Bezoek verzet of geannuleerd. Direct na de wijziging | Creator | altijd | ja | niet aangesloten |
| `c-niet-verschenen` | Over het bezoek van {datum} | Niet verschenen. Na vastleggen door het team | Creator | altijd | ja | getest |
| `c-deadline` | Nog 48 uur voor {zaak} | Deadline over 48 uur. 48 uur voor de deadline | Creator | alleen zonder push | ja | getest |
| `c-te-laat` | Te laat: content voor {zaak} | Te laat. Direct na het verstrijken van de deadline | Creator, ook de accountmanager | alleen zonder push | ja | getest |
| `c-feedback` | Feedback op je content voor {zaak} | Feedback gegeven (status 8). Na "Feedback versturen", gebundeld | Creator | alleen zonder push | ja | getest |
| `c-goedgekeurd` | Goedgekeurd: plaats je post voor {datum} | Goedgekeurd met publicatiedatum (status 9). Zelfde werkdag als aanleveren (na 16:00: volgende werkdag, W4) | Creator | alleen zonder push | ja | getest |
| `c-publiceer-vandaag` | Vandaag posten: {zaak} | Publicatiedag. Op de publicatiedatum, 09:00 (W5) | Creator | alleen zonder push | ja | getest |
| `c-herinnering-post` | Vergeet niet te posten: {zaak} | Herinnering publiceren, 2 dagen na 9. 2 dagen na goedkeuring zonder gekoppelde link | Creator | alleen zonder push | ja | getest |
| `c-live` | Live: {zaak} | Live (status 10). Na koppelen van de link | Creator | nee | ja | getest |
| `c-post-weg` | Je post voor {zaak} is niet te vinden | Post niet gevonden in de meetperiode. Na 2 mislukte controles met 2 uur ertussen (W8) | Creator, ook contentcontrole (taak) | altijd | ja | getest |
| `c-publicatie-beoordeeld` | Je publicatie is goedgekeurd | Handmatige publicatie of cijfers goed- of afgekeurd. Na beoordeling door contentcontrole | Indiener | nee | ja | getest |
| `c-beoordeling` | {zaak} gaf je {sterren} sterren | Beoordeling ontvangen. Na beoordeling door de ondernemer | Creator | nee | ja | getest |
| `c-aanmelding` | Je aanmelding als creator is binnen | Aanmelding ingediend. Direct na versturen van het aanmeldformulier op de website | Aanmelder (heeft nog geen account) | altijd | nee | getest |
| `c-aanvulling` | We missen nog iets | Aanvulling nodig. Na screening door contentcontrole | Aanmelder | altijd | ja | aangesloten, geen test |
| `c-welkom` | Je account bij MEBRANDING staat klaar | Aanmelding goedgekeurd. Na goedkeuring | Aanmelder | altijd | ja | getest |
| `c-afgewezen` | Over je aanmelding | Aanmelding afgewezen. Na beoordeling | Aanmelder | altijd | ja | aangesloten, geen test |
| `c-niveau-omhoog` | Je bent nu {niveau} | Niveau omhoog. Na de herberekening | Creator | nee | ja | getest |
| `c-niveau-gevaar` | Je {niveau}-niveau staat onder druk | Niveau in gevaar. 14 dagen voor herberekening | Creator | alleen zonder push | ja | aangesloten, geen test |
| `c-niveau-omlaag` | Je niveau is aangepast naar {niveau} | Niveau omlaag. Na de herberekening | Creator | altijd | ja | aangesloten, geen test |
| `c-maandscore` | Je score over {maand} | Maandscore. Eerste werkdag van de maand | Creator | nee | ja | getest |
| `c-koppeling-verloopt` | Je {platform}-koppeling verloopt op {datum} | Koppeling verloopt binnenkort. 7 dagen vooraf | Eigenaar van het account | alleen zonder push | ja | getest |
| `c-koppeling-weg` | Koppel {platform} opnieuw | Koppeling verlopen of verbroken. Direct | Eigenaar van het account, ook de accountmanager | alleen zonder push | ja | aangesloten, geen test |
| `c-uitbetaling-gepland` | {bedrag} gaat vrijdag naar je rekening | Uitbetaling gepland. Bij Live: opeisbaar, mee in de eerstvolgende betaalrun (W7) | Creator | nee | ja | getest |
| `c-uitbetaling-verstuurd` | {bedrag} is naar je rekening gestuurd | Uitbetaling verstuurd. Na de betaalrun op vrijdag | Creator | altijd | ja | getest |
| `c-uitbetaling-mislukt` | Uitbetaling niet gelukt: {bedrag} | Uitbetaling mislukt. Na terugmelding van de betaalpartij | Creator, ook Financieel | altijd | ja | niet aangesloten |
| `c-gegevens-ontbreken` | Vul je uitbetaalgegevens in | Uitbetaalgegevens ontbreken. Bij Live en voor elke betaalrun | Creator | altijd | ja | getest |
| `c-gestopt` | Klus gestopt: {zaak} | Samenwerking geannuleerd (aan de creator). Na annuleren door ondernemer of team | Creator van de samenwerking | altijd | ja | getest |
| `c-zaak-afwezig` | Over het bezoek van {datum} | Niet verschenen: de zaak was er niet toen de creator kwam. Na vastleggen door het team | Creator van de samenwerking | altijd | ja | getest |

## Academy-deelnemer

| Sjabloon | Onderwerp | Wanneer | Ontvanger | Mail | Push | Status |
|---|---|---|---|---|---|---|
| `a-ingeschreven` | Je plek op {cursusdag} is zeker | Ingeschreven en betaald. Direct na betaling | Deelnemer (academybeheer in-app) | altijd | nee | getest |
| `a-wachtlijst` | Je staat op de wachtlijst voor {cursusdag} | Op wachtlijst. Bij inschrijven op een volle dag | Deelnemer | altijd | nee | getest |
| `a-plek-vrij` | Er is een plek vrij: betaal voor {tijd} | Plek vrij voor wachtlijst. Zodra een plek vrijkomt | Deelnemer | alleen zonder push | ja | getest |
| `a-herinnering` | {wanneer}: {cursusdag} in {plaats} | Herinnering 7 dagen en 1 dag vooraf. 7 dagen en 1 dag voor de cursusdag | Deelnemer | alleen zonder push | ja | getest |
| `a-gewijzigd` | Wijziging: {cursusdag} | Cursusdag gewijzigd of geannuleerd. Direct na de wijziging | Deelnemers en docent | altijd | ja | getest |
| `a-certificaat` | Je certificaat {nummer} staat klaar | Certificaat uitgereikt. Na het praktijkexamen | Deelnemer | altijd | nee | getest |
| `a-word-creator` | Word creator bij MEBRANDING | Uitnodiging creatorprofiel. Na uitreiking certificaat | Deelnemer met status Aanwezig | alleen zonder push | ja | getest |

## Team

| Sjabloon | Onderwerp | Wanneer | Ontvanger | Mail | Push | Status |
|---|---|---|---|---|---|---|
| `t-nieuw` | Nieuwe samenwerking: {zaak} | Nieuwe samenwerking (status 1). Direct | Accountmanager, collaborations.manage | in dagoverzicht | ja | getest |
| `t-zoeken-lang` | Nog geen creator: {samenwerking} | Langer dan [termijn] in Creator zoeken. Direct | collaborations.assign | in dagoverzicht | ja | getest |
| `t-geweigerd` | Geweigerd: {samenwerking} | Creator weigert of reageert niet. Direct | collaborations.assign, planning | in dagoverzicht | ja | getest |
| `t-bezoek-onbevestigd` | Bezoek morgen niet bevestigd: {zaak} | Bezoek morgen nog niet bevestigd. Direct | visits.plan | in dagoverzicht | ja | getest |
| `t-bezoek-gewijzigd` | Bezoek gewijzigd: {zaak} | Bezoek verplaatst of geannuleerd door creator of vestiging. Direct | Accountmanager | in dagoverzicht | ja | niet aangesloten |
| `t-niet-verschenen` | Niet verschenen: {samenwerking} | Niet verschenen vastgelegd. Direct | Accountmanager | in dagoverzicht | ja | getest |
| `t-content-laat` | Content te laat: {zaak} | Content niet binnen [termijn] na bezoek. Direct | Accountmanager | in dagoverzicht | ja | getest |
| `t-ter-controle` | Ter controle: {zaak} | Concept aangeleverd (status 7). Direct | content.review | in dagoverzicht | ja | getest |
| `t-controle-lang` | Controle loopt uit: {zaak} | Ter controle langer dan [termijn]. Direct | content.review | in dagoverzicht | ja | getest |
| `t-ondernemer-stil` | Wacht op ondernemer: {zaak} | Ondernemer (optie A) reageert niet binnen [termijn]. Direct | Accountmanager | in dagoverzicht | ja | niet aangesloten |
| `t-max-rondes` | Maximum rondes: {samenwerking} | Maximum feedbackrondes bereikt. Direct | Accountmanager | in dagoverzicht | ja | niet aangesloten |
| `t-link-ontbreekt` | Publicatielink ontbreekt: {aantal} samenwerkingen | Publicatielink ontbreekt na [termijn]. Direct | publications.manage | in dagoverzicht | ja | getest |
| `t-post-weg` | Post niet gevonden: {zaak} | Post niet gevonden in de meetperiode. Direct | content.review | in dagoverzicht | ja | getest |
| `t-reclamelabel` | Reclamelabel ontbreekt: {zaak} | Reclamelabel ontbreekt in live post. Direct | content.review, Super Admin | altijd | ja | niet aangesloten |
| `t-oordeel-laag` | Laag oordeel: {zaak} | Oordeel ondernemer lager dan [drempel]. Direct | Accountmanager, Super Admin | in dagoverzicht | ja | getest |
| `t-tegoed-niet-benut` | Tegoed niet benut: {aantal} ondernemers | Tegoed niet benut, einde maand nadert. Direct | Accountmanager | in dagoverzicht | ja | getest |
| `t-opgezegd` | Opgezegd: {zaak} | Abonnement opgezegd of afgewaardeerd. Direct | Accountmanager, Super Admin | in dagoverzicht | ja | niet aangesloten |
| `t-aanmelding` | Nieuwe aanmelding: {naam} | Nieuwe aanmelding creator. Direct | creators.screen | in dagoverzicht | ja | getest |
| `t-cijfers-handmatig` | Handmatige cijfers: {creator} | Handmatige cijfers ingediend. Direct | stats.correct | in dagoverzicht | ja | getest |
| `t-token` | Koppelingen: {aantal} verlopen of bijna verlopen | Token verloopt binnen 7 dagen of verlopen. Direct | integrations.view | in dagoverzicht | ja | getest |
| `t-sync` | Synchronisatie mislukt: {platform}, {aantal} accounts | Sync 3 keer mislukt voor één koppeling. Direct | integrations.view | in dagoverzicht | ja | niet aangesloten |
| `t-storing` | Storing: {platform} | Platformbrede storing of limiet boven [percentage]. Direct | integrations.manage, Super Admin | altijd | ja | niet aangesloten |
| `t-klassement` | Afwijking klassement: {naam} | Afwijking leaderboard. Direct | leaderboard.review | in dagoverzicht | ja | niet aangesloten |
| `t-academy` | Academy: {cursusdag} | Cursusdag vol, wachtlijstplek niet betaald, cursusdag onder minimum. Direct | academy.manage | in dagoverzicht | ja | getest |
| `t-factuur` | Openstaand: {nummer} | Factuur over vervaldatum, betaling mislukt. Direct | finance.view, finance.manage | in dagoverzicht | ja | getest |
| `t-vrijgave` | Betaalrun vrijdag: {aantal} vergoedingen | Vergoedingen klaar voor vrijgave. Direct | finance.manage | in dagoverzicht | ja | getest |
| `t-juridisch` | Voorwaarden niet geaccepteerd: {aantal} | Juridische tekst na [aantal] dagen niet geaccepteerd. Direct | businesses.manage | in dagoverzicht | ja | niet aangesloten |
| `t-rechten` | Je rechten zijn gewijzigd | Rechten van een medewerker gewijzigd. Direct | Betrokkene, Super Admin | altijd | nee | getest |
| `t-inloggen-als` | Inloggen als: {naam} | Inloggen als gestart. Direct | Super Admin | in dagoverzicht | ja | getest |
| `t-dagoverzicht` | Je dag bij MEBRANDING: {aantal} signalen | Dagelijkse samenvatting van teamsignalen die nog open staan. Werkdagen om 08:00 | Teamleden met signalen in de afgelopen 24 uur | altijd | nee | aangesloten, geen test |
| `t-kanaal-bericht` | Nieuw Instagram-bericht van {afzender} | Nieuw bericht op het eigen Instagram-account. Direct | Team met recht kanalen.beheren | nee | ja | getest |
| `t-kanaal-reactie` | Nieuwe reactie van {afzender} | Nieuwe reactie op een post van het eigen Instagram-account. Direct | Team met recht kanalen.beheren | nee | ja | getest |
| `t-kanaal-plaatsen` | Plaatsen op Instagram: {ontwerp} | Ontwerp uit MeStudio geplaatst op Instagram (of mislukt). Direct | Team met recht kanalen.beheren | nee | nee | getest |
| `t-kanaal-koppeling` | Koppel {platform} opnieuw | Koppeling van een eigen kanaal werkt niet meer. Direct | Team met recht kanalen.beheren | altijd | ja | getest |
