<?php

use App\Http\Middleware\StrictTransportSecurity;

test('hsts staat in productie op https, op website en portaal', function () {
    app()->detectEnvironment(fn () => 'production');

    $this->get('https://mebranding.test/')
        ->assertHeader('Strict-Transport-Security', StrictTransportSecurity::WAARDE);
    $this->get('https://app.mebranding.test/login')
        ->assertHeader('Strict-Transport-Security', StrictTransportSecurity::WAARDE);
});

test('geen hsts over http of buiten productie', function () {
    app()->detectEnvironment(fn () => 'production');
    $this->get('http://mebranding.test/')->assertHeaderMissing('Strict-Transport-Security');

    app()->detectEnvironment(fn () => 'local');
    $this->get('https://mebranding.test/')->assertHeaderMissing('Strict-Transport-Security');
});
