<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Mislukte synchronisaties op rij per koppeling: bij het ingestelde aantal krijgt het team t-sync. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('social_accounts', fn (Blueprint $table) => $table->unsignedSmallInteger('sync_fouten')->default(0)->after('last_error'));
    }

    public function down(): void
    {
        Schema::table('social_accounts', fn (Blueprint $table) => $table->dropColumn('sync_fouten'));
    }
};
