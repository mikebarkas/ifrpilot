# Drupal for the private live site: PHP and Apache, configured by environment
# variables (see README.md). Content, uploads and secrets are not in the image.

FROM php:8.5-apache AS base

# The extensions Drupal needs that the PHP image does not include
RUN set -eux; \
    build_deps='libfreetype-dev libjpeg62-turbo-dev libpng-dev libwebp-dev'; \
    apt-get update; \
    apt-get install -y --no-install-recommends \
      libfreetype6 libjpeg62-turbo libpng16-16t64 libwebp7 $build_deps; \
    docker-php-ext-configure gd --with-freetype --with-jpeg --with-webp; \
    docker-php-ext-install -j"$(nproc)" gd pdo_mysql; \
    apt-get purge -y --auto-remove $build_deps; \
    rm -rf /var/lib/apt/lists/*

WORKDIR /var/www/drupal

# Downloads core, contrib and vendor from the lock file
FROM base AS build
RUN apt-get update && apt-get install -y --no-install-recommends git unzip
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer
COPY composer.json composer.lock ./
RUN COMPOSER_ALLOW_SUPERUSER=1 composer install --no-dev --no-interaction --no-progress --optimize-autoloader
COPY . .
# File modes differ between machines (DDEV's sync makes some folders private)
RUN chmod -R u=rwX,go=rX .

FROM base
RUN set -eux; \
    mv "$PHP_INI_DIR/php.ini-production" "$PHP_INI_DIR/php.ini"; \
    { \
      echo 'memory_limit = 256M'; \
      echo '; Off, but still settable: Drupal sets it on each request'; \
      echo 'zend.assertions = 0'; \
    } > "$PHP_INI_DIR/conf.d/drupal.ini"; \
    a2enmod rewrite; \
    sed -i 's#/var/www/html#/var/www/drupal/web#' /etc/apache2/sites-available/000-default.conf

# The code belongs to root, so the web server cannot change it
COPY --from=build /var/www/drupal ./

# The only folder the web server writes to; mount a volume here
RUN install -d -o www-data -g www-data web/sites/default/files
