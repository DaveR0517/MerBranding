<?php

namespace App\Models;

use App\Models\Concerns\HeeftHerinneringen;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Creator extends Model
{
    use HeeftHerinneringen;

    protected $fillable = ['user_id', 'level', 'kind', 'niches', 'birthdate', 'city', 'instagram', 'tiktok', 'vat_status', 'payout_details', 'status'];

    protected $hidden = ['payout_details'];

    protected function casts(): array
    {
        return ['niches' => 'array', 'birthdate' => 'date', 'payout_details' => 'encrypted'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function profiel(): HasOne
    {
        return $this->hasOne(CreatorProfiel::class);
    }

    /** Creators met een afgeronde welkom-wizard (App\Services\Welkomwizard): alleen zij kunnen worden uitgenodigd. */
    public function scopeWizardAf(Builder $query): Builder
    {
        return $query->whereHas('profiel', fn ($q) => $q->whereNotNull('wizard_af_at'));
    }

    public function collaborations(): HasMany
    {
        return $this->hasMany(Collaboration::class);
    }

    public function invitations(): HasMany
    {
        return $this->hasMany(Invitation::class);
    }

    public function payouts(): HasMany
    {
        return $this->hasMany(Payout::class);
    }

    public function levelName(): string
    {
        return config("mebranding.levels.{$this->level}.name", ucfirst($this->level));
    }

    public function age(): ?int
    {
        return $this->birthdate?->age;
    }

    /** Alleen Platinum en Elite krijgen een vergoeding. */
    public function feeCents(): int
    {
        return (int) config("mebranding.levels.{$this->level}.fee_cents", 0);
    }

    /** Wat de creator per samenwerking krijgt, zoals op het overzicht en in de welkom-wizard. */
    public function beloning(): string
    {
        return $this->feeCents() > 0 ? 'Gratis bezoek en € '.number_format($this->feeCents() / 100, 0, ',', '.').' per samenwerking' : 'Gratis bezoek per samenwerking';
    }

    public function points(): int
    {
        return (int) config("mebranding.levels.{$this->level}.points", 0);
    }
}
