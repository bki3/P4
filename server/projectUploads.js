const express = require('express')
const multer = require('multer')
const sharp = require('sharp')
const path = require('node:path')
const { mkdir, writeFile } = require('node:fs/promises')
const { randomBytes } = require('node:crypto')
const { rateLimit } = require('express-rate-limit')

// Uploaded files are stored locally on your computer.
const uploadDirectory = path.join(
  __dirname,
  'storage',
  'project-uploads',
)

const imageLimit = 5 * 1024 * 1024
const documentLimit = 10 * 1024 * 1024

const mediaName = /^[a-f0-9]{64}\.(webp|pdf)$/

// Mount this router AFTER the admin login guard.
function createProjectUploadsRouter() {
  const router = express.Router()

  const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    keyGenerator: (req) => String(req.admin._id),
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      message: 'Too many uploads. Try again in 15 minutes.',
    },
  })

  function parser(maxBytes) {
    return multer({
      storage: multer.memoryStorage(),
      limits: {
        fileSize: maxBytes,
        files: 1,
        fields: 0,
        parts: 2,
        fieldNameSize: 40,
        headerPairs: 100,
      },
    }).single('file')
  }

  function receive(parse) {
    return (req, res, next) => {
      if (!req.is('multipart/form-data')) {
        return res.status(415).json({
          message: 'Choose a file to upload.',
        })
      }

      parse(req, res, (error) => {
        if (error) {
          const tooLarge = error.code === 'LIMIT_FILE_SIZE'

          return res.status(tooLarge ? 413 : 400).json({
            message: tooLarge
              ? 'The file is too large. Images: 5 MB maximum. PDFs: 10 MB maximum.'
              : 'Upload one file using the file picker.',
          })
        }

        if (!req.file?.buffer?.length) {
          return res.status(400).json({
            message: 'Choose a non-empty file.',
          })
        }

        next()
      })
    }
  }

  // POST /api/admin/uploads/image
  router.post(
    '/image',
    limiter,
    receive(parser(imageLimit)),
    async (req, res) => {
      let data

      try {
        const image = sharp(req.file.buffer, {
          limitInputPixels: 40000000,
          failOn: 'warning',
        })

        const metadata = await image.metadata()

        if (
          !['jpeg', 'png', 'webp'].includes(metadata.format) ||
          (metadata.pages || 1) > 1
        ) {
          return res.status(400).json({
            message: 'Choose a still JPG, PNG, or WebP image.',
          })
        }

        // Convert the image into a resized WebP file.
        data = await image
          .rotate()
          .resize({
            width: 2400,
            height: 2400,
            fit: 'inside',
            withoutEnlargement: true,
          })
          .webp({ quality: 85 })
          .toBuffer()
      } catch {
        return res.status(400).json({
          message:
            'The image could not be read. Choose a valid JPG, PNG, or WebP under 5 MB and 40 megapixels.',
        })
      }

      try {
        const filename =
          `${randomBytes(32).toString('hex')}.webp`

        await mkdir(uploadDirectory, { recursive: true })

        await writeFile(
          path.join(uploadDirectory, filename),
          data,
          { flag: 'wx' },
        )

        return res.status(201).json({
          uploaded: true,
          kind: 'image',
          url: `/api/media/${filename}`,
          size: data.length,
        })
      } catch {
        console.error('Could not store project image.')

        return res.status(503).json({
          message:
            'The image upload could not be confirmed. Try again.',
        })
      }
    },
  )

  // POST /api/admin/uploads/document
  router.post(
    '/document',
    limiter,
    receive(parser(documentLimit)),
    async (req, res) => {
      const data = req.file.buffer

      // Basic PDF structure checks.
      const validHeader = /^%PDF-\d\.\d/.test(
        data.subarray(0, 8).toString('ascii'),
      )

      const validEnding = /%%EOF[\s\x00]*$/.test(
        data.subarray(-2048).toString('latin1'),
      )

      if (!validHeader || !validEnding) {
        return res.status(400).json({
          message: 'Choose a PDF document under 10 MB.',
        })
      }

      try {
        const filename =
          `${randomBytes(32).toString('hex')}.pdf`

        await mkdir(uploadDirectory, { recursive: true })

        await writeFile(
          path.join(uploadDirectory, filename),
          data,
          { flag: 'wx' },
        )

        return res.status(201).json({
          uploaded: true,
          kind: 'document',
          url: `/api/media/${filename}`,
          size: data.length,
        })
      } catch {
        console.error('Could not store project PDF.')

        return res.status(503).json({
          message:
            'The PDF upload could not be confirmed. Try again.',
        })
      }
    },
  )

  return router
}

// Serve uploaded images and PDF downloads.
function createProjectMediaRouter() {
  const router = express.Router()

  router.get('/:filename', (req, res, next) => {
    const { filename } = req.params

    if (!mediaName.test(filename)) {
      return res.status(404).json({
        message: 'File not found.',
      })
    }

    res.set('X-Content-Type-Options', 'nosniff')

    res.set(
      'Content-Security-Policy',
      "default-src 'none'; sandbox",
    )

    res.set('Cache-Control', 'no-store')

    if (filename.endsWith('.pdf')) {
      res.attachment('project-document.pdf')
      res.type('application/pdf')
    } else {
      res.type('image/webp')
    }

    return res.sendFile(
      filename,
      {
        root: uploadDirectory,
        dotfiles: 'deny',
      },
      (error) => {
        if (!error) return

        if (res.headersSent) {
          return next(error)
        }

        if (error.code === 'ENOENT' || error.status === 404) {
          return res.status(404).json({
            message: 'File not found.',
          })
        }

        next(error)
      },
    )
  })

  return router
}

module.exports = {
  createProjectUploadsRouter,
  createProjectMediaRouter,
}