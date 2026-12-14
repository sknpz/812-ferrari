# Decisões de construção

Este arquivo registra o que foi decidido **durante** a construção da Fase 1. Em especial, onde o código se afastou do [plano](superpowers/plans/2026-12-14-fase-1-abertura.md) e por quê. O *porquê* do projeto como um todo está no [documento de design](superpowers/specs/2026-12-14-ferrari-812-site-design.md).

## Decisões do autor do projeto (na fase de design)

- **Objetivo:** peça de portfólio. Pode ser pesada; mobile e acessibilidade ampla não são prioridade.
- **Abordagem A+B:** carro 3D realista nos momentos-chave, e linhas de luz e partículas nas transições.
  - Descartadas: "só abstrato" (lê-se menos como Ferrari) e "foto/vídeo + tipografia" (menos técnico, e as imagens têm direitos autorais).
- **Direção visual "Estúdio Noir":** preto quase total, um único foco de luz, "812" gigante e apagado ao fundo, vermelho só no carro e em detalhes.
- **Som com tela de entrada:** "Enter with sound / without sound".
- **Motor em partículas:** se o modelo não tiver motor nem capô que abre, o capítulo do V12 é feito só com partículas e linhas de luz.
- **Ordem do trabalho:** sem prazo, mas a abertura tem de estar impecável antes dos demais capítulos.
- **Modelo:** "2017 Cavallo 812 Superfast" (CC-BY-4.0), escolhido entre dois candidatos.

## Decisões de implementação (Claude), por área

### Base e testes

- O projeto foi montado à mão (package.json e configs), sem o template `npm create vite`, para não sobrescrever a pasta, que já tinha documentação.
- **Testes:** Vitest + jsdom para a lógica e Playwright para o comportamento real no navegador.
  - Sob WebGL por software (SwiftShader), o modelo real demora cerca de 20 s para carregar.
  - Por isso os testes de navegador rodam um de cada vez, com limites de tempo maiores (90 s por teste, 45 s para o gate liberar).

### Tela de entrada e carregamento

- Uma regra global `[hidden] { display: none !important }`. O `display: flex` do gate anulava o atributo `hidden`, e o teste de navegador pegou isso.
- **O progresso inclui a compilação dos shaders** (`renderer.compileAsync`), como um item próprio do loader.
  - Sem isso, havia um travamento de cerca de 0,6 s na primeira rolagem.
  - Custo: o gate libera um pouco mais tarde.

### Áudio

- **V12 sintetizado** enquanto não houver gravação:
  - frequência de disparo f = rpm/60 × 6 (um V12 quatro tempos dispara 6 vezes por volta);
  - dentes de serra em f, f/2 e 2f;
  - distorção suave (tanh) e passa-baixa a 8f;
  - ruído em passa-banda a 1,5 kHz, que faz o som da admissão.
- `setRpm` ganhou um atraso opcional, para encadear as rampas da ignição no relógio do áudio: 900 → 3000 → 1000 rpm em 1,6 s.
- **Ainda não avaliado de ouvido.** Precisa da avaliação humana (ver próximos passos).

### Palco 3D

- O loop de render foi extraído (`createLoop`) para ser testável sem WebGL. Ele pausa com a aba oculta.
- Entrou o `OutputPass` no pós-processamento, necessário para o tone mapping e o sRGB corretos com o `EffectComposer` atual do three.
- **Sombra estática:** o mapa de sombra só é recalculado quando algo entra na cena, porque carro e luz ficam parados.
  - Ganho na GPU integrada (Intel UHD 630, 1080p): de 34–42 fps para cerca de 48 fps.
  - Se o carro passar a se mover nas próximas fases, é preciso chamar `stage.refreshShadows()`.

### O carro

- **Orientação automática:** a rotação vem do centro do carro até o centro dos faróis, para o nariz apontar para +x.
  - Funciona com qualquer modelo que tenha faróis detectáveis.
  - `CAR_CONFIG.rotationY` continua disponível como correção extra.
- **Faróis:** a busca usa primeiro o *nome do material* e só depois o nome da malha.
  - Neste modelo, a carcaça metálica se chama `headlightl_a_Metal_0` e acenderia junto.
  - O teste do plano que exigia o contrário foi dividido em dois.
- **Lentes transparentes:** a lente deste modelo tem alpha 0, e emissivo puro não aparece.
  - Solução: base preta com opacidade que acompanha a intensidade (opaca a partir de 1,5).
- **Emblemas:** ocultados por padrão de nome (`/badge/i`).
- **Otimização:** sem `join`, `flatten` ou `simplify`, para preservar os nomes das malhas, dos quais a classificação depende. O resultado ficou em 1,2 MB, contra 31 MB do original.
- **Carregamento:** um `HEAD` antes de carregar. Se a resposta for 404 ou HTML (o fallback do servidor de desenvolvimento), entra o carro provisório. Qualquer outro erro mostra "Failed to load. Retry".
- Foram descartados:
  - um candidato CC-BY com números idênticos a um modelo NC-SA (provável reenvio sem autorização);
  - modelos NC-SA, porque ShareAlike não estava na lista de licenças combinada.

### Intro e rolagem

- **O "812" gigante saiu do HTML e foi para dentro da cena 3D** (`scene/backdrop.js`), como um plano voltado para a câmera.
  - Atrás do canvas opaco, o texto em HTML ficava invisível.
  - Dentro da cena, ele fica atrás do carro e recebe a mesma vinheta e o mesmo granulado.
- **No "escuro", a luz ambiente também vai a zero**, e volta para 0,15 junto com o foco. Só apagando o foco, o carro continuava visível na ignição.
- **A órbita do capítulo 1 é −35°** (em direção ao perfil lateral). Com +35°, a câmera ia para a frente do carro.
- O texto do capítulo 1 é `position: fixed`, então só o recorte de saída o move.
- `#overlay` tem `min-height: 400vh` até os capítulos 2–6 existirem, para o rodapé ficar no fim.

## Avaliação da abertura (2026-12-14) e ajustes

Avaliação do autor: o som soava "totalmente eletrônico, de jogo dos anos 90", a pintura estava "muito gameficada", o escudo do para-lama **fica com o logo oficial** e o ritmo da intro está aprovado.

### Pintura: a causa era o modelo otimizado, não só a luz

- O `gltf-transform optimize` juntou todos os materiais em quatro `PaletteMaterialNNN` (uma textura de 64×4 px com cor, metal e rugosidade "achatados"). Como `classifyMeshes` procurava a pintura pelo **nome do material**, **a pintura com verniz nunca foi aplicada**: o carro aparecia com a cor chapada da paleta.
- **Correção:** quando o material é de paleta, o tipo vem do nome da malha (`<peça>_<material>_<n>`, padrão do Sketchfab), via `materialFromMeshName`. Cada grupo ganha um acabamento: pintura (Rosso Corsa sólido sob verniz), fibra de carbono, cromado, metal, rodas, borracha, vidro escuro e lente transparente. Pinças de freio, lanternas e interior mantêm a cor do modelo.
- **Faróis:** a lente de paleta é transparente pelo **alfa da textura**, não pelo `opacity`. Agora qualquer lente transparente perde a textura e segue a intensidade, como já acontecia com as de `opacity` baixo.
- **Vidros sobre os faróis** (`glasslhl`/`glassrhl`) e marcadores laterais viram "lente": transparentes, para não esconder a luz.
- **Estúdio:** o `RoomEnvironment` (a 0,15) quase não aparecia. Entrou um estúdio procedural só para reflexos: parede preta com uma softbox no teto, duas faixas longas nas laterais (as linhas de luz típicas de foto de carro em estúdio) e duas de contorno. Intensidade do ambiente: 0,9 (`ENV_INTENSITY`). Não usa nenhum arquivo, então não há licença a checar.
- **Tone mapping:** de ACES para Khronos PBR Neutral, que mantém o vermelho saturado (o ACES puxa para o laranja).
- **Bloom:** de 0,6 para 0,32 (limiar de 0,85 para 0,92). Antes, os faróis "lavavam" a frente do carro.

### Escudo no para-lama

- A malha `fendersbadge_a_Badge_0` tem três peças: um escudo em cada para-lama (~10 × 8,6 cm) e um emblema pequeno no bico. O "escudo escuro" que aparecia era o rebaixo vazio, porque a malha estava oculta.
- `prepareGltf` descarta as peças perto da linha central (o bico, junto com `bumperfbadge`, segue oculto) e projeta nos escudos uma textura plana por lado, em pé e nunca espelhada. As UVs do modelo só apontam para um texel da paleta.
- O escudo é desenhado num canvas (`scene/scudetto.js`): amarelo, faixa verde-branco-vermelho no topo, o cavalo e "S F". Sem a textura, o escudo continua oculto.
- **Licença:** o logo não tem licença livre: é marca e obra da Ferrari S.p.A. O desenho do cavalo vem do `Prancing horse.svg` da Wikipédia em inglês (lá, *fair use*). Ele fica **fora** do `ASSETS`, para a checagem de licença continuar estrita, e o `TRADEMARK_NOTICE` entra nos créditos do rodapé. Foi decisão do autor, ciente de que isso foge da regra de licenças livres do design.

### Som: gravação real

- **Fonte:** ["Ferrari 812 Superfast - engine and exhaust sound"](https://commons.wikimedia.org/wiki/File:Ferrari_812_Superfast_-_engine_and_exhaust_sound_(YouTube_UbQ5e4z5WXc).opus), Hungarian Supercar Spotters, CC BY 3.0. É da própria 812. CC BY 3.0 entrou na lista de licenças aceitas.
- **Como os trechos foram escolhidos** (sem ouvir: por análise de volume e frequência a cada 0,1–0,5 s):
  - 2–13 s: quase silêncio;
  - 14,1–14,7 s: o volume sobe (motor de arranque);
  - 14,8 s: o motor pega e entra num regime estável de ~83 Hz (marcha lenta acelerada da partida a frio), que depois cai para ~57 Hz e ~49 Hz.
- `ignition.flac` = 13,8–17,8 s (4,0 s, igual ao intervalo ignição → *settled* da intro). O motor pega ~1,7 s após o início da timeline, junto com a abertura do foco.
- `idle.flac` = 17,8–21,0 s + 15,3–17,8 s, com crossfade de potência constante de 0,25 s na emenda. Começa no sample seguinte ao fim da partida e termina onde começa, então o loop não tem salto.
- **Pós-processamento:** filtro passa-alta em 28 Hz (vento) e o mesmo ganho nos dois arquivos (+6,3 dB, pico em −1 dBFS).
- **FLAC, não MP3:** o MP3 acrescenta silêncio no começo, o que quebraria a emenda e o loop.
- **Emenda no relógio do áudio:** `engine.js` agenda o `idle` no instante exato em que a partida termina (`ignitionEnd`). A intro pede o `idle` pela timeline do GSAP, que roda na thread principal e pode chegar alguns milissegundos antes ou depois.
- O sintetizador continua como reserva se as gravações não carregarem.

## Segunda avaliação (2026-12-14)

O autor reprovou também a gravação real ("ainda tá horrível"), apontou defeitos de reflexo durante a rolagem e achou o escudo de "qualidade extremamente baixa".

### Som desligado

- `FEATURES.sound = false` (`src/core/features.js`). A tela de entrada mostra um único **Enter** (o botão mantém o id `#gate-silent`), o botão de som some e nada é criado: um objeto mudo recebe as chamadas da intro.
- As gravações saíram de `public/audio/` e dos créditos. O motor de áudio (emenda no relógio do áudio, sintetizador de reserva) continua pronto para quando houver um som bom.
- Lição: gravação de *spotter* (microfone de câmera ou celular, na rua, comprimida para o YouTube) não serve, mesmo sendo do carro certo. É preciso gravação profissional de campo.

### Reflexos durante a rolagem

O que aparecia em sequência de quadros da rolagem do capítulo 1, e a correção de cada um:

| Defeito | Causa | Correção |
|---|---|---|
| Pontos brancos estourados que surgem e somem (base do para-brisa, para-lama, cabine) | O `SpotLight` é um ponto: no verniz quase espelhado ele gera um brilho de poucos pixels, que o bloom transforma em bolas, e que pula de faceta em faceta enquanto a câmera gira | Luz-chave de área (`RectAreaLight`, 5,2 × 2,4 m, a mesma softbox refletida no verniz). Área de luz não projeta mapa de sombra, então entrou uma **sombra de contato** (`scene/contactShadow.js`) calculada uma vez quando o carro entra (`stage.refreshShadows()` refaz) |
| Reflexos ondulados e em zigue-zague no ombro e nas portas | Normais da malha com poucos polígonos e comprimidas pelo Draco (10 bits), num verniz com rugosidade 0,025 | `clearcoatRoughness` 0,05 e softboxes laterais mais largas e suaves. **Recalcular as normais (`toCreasedNormals`) foi testado e piorou** (mais zigue-zague), então foi descartado |
| Bordas serrilhadas, inclusive no contorno do escudo | O `EffectComposer` renderiza num alvo sem multisampling: o `antialias: true` do canvas não vale com pós-processamento | MSAA 4× no alvo do composer |

### Escudo

- No tamanho real da tela o escudo tem uns 20 × 28 px. O que pesava era o serrilhado, a falta de borda e o traço fino demais para sobreviver à redução.
- **Borda no contorno da peça:** `dressBadge` calcula a envoltória convexa dos vértices projetados (a peça é fechada, então não há arestas abertas para seguir) e passa à textura (`texture.userData.setOutline`), que redesenha com a borda preta exatamente na borda da peça.
- Textura em 1024 × 1220, cavalo maior, letras mais grossas, anisotropia 16.
- **Supersampling:** telas de DPR 1 renderizam a 1,5× (`MIN_RENDER_SCALE`), o que deixa todos os detalhes pequenos mais nítidos.

### Custo

Medido no Brave headless com a GPU (RTX 5060), sem vsync, depois da intro:

| Tela | Buffer interno | fps |
|---|---|---|
| 1920 × 1080 | 2880 × 1620 | ~390 |
| 2560 × 1440 | 3840 × 2160 | ~235 |

GPU integrada não foi medida com as mudanças (antes rodava a ~48 fps a 1080p, sem supersampling).

## Som escolhido (2026-12-14, terceira avaliação)

Reflexos e escudo foram aprovados. Para o som, o autor ouviu os candidatos da pesquisa e escolheu o nº 1: **Ferrari 812 Superfast 2018, take t7 "Onbrd Start Idle Steady Blips Off, Engine Mix"**, da Pole Position Production (Sonniss GDC 2020). O WAV original (96 kHz/24-bit) veio do archive.org e o MD5 confere com o publicado ali.

- **Pedido do autor:** tocar de 0 a 5 s e depois fazer loop de 5 → 3 s, porque "entre 3 e 5 o motor fica estabilizado". Mais adiante vêm as aceleradas, que não servem.
- **O que a análise do original mostrou** (volume e frequência a cada 0,1 s):

  | Trecho | O que é |
  |---|---|
  | 0–2,2 s | quase silêncio |
  | 2,2–2,9 s | motor de arranque |
  | 3,0–4,1 s | ronco da pegada, o trecho mais alto (−22 dB) |
  | 4,1–4,6 s | giro assentando |
  | 4,6 s em diante | marcha lenta estável (−30 dB, ~84 Hz) |

  O loop literal de 5 → 3 s repetiria o ronco da pegada a cada 2 s (o carro "ligaria" de novo a cada volta). Por isso foi seguida a intenção: loop só da parte estável.
- **Corte aplicado:**
  - `ignition.ogg`: 1,4–5,0 s. Começa em 1,4 s, e não em 0, para cortar o silêncio: o arranque cai junto com a abertura da luz da intro.
  - `idle.ogg`: 5,0–7,5 s em loop. Os últimos 0,35 s fazem crossfade com 4,65–5,0 s, então o fim do loop chega exatamente ao primeiro sample do começo. Uma compensação lenta de volume (0,82–1,06×, valendo 1 nas pontas) tira a subida de ~2 dB que a marcha lenta tem nesse trecho.
  - O mesmo ganho nos dois arquivos (+11,1 dB, pico em −1 dBFS).
- **Formato Ogg Opus 192 kbps:** a licença proíbe redistribuir os arquivos como efeitos sonoros, então vão só trechos recortados e comprimidos. O Opus registra o próprio preenchimento: os arquivos decodificam com 3,600 s e 2,500 s exatos. Nas emendas, o salto entre samples (0,004–0,007) fica abaixo da variação normal dentro do próprio áudio (99% dos passos ficam até 0,012), então não deve gerar clique.
- **Emenda feita pelo motor de áudio:** ao tocar a partida, `engine.js` já agenda a marcha lenta no fim exato dela, pelo relógio do áudio. O pedido de `idle` da intro, que chega pela thread principal, vira no-op. Antes, uma partida mais curta que o intervalo da intro deixaria um buraco de silêncio.
