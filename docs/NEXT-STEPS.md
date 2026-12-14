# Próximos passos

## 1. Fechar a Fase 1 (abertura)

A Fase 1 só termina quando a abertura for considerada **impecável** (critério do design). Pendências:

### Avaliação do autor

Primeira rodada (2026-12-14), já aplicada (detalhes em [DECISIONS.md](DECISIONS.md#avaliação-da-abertura-2026-12-14-e-ajustes)):

- [x] **Som:** o sintetizado soava eletrônico. Trocado pela gravação real de uma 812 (CC BY 3.0).
- [x] **Pintura:** estava "gameficada". Materiais por peça, estúdio com softboxes, tone mapping neutro e bloom contido.
- [x] **Escudo na lateral:** fica, com o logo oficial.
- [x] **Ritmo da intro:** 6,5 s aprovado.

Segunda rodada (2026-12-14), aplicada:

- [x] **Som:** a gravação real também foi reprovada. Som **desligado** (`FEATURES.sound = false`) até achar uma gravação profissional.
- [x] **Reflexos ao rolar:** luz-chave de área + sombra de contato, verniz um pouco menos espelhado, MSAA.
- [x] **Escudo:** borda no contorno da peça, textura maior, supersampling.

Aberto:

- [x] **Som:** escolhida a 812 da Pole Position (candidato nº 1). Recortada em partida + marcha lenta em loop, som religado.
- [ ] **Ouvir o som no site** e ajustar o corte se preciso (`cut` documentado em `DECISIONS.md`).
- [ ] **Faróis:** conferir intensidade e "flicker" da ignição.
- [ ] **O "812" ao fundo** quase não aparece atrás do carro. Decidir se ganha mais contraste.
- [ ] Medir numa GPU integrada com o supersampling. Se cair muito, baixar `MIN_RENDER_SCALE` só quando a GPU for fraca.

### Som: candidatos (pesquisa de 2026-12-14)

Gravações profissionais da **Pole Position Production** que vêm nos **Sonniss GDC Game Audio Bundles**. São grátis, sem conta, e a [licença](https://sonniss.com/gdc-bundle-license/) permite uso em projetos publicados, sem crédito obrigatório. O que ela não permite é redistribuir os arquivos como efeitos sonoros, então **só os trechos editados e comprimidos entram no repositório, nunca os WAVs originais**.

Os tempos abaixo foram estimados por forma de onda e espectrograma, sem ouvir. Ouça pelos links (cópia no archive.org) e baixe pela fonte oficial: https://sonniss.com/gameaudiogdc. Os pacotes são grandes (o GDC 2020 tem 48 GB), mas o torrent oficial deve permitir marcar só a pasta do carro.

| # | Gravação | O que tem | Ouvir |
|---|---|---|---|
| 1 | **Ferrari 812 Superfast 2018**, take t7 "Onbrd Start Idle Steady Blips Off, Engine Mix" (GDC 2020), WAV 96 kHz/24 estéreo | partida ~2,8–4,5 s · **marcha lenta estável ~8–31 s** · aceleradas ~32–51 s · desligamento ~57 s. Risco: perspectiva "onboard" (microfones no motor), não o escapamento por fora | [prévia](https://archive.org/download/SonnissGameAudioGDCPart6/Pole%20Position%20-%20Ferrari%20812%20Superfast%202018/Ferrari%2C%20812%2C%20t7%2C%20Onbrd%2C%20Start%2C%20Idle%2C%20Steady%2C%20Blips%2C%20Off%2C%20Engine%2C%20Mix.mp3) |
| 2 | Lamborghini Huracán 2014 (V10), t12 "ext start idle blips off XY RSM191" (GDC 2019) | a melhor partida e marcha lenta **gravadas por fora** · marcha lenta ~8,5–24 s | [prévia](https://archive.org/download/game-audio-gdcpart-5/Sonniss.com%20-%20GDC%202019%20-%20Game%20Audio%20Bundle/Pole%20Position%20-%20Lamborghini%20Huracan%202014/lamborghini_huracan_t12_ext_start_idle_blips_off_XY_RSM191.mp3) |
| 3 | Aston Martin DB9 2017 (V12), t7 onboard (GDC 2019), mono | marcha lenta longa (~8–34 s e ~59–92 s) · partida fraca | [prévia](https://archive.org/download/game-audio-gdcpart-5/Sonniss.com%20-%20GDC%202019%20-%20Game%20Audio%20Bundle/Pole%20Position%20-%20Aston%20Martin%20DB9%202017/Aston_Martin_DB9_t7_Onbrd_Start_Idle_Blips_Steadies_in_Neutral_Off_Engine_Right_DPA4062.mp3) |
| 4 | Ferrari 812, t2 "Ext Medium By ORTF CMC6" (GDC 2020) | passagem em velocidade média (~108–131 s), útil nos capítulos seguintes | [prévia](https://archive.org/download/SonnissGameAudioGDCPart6/Pole%20Position%20-%20Ferrari%20812%20Superfast%202018/Ferrari%2C%20812%2C%20t2%2C%20Ext%2C%20Medium%2C%20By%2C%20ORTF%2C%20CMC6.mp3) |

Reserva: Ferrari F12 2016 (mesmo V12 F140) e as passagens da Lamborghini Aventador, no mesmo pacote. Fontes descartadas na pesquisa: Freesound (quase tudo amador), Pixabay (origem incerta), Mixkit (genérico), BBC (licença não cobre site público) e bibliotecas pagas (~US$ 249).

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
- Desempenho: ~390 fps a 1080p numa RTX 5060 (medido em 2026-12-14). GPU integrada ainda não medida depois do supersampling.
- A sombra de contato é calculada uma vez. Se o carro se mover em algum capítulo, chamar `stage.refreshShadows()` a cada quadro em que ele se move.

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
