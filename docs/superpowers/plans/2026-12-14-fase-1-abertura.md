# Ferrari 812 Superfast — Fase 1: Fundação + Abertura · Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a Fase 1 do spec em nível SOTD: tela de entrada com som e loader real, cena de estúdio "Estúdio Noir" com o carro 3D, capítulo 1 (faróis acendem, "812" emerge, ronco do V12), scroll suave e botão de mute.

**Architecture:** Site estático Vite (JS puro, sem framework). Um `store` central controla a fase da página (`loading → gate → intro → scroll`) e a preferência de som. O carregamento é medido por um agregador de progresso; o palco Three.js (render, luz, pós-processamento) e o carro são módulos separados. O áudio é um módulo Web Audio que funciona com amostras reais ou com um V12 sintetizado como fallback. Animações em GSAP, e a rolagem com Lenis ligada ao ScrollTrigger.

**Tech Stack:** Vite 6, Three.js (r17x+, GLTFLoader + DRACOLoader, EffectComposer), GSAP 3 + ScrollTrigger, Lenis, Vitest + jsdom (unidade), Playwright (smoke e2e, Chromium), @fontsource/anton, @fontsource/inter, @gltf-transform/cli (otimização de assets).

**Spec:** `docs/superpowers/specs/2026-12-14-ferrari-812-site-design.md`

**Fora deste plano:** capítulos 2–6, cursor customizado, som reativo ao scroll e shader de aerodinâmica. Cada fase seguinte ganha o seu próprio plano depois que o usuário aprovar a abertura.

## Global Constraints

- Raiz do projeto: `C:\Users\matheus.pezzoti\ferrari-812-superfast`.
- Textos do site em **inglês**.
- Aviso fixo no rodapé, texto exato: `Portfolio project. Not affiliated with or endorsed by Ferrari S.p.A.`
- Visual "Estúdio Noir":
  - fundo `#070707`;
  - vermelho só no carro e em detalhes. Pintura `#B3000C` (rosso), acento de UI `#D40000`;
  - texto em `#EDEDED`, apagado em `#1A1A1A` (o "812" de fundo).
- Fontes: Anton para display e Inter para texto. Ambas são OFL e vêm via @fontsource, sem CDN.
- Licenças de assets aceitas: `CC0-1.0`, `CC-BY-4.0` e `CC-BY-NC-4.0`. Qualquer outra licença, ou nenhuma, é recusada. Todo asset aparece nos créditos.
- Alvo: Chrome desktop atual com GPU. Não otimizar para mobile nem para acessibilidade.
- Áudio só começa depois de um clique na tela de entrada.
- Chave do localStorage para o mute: `f812:muted`, com valor `"1"` ou `"0"`.

## Review Focus

1. **Clicar em entrar antes do fim do carregamento:** os botões ficam desabilitados até o progresso chegar a 1. *Teste na Task 4.*
2. **Falha ao carregar o modelo do carro:** a tela de entrada mostra `Failed to load. Retry` e o retry recarrega. Se não houver modelo nenhum (`public/models/812.glb` ausente), o placeholder entra sem erro. *Testes nas Tasks 3, 4 e 7.*
3. **Entrar "sem som" e depois ativar o mute→som:** o AudioContext é criado nesse clique e o som começa sem erro. A preferência persiste após recarregar a página. *Testes nas Tasks 2 e 5.*
4. **Rolar durante a intro:** a rolagem fica travada até a intro terminar e então libera. *Teste na Task 8.*
5. **Aba em segundo plano ou janela redimensionada:**
   - com a aba oculta, o áudio suspende e o loop de render pausa, e os dois voltam ao retornar;
   - ao redimensionar, câmera e renderer se ajustam sem distorcer a imagem.
   
   *Testes nas Tasks 5 e 6.*

---

## Estrutura de arquivos

```
index.html                     marcação: gate, canvas, overlay de texto, mute, rodapé
src/main.js                    bootstrap: liga store, loader, gate, stage, car, audio, intro
src/core/store.js              fases + preferência de som (fonte da verdade)
src/core/progress.js           agregador de progresso de carregamento (puro)
src/core/credits.js            manifesto de assets + validação de licença
src/ui/gate.js                 tela de entrada (progresso, botões, erro/retry, sem WebGL)
src/ui/mute.js                 botão de mute persistente
src/audio/engine.js            AudioEngine (amostras ou V12 sintetizado)
src/audio/v12synth.js          síntese do V12 (fallback)
src/scene/stage.js             renderer, câmera, luz de estúdio, chão, pós, resize, loop
src/scene/car.js               carga GLTF/Draco, materiais, faróis, placeholder
src/scene/intro.js             timeline do capítulo 1 + saída via scroll
src/scroll/smooth.js           Lenis + ScrollTrigger
src/styles/main.css            estilo global
public/models/812.glb          modelo otimizado (Task 7)
public/audio/*.mp3             sons (Task 7, opcional)
tests/unit/*.test.js           Vitest
tests/e2e/*.spec.js            Playwright
```

---

### Task 1: Scaffold, harness de testes e casca da página

**Files:**
- Create: `package.json`, `vite.config.js`, `vitest.config.js`, `playwright.config.js`, `.gitignore`, `index.html`, `src/main.js`, `src/styles/main.css`, `tests/e2e/shell.spec.js`

**Interfaces:**
- Produces:
  - `index.html` com os elementos `#gate`, `#gate-progress`, `#gate-sound`, `#gate-silent`, `#gate-error`, `canvas#stage`, `#overlay`, `#bg-812`, `#mute`, `#chapter-indicator`, `footer#disclaimer` (com `.notice` e `.credits`);
  - os scripts npm `dev`, `build`, `test` (vitest run) e `e2e` (playwright test).

- [ ] **Step 1:** `git init` em `C:\Users\matheus.pezzoti\ferrari-812-superfast`. Criar `.gitignore` com `node_modules`, `dist` e `.superpowers`. Rodar `npm create vite@latest . -- --template vanilla` (aceitar o diretório não vazio) e depois `npm i three gsap lenis @fontsource/anton @fontsource/inter` e `npm i -D vitest jsdom @playwright/test @gltf-transform/cli`. Por fim, `npx playwright install chromium`.
- [ ] **Step 2: Escrever o teste e2e que falha** em `tests/e2e/shell.spec.js`:

```js
test('page shell', async ({ page }) => {
  const errors = []; page.on('pageerror', e => errors.push(e));
  await page.goto('/');
  await expect(page).toHaveTitle('812 Superfast — Portfolio Study');
  await expect(page.locator('#disclaimer .notice')).toHaveText('Portfolio project. Not affiliated with or endorsed by Ferrari S.p.A.');
  await expect(page.locator('#gate')).toBeVisible();
  await expect(page.locator('canvas#stage')).toHaveCount(1);
  expect(errors).toEqual([]);
});
```

- [ ] **Step 3:** Rodar `npm run e2e`. Resultado esperado: FAIL, porque o título e os elementos ainda não existem.
- [ ] **Step 4:** Escrever `index.html` com os IDs acima e `main.css`:
  - fundo `#070707`, canvas fixo em tela cheia, gate cobrindo a tela;
  - `body` com altura de rolagem de `400vh`, que é provisória até a Fase 2.
  
  `playwright.config.js` usa `webServer: { command: 'npm run dev -- --port 5199', port: 5199 }` e `use: { baseURL: 'http://localhost:5199' }`, com os argumentos do Chromium `--use-gl=swiftshader --enable-unsafe-swiftshader`.
- [ ] **Step 5:** Rodar `npm run e2e`. Resultado esperado: PASS.
- [ ] **Step 6:** Commit com `chore: scaffold vite site shell with test harness`. O commit inclui também o spec e este plano.

### Task 2: Store (fases + preferência de som)

**Files:**
- Create: `src/core/store.js`, `tests/unit/store.test.js`

**Interfaces:**
- Produces:
  - `createStore(storage = localStorage)`, que retorna `{ getPhase(): Phase, setPhase(p: Phase): void, isMuted(): boolean, setMuted(m: boolean): void, subscribe(fn: (state) => void): () => void }`;
  - o tipo `Phase = 'loading' | 'gate' | 'intro' | 'scroll' | 'error'`.
  - Transições válidas:
    - `loading→gate` e `loading→error`;
    - `error→loading`;
    - `gate→intro`;
    - `intro→scroll`.
  - Qualquer outra transição lança `Error('invalid transition a→b')`.

- [ ] **Step 1: Testes que falham:**
  - `starts in loading, muted=false when storage empty`
  - `muted reads "1" from f812:muted`
  - `setMuted(true) writes "1"`
  - `gate→intro allowed, gate→scroll throws 'invalid transition gate→scroll'`
  - `subscribe is called on setPhase and setMuted; unsubscribe stops calls`
  
  Os testes usam um `storage` falso feito de um objeto com `getItem` e `setItem`.
- [ ] **Step 2:** Rodar `npx vitest run tests/unit/store.test.js`. Resultado esperado: FAIL.
- [ ] **Step 3:** Implementar `createStore`.
- [ ] **Step 4:** Rodar o mesmo comando. Resultado esperado: PASS.
- [ ] **Step 5:** Commit com `feat: app store with phase machine and persisted mute`.

### Task 3: Progresso de carregamento + manifesto de créditos

**Files:**
- Create: `src/core/progress.js`, `src/core/credits.js`, `tests/unit/progress.test.js`, `tests/unit/credits.test.js`

**Interfaces:**
- Produces:
  - `createProgress(weights: Record<string, number>)`, que retorna `{ update(id: string, fraction: number): void, fail(id: string, err: Error): void, value(): number /*0..1*/, onChange(fn: ({value, failed: string[]}) => void) }`.
  - `ASSETS`: um array de `{ id, path, author, sourceUrl, license, optional: boolean }`.
  - `validateAssets(list)`, que retorna `string[]` com mensagens de erro (vazio quando está tudo ok).
  - `creditsText(list): string`.

- [ ] **Step 1: Testes que falham:**
  - `value is weighted: {car:3, audio:1}, update car 1 → 0.75`
  - `fraction clamped to [0,1]`
  - `value never decreases when an update reports a lower fraction`
  - `fail('car') lists 'car' in failed`
  - `validateAssets rejects license 'CC-BY-SA-4.0' and missing author`
  - `validateAssets accepts CC0-1.0, CC-BY-4.0, CC-BY-NC-4.0`
  - `creditsText includes author and license of each asset`
- [ ] **Step 2:** Rodar `npx vitest run tests/unit/progress.test.js tests/unit/credits.test.js`. Resultado esperado: FAIL.
- [ ] **Step 3:** Implementar os dois módulos. Por enquanto `ASSETS` tem só as fontes Anton e Inter (OFL é aceita para fontes: incluir `OFL-1.1` na lista permitida **apenas** quando o `id` começar com `font-`). Adicionar o teste `OFL-1.1 accepted only for font-*` no mesmo passo.
- [ ] **Step 4:** Rodar o mesmo comando. Resultado esperado: PASS.
- [ ] **Step 5:** Commit com `feat: weighted load progress and asset license manifest`.

### Task 4: Tela de entrada (gate)

**Files:**
- Create: `src/ui/gate.js`, `tests/unit/gate.test.js`, `tests/e2e/gate.spec.js`
- Modify: `src/main.js`, `src/styles/main.css`

**Interfaces:**
- Consumes: `createStore` (Task 2) e `createProgress` (Task 3).
- Produces: `mountGate(root: HTMLElement, { store, progress, onRetry: () => void, hasWebGL: boolean }): { destroy() }`. Comportamento:
  - os botões chamam `store.setMuted(false/true)` e depois `store.setPhase('intro')`;
  - `main.js` reage à fase `intro`;
  - o gate sai com uma animação de clip-path de 900 ms.

- [ ] **Step 1: Testes que falham** (jsdom):
  - `buttons disabled while progress < 1`
  - `progress text shows '073' at 0.73`, ou seja, três dígitos e sem `%`, no estilo contador de painel
  - `at value 1 buttons enable and phase goes loading→gate`
  - `click #gate-sound → muted=false, phase intro`
  - `click #gate-silent → muted=true, phase intro`
  - `failed asset 'car' shows #gate-error 'Failed to load. Retry' and click calls onRetry`
  - `hasWebGL=false shows 'This experience needs WebGL. Try a recent desktop Chrome.' and no buttons`
- [ ] **Step 2:** Rodar `npx vitest run tests/unit/gate.test.js`. Resultado esperado: FAIL.
- [ ] **Step 3:** Implementar `mountGate`. Layout:
  - "812" em Anton gigante no centro;
  - contador de progresso embaixo;
  - dois botões `Enter with sound` e `Enter without sound`;
  - linha fina vermelha `#D40000` que cresce com o progresso.
- [ ] **Step 4:** Rodar o mesmo comando. Resultado esperado: PASS.
- [ ] **Step 5:** E2E em `tests/e2e/gate.spec.js`:
  - `gate enables after load and disappears after Enter without sound` espera `#gate` ficar oculto em até 3 s;
  - `buttons disabled before load` simula atraso nos assets com `page.route('**/*.glb', r => setTimeout(() => r.continue(), 2000))`.
  
  Rodar `npm run e2e`. Resultado esperado: PASS.
- [ ] **Step 6:** Commit com `feat: entry gate with real progress, sound choice and retry`.

### Task 5: Áudio (AudioEngine + V12 sintetizado + botão de mute)

**Files:**
- Create: `src/audio/engine.js`, `src/audio/v12synth.js`, `src/ui/mute.js`, `tests/unit/audio.test.js`, `tests/unit/mute.test.js`
- Modify: `src/main.js`

**Interfaces:**
- Consumes: `store` (Task 2).
- Produces:
  - `createAudioEngine({ samples: Record<string,string>, ctxFactory = () => new AudioContext() })`, que retorna `{ unlock(): Promise<void>, play(name: 'ignition'|'idle', opts?: {loop?: boolean}): void, setMuted(m: boolean): void, suspend(): Promise<void>, resume(): Promise<void>, isUnlocked(): boolean }`;
  - `createV12Synth(ctx: AudioContext)`, que retorna `{ start(rpm: number): void, setRpm(rpm: number, rampSec: number): void, stop(): void, output: AudioNode }`;
  - `mountMute(button, { store, audio })`.

  Regras:
  - `unlock()` cria o contexto. Só pode ser chamado a partir de um clique (gate ou botão de mute).
  - Quando a amostra pedida não existe ou falha ao carregar, `play` usa o synth: `ignition` faz uma rampa de 900→3000→1000 rpm em 1,6 s, e `idle` fica a 1000 rpm em loop.
  - O mute é um fade do ganho master em 300 ms. Não para as fontes de som.

- [ ] **Step 1: Testes que falham**, com um AudioContext falso que registra nós e chamadas:
  - `play before unlock is a no-op`
  - `unlock creates exactly one context`
  - `missing sample falls back to synth`
  - `setMuted(true) ramps master gain to 0 over 0.3s`
  - `suspend/resume call ctx.suspend/resume`
  - `visibilitychange hidden → suspend, visible → resume (only if unlocked)`
  - `mute button: entered silent, click → unlock + setMuted(false) + store muted=false`
  - `mute button label reflects store ('Sound on'/'Sound off')`
- [ ] **Step 2:** Rodar `npx vitest run tests/unit/audio.test.js tests/unit/mute.test.js`. Resultado esperado: FAIL.
- [ ] **Step 3:** Implementar a síntese do V12 em `v12synth.js`. É o único algoritmo que o teste não determina:
  - a frequência fundamental de disparo é `f = rpm / 60 * 6`, porque um V12 4 tempos dá 6 disparos por rotação;
  - somar osciladores `sawtooth` em `f`, `f/2` e `2f`, com ganhos 1, 0,5 e 0,25;
  - passar por um `WaveShaper` com distorção suave e por um `BiquadFilter` lowpass com corte em `f * 8` (acompanhando a rotação);
  - um ruído filtrado em bandpass a 1,5 kHz, com ganho de 0,08, faz o som da admissão.
  
  Implementar `engine.js` e `mute.js`.
- [ ] **Step 4:** Rodar o mesmo comando. Resultado esperado: PASS.
- [ ] **Step 5:** Verificação manual com `npm run dev`: entrar com som deve tocar a ignição e depois a marcha lenta, e o mute deve fazer o fade. Anotar no commit se o synth está aceitável.
- [ ] **Step 6:** Commit com `feat: audio engine with synthesized V12 fallback and mute toggle`.

### Task 6: Palco Three.js (Estúdio Noir)

**Files:**
- Create: `src/scene/stage.js`, `tests/unit/stage.test.js`, `tests/e2e/stage.spec.js`
- Modify: `src/main.js`

**Interfaces:**
- Produces:
  - `createStage(canvas: HTMLCanvasElement)`, que retorna `{ scene, camera, renderer, composer, spot: THREE.SpotLight, add(obj), onTick(fn: (dt, t) => void), start(), stop(), resize(w, h) }`;
  - `computeViewport(w, h, maxDpr = 2)`, que retorna `{ width, height, dpr, aspect }` (função pura);
  - `hasWebGL(): boolean`.
- Valores:
  - câmera `PerspectiveCamera(28, aspect, 0.1, 100)` na posição inicial `(4.8, 1.1, 6.2)`, olhando para `(0, 0.5, 0)`;
  - `toneMapping = ACESFilmic` e `outputColorSpace = SRGB`;
  - ambiente `RoomEnvironment` via PMREM com `scene.environmentIntensity = 0.15`;
  - uma `SpotLight` principal em `(0, 7, 0)` com ângulo de 0,45, penumbra de 0,8 e sombra 2048;
  - chão em `MeshStandardMaterial` `#0a0a0a`, roughness 0,35, metalness 0, recebendo sombra, mais um gradiente radial de fade nas bordas;
  - pós-processamento: `RenderPass`, `UnrealBloomPass(strength 0.6, radius 0.4, threshold 0.85)` e um `ShaderPass` próprio de vinheta (0,35) e grão (0,06, animado pelo tempo).

- [ ] **Step 1: Testes que falham:**
  - `computeViewport(1920,1080) → aspect 1.777…, dpr = min(devicePixelRatio, 2)`
  - `computeViewport(0,0) returns width/height ≥ 1`, para não gerar NaN no aspect
  - `stop() prevents onTick calls; start() resumes` (com um `requestAnimationFrame` falso)
  - `document hidden → loop paused`
- [ ] **Step 2:** Rodar `npx vitest run tests/unit/stage.test.js`. Resultado esperado: FAIL.
- [ ] **Step 3:** Implementar `stage.js`. O `resize` escuta a janela e atualiza câmera, renderer e composer.
- [ ] **Step 4:** Rodar o mesmo comando. Resultado esperado: PASS.
- [ ] **Step 5:** E2E `stage renders non-black pixels in spotlight area`: depois de entrar sem som, ler `canvas.toDataURL()` (requer `preserveDrawingBuffer` apenas em `?test=1`) e verificar que algum pixel do centro tem luminância acima de 10. Adicionar também `resize keeps canvas full-window`: `page.setViewportSize(1280,720)`, e o canvas deve ter 1280×720 em CSS. Rodar `npm run e2e`. Resultado esperado: PASS.
- [ ] **Step 6:** Commit com `feat: noir studio stage with post-processing and resize/visibility handling`.

### Task 7: Assets reais + carro

**Files:**
- Create: `src/scene/car.js`, `tests/unit/car.test.js`, `scripts/optimize-model.sh`, `public/models/812.glb` (quando o usuário fornecer)
- Modify: `src/core/credits.js` (adiciona modelo e sons), `src/main.js`

**Interfaces:**
- Consumes: `createStage` (Task 6), `createProgress` (Task 3) e `ASSETS` (Task 3).
- Produces:
  - `loadCar(url, { onProgress(fraction), dracoPath = '/draco/' }): Promise<Car>`. Se o carregamento resultar em 404, cai em `createPlaceholderCar()`. Qualquer outro erro rejeita a promise.
  - `Car = { root: THREE.Object3D, paint: THREE.Material[], headlights: THREE.Mesh[], setHeadlights(intensity: number): void, isPlaceholder: boolean }`.
  - `classifyMeshes(entries: {name: string, materialName: string}[])`, que retorna `{ paint: number[], headlights: number[], glass: number[] }` (função pura, devolve índices).
- Regras de classificação, sem distinguir maiúsculas:
  - **headlights:** `/(head.?light|headlamp|front.?light|faro)/` em nome de mesh ou material;
  - **paint:** `/(paint|body|carpaint|vernice)/` no material e não for vidro;
  - **glass:** `/(glass|window|vetro)/`.
- Pintura: `MeshPhysicalMaterial` com `color #B3000C`, metalness 0,6, roughness 0,25, clearcoat 1 e clearcoatRoughness 0,05.
- Faróis: emissive `#ffffff`, controlados por `setHeadlights`.
- Se `headlights` vier vazio, criar dois planos emissivos nas posições configuradas em `CAR_CONFIG.headlightFallback`. Esse objeto também traz escala e rotação de normalização: o carro fica com 4,7 m de comprimento, apoiado em y=0 e centralizado.
- O placeholder é uma silhueta low-poly em `#B3000C`, para o trabalho nunca travar à espera do asset.

- [ ] **Step 1: Busca de assets (pesquisa, sem código).**
  - Procurar no Sketchfab modelos "Ferrari 812 Superfast" baixáveis com licença CC-BY-4.0, CC-BY-NC-4.0 ou CC0.
  - Procurar sons de V12 (ignição e marcha lenta) com as mesmas licenças no Freesound.
  - Entregar ao usuário até 3 candidatos de cada, com link, autor, licença e número de polígonos.
  - **Parar e esperar:** os dois sites exigem login para baixar, então o usuário baixa os arquivos e informa o caminho. Os sons são opcionais: sem eles, o synth da Task 5 continua valendo.
- [ ] **Step 2:** Escrever `scripts/optimize-model.sh` com `npx gltf-transform optimize "$1" public/models/812.glb --compress draco --texture-compress webp --texture-size 2048`. Copiar `node_modules/three/examples/jsm/libs/draco/` para `public/draco/`. Rodar o script no arquivo do usuário. Esperado: arquivo final abaixo de 25 MB e `npx gltf-transform inspect public/models/812.glb` sem erros.
- [ ] **Step 3: Testes que falham:**
  - `classifyMeshes finds headlights by 'HeadLight_L' mesh name and 'Faro' material`
  - `glass named 'body_glass' is glass not paint`
  - `paint by material 'CarPaint_Red'`
  - `loadCar 404 → placeholder with isPlaceholder=true`
  - `validateAssets(ASSETS) returns []`, já com modelo e sons registrados
- [ ] **Step 4:** Rodar `npx vitest run tests/unit/car.test.js tests/unit/credits.test.js`. Resultado esperado: FAIL.
- [ ] **Step 5:** Implementar `car.js`. Em `main.js`, ligar o progresso: o peso de `car` é 3. O peso de `audio` é 1, só se houver amostras. Renderizar `creditsText(ASSETS)` em `footer#disclaimer .credits`, abaixo do aviso.
- [ ] **Step 6:** Rodar o mesmo comando, e também `npm run e2e`. Resultado esperado: PASS.
- [ ] **Step 7:** Verificação visual com `npm run dev`: o carro aparece sob o foco, a pintura reflete com clearcoat e não há logos ou placas indesejados. Remover o que houver de logo ou placa via nome do mesh em `CAR_CONFIG.hideMeshes`.
- [ ] **Step 8:** Commit com `feat: car loader with material setup, headlight detection and placeholder`.

### Task 8: Intro (capítulo 1), scroll suave e indicador de capítulo

**Files:**
- Create: `src/scene/intro.js`, `src/scroll/smooth.js`, `tests/unit/intro.test.js`, `tests/e2e/intro.spec.js`
- Modify: `src/main.js`, `index.html` (textos do capítulo 1), `src/styles/main.css`

**Interfaces:**
- Consumes: `store`, `stage`, `Car`, `audio` e `createV12Synth`.
- Produces:
  - `createSmoothScroll()`, que retorna `{ lenis, stop(), start() }`. Liga o Lenis ao `ScrollTrigger.update` e ao ticker do GSAP.
  - `buildIntroTimeline({ stage, car, audio, overlay }): gsap.core.Timeline`, com os labels `dark`, `ignition`, `lights`, `reveal` e `settled`.
  - `bindChapterOneScroll({ stage, car, overlay }): ScrollTrigger`, que vai de `0` a `100vh` com scrub de 1.
  - `mountChapterIndicator(el)`, que mostra `01 / 06` e uma barra de progresso.

**Sequência (≈6,5 s):**

| Label | Tempo | O que acontece |
|---|---|---|
| `dark` | 0–0,8 s | tudo preto, spot em 0 |
| `ignition` | 0,8 s | `audio.play('ignition')`; os faróis piscam duas vezes (`setHeadlights` 0→2→0,3→3), estilo "flicker", em 0,6 s |
| `lights` | 1,6 s | o spot sobe de 0 a 60 em 1,8 s com `power2.out` |
| `reveal` | 2,4 s | `#bg-812` (Anton, ~60vw, cor `#1A1A1A`) sobe 8vh com opacidade 0→1 em 1,6 s; a câmera faz dolly de z 6,2→5,4 |
| `settled` | 4,8 s | aparecem o título `812 Superfast` e a linha `800 cv. Twelve cylinders. Nothing in between.`, com `audio.play('idle', {loop:true})` |
| fim | ~6,5 s | `store.setPhase('scroll')` |

**Scroll do capítulo 1 (scrub):**
- a câmera orbita 35° para a lateral;
- `#bg-812` faz parallax de −20vh;
- os textos saem com clip-path de baixo para cima;
- o indicador avança.

- [ ] **Step 1: Testes que falham:**
  - `timeline has labels in order dark<ignition<lights<reveal<settled`
  - `timeline end sets phase scroll`
  - `smooth scroll is stopped while phase is intro and started on scroll` (com Lenis falso)
  - `ignition label triggers audio.play('ignition')`, rodando a timeline com `timeline.progress(…)` e audio falso
- [ ] **Step 2:** Rodar `npx vitest run tests/unit/intro.test.js`. Resultado esperado: FAIL.
- [ ] **Step 3:** Implementar os três módulos e ligá-los em `main.js`. A transição de fase `intro` chama `smooth.stop()` e dispara a timeline. A fase `scroll` chama `smooth.start()`.
- [ ] **Step 4:** Rodar o mesmo comando. Resultado esperado: PASS.
- [ ] **Step 5:** E2E `scroll locked during intro`:
  - entrar sem som;
  - `mouse.wheel(0, 800)` em 1 s deve deixar `scrollY === 0`;
  - depois de 7 s, o mesmo wheel deve deixar `scrollY > 0`;
  - `#chapter-indicator` deve conter `01 / 06`.
  
  Rodar `npm run e2e`. Resultado esperado: PASS.
- [ ] **Step 6:** Commit com `feat: chapter one intro sequence, smooth scroll and chapter indicator`.

### Task 9: Polimento e aprovação da abertura

**Files:**
- Modify: o que o polimento exigir em `src/**` e `src/styles/main.css`.
- Create: `docs/superpowers/qa/2026-12-14-abertura-screenshots/` (capturas)

- [ ] **Step 1:** Medir desempenho com `npm run build && npx vite preview`. No Chrome DevTools > Performance, gravar a intro e o scroll do capítulo 1. Meta: 60 fps estáveis em GPU dedicada, sem long tasks acima de 100 ms depois do gate. Se não bater, reduzir na ordem: resolução da sombra (2048→1024), DPR máximo (2→1,5) e bloom.
- [ ] **Step 2:** Rodar a checklist visual, salvando uma captura por item:
  - (a) gate a 0%, 50% e 100%;
  - (b) frame preto inicial;
  - (c) flicker dos faróis;
  - (d) `settled` com título;
  - (e) meio do scroll do capítulo 1;
  - (f) estado com o mute ligado;
  - (g) rodapé com o aviso e os créditos.
- [ ] **Step 3:** Rodar `npm test && npm run e2e && npm run build`. Esperado: tudo PASS e o build sem warnings de chunk acima de 2 MB que não sejam do three.
- [ ] **Step 4:** **Gate de aprovação:** mostrar ao usuário (`npm run dev` com o link, mais as capturas) e coletar ajustes. A Fase 1 só termina quando o usuário considerar a abertura "impecável". Cada rodada de ajuste vira um commit `polish: …`.
- [ ] **Step 5:** Commit final com `chore: phase 1 opening approved`.
