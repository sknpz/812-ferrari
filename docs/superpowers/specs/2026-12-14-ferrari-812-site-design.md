# Ferrari 812 Superfast — site de apresentação (design)

Data: 2026-12-14 · Status: rascunho para aprovação

## Intenção e porquê

Peça de **portfólio** de web criativa, no nível dos Sites of the Day do Awwwards. Quem avalia (recrutadores, estúdios, jurados) deve sair impressionado com domínio de 3D no navegador, animação guiada por scroll e direção de arte. O tema é a Ferrari 812 Superfast; o site é um estudo autoral, **não** um site oficial.

## Objetivos

- Experiência imersiva, cinematográfica, conduzida pelo scroll, com o carro 3D realista como protagonista.
- Mostrar técnica: WebGL/Three.js, shaders (linhas de luz/partículas), seções fixadas com animação "scrubbed", transições, som.
- Direção de arte coesa: "Estúdio Noir".

## Não-objetivos

- Suporte amplo a dispositivos/navegadores fracos, mobile otimizado e acessibilidade completa (o usuário liberou: "pode ser pesado").
- CMS, multi-idioma, SEO, analytics, formulários.

## Anti-objetivos (fracassos mesmo funcionando)

- Parecer um site oficial da Ferrari (sem domínio, layout ou textos que se passem pela marca; rodapé deixa claro que é projeto de portfólio não afiliado).
- Parecer template genérico de landing page.
- Carro 3D com aparência barata (materiais/iluminação ruins) — melhor reduzir o que aparece do que mostrar mal.

## Restrições

- Sem material próprio: modelo 3D, sons e eventuais texturas vêm de fontes **gratuitas com licença que permita uso em portfólio** (ex.: CC-BY / CC0), com créditos no site. Licença precisa ser confirmada antes de usar o asset.
- Áudio só toca após interação (política de autoplay dos navegadores).
- Alvo: desktop moderno com GPU dedicada, Chrome atual.

## Abordagens consideradas

| | Abordagem | Troca |
|---|---|---|
| A | Modelo 3D gratuito + WebGL guiado por scroll | Máximo impacto e técnica; depende da qualidade do modelo achado; pesado |
| B | Abstrato/procedural: carro em linhas de luz, partículas, tipografia | 100% autoral; lê-se menos como "Ferrari" |
| C | Foto/vídeo de imprensa + tipografia | Menos técnico; imagens com direitos autorais |

**Escolhida: A + B** (pelo usuário) — carro realista nos momentos-chave, linhas de luz/partículas nas transições e no capítulo do motor/aerodinâmica.

## Decidido pelo usuário

- Abordagem A+B.
- Direção visual **A · Estúdio Noir**: preto quase total, carro sob um único foco de luz, "812" gigante e apagado ao fundo, vermelho só no carro e em detalhes. Referência: Forge Automotive (Awwwards SOTD out/2026).
- **Som, com tela de entrada** "Entrar com som / sem som".
- Pode ser pesado; não priorizar acessibilidade/plataformas.
- **Se o modelo gratuito vier sem motor/capô funcional:** o capítulo do V12 é construído só com partículas/linhas de luz (sem abrir o carro real). Sem trabalho de modelagem/rigging no Blender por enquanto; revisitar se o resultado não agradar.
- **Sem prazo. Ordem: abertura impecável primeiro** — tela de entrada com som + loader + capítulo 1 (carro sob o foco, faróis, "812") polidos em nível SOTD antes de começar os demais capítulos.

## Prioridade e cortes (minha proposta)

1. Fase 1 (indispensável, polir até o fim): tela de entrada/som, loader, cena de estúdio do carro, capítulo 1, scroll suave, mute.
2. Fase 2: capítulos 2 (Design) e 5 (Números).
3. Fase 3: capítulos 3 (V12 em partículas) e 6 (Fim/créditos).
4. Fase 4 (primeiros a cortar se algo travar): shader de aerodinâmica (cap. 4), som reativo à velocidade do scroll, cursor customizado.

## Licenças de assets (minha decisão)

Aceitos: CC0, CC-BY e CC-BY-NC (portfólio não comercial), com créditos no rodapé. Rejeitados: assets de origem duvidosa (rips de jogos) ou sem licença clara. Preferência por modelo da 812 Superfast; se nenhum tiver qualidade aceitável, voltar ao usuário antes de trocar de carro.

## Propostas minhas (Claude) — corrigíveis

**Roteiro (6 capítulos, um scroll contínuo):**
1. **Entrada** — após a tela de som: escuridão total, faróis acendem, ronco do V12, "812" emerge ao fundo.
2. **Design** — câmera desliza pela carroceria (seção fixada, câmera em trilho controlada pelo scroll), frases curtas sobre o design.
3. **V12 6.5** — o carro se dissolve e o V12 é construído em partículas/linhas de luz (sem abrir o capô real); specs do motor (65°, 6496 cc, 800 cv @ 8500 rpm, 718 Nm).
4. **Aerodinâmica** — fluxo de ar desenhado em linhas de luz (shader) contornando o carro.
5. **Números** — 800 cv · 340 km/h · 0–100 em 2,9 s em tipografia gigante, contadores animados.
6. **Fim** — carro acelera e sai de cena, créditos (modelo 3D, sons, fontes) e aviso de projeto não afiliado.

**Componentes de assinatura:** tela de entrada com som + loader de progresso real dos assets; cursor customizado; transição em clip-path entre capítulos; indicador de capítulo/progresso; botão de mute persistente.

**Tecnologia:** Vite + JavaScript, Three.js (GLTF/Draco, iluminação de estúdio com HDRI, pós-processamento: bloom, vinheta, grão), GSAP + ScrollTrigger, Lenis para scroll suave, Web Audio API (ronco reagindo à velocidade do scroll).

**Tipografia:** condensada e pesada para display (ex.: família gratuita tipo "Anton"/"Bebas Neue" ou similar de licença livre) + sans neutra para textos.

**Idioma dos textos:** inglês (padrão de portfólio internacional/Awwwards).

**Hospedagem:** site estático (Vercel ou GitHub Pages).

**Local do projeto:** `C:\Users\matheus.pezzoti\ferrari-812-superfast`.

## Deixado ao construtor

- Escolha exata do modelo 3D e dos sons (respeitando licença), otimização (Draco, KTX2, tamanho de texturas).
- Timings, curvas de easing, posições de câmera, copy final dos textos curtos.
- Estrutura de código e organização de arquivos.
- Shader específico das linhas de luz e das partículas.
