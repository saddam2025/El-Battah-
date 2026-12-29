# Winter journey

A static React/Vite winter story. The approved character is served as a stacked
alpha video and an idle still from `public/character/video-v1/`, through
`public/character/manifest.json`. The older WebP frames remain local source
material and are excluded from the production build.
No preview query is needed.

## Personalize

Edit `src/data/content.js`. The `trees` entries are in journey order.

- First tree: set `title` and `text` for the letter.
- Second tree: set `title` and `caption` for the memory.
- Third tree: set `title` and `text` for the wish.
- Fourth tree: set `title` and `text`, plus `finalHeading` for the reveal.

Replace the null fields with your own Arabic text. The interface shows placeholders
until you fill them in.

Add these files under `public/`:

| File | Format | Purpose |
| --- | --- | --- |
| `photos/memory.webp` | WebP image | Second tree photo |
| `photos/final.webp` | WebP image | Final reveal photo |
| `audio/voice-message.mp3` | MP3 recording | Final voice message and decoded waveform |
| `audio/ambient.mp3` | MP3 audio | Ambient loop, already included and replaceable |

After adding the files, set `paths.memoryPhoto` to `/photos/memory.webp`,
`paths.finalPhoto` to `/photos/final.webp`, and `paths.voice` to
`/audio/voice-message.mp3` in `content.js`. Track the files with Git so they
are included in the deployment. You can use other browser-supported formats
by setting the corresponding paths. Missing photos and voice recordings show placeholders. The ambient loop
starts only after the welcome button is pressed and ducks while the voice plays.

## Run locally

```sh
npm install
npm run dev
npm run build
npm test
npm run verify:build
```

The build omits development previews, retired tree prototypes, and individual
character frames. The verification command checks the video and still in
`dist/` and reports uncompressed build sizes. To regenerate the video locally,
run `python analysis/build_stacked_video.py` and
`python analysis/build_stacked_video.py --mobile` with Pillow and FFmpeg installed.
Serve `dist/` from a static web host when ready.
