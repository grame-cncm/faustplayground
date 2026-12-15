# AGENTS.md — working on the Faust Playground

This repository is the source of <https://faustplayground.grame.fr>, a web
application where children build audio patches by connecting Faust modules.
It is written in TypeScript, built with [Vite](https://vitejs.dev/), and
compiles Faust in the browser with
[faustwasm](https://github.com/grame-cncm/faustwasm) (`@grame/faustwasm`).
Rules for coding agents (and humans in a hurry).

## General rules

- `dist/` and `node_modules/` are build outputs, ignored by git: never commit
  them.
- Never delete `CNAME`: the deployed site needs it.
- Pushing to `master` deploys the site (GitHub Actions,
  `.github/workflows/main.yml`: `npm install`, `npm run build`, upload of
  `dist/` to GitHub Pages). Do not commit or push without an explicit request.
- Leave alone the untracked files you did not create (work in progress of the
  maintainer).

## Commands

```sh
npm install        # install the dependencies
npm run dev        # development server with automatic reloading
npm run build      # production build in dist/
npm run preview    # serve dist/ on http://localhost:4173
```

`npm run build` does not type-check the TypeScript: Vite only strips the
types. A clean build therefore does not prove that the faustwasm API used by
the code still exists; check it in the browser (see "Check" below).

## Layout

| path | content |
| :--- | :--- |
| `index.html` | entry page, loads `src/Main.ts` |
| `src/Main.ts` | start-up: loads libfaust-wasm, creates the `FaustCompiler` and `faustWasmEnv`, prints the application version |
| `src/App.ts` | the application: compilation of the modules, audio context |
| `src/Scenes/` | the scene (patch): modules, connections, save and load, precompiled factories (`importDSPFactories`) |
| `src/Modules/` | a Faust module: its DSP node, its interface, its view |
| `src/Menu/` | the menus: library, load, save, edit, export, accelerometer |
| `src/ExportLib.ts` | requests to the FaustWeb service to build Android or other applications |
| `src/TermsOfUse.ts` | terms of use of the FaustWeb service, asked before any code is sent (once per version, key `FaustPlaygroundTermsOfUse` in localStorage); their text is `termsOfUseText` in `resources/` |
| `src/Resources.ts`, `resources/` | interface texts, `resources_fr-FR.json` and `resources_en-EN.json` |
| `public/faust-modules/` | the Faust modules of the library: `generators/`, `effects/`, `combined/`, listed in `index.json` |
| `public/json/` | the example scenes of the "Load" menu, regular and precompiled |
| `css/`, `fonts/`, `logo/`, `public/img/` | styles and images |
| `Documentation/` | old LaTeX notes on the implementation |

## Updating faustwasm

This is the most frequent change. For a new version `X.Y.Z`:

1. `npm install @grame/faustwasm@^X.Y.Z`: updates `package.json` and
   `package-lock.json`. Check with
   `grep '"version"' node_modules/@grame/faustwasm/package.json`.
2. Check that the symbols used by the code are still exported:
   `instantiateFaustModuleFromFile`, `LibFaust`, `FaustCompiler`,
   `FaustMonoDspGenerator`, `FaustPolyDspGenerator`, `ab2str`, `str2ab`,
   `FaustCompiler.importDSPFactories`, the type `FaustDspFactory`, and the
   files `@grame/faustwasm/libfaust-wasm/libfaust-wasm.{js,data,wasm}`
   imported with `?url` in `src/Main.ts`
   (`grep -rn "faustwasm" src` lists the uses; the types are in
   `node_modules/@grame/faustwasm/dist/esm/index.d.ts`).
3. Bump the application version, in two places that must agree:
   - `"version"` in `package.json` (then `npm install --package-lock-only`
     so that `package-lock.json` follows);
   - the line `console.log("FaustPlayground: version A.B.C (YYYY-MM-DD)")`
     in `src/Main.ts`, with today's date.

   A minor faustwasm update (0.19 → 0.23) bumps the minor version of the
   application (1.7.1 → 1.8.0), a patch update (0.19.0 → 0.19.2) its patch
   version (1.7.0 → 1.7.1).
4. `npm run build`, then check in the browser (below).
5. Commit `package.json`, `package-lock.json` and `src/Main.ts` with the
   message `Updated with faustwasm X.Y.Z. Set version to A.B.C.`

## Adding Faust modules and examples

- A module is a `.dsp` file in `public/faust-modules/generators/`,
  `effects/` or `combined/`; add its path to the matching list of
  `public/faust-modules/index.json` (`instruments`, `effets`, `exemples`),
  or it will not show in the library.
- An example scene is made in the application: build the patch, rename it
  with "Edit", save it with "Save" (regular or precompiled), give the file a
  `.json` extension and put it in `public/json/`. The links of the "Load"
  menu are in `src/Menu/LoadView.ts`.
- A precompiled scene stores the wasm code of its modules. Regenerate the
  `*_Precompile.json` examples if a faustwasm update makes them fail to load.

## Check

Run `npm run build` then `npm run preview` (or `npm run dev`) and open the
page:

- the console prints `FaustPlayground: version A.B.C (YYYY-MM-DD)` and the
  faustwasm module, with no error from libfaust-wasm;
- "Load" → "Small example" and "Big exemple": the modules compile from their
  `.dsp` source and appear connected;
- "Load" → "Big exemple precompile": the precompiled modules load;
- "Library": drag a module onto the scene, it compiles and shows its
  controls.

Expected messages, not caused by your change: a microphone permission error
when the browser blocks audio input (the application then says "Le micro ou
l'entrée son n'ont pas pu être activés"), and a timeout on the FaustWeb export
service when it cannot be reached.
