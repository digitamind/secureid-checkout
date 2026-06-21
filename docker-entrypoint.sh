#!/bin/sh
set -e

export API_BASE_URL="${API_BASE_URL:-}"
export HOME_URL="${HOME_URL:-/}"
export MERCHANT_REDIRECT_DELAY_MS="${MERCHANT_REDIRECT_DELAY_MS:-4000}"
export CYBERSOURCE_SCRIPT_URL="${CYBERSOURCE_SCRIPT_URL:-}"

envsubst '$API_BASE_URL $HOME_URL $MERCHANT_REDIRECT_DELAY_MS $CYBERSOURCE_SCRIPT_URL' \
  < /etc/nginx/templates/config.json.template \
  > /usr/share/nginx/html/config.json

exec "$@"
