<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <style>
        :root { color-scheme: light dark; }
        body { font-family: system-ui, sans-serif; margin: 0; min-height: 100vh; display: grid; place-items: center; background: Canvas; color: CanvasText; }
        main { width: min(22rem, 90vw); border: 1px solid color-mix(in srgb, CanvasText 18%, transparent); border-radius: 12px; padding: 1.75rem; }
        h1 { font-size: 1.25rem; margin: 0 0 1rem; }
        p, li { font-size: .9rem; line-height: 1.5; }
        label { display: block; font-size: .85rem; margin-bottom: .75rem; }
        input { box-sizing: border-box; width: 100%; margin-top: .25rem; padding: .55rem; font: inherit; }
        button { width: 100%; padding: .6rem; font: inherit; border-radius: 8px; border: 1px solid #888; background: transparent; color: inherit; cursor: pointer; }
        button.primary { background: #1976d2; border-color: #1976d2; color: #fff; }
        .row { display: flex; gap: .75rem; } .row form { flex: 1; }
        .error { color: #d32f2f; } .muted { opacity: .7; word-break: break-all; }
        .link { width: auto; border: 0; padding: 0; text-decoration: underline; font-size: .85rem; }
    </style>
    <title>Sign in - Get It Done</title>
</head>
<body>
<main>
    <h1>Sign in to Get It Done</h1>
    @if (session('signedIn'))
        <p>You are signed in. Go back to your assistant and start connecting again.</p>
    @else
        @error('email') <p class="error">{{ $message }}</p> @enderror
        <form method="POST" action="{{ route('oauth.login') }}">
            @csrf
            <label>Email <input type="email" name="email" value="{{ old('email') }}" autocomplete="username" required autofocus></label>
            <label>Password <input type="password" name="password" autocomplete="current-password" required></label>
            @error('code') <p class="error">{{ $message }}</p> @enderror
            <label>Two-factor code, if you use one <input type="text" name="code" autocomplete="one-time-code"></label>
            <button type="submit" class="primary">Sign in</button>
        </form>
    @endif
</main>
</body>
</html>
