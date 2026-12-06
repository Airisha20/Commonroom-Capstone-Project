const assert = require('node:assert/strict');
const fs = require('node:fs');
const fsp = require('node:fs/promises');
const { once } = require('node:events');
const { test } = require('node:test');
const express = require('express');
const sharp = require('sharp');
const upload = require('../middleware/upload');
const { asyncHandler } = require('../utils/http');

function createApp(createdPaths) {
  const app = express();
  app.post('/upload', ...upload.single('image'), asyncHandler(async (req, res) => {
    createdPaths.push(req.file.path);
    const contents = await fsp.readFile(req.file.path);
    const metadata = await sharp(contents, { animated: true }).metadata();
    const result = { format: metadata.format, pages: metadata.pages || 1, size: req.file.size };
    res.status(201).json(result);
  }));
  app.use((err, req, res, next) => {
    if (req.file) createdPaths.push(req.file.path);
    res.status(err.status || 500).json({
      message: err.message,
      temporaryFileRemains: req.file ? fs.existsSync(req.file.path) : false,
    });
  });
  return app;
}

async function startServer(t) {
  const createdPaths = [];
  const server = createApp(createdPaths).listen(0);
  await once(server, 'listening');
  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
    });
    for (const filePath of new Set(createdPaths)) {
      try {
        await fsp.unlink(filePath);
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
    }
  });
  return { baseUrl: `http://127.0.0.1:${server.address().port}` };
}

async function postImage(baseUrl, buffer, mimeType, filename) {
  const form = new FormData();
  form.append('image', new Blob([buffer], { type: mimeType }), filename);
  const response = await fetch(`${baseUrl}/upload`, { method: 'POST', body: form });
  return { status: response.status, body: await response.json() };
}

async function makeImage(format, width = 1, height = 1) {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 120, g: 40, b: 80, alpha: 1 },
    },
  })[format]().toBuffer();
}

test('supported image formats are decoded and re-encoded', async (t) => {
  const { baseUrl } = await startServer(t);
  const formats = [
    ['jpeg', 'image/jpeg'],
    ['png', 'image/png'],
    ['webp', 'image/webp'],
    ['gif', 'image/gif'],
  ];

  for (const [format, mimeType] of formats) {
    const result = await postImage(baseUrl, await makeImage(format), mimeType, `sample.${format}`);
    assert.equal(result.status, 201, `${format}: ${result.body.message}`);
    assert.equal(result.body.format, format);
    assert.ok(result.body.size > 0 && result.body.size <= 2 * 1024 * 1024);
  }
});

test('animated GIFs retain their frames after sanitization', async (t) => {
  const { baseUrl } = await startServer(t);
  const pixels = Buffer.from([255, 0, 0, 255, 0, 0, 255, 255]);
  const gif = await sharp(pixels, { raw: { width: 1, height: 2, channels: 4, pageHeight: 1 } })
    .gif({ delay: [100, 100], loop: 0 })
    .toBuffer();

  const result = await postImage(baseUrl, gif, 'image/gif', 'animated.gif');
  assert.equal(result.status, 201, result.body.message);
  assert.equal(result.body.format, 'gif');
  assert.equal(result.body.pages, 2);
});

test('mismatched and undecodable uploads are rejected and temporary files removed', async (t) => {
  const { baseUrl } = await startServer(t);
  const png = await makeImage('png');

  const mismatched = await postImage(baseUrl, png, 'image/jpeg', 'spoofed.jpg');
  assert.equal(mismatched.status, 400);
  assert.equal(mismatched.body.temporaryFileRemains, false);

  const undecodable = await postImage(baseUrl, Buffer.from('not an image'), 'image/png', 'invalid.png');
  assert.equal(undecodable.status, 400);
  assert.equal(undecodable.body.temporaryFileRemains, false);

  const oversizedDimensions = await postImage(baseUrl, await makeImage('png', 8193, 1), 'image/png', 'too-wide.png');
  assert.equal(oversizedDimensions.status, 400);
  assert.equal(oversizedDimensions.body.temporaryFileRemains, false);
});
