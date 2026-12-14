# 812 Superfast — estudo de web criativa

Site imersivo de apresentação da **Ferrari 812 Superfast**, feito como peça de portfólio no nível dos *Sites of the Day* do [Awwwards](https://www.awwwards.com/). Tem 3D em tempo real no navegador, animação guiada pela rolagem, som sintetizado e direção de arte "Estúdio Noir".

> **Projeto de portfólio. Não é afiliado à Ferrari S.p.A. nem endossado por ela.**

![Abertura: a 812 sob o foco de luz do estúdio](docs/superpowers/qa/2026-12-14-ajustes-screenshots/ajustes-1-settled.png)

| Perfil lateral ao rolar | Escudo no para-lama |
|---|---|
| ![Rolagem](docs/superpowers/qa/2026-12-14-ajustes-screenshots/ajustes-2-scroll.png) | ![Escudo](docs/superpowers/qa/2026-12-14-ajustes-screenshots/ajustes-3-escudo.png) |

## Status

**Fase 1 (fundação + abertura): implementada.** Falta a aprovação visual e sonora e uma revisão de código independente. Veja [docs/NEXT-STEPS.md](docs/NEXT-STEPS.md).

| Fase | Conteúdo | Status |
|---|---|---|
| 1 | Tela de entrada com som, loader real, estúdio 3D, capítulo 1 (intro), rolagem suave, mute | ✅ implementada, em avaliação |
| 2 | Capítulo 2 (Design) e capítulo 5 (Números) | ⏳ |
| 3 | Capítulo 3 (V12 em partículas) e capítulo 6 (Fim/créditos) | ⏳ |
| 4 | Capítulo 4 (Aerodinâmica, shader), som reativo à rolagem, cursor customizado | ⏳ |

## ⏸ Retomar aqui

A primeira avaliação da abertura (2026-12-14) deu estes resultados, já aplicados:

| Ponto | Avaliação | O que mudou |
|---|---|---|
| Som | O V12 sintetizado soava "eletrônico, de jogo dos anos 90" | Gravação real de uma 812 Superfast (partida a frio + marcha lenta), CC BY 3.0 |
| Pintura | "Muito gameficada" | Materiais por tipo de peça, estúdio com softboxes refletidas no verniz e tone mapping neutro |
| Escudo no para-lama | Fica, com o logo oficial | Escudo amarelo com o Cavallino nos dois para-lamas |
| Ritmo da intro (~6,5 s) | Aprovado | — |

Falta:
1. **Ouvir o som novo:** rode `npm run build && npm run preview`, abra no Chrome e entre **com som**. Os trechos e o motivo de cada corte estão em [DECISIONS.md](docs/DECISIONS.md#som-gravação-real).
2. Fazer a revisão de código independente do branch.
3. Fechar a Fase 1 e planejar a Fase 2.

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
4. **Som:** o botão *Sound on/off* fica fixo e lembra a escolha entre visitas. O ronco é uma **gravação real de uma 812 Superfast**: a partida acompanha a ignição e emenda sem corte na marcha lenta em loop. O V12 sintetizado (Web Audio) só toca se as gravações não carregarem.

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
  - estúdio procedural (softboxes) como ambiente PMREM e um `SpotLight` com sombra;
  - materiais por tipo de peça (pintura com verniz, fibra de carbono, cromado, vidro, borracha);
  - tone mapping Khronos PBR Neutral;
  - pós-processamento: bloom, vinheta e granulado.
- **GSAP + ScrollTrigger** para a timeline da intro e as animações ligadas à rolagem.
- **Lenis** para a rolagem suave.
- **Web Audio API:** as gravações (FLAC, para o loop não ter lacuna) são encadeadas no relógio do áudio. O V12 sintetizado fica como reserva: f = rpm/60 × 6, com dentes de serra em f/2, f e 2f, distorção suave, passa-baixa que acompanha a rotação e um ruído de admissão.
- **Vitest + jsdom** (70 testes de unidade) e **Playwright** (6 testes no navegador).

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
  scene/car.js            carga e preparo do modelo (orientação automática, materiais, faróis, escudos)
  scene/scudetto.js       desenha o escudo do para-lama num canvas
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
- Som: ["Ferrari 812 Superfast - engine and exhaust sound"](https://commons.wikimedia.org/wiki/File:Ferrari_812_Superfast_-_engine_and_exhaust_sound_(YouTube_UbQ5e4z5WXc).opus) por Hungarian Supercar Spotters, via Wikimedia Commons, licença [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Foram recortados dois trechos (partida e marcha lenta), com filtro passa-alta em 28 Hz e ganho de +6,3 dB.
- Escudo do para-lama: o Cavallino Rampante e o escudo são marcas da Ferrari S.p.A. Não têm licença livre e aparecem no carro só para retratá-lo fielmente. O desenho do cavalo vem do arquivo `Prancing horse.svg` da Wikipédia em inglês, onde é usado como *fair use*.
- Fontes: [Anton](https://fonts.google.com/specimen/Anton) (Vernon Adams) e [Inter](https://rsms.me/inter/) (Rasmus Andersson), ambas OFL-1.1.
- Referências de linguagem visual, do Awwwards: Forge Automotive (introdução guiada pela rolagem, paleta preto e vermelho), Yogi Suria (*One Thread*: narrativa 3D em capítulos com som) e Monument (tipografia e transições).

"Ferrari", "812 Superfast", o Cavallino Rampante e o escudo são marcas da Ferrari S.p.A., usadas aqui apenas de forma descritiva.
