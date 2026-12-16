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

## Optional upscaled art

Players can turn on **Upscaled art (HD)** in the Game settings to see the
backgrounds, event CGs and character sprites upscaled 4x (2560×1920) with
Real-ESRGAN's anime model. The original images and composition are kept: they
are only enlarged, never cropped or redrawn. The upscaled set is not
distributed: it is generated from your own copy of the game, and the server
falls back to the standard images when it is not installed.

1. Generate the images with the asset builder, from the folder that holds
   `arc.sar`. Run step 1, then step 8. A GPU with Vulkan support is
   recommended; `realesrgan-ncnn-vulkan` is downloaded automatically.

   ```sh
   node tools/make-assets.ts "/path/to/Tsukihime/Game"
   ```

   Step 1 currently has to run on Windows: on Linux and macOS the archive
   extractor writes file names containing backslashes.

   The result is written to `public/static/jp/images_hd/` (about 600 webp
   files, `bg/`, `event/` and `tachi/`).

2. Copy that folder to the server and mount it read-only at
   `/usr/share/nginx/html/static/jp/images_hd`:

   ```sh
   docker run -p 8080:80 \
     -v tsukiweb_cache:/var/cache/nginx \
     -v /path/to/images_hd:/usr/share/nginx/html/static/jp/images_hd:ro \
     ghcr.io/<owner>/<repo>:latest
   ```

   The Unraid template has an **Upscaled art** path for this
   (default `/mnt/user/appdata/tsukiweb/images_hd`).

The setting can only be turned on when the server has the upscaled images.
