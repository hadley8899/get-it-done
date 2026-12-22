#!/usr/bin/env sh
set -eu

cd /var/www/html

if [ ! -f .env ]; then
  cp .env.example .env
fi

# Reconcile the mounted vendor directory with the lockfile after a checkout or pull.
composer install --no-interaction --prefer-dist

if ! grep -q "^APP_KEY=base64:" .env; then
  php artisan key:generate --force
fi

php artisan migrate --force

if [ ! -f storage/oauth-private.key ] || [ ! -f storage/oauth-public.key ]; then
  php artisan passport:keys --force
fi

chmod 600 storage/oauth-private.key storage/oauth-public.key

# `artisan tinker` always exits non-zero when the snippet calls exit(), so
# checks print a marker and we grep for it instead of relying on exit codes.
tinker_says_yes() {
  php artisan tinker --execute="$1" 2>/dev/null | grep -q "__YES__"
}

if ! tinker_says_yes "try { app(\Laravel\Passport\ClientRepository::class)->personalAccessClient(config('auth.guards.api.provider')); echo '__YES__'; } catch (\RuntimeException \$e) {}"; then
  php artisan passport:client --personal --name="Get It Done Personal Access Client" --no-interaction
fi

# Passport v13 client_credentials check can reject bearer auth when
# oauth_client_id and oauth_user_id are the same string value ("1").
# Ensure we have a newer personal access client id than 1 for local setup.
if tinker_says_yes "echo \Laravel\Passport\Client::query()->where('personal_access_client', 1)->max('id') == 1 ? '__YES__' : '';"; then
  php artisan passport:client --personal --name="Get It Done Personal Access Client 2" --no-interaction
fi

# Artisan's .env reload mode filters inherited environment variables from the
# HTTP server process. Keep the Compose-provided database and URL settings.
exec php \
  -d upload_max_filesize=64M \
  -d post_max_size=64M \
  -d max_file_uploads=30 \
  artisan serve --host=0.0.0.0 --port=8000 --no-reload
