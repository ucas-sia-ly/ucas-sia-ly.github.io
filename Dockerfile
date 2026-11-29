# Keep Ruby and native build tools inside the preview image.
FROM ruby:3.3-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential git libssl-dev libyaml-dev pkg-config zlib1g-dev \
    && rm -rf /var/lib/apt/lists/*

# A separate Gemfile/lock stays in the image, never in the source checkout.
WORKDIR /opt/preview
COPY Gemfile ./
RUN bundle install --jobs 4 --retry 3
ENV BUNDLE_GEMFILE=/opt/preview/Gemfile
# Preserve _config_local.yml URL instead of Jekyll rewriting it to 0.0.0.0.
ENV JEKYLL_ENV=local

WORKDIR /site
EXPOSE 4000 35729
CMD ["bundle", "exec", "jekyll", "serve", "--config", "_config.yml,_config_local.yml", "--host", "0.0.0.0", "--livereload", "--livereload-port", "35729"]
