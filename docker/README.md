# Docker deployment

All commands below must be run from this `docker/` directory.

## Docker Compose (recommended)

```sh
docker compose up -d --build
```

A version tag or commit hash can be specified:

```sh
VERSION=latest docker compose up -d --build
VERSION=v0.3.0 docker compose up -d --build
VERSION=da4ea4f docker compose up -d --build
```

## Docker CLI

```sh
docker build -t tsukiweb .
docker run -p 8080:80 tsukiweb
```

A version tag or commit hash can be specified as a build argument:

```sh
docker build --build-arg VERSION=latest -t tsukiweb .
docker build --build-arg VERSION=v0.3.0 -t tsukiweb .
docker build --build-arg VERSION=da4ea4f -t tsukiweb .
```

Navigate to http://localhost:8080 after deploying the container.

## Building from this repository (forks)

The `Dockerfile` above always clones the upstream repository. To build an image
from the code in this repository instead, including a fork's own changes, use
`Dockerfile.source` from the repository root:

```sh
git submodule update --init --recursive
docker build -f docker/Dockerfile.source -t tsukiweb .
docker run -p 8080:80 tsukiweb
```

## Prebuilt images (GitHub Container Registry)

The `Publish container image` workflow (`.github/workflows/docker-publish.yml`)
builds `Dockerfile.source` for `linux/amd64` and `linux/arm64` and pushes it to
`ghcr.io/<owner>/<repo>` on every push to `main`, on `v*` tags, and on manual
runs. Tags: `latest` (default branch), `X.Y.Z` and `X.Y` (version tags) and
`sha-<commit>`.

```sh
docker run -p 8080:80 -v tsukiweb_cache:/var/cache/nginx ghcr.io/<owner>/<repo>:latest
```

New packages on GHCR are private. Make the package public in its settings on
GitHub, or log in to `ghcr.io` with a personal access token, before pulling.

## Unraid

`unraid/tsukiweb.xml` is an Unraid container template for the prebuilt image.
