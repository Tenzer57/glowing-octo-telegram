# Depth Dot Wavy Visualizer

A browser-based audio visualizer with:

- Deep, dot-textured wave field animation.
- Multiple color palettes and distortion controls.
- Music reactivity from mic input, uploaded audio files, or tab-audio capture.
- Fullscreen mode and on-canvas PNG export.
- Generated image mode + uploaded image mode, both resized/cropped to **16:9** and distorted by music.

## Run

Because this uses ES modules and browser media APIs, run with a local web server:

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.
