#!/bin/bash
# ────────────────────────────────────────────────────────────────────────────
# Let's Encrypt / Certbot Initialization Script
# This script sets up your free HTTPS certificates using Docker Compose.
# ────────────────────────────────────────────────────────────────────────────

if ! [ -x "$(command -v docker)" ]; then
  echo 'Error: docker is not installed.' >&2
  exit 1
fi

if ! [ -f .env ]; then
  echo "Error: .env file not found. Please copy .env.example to .env and set your DOMAIN_NAME." >&2
  exit 1
fi

# Load environment variables
source .env

if [ -z "$DOMAIN_NAME" ] || [ "$DOMAIN_NAME" == "your-domain.duckdns.org" ]; then
  echo "Error: DOMAIN_NAME in .env is not set correctly. Please edit .env to add your actual domain." >&2
  exit 1
fi

if [ -z "$LETSENCRYPT_EMAIL" ] || [ "$LETSENCRYPT_EMAIL" == "your-email@example.com" ]; then
  echo "Error: LETSENCRYPT_EMAIL in .env is not set correctly." >&2
  exit 1
fi

# Inject domain into nginx.conf
echo "Injecting $DOMAIN_NAME into nginx/nginx.conf..."
sed -i "s/YOUR_DOMAIN/$DOMAIN_NAME/g" nginx/nginx.conf

rsa_key_size=4096
data_path="./certbot"
email="$LETSENCRYPT_EMAIL"
domain="$DOMAIN_NAME"

if [ -d "$data_path/conf/live/$domain" ]; then
  read -p "Existing data found for $domain. Continue and replace existing certificate? (y/N) " decision
  if [ "$decision" != "Y" ] && [ "$decision" != "y" ]; then
    exit
  fi
fi

echo "### Downloading recommended TLS parameters ..."
mkdir -p "$data_path/conf"
curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot-nginx/certbot_nginx/_internal/tls_configs/options-ssl-nginx.conf > "$data_path/conf/options-ssl-nginx.conf"
curl -s https://raw.githubusercontent.com/certbot/certbot/master/certbot/certbot/ssl-dhparams.pem > "$data_path/conf/ssl-dhparams.pem"
echo

echo "### Creating dummy certificate for $domain ..."
path="/etc/letsencrypt/live/$domain"
mkdir -p "$data_path/conf/live/$domain"
docker compose run --rm --entrypoint "\
  openssl req -x509 -nodes -newkey rsa:$rsa_key_size -days 1\
    -keyout '$path/privkey.pem' \
    -out '$path/fullchain.pem' \
    -subj '/CN=localhost'" certbot
echo

echo "### Starting nginx ..."
docker compose up --force-recreate -d nginx
echo

echo "### Deleting dummy certificate for $domain ..."
docker compose run --rm --entrypoint "\
  rm -Rf /etc/letsencrypt/live/$domain && \
  rm -Rf /etc/letsencrypt/archive/$domain && \
  rm -Rf /etc/letsencrypt/renewal/$domain.conf" certbot
echo

echo "### Requesting Let's Encrypt certificate for $domain ..."
docker compose run --rm --entrypoint "\
  certbot certonly --webroot -w /var/www/certbot \
    -d $domain \
    --email $email \
    --rsa-key-size $rsa_key_size \
    --agree-tos \
    --force-renewal" certbot
echo

echo "### Reloading nginx ..."
docker compose exec nginx nginx -s reload

echo "### Done! Your application should now be secure."
