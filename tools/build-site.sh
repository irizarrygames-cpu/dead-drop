#!/bin/sh
# Builds the website into site/ (Cloudflare Pages: build command 'sh tools/build-site.sh', output folder 'site').
set -e
rm -rf site
mkdir -p site/.well-known
cp zombie.html site/index.html
cp privacy.html site/
cp -r fonts site/fonts
cp app/_headers app/*.* site/
cp app/.well-known/* site/.well-known/
