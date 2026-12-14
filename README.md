# 812 Superfast — estudo de web criativa

Site imersivo de apresentação da **Ferrari 812 Superfast**, feito como peça de portfólio no nível dos *Sites of the Day* do [Awwwards](https://www.awwwards.com/). Tem 3D em tempo real no navegador, animação guiada pela rolagem, som sintetizado e direção de arte "Estúdio Noir".

> **Projeto de portfólio. Não é afiliado à Ferrari S.p.A. nem endossado por ela.**

![Abertura: a 812 sob o foco de luz do estúdio](docs/superpowers/qa/2026-12-14-abertura-screenshots/abertura-3-settled.png)

| Escuro → faróis | Perfil lateral ao rolar |
|---|---|
| ![Ignição](docs/superpowers/qa/2026-12-14-abertura-screenshots/abertura-1-ignition.png) | ![Rolagem](docs/superpowers/qa/2026-12-14-abertura-screenshots/abertura-4-scroll.png) |

## Status

**Fase 1 (fundação + abertura): implementada.** Falta a aprovação visual e sonora e uma revisão de código independente. Veja [docs/NEXT-STEPS.md](docs/NEXT-STEPS.md).

| Fase | Conteúdo | Status |
|---|---|---|
| 1 | Tela de entrada com som, loader real, estúdio 3D, capítulo 1 (intro), rolagem suave, mute | ✅ implementada, em avaliação |
| 2 | Capítulo 2 (Design) e capítulo 5 (Números) | ⏳ |
| 3 | Capítulo 3 (V12 em partículas) e capítulo 6 (Fim/créditos) | ⏳ |
| 4 | Capítulo 4 (Aerodinâmica, shader), som reativo à rolagem, cursor customizado | ⏳ |

## ⏸ Decisões pendentes (retomar aqui)

O trabalho está pausado à espera da avaliação da abertura. Para avaliar, rode `npm run build && npm run preview`, abra no Chrome, entre **com som** e role a página. Depois responda:

1. **Som:** o ronco do V12 sintetizado convence ou soa "eletrônico"? Se não convencer, a saída é buscar uma gravação real com licença livre.
2. **Pintura:** o vermelho está "plástico". Trabalhar os reflexos (HDRI de estúdio, softboxes, verniz)?
3. **Escudo na lateral:** o escudo escuro no para-lama fica ou sai?
4. **Ritmo da intro:** os ~6,5 s estão bons, longos ou curtos?

Depois dessas respostas:
- aplicar os ajustes;
- rodar a revisão de código independente do branch;
- fechar a Fase 1 e planejar a Fase 2.

Detalhes em [docs/NEXT-STEPS.md](docs/NEXT-STEPS.md).

## A experiência (Fase 1)

1. **Tela de entrada:** um "812" gigante e um contador `000 → 100` que mede o carregamento real (modelo 3D e compilação dos shaders). Os botões *Enter with sound* e *Enter without sound* só liberam ao fim. A saída é uma cortina em `clip-path`.
2. **Intro (~6,5 s, a rolagem fica travada):**
   - escuro total;
   - ignição do V12, com os faróis piscando duas vezes antes de firmar;
   - o foco de luz de estúdio abre;
   - a câmera se aproxima e o "812" surge ao fundo;
   - entram o título *812 SUPERFAST* e a frase *"800 cv. Twelve cylinders. Nothing in between."*
3. **Capítulo 1 na rolagem:**
   - a câmera orbita até o perfil lateral;
   - o "812" sobe em paralaxe;
   - os textos saem com um corte de baixo para cima;
   - o indicador `01 / 06` avança.
4. **Som:** o botão *Sound on/off* fica fixo e lembra a escolha entre visitas. O ronco do V12 é **sintetizado em tempo real** (Web Audio), porque não há gravação.

## Rodando

Requisitos: Node 20+ e Chrome desktop com GPU (o site é pesado de propósito).

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # testes de unidade (Vitest)
npx playwright install chromium
npm run e2e          # testes no navegador (Playwright)
npm run build && npm run preview   # versão de produção
```

Para trocar o modelo 3D: `sh scripts/optimize-model.sh caminho/para/scene.gltf` gera `public/models/812.glb`. O script preserva os nomes das malhas, porque o código usa esses nomes para achar pintura, vidros e faróis. Sem o arquivo, entra um carro provisório.

## Tecnologia

- **Vite** com JavaScript puro, sem framework.
- **Three.js:**
  - modelo GLTF com compressão Draco;
  - ambiente PMREM e um `SpotLight` com sombra;
  - pós-processamento: bloom, vinheta e granulado.
- **GSAP + ScrollTrigger** para a timeline da intro e as animações ligadas à rolagem.
- **Lenis** para a rolagem suave.
- **Web Audio API** para o V12 sintetizado: f = rpm/60 × 6, com dentes de serra em f/2, f e 2f, distorção suave, passa-baixa que acompanha a rotação e um ruído de admissão.
- **Vitest + jsdom** (56 testes de unidade) e **Playwright** (6 testes no navegador).

### Estrutura

```
src/
  main.js                 liga tudo: store, loader, gate, palco, carro, áudio, intro
  core/store.js           fases da página (loading → gate → intro → scroll) e preferência de som
  core/progress.js        progresso de carregamento ponderado e monotônico
  core/credits.js         manifesto de assets e validação de licença
  ui/gate.js              tela de entrada
  ui/mute.js              botão de som
  ui/chapter-indicator.js indicador 01 / 06
  audio/engine.js         reprodução (gravações, se existirem; senão o sintetizador)
  audio/v12synth.js       V12 procedural
  scene/stage.js          renderer, luz, chão, pós-processamento, loop de render
  scene/car.js            carga e preparo do modelo (orientação automática, pintura, faróis)
  scene/backdrop.js       o "812" gigante, dentro da cena 3D
  scene/intro.js          timeline da intro e rolagem do capítulo 1
  scroll/smooth.js        Lenis + trava de rolagem
docs/
  superpowers/specs/      documento de design (o porquê e o quê)
  superpowers/plans/      plano de implementação da Fase 1
  superpowers/qa/         capturas da avaliação visual
  DECISIONS.md            decisões tomadas durante a construção
  NEXT-STEPS.md           próximos passos
```

## Documentação

- [Design (spec)](docs/superpowers/specs/2026-12-14-ferrari-812-site-design.md): intenção, objetivos, anti-objetivos, abordagens consideradas e o que foi decidido.
- [Plano da Fase 1](docs/superpowers/plans/2026-12-14-fase-1-abertura.md): as 9 tarefas, com interfaces e testes.
- [Decisões](docs/DECISIONS.md): o que mudou em relação ao plano durante a construção, e por quê.
- [Próximos passos](docs/NEXT-STEPS.md)

## Créditos

- Modelo 3D: ["2017 Cavallo 812 Superfast"](https://sketchfab.com/3d-models/2017-cavallo-812-superfast-78af4b539c7e46e5b19fe7e5a7c33902) por [DisneyCars](https://sketchfab.com/supercarmodels), licença [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/). Foi otimizado com Draco, e alguns emblemas foram ocultados. Licença original em [`public/models/812-LICENSE.txt`](public/models/812-LICENSE.txt).
- Fontes: [Anton](https://fonts.google.com/specimen/Anton) (Vernon Adams) e [Inter](https://rsms.me/inter/) (Rasmus Andersson), ambas OFL-1.1.
- Referências de linguagem visual, do Awwwards: Forge Automotive (introdução guiada pela rolagem, paleta preto e vermelho), Yogi Suria (*One Thread*: narrativa 3D em capítulos com som) e Monument (tipografia e transições).

"Ferrari" e "812 Superfast" são marcas da Ferrari S.p.A., usadas aqui apenas de forma descritiva.
