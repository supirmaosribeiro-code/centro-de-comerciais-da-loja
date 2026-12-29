# Rádio Irmãos Ribeiro — aplicativo da loja

Rádio interna do Irmãos Ribeiro Supermercados (Igaporã-BA), em formato
horizontal com abas (**No ar** e **Configurações e edição**): toca as
músicas da pasta do PC separadas por estilo, fala as horas, o comercial
digitado e a vinheta da loja — sempre ao terminar uma música, nunca por
cima dela. Funciona sem internet; a voz é a do Windows.

Notícias, previsão do tempo e comerciais com voz profissional de IA
continuam no Centro de Comerciais da Loja (precisam de internet).

## Subir este pacote no GitHub

1. Descompacte o ZIP baixado do Centro de Comerciais.
2. Crie um repositório novo no GitHub (ex.: `radio-irmaos-ribeiro`).
3. Envie **todos os arquivos descompactados** para o repositório
   (na página do repositório: *Add file → Upload files*, arrastando
   tudo, inclusive as pastas `.github`). Ou, pelo terminal:

   ```bash
   git init
   git add .
   git commit -m "Radio Irmaos Ribeiro"
   git branch -M main
   git remote add origin https://github.com/SEU-USUARIO/radio-irmaos-ribeiro.git
   git push -u origin main
   ```

## Gerar o instalador Windows (.exe) — automático

Ao enviar para a branch `main`, o GitHub Actions roda o workflow
**Gerar instalador Windows** e monta o aplicativo de verdade
(Electron). Quando terminar (alguns minutos), baixe o instalador em
**Actions → a execução mais recente → Artifacts → instalador-windows**
e instale no PC da loja como qualquer programa.

## Versão instalável pelo navegador (PWA)

1. No repositório: **Settings → Pages → Branch: main → Save**.
2. Abra o endereço publicado no Chrome/Edge do PC da loja.
3. Use **Instalar aplicativo** (ícone na barra de endereço ou menu ⋮).
   Vira um aplicativo com ícone próprio, em janela horizontal, e abre
   mesmo sem internet.

## Rodar no computador de quem programa

Requer Node.js 20+:

```bash
npm install
npm start        # abre o aplicativo (Electron)
npm run dist     # gera o instalador Windows em dist/
```

Sem Node, é só abrir o `index.html` no Chrome ou Edge.

## Uso na loja

1. Aba **No ar** → **Escolher pasta raiz das músicas** (a pasta que
   dentro tem as pastas de cada estilo). Nada toca sozinho.
2. Marque os estilos e aperte **▶ Tocar**.
3. Aba **Configurações e edição**: intervalo da hora falada, comercial
   digitado e vinheta — desmarque o que não quiser que toque.

Ao reabrir, escolha a pasta raiz de novo: o navegador exige esse toque
para liberar as músicas do PC (segurança do Windows/navegador).
