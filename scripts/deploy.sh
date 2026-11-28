#!/bin/bash
set -euo pipefail

TARGET="${1:-dev}"

restore_env() {
	if [ -f .env ]; then
		sed -i '' 's/PUBLIC_MODE=prod/PUBLIC_MODE=dev/' .env
	fi
}
trap restore_env EXIT

if [ -f .env ]; then
	sed -i '' 's/PUBLIC_MODE=dev/PUBLIC_MODE=prod/' .env
fi

npm run build

rm -rf functions/build
cp -R build functions/build
if [ -f .env ]; then
	cp .env functions/.env
fi

if [ "$TARGET" = "prod" ]; then
	firebase deploy --only functions,hosting
elif [ "$TARGET" = "dev" ]; then
	firebase deploy --only functions
	firebase hosting:channel:deploy dev --expires 30d
else
	echo "Usage: $0 [dev|prod]" >&2
	exit 1
fi
