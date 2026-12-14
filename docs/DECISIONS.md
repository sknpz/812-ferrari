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
