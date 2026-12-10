#!/usr/bin/env bash
set -euo pipefail

# Safely adds 301 redirect from https://mythoslane.com -> https://www.mythoslane.com
# without overwriting existing Let's Encrypt Certbot SSL certificates.

NGINX_CONF="/etc/nginx/sites-available/mythoslane"

if [ ! -f "$NGINX_CONF" ]; then
  echo "Error: $NGINX_CONF not found."
  exit 1
fi

cp "$NGINX_CONF" "${NGINX_CONF}.bak.$(date +%s)"

python3 - <<'PY'
import re
from pathlib import Path

conf_path = Path("/etc/nginx/sites-available/mythoslane")
text = conf_path.read_text()

# Split mythoslane.com out of existing server blocks if combined with www.mythoslane.com
updated = re.sub(
    r"server_name\s+mythoslane\.com\s+www\.mythoslane\.com\s*;",
    "server_name www.mythoslane.com;",
    text,
)
updated = re.sub(
    r"server_name\s+www\.mythoslane\.com\s+mythoslane\.com\s*;",
    "server_name www.mythoslane.com;",
    updated,
)

redirect_marker = "# BEGIN_NON_WWW_REDIRECT"
if redirect_marker not in updated:
    redirect_block = """
# BEGIN_NON_WWW_REDIRECT
server {
    listen 80;
    listen [::]:80;
    server_name mythoslane.com;
    return 301 https://www.mythoslane.com$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    server_name mythoslane.com;

    ssl_certificate /etc/letsencrypt/live/mythoslane.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/mythoslane.com/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    return 301 https://www.mythoslane.com$request_uri;
}
# END_NON_WWW_REDIRECT
"""
    updated = updated.rstrip() + "\n" + redirect_block

conf_path.write_text(updated)
print("Updated Nginx config successfully.")
PY

nginx -t
systemctl reload nginx
echo "Nginx reloaded with 301 redirect: mythoslane.com -> www.mythoslane.com"
