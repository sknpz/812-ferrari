# Próximos passos

## 1. Fechar a Fase 1 (abertura)

A Fase 1 só termina quando a abertura for considerada **impecável** (critério do design). Pendências:

### Avaliação do autor (aberta)

- [ ] **Som:** o V12 sintetizado convence? Se não, buscar uma gravação real com licença CC0, CC-BY ou CC-BY-NC (Freesound exige login para baixar) e colocá-la em `public/audio/ignition.mp3` e `public/audio/idle.mp3`. O motor de áudio usa as gravações automaticamente quando existem.
- [ ] **Pintura:** o vermelho parece "plástico". Ideias:
  - um HDRI de estúdio de verdade no lugar do `RoomEnvironment`;
  - réguas de luz (*softboxes*) refletidas no verniz;
  - ajustar `metalness`/`roughness` e o `clearcoat`.
- [ ] **Escudo na lateral:** ainda aparece um escudo escuro no para-lama. Decidir se fica ou sai. Se sair, descobrir o nome da malha e acrescentá-lo a `CAR_CONFIG.hideMeshes`.
- [ ] **Ritmo da intro:** 6,5 s está bom, longo ou curto? Os tempos estão em `src/scene/intro.js`, nos labels `dark`, `ignition`, `lights`, `reveal` e `settled`.
- [ ] **Faróis:** conferir se a intensidade e o "flicker" da ignição estão no ponto.

### Revisão independente

- [ ] Fazer uma revisão de código do branch inteiro por um revisor independente, com foco nos pontos de risco listados no plano ("Review Focus"):
  - clicar antes do fim do carregamento;
  - falha ao carregar o modelo;
  - entrar sem som e ativar o som depois;
  - rolar durante a intro;
  - aba oculta e redimensionamento.
- [ ] Corrigir o que for crítico ou importante, sempre com um teste que falhe antes da correção.

### Pontos conhecidos (menores)

- O build avisa que há arquivos acima de 500 kB: o three tem 780 kB e o decodificador Draco 719 kB. Isso é aceitável para um site pesado de propósito. Se quiser, dá para separar o three em um arquivo próprio.
- Desempenho medido só em GPU integrada (cerca de 48 fps a 1080p). Falta medir numa GPU dedicada, que é o alvo, e confirmar os 60 fps.
- O mapa de sombra é estático. Se o carro se mover em algum capítulo, chamar `stage.refreshShadows()` a cada quadro em que ele se move.

## 2. Fase 2: capítulos 2 (Design) e 5 (Números)

Cada fase ganha o seu próprio plano depois que a anterior for aprovada.

- **Capítulo 2 (Design):**
  - seção fixada na tela, com a câmera percorrendo a carroceria em trilho guiado pela rolagem;
  - frases curtas sobre o desenho.
- **Capítulo 5 (Números):** 800 cv, 340 km/h e 0–100 em 2,9 s em tipografia gigante, com contadores animados.
- Substituir o `min-height: 400vh` provisório pelas seções reais.
- Transições entre capítulos em `clip-path`, a assinatura visual do site.

## 3. Fase 3: capítulos 3 (V12) e 6 (Fim)

- **Capítulo 3 (V12 6.5):** o carro se dissolve e o V12 é construído em partículas e linhas de luz (decidido no design: não se abre o capô real).
  - Ficha do motor: 65°, 6496 cc, 800 cv a 8500 rpm, 718 Nm.
- **Capítulo 6 (Fim):** o carro acelera e sai de cena, e entram os créditos e o aviso de não afiliação.

## 4. Fase 4: extras (os primeiros a cortar se algo travar)

- **Capítulo 4 (Aerodinâmica):** um shader que desenha o fluxo de ar em linhas de luz em volta do carro.
- **Som reativo à rolagem:** a rotação do V12 acompanha a velocidade da rolagem. O sintetizador já aceita `setRpm`.
- **Cursor customizado.**

## 5. Publicação

- Hospedagem estática (Vercel ou GitHub Pages) a partir do `npm run build`.
- Escrever um texto de apresentação para o portfólio e, se fizer sentido, inscrever o site no Awwwards depois que todas as fases estiverem prontas.
