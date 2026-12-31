// Radio Irmaos Ribeiro - arquivo de funcionamento sem internet.
//
// Este arquivo e o "service worker" do aplicativo instalavel (PWA):
// ele guarda uma copia dos arquivos do proprio aplicativo (a pagina,
// o manifesto, os icones e os audios de comerciais que vieram no
// pacote) para a radio abrir mesmo quando a internet cair.
//
// O que ele NAO faz: nao le outros sites, nao guarda senhas, nao
// envia nada para fora e nao mexe em nenhum arquivo do computador.
// Pedidos para outros enderecos (tempo, noticias, Spotify) passam
// direto, sem serem guardados aqui.
"use strict";

const NOME_DO_CACHE = "radio-irmaos-ribeiro-v21";
const PREFIXO_DO_CACHE = "radio-irmaos-ribeiro-";
const ARQUIVOS_DO_APLICATIVO = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
];

// So entram no cache os arquivos do proprio aplicativo, servidos
// pelo mesmo endereco da pagina. Qualquer outro pedido e ignorado.
function ehArquivoDoAplicativo(endereco) {
  if (endereco.origin !== self.location.origin) return false;
  const caminho = endereco.pathname;
  if (caminho.endsWith("/")) return true; // pagina principal do aplicativo
  if (caminho.includes("/audios/")) {
    return /.(mp3|m4a|aac|wav|ogg|opus|flac|webm|wma|wmv|aiff|caf|amr|awb|3gp|mid)$/.test(caminho);
  }
  return ARQUIVOS_DO_APLICATIVO.some(function (nome) {
    return caminho === "/" + nome || caminho.endsWith("/" + nome);
  });
}

// Na instalacao, guarda os arquivos basicos do aplicativo.
self.addEventListener("install", function (evento) {
  evento.waitUntil(
    caches.open(NOME_DO_CACHE).then(function (cache) {
      return cache.addAll(ARQUIVOS_DO_APLICATIVO);
    })
  );
});

// Ao ativar a versao nova, apaga apenas os caches antigos DESTA
// radio (pelo prefixo do nome), sem tocar em cache de outro site.
self.addEventListener("activate", function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nomes) {
      const antigos = nomes.filter(function (nome) {
        return nome.startsWith(PREFIXO_DO_CACHE) && nome !== NOME_DO_CACHE;
      });
      return Promise.all(
        antigos.map(function (nome) {
          return caches.delete(nome);
        })
      );
    })
  );
});

// Com internet, busca a versao atual do arquivo e atualiza a copia
// guardada. Sem internet, entrega a copia guardada. Pedidos que nao
// sao arquivos do aplicativo nao passam por aqui.
self.addEventListener("fetch", function (evento) {
  const pedido = evento.request;
  if (pedido.method !== "GET") return;
  const endereco = new URL(pedido.url);
  if (!ehArquivoDoAplicativo(endereco)) return;

  evento.respondWith(
    fetch(pedido)
      .then(function (resposta) {
        if (resposta.ok) {
          const copiaParaGuardar = resposta.clone();
          caches.open(NOME_DO_CACHE).then(function (cache) {
            return cache.put(pedido, copiaParaGuardar);
          });
        }
        return resposta;
      })
      .catch(function () {
        return caches.match(pedido).then(function (guardado) {
          if (guardado) return guardado;
          // Pagina principal sem internet: abre a copia guardada.
          return caches.match("index.html");
        });
      })
  );
});
