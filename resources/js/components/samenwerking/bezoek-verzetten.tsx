import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Datum en tijd voor een datetime-local-veld, in Nederlandse tijd: de server leest het veld ook zo. */
function invoerWaarde(iso: string | null): string {
    if (!iso) {
        return '';
    }
    const d = Object.fromEntries(
        new Intl.DateTimeFormat('en-GB', {
            timeZone: 'Europe/Amsterdam',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit',
            hourCycle: 'h23',
        })
            .formatToParts(new Date(iso))
            .map((p) => [p.type, p.value]),
    );

    return `${d.year}-${d.month}-${d.day}T${d.hour}:${d.minute}`;
}

/**
 * Bezoek verzetten door de ondernemer of het team (status 4). De ondernemer kiest binnen de bezoektijden van de vestiging,
 * het team mag elk moment kiezen en geeft altijd een reden. De andere partijen krijgen bericht (o-/c-/t-bezoek-gewijzigd).
 */
export function BezoekVerzetten({
    url,
    visitAt,
    team = false,
}: {
    url: string;
    visitAt: string | null;
    team?: boolean;
}) {
    const [open, setOpen] = useState(false);
    const form = useForm<{ moment: string; reason: string }>({
        moment: invoerWaarde(visitAt),
        reason: '',
    });
    const errors = form.errors as Record<string, string | undefined>;

    function versturen(e: FormEvent) {
        e.preventDefault();
        form.post(url, {
            preserveScroll: true,
            onSuccess: () => {
                setOpen(false);
                form.reset('reason');
            },
        });
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline">Bezoek verzetten</Button>
            </DialogTrigger>
            <DialogContent>
                <form onSubmit={versturen} className="space-y-4">
                    <DialogHeader>
                        <DialogTitle>Bezoek verzetten</DialogTitle>
                        <DialogDescription>
                            {team
                                ? 'Kies het nieuwe moment. De creator en de zaak krijgen direct bericht.'
                                : 'Kies een nieuw moment binnen de bezoektijden van de vestiging. De creator en MEBRANDING krijgen direct bericht.'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-2">
                        <Label htmlFor="verzet-moment">
                            Nieuw moment (Nederlandse tijd)
                        </Label>
                        <Input
                            id="verzet-moment"
                            type="datetime-local"
                            step={1800}
                            required
                            value={form.data.moment}
                            onChange={(e) =>
                                form.setData('moment', e.target.value)
                            }
                            aria-invalid={!!errors.moment}
                        />
                        <InputError message={errors.moment ?? errors.status} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="verzet-reden">
                            Reden{team ? '' : ' (optioneel)'}
                        </Label>
                        <textarea
                            id="verzet-reden"
                            rows={3}
                            maxLength={500}
                            required={team}
                            value={form.data.reason}
                            onChange={(e) =>
                                form.setData('reason', e.target.value)
                            }
                            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-base shadow-xs md:text-sm"
                            aria-invalid={!!errors.reason}
                        />
                        <InputError message={errors.reason} />
                    </div>
                    <DialogFooter className="gap-2">
                        <DialogClose asChild>
                            <Button type="button" variant="outline">
                                Terug
                            </Button>
                        </DialogClose>
                        <Button type="submit" disabled={form.processing}>
                            Verzetten
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
