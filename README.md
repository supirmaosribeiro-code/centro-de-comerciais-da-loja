# Rádio Irmãos Ribeiro — Centro de Comerciais da Loja

**É a mesma rádio testada no Centro de Comerciais da Loja**, não uma
versão resumida: console horizontal com as abas **No ar**, **Estúdio**,
**Programação**, **Biblioteca**, **Notícias & Tempo** e
**Configurações** (Áudio e volume / Locução / Automação), estilos da
pasta raiz, linha do tempo "Antes · Agora · Depois" com a duração
e o horário previsto de cada música da playlist, cartwall, microfone
ao vivo, rotação
de eventos, grade programável, equalizador/compressor/nivelamento,
hora falada, notícias, previsão do tempo e o banco de vozes
profissionais — com os comerciais, a grade e as configurações que
estavam no Centro quando o pacote foi baixado.

## Atualizar o repositório da loja

Repositório: `supirmaosribeiro-code/centro-de-comerciais-da-loja`

1. Descompacte o ZIP baixado do Centro de Comerciais.
2. No repositório, envie **todos os arquivos descompactados**
   substituindo os atuais (*Add file → Upload files*, arrastando tudo,
   inclusive as pastas `.github` e `audios` — é nela que vai o banco de vozes, em arquivos MP3 separados para o pacote baixar leve). Ou, pelo terminal:

   ```bash
   git add .
   git commit -m "Radio completa: mesma versao do Centro de Comerciais"
   git push origin main
   ```

3. O GitHub Pages publica o site sozinho e o Actions gera o instalador
   Windows novo (abaixo). Se a página antiga aparecer, feche e abra de
   novo (ou Ctrl+F5): é o cache do navegador segurando a versão velha.

## Instalador Windows (.exe) — automático

Ao enviar para a branch `main`, o GitHub Actions roda o workflow
**Gerar instalador Windows** e monta o aplicativo de verdade
(Electron). Quando terminar (alguns minutos), baixe em
**Actions → a execução mais recente → Artifacts → instalador-windows**
e instale no PC da loja como qualquer programa.

## Versão instalável pelo navegador (PWA)

Com o GitHub Pages ativo (**Settings → Pages → Branch: main**), abra o
endereço publicado no Chrome/Edge do PC da loja e use **Instalar
aplicativo**. Vira aplicativo com ícone próprio, em janela horizontal,
e abre mesmo sem internet.

## O que funciona sem internet / o que pede internet

- **Retoma de onde parou:** fechou e abriu de novo, a rádio carrega a
  pasta e a última playlist e continua a música no minuto em que
  parou, sozinha. No aplicativo instalado a pasta fica guardada no
  próprio programa (nada de reconectar); no navegador/site, se ele
  pedir, um toque no banner verde libera. Desligar a rádio na mão
  guarda o ponto sem tocar sozinha na próxima abertura. Interruptor
  em Configurações → Automação → "Retomar de onde parou ao abrir".
- **Minimizar escondido:** no aplicativo instalado, fechar ou
  minimizar esconde a rádio na bandeja do Windows (perto do relógio)
  e ela continua tocando; clique no ícone para abrir, botão direito
  tem Tocar/Pausar, Próxima música e "Sair de verdade". Também dá
  para iniciar com o Windows, escondida e já tocando a última
  playlist (Configurações → Automação).
- **Caminho da pasta gravado (não apaga ao fechar):** o caminho da
  pasta raiz, o banco da rádio (estilos, comerciais, grade,
  configurações) e a última playlist ficam gravados em arquivos do
  próprio programa no PC, com cópia de segurança. Fechou e abriu de
  novo, a pasta continua apontada e as músicas carregam sozinhas —
  nada de refazer do zero. Em **Estilos** e na **Biblioteca**, o cartão
  "Caminho da pasta de músicas" mostra o caminho gravado e tem os
  botões **Gravar caminho** (escolhendo a pasta ou colando o caminho,
  ex.: D:\Musicas), **Trocar caminho** e **Excluir caminho
  guardado** (excluir só tira o apontamento; as músicas da pasta não
  são apagadas). A releitura da pasta usa cache e só remonta a
  biblioteca quando algo muda, para não travar o aplicativo.
- **Pasta de músicas:** aponte a pasta raiz uma vez e alimente com
  músicas novas no PC (cada estilo na sua subpasta): a rádio relê a
  pasta sozinha a cada 5 minutos e a música nova entra na fila sem
  interromper o que está tocando. Na aba **Spotify** dá para abrir a
  conta, tocar playlist/álbum/música colando o link e guardar na pasta
  do estilo os arquivos baixados legalmente (do Spotify não sai MP3:
  é protegido; os botões de download legal estão na própria aba).
- **Sem internet:** tocar a pasta de músicas, grade, rotação, hora
  falada, vinhetas, comerciais e dicas do banco de vozes que veio no
  pacote, configurações, cartwall e microfone. Tudo que você criar ou
  editar no aplicativo fica salvo no próprio PC.
- **Com internet:** atualizar notícias (Bahia e Brasil) e previsão do
  tempo de Igaporã.
- **Arquivo sw.js:** é o arquivo que faz o aplicativo instalável abrir
  sem internet, guardando só os arquivos do próprio aplicativo
  (página, ícones e áudios do pacote). Ele foi reescrito de forma
  restrita e comentada depois que o Windows Defender apontou falso
  positivo (Trojan:Script/Wacatac.H!ml) na versão anterior, que
  interceptava qualquer pedido; agora pedidos para outros endereços
  nem passam por ele.
- **Voz profissional nova** (comercial criado depois do pacote) é
  gerada **no próprio PC, sem internet**: o instalador já leva o motor
  neural embutido — os 28 timbres do catálogo sobre 3 vozes-base
  (pasta `voices/`, baixada
  na geração do instalador pelo GitHub Actions). No site do GitHub
  Pages ou no arquivo HTML, as vozes baixam uma única vez (cerca de
  175 MB, em Configurações → Locução → Vozes profissionais offline)
  e ficam guardadas no aparelho. Nada de voz do Windows e sem
  consumir token.
- **Ícone da rádio:** o mascote do Irmãos Ribeiro. Para trocar por
  qualquer imagem, Configurações → Automação → Ícone da rádio; a
  troca vale no console e na janela na hora e entra no próximo
  pacote/instalador baixado.

## Rodar no computador de quem programa

Requer Node.js 20+:

```bash
npm install
npm start        # abre o aplicativo (Electron)
npm run dist     # gera o instalador Windows em dist/
```

Sem Node, é só abrir o `index.html` no Chrome ou Edge.
