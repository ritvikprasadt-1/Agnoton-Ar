# Third-party licences

The shipped Android app must contain permissively licensed components only. This table covers the web
prototype's runtime dependencies. Every entry is MIT, ISC, Apache-2.0 or BSD.

| Package | Version | Licence | Use |
| --- | --- | --- | --- |
| react / react-dom | 18.3 | MIT | UI runtime |
| react-router-dom | 7.1 | MIT | Navigation |
| react-markdown | 9 | MIT | Rich chat rendering |
| remark-gfm | 4 | MIT | Tables, task lists |
| framer-motion | 11 | MIT | Spring motion, scene entrance |
| lucide-react | 0.468 | ISC | Icon set |
| clsx | 2.1 | MIT | Class composition |
| @fontsource/space-grotesk | 5 | OFL-1.1 | Display typeface (SIL Open Font Licence — permitted) |
| @fontsource/inter | 5 | OFL-1.1 | UI typeface |
| @fontsource/jetbrains-mono | 5 | OFL-1.1 | Mono typeface |
| date-fns | 4 | MIT | Installed, unused by the current build |
| vite | 6 | MIT | Build |
| typescript | 5.7 | Apache-2.0 | Build |
| vitest | 3 | MIT | Tests |
| @testing-library/react | 16 | MIT | Tests |
| jsdom | 25 | MIT | Test environment |

Fonts are used under the SIL Open Font Licence, which permits bundling and commercial use.

## Planned Android dependencies (verify at integration)

Kotlin/Compose/AndroidX (Apache-2.0), Hilt (Apache-2.0), Room (Apache-2.0), DataStore (Apache-2.0),
WorkManager (Apache-2.0), kotlinx.serialization (Apache-2.0), OkHttp (Apache-2.0), Coil (Apache-2.0),
Timber (Apache-2.0), sherpa-onnx (**Apache-2.0 — confirm the model licences separately**), Piper
(**MIT engine, but individual voice models vary — check each**), Kokoro (Apache-2.0), LiteRT-LM (Apache-2.0),
Gemma weights (Gemma Terms of Use — **review before shipping**), rough.js (MIT), KaTeX (MIT), Mermaid (MIT).

Nothing GPL/AGPL may enter the shipped binary. Roamies is AGPL-3.0: behaviour inspiration only.
