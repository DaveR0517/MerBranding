<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Welkom-wizard voor creators (App\Services\Welkomwizard): de stap waar de creator is, het antwoord op
 * "Heb je al eens gefilmd voor een bedrijf?" en wanneer de wizard af was (pas dan in de matchlijst).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('creator_profiles', function (Blueprint $table) {
            $table->unsignedTinyInteger('wizard_stap')->default(0)->after('portfolio_links'); // 0 welkom tot 4 klaar
            $table->string('ervaring', 10)->nullable()->after('wizard_stap'); // nee, beetje, ja
            $table->dateTime('wizard_af_at')->nullable()->after('ervaring');
        });
    }

    public function down(): void
    {
        Schema::table('creator_profiles', fn (Blueprint $table) => $table->dropColumn(['wizard_stap', 'ervaring', 'wizard_af_at']));
    }
};
