# Depth Dot Wavy Visualizer

A browser-based audio visualizer with:

- Deep, dot-textured wave field animation.
- Multiple color palettes and distortion controls.
- Music reactivity from mic input, uploaded audio files, or tab-audio capture.
- Fullscreen mode and on-canvas PNG export.
- Generated image mode + uploaded image mode, both resized/cropped to **16:9** and distorted by music.

## Quick Start (Beginner Friendly)

> Do **not** run `bash` inside Windows Command Prompt. Use PowerShell or Command Prompt directly.

### 1) Download/open the project folder
Put this project somewhere easy, like:
- Windows: `C:\Users\<you>\Downloads\glowing-octo-telegram`
- macOS/Linux: `~/Downloads/glowing-octo-telegram`

### 2) Open a terminal in that folder
- **Windows:** File Explorer -> open the project folder -> click the address bar -> type `powershell` -> press Enter.
- **macOS:** open Terminal and run: `cd ~/Downloads/glowing-octo-telegram`
- **Linux:** open Terminal and run: `cd ~/Downloads/glowing-octo-telegram`

### 3) Start a local server
Use **one** of these commands depending on what is installed:

```bash
python -m http.server 8080
```

or

```bash
python3 -m http.server 8080
```

If Python is missing on Windows, install it from https://www.python.org/downloads/ and make sure "Add Python to PATH" is checked during install.

### 4) Open in browser
Go to:

```text
http://localhost:8080
```

### 5) Start audio-reactive mode
- Click **Connect Mic** for microphone input, or
- Click **Upload Audio** to load a song file, or
- Click **Capture Tab Audio** (best in Chrome/Edge) and enable tab audio.

### 6) Use visuals and controls
- Adjust Depth/Wave/Distortion/Glitch/Sensitivity.
- Click **Fullscreen** for full-screen mode.
- Click **Generate 16:9 Image** or **Upload Image** to use image-reactive mode.
- Click **Export PNG** to save a frame.

## Troubleshooting

### "'bash' is not recognized"
You are in Windows Command Prompt. That's expected. Do not type `bash`; just run the Python command directly.

### "The system cannot find the path specified" for `/workspace/...`
`/workspace/...` is a cloud/container path, not your PC path. Use your local folder path like:

```text
cd C:\Users\<you>\Downloads\glowing-octo-telegram
```

### "Python was not found"
Install Python and then restart terminal, or use the Python launcher:

```bash
py -m http.server 8080
```
