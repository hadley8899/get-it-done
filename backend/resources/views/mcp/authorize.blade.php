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
    <title>Connect to Get It Done</title>
</head>
<body>
<main>
    <h1>Connect {{ $client->name }} to Get It Done?</h1>
    <p>Signed in as <strong>{{ $user->email }}</strong>. It will be able to:</p>
    <ul>
        <li>Read your workspaces, boards, tasks, comments and knowledgebase</li>
        <li>Create, edit and move tasks, and add comments</li>
    </ul>
    <p class="muted">You will be sent back to {{ request()->query('redirect_uri', $client->redirect_uris[0] ?? '') }}</p>
    <p class="muted">Only continue if you started this yourself.</p>

    <div class="row">
        <form method="POST" action="{{ route('passport.authorizations.deny') }}">
            @csrf
            @method('DELETE')
            <input type="hidden" name="auth_token" value="{{ $authToken }}">
            <button type="submit">Cancel</button>
        </form>
        <form method="POST" action="{{ route('passport.authorizations.approve') }}">
            @csrf
            <input type="hidden" name="auth_token" value="{{ $authToken }}">
            <button type="submit" class="primary">Allow</button>
        </form>
    </div>

    <form method="POST" action="{{ route('oauth.logout') }}">
        @csrf
        <p><button type="submit" class="link">Not you? Sign out</button></p>
    </form>
</main>
</body>
</html>
