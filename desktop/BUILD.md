# Astra Host 3

This is the desktop subset of the application. The UI and renderer sources are under src and vendor. Runtime assets are distributed alongside source.zip. Restore public/astra from the neighboring astra folder before building. Use Node 24 and npm ci in the extracted source directory. Run node build-host.mjs to create dist/host.html, host.js and host.css.

For a Windows x64 release, prepare a separate input directory with the following upstream dependencies.

- sherpa-onnx-zipvoice-distill-fp32-zh-en-emilia/ is extracted from https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-zipvoice-distill-fp32-zh-en-emilia.tar.bz2 (SHA-256 3b6729d03bf4ba64deeec113048bdbbe55dbc30580b609be76342e0099fd23a8).
- vocos_24khz.onnx is from https://github.com/k2-fsa/sherpa-onnx/releases/download/vocoder-models/vocos_24khz.onnx (SHA-256 bcb3b970e384161c4d634f0bb9e999ff1c471b34c9bc0b1049a5014065ed3cc0).
- win/ is the extracted official electron-v45.8.2-win32-x64.zip from https://github.com/electron/electron/releases/tag/v45.8.2 verified against SHASUMS256.txt.
- kokoro-multi-lang-v1_1/ is the extracted model directory from https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-multi-lang-v1_1.tar.bz2
- node_modules/sherpa-onnx-node/ is the JS package from npm install --ignore-scripts sherpa-onnx-node@2.0.4 in that input directory.
- winaddon/package/ is the package directory from npm pack sherpa-onnx-win-x64@2.0.4, extracted into winaddon.

Run node package-win.mjs INPUT_DIRECTORY FRESH_OUTPUT_DIRECTORY. Zip the complete output folder. For Linux testing, copy desktop/main.cjs, tts.cjs, preload.cjs, package.json, the three host files and astra/ into the matching Electron Linux resources/app. Copy the packaged zipvoice/ directory with its reference and licenses to resources/app/zipvoice/. Include the Kokoro model as kokoro/ and install sherpa-onnx-node@2.0.4 with the matching platform package there.

Astra combines the LangCore renderer and physics modules from Misakago and contributors at https://github.com/Misakago/langcore-live2d-studio/tree/eb433788158fd100ab014bb8f872af3085455424 with an original presenter controller, speech player and renderer integration. Adaptations share identical textures and tune the WebGL context for interactive playback. Program code is AGPL-3.0-only, excluding third party components and assets subject to their own licenses.
