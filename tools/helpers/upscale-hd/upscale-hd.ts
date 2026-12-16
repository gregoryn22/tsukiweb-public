import fs from 'fs/promises'
import path from 'path'
import sharp from 'sharp'
import type { Executable } from '@tsukiweb/common/tools/orchestrator/external-tools.ts'
import { listFilesRecursive } from '@tsukiweb/common/tools/utils/fs-utils.ts'
import { logger } from '@tsukiweb/common/tools/utils/logger.ts'
import { runCommand } from '@tsukiweb/common/tools/utils/process-utils.ts'
import { mapConcurrent } from '@tsukiweb/common/tools/utils/utils.ts'

const CONCURRENCY = 8

/**
 * Upscale the prepared original images (bg, event, tachi) with
 * realesrgan-ncnn-vulkan, then save them as webp for the optional
 * "Upscaled art" setting.
 * Sprites keep their transparency: realesrgan-ncnn-vulkan upscales the alpha
 * channel of PNG files as well.
 * @param realesrgan realesrgan-ncnn-vulkan executable
 * @param args model and scale arguments
 * @param inputDir prepared images (one sub-folder per image category)
 * @param upscaledDir intermediate PNG output
 * @param outputDir final webp output (static/jp/images_hd)
 * @param quality webp quality
 */
export async function upscaleHdImages(
  realesrgan: Executable,
  args: readonly string[],
  inputDir: string,
  upscaledDir: string,
  outputDir: string,
  quality: number,
): Promise<void> {
  const categories = (await fs.readdir(inputDir, { withFileTypes: true }))
    .filter(entry => entry.isDirectory())
    .map(entry => entry.name)

  // realesrgan-ncnn-vulkan only reads flat folders, so run it once per category
  for (const [index, category] of categories.entries()) {
    const output = path.join(upscaledDir, category)
    await fs.mkdir(output, { recursive: true })
    logger.progress(inputDir, `Upscaling ${category} (${index + 1}/${categories.length})...`)
    await runCommand(realesrgan.command,
      ['-i', path.join(inputDir, category), '-o', output, ...args, '-f', 'png'],
      { cwd: realesrgan.cwd, quiet: true })
  }

  const files = (await listFilesRecursive(upscaledDir)).filter(file => file.endsWith('.png'))
  let saved = 0
  await mapConcurrent(files, CONCURRENCY, async relativePath => {
    const parsed = path.parse(relativePath)
    const output = path.join(outputDir, parsed.dir, `${parsed.name}.webp`)
    await fs.mkdir(path.dirname(output), { recursive: true })
    await sharp(path.join(upscaledDir, relativePath), { limitInputPixels: false })
      .webp({ quality, effort: 4 })
      .toFile(output)
    logger.progress(inputDir, `Saving upscaled images: ${++saved}/${files.length}`)
  })
  logger.finish(inputDir, `Saved ${saved} upscaled images in ${outputDir}`)
}
