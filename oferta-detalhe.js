(async () => {
  const el = id => document.getElementById(id);
  const nome = new URLSearchParams(location.search).get("item");
  const conteudo = el("conteudoProduto");

  function mostrarEstado(mensagem) {
    for (const secao of conteudo.querySelectorAll("section")) secao.hidden = true;
    el("statusOferta").textContent = mensagem;
    el("statusOferta").hidden = false;
  }

  try {
    const [ofertas, resposta] = await Promise.all([
      window.QAOfertas.carregar(),
      fetch("fichas-ofertas.json", { cache: "no-cache" })
    ]);
    const oferta = ofertas.find(item => item.nome === nome);
    if (!oferta || !Number.isFinite(oferta.preco)) {
      mostrarEstado("Oferta da semana encerrada ou não encontrada.");
      return;
    }

    if (!resposta.ok) throw new Error("Ficha da oferta indisponível.");
    const fichas = await resposta.json();
    const ficha = Object.hasOwn(fichas, nome) ? fichas[nome] : null;
    if (!ficha) throw new Error("Ficha da oferta não encontrada.");

    const preco = "U$ " + oferta.preco.toFixed(2);
    document.title = nome + " | Queen Anne";
    el("pdpTitle").textContent = nome;
    el("pdpPrice").textContent = preco;
    el("pdpDescFull").textContent = ficha.descricao;

    const specs = el("pdpSpecsResumo");
    const titulo = document.createElement("h3");
    titulo.textContent = "Especificações";
    specs.append(titulo);
    for (const [chave, valor] of Object.entries(ficha.especificacoes)) {
      const linha = document.createElement("div");
      const rotulo = document.createElement("strong");
      const texto = document.createElement("span");
      rotulo.textContent = chave;
      texto.textContent = valor;
      linha.append(rotulo, texto);
      specs.append(linha);
    }

    const foto = el("pdpHeroImg");
    foto.alt = nome;
    if (/^Imgparte3\/oferta-\d{2}\.webp$/.test(oferta.fotoOferta || "")) {
      foto.addEventListener("error", () => foto.removeAttribute("src"), { once: true });
      foto.src = oferta.fotoOferta;
    } else {
      foto.removeAttribute("src");
    }

    const mensagem = encodeURIComponent("Olá! Tenho interesse na oferta: " + nome + " - " + preco);
    el("btnWhats").href = "https://wa.me/595987374159?text=" + mensagem;
    el("btnWhats").hidden = false;
    window.QAOfertas.aoEncerrar(() => mostrarEstado("Oferta da semana encerrada."));

    if (oferta.tipo === "produto" || oferta.tipo === "variante") {
      window.QAOfertas.consultar(oferta.tipo, [oferta.codigo]).then(([cadastro]) => {
        if (!cadastro) return;
        const link = el("linkCatalogoOferta");
        link.href = oferta.tipo === "variante"
          ? "produto.html?produto=" + encodeURIComponent(cadastro.produto_chave) + "&variante=" + oferta.codigo
          : "produto.html?id=" + oferta.codigo;
        link.hidden = false;
      }).catch(() => {});
    }
  } catch {
    mostrarEstado("Não foi possível carregar a ficha da oferta.");
  } finally {
    el("loadingProduto").remove();
    conteudo.classList.remove("pdp-carregando");
  }
})();
