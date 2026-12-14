# Próximos passos

## 1. Fechar a Fase 1 (abertura)

A Fase 1 só termina quando a abertura for considerada **impecável** (critério do design). Pendências:

### Avaliação do autor

Primeira rodada (2026-12-14), já aplicada (detalhes em [DECISIONS.md](DECISIONS.md#avaliação-da-abertura-2026-12-14-e-ajustes)):

- [x] **Som:** o sintetizado soava eletrônico. Trocado pela gravação real de uma 812 (CC BY 3.0).
- [x] **Pintura:** estava "gameficada". Materiais por peça, estúdio com softboxes, tone mapping neutro e bloom contido.
- [x] **Escudo na lateral:** fica, com o logo oficial.
- [x] **Ritmo da intro:** 6,5 s aprovado.

Segunda rodada (aberta):

- [ ] **Ouvir o som novo** com som ligado. Se a partida soar estranha (ruído de rua, vozes), os cortes estão em `DECISIONS.md` e dá para trocar de trecho. A mesma gravação tem acelerações (~86–90 s e ~130–133 s), úteis para o som reativo à rolagem da Fase 4.
- [ ] **Faróis:** conferir se a intensidade e o "flicker" da ignição estão no ponto (o bloom ficou mais contido).
- [ ] **O "812" ao fundo** quase não aparece atrás do carro. Decidir se ganha mais contraste.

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
