#!/bin/sh
# Runs each time the container starts.
set -e

# Render tells the app which port to listen on.
PORT="${PORT:-10000}"
sed -i "s/^Listen .*/Listen ${PORT}/" /etc/apache2/ports.conf
sed -i "s/<VirtualHost \*:[0-9]*>/<VirtualHost *:${PORT}>/" /etc/apache2/sites-available/000-default.conf

# Settings come from the host's environment variables, not a .env file.
php artisan config:cache
php artisan route:cache
php artisan migrate --force

# Render's free plan has no cron, so clear out unused sign-in tokens at each start instead.
php artisan tokens:prune-idle || true

# config:cache ran as root: let Apache's user write logs and caches.
chown -R www-data:www-data storage bootstrap/cache

exec apache2-foreground
