# Muhammad Alyaan Amir, portfolio

**Live: https://alyaan-amir.vercel.app**

[![My face drawn in blue particles, beside the words: I build the worlds AI learns in](public/share.png)](https://alyaan-amir.vercel.app)

My portfolio as an AI and machine learning engineer. The portrait on the first screen is up to 160,000 particles that you can turn with your mouse or finger.

## How the portrait works

1. A Python script takes face landmarks and a photo, and works out the depth of the face.
2. It places dots according to light and shadow, then adds strands for the hair and beard.
3. The result is a compact binary file, with a lighter one for phones. The photo itself is never sent to the browser.
4. A Three.js shader draws the dots. It lowers the detail on slower devices and pauses while you scroll.

## Built with

React, TypeScript, Vite, Three.js and Lucide icons. Python, NumPy, SciPy and OpenCV for the portrait.

## Run it

```bash
npm install
npm run dev
```

## Where things are

- `src/content.ts`: all the text about projects, jobs and skills
- `src/FacePortrait.tsx`: the particle portrait
- `src/Scenes.tsx`: the interactive project pictures
- `src/Tasks.tsx`: the task lines
- `scripts/build_face.py`: turns a photo into the portrait (needs your own `mine.jpg` and landmarks)
