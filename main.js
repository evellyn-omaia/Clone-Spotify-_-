import { salvar, buscar, deletar, atualizar } from "./crud.js";

const NOMES_FAVORITOS = ["Favoritos", "Músicas Curtidas"];

const titulo = document.getElementById("titulo");
const descricao = document.getElementById("descricao");
const btnSalvar = document.getElementById("salvar");
const grid = document.getElementById("gridAlbuns");

const inputBusca = document.getElementById("inputBusca");

const inputCapa = document.getElementById("inputCapa");
const btnArquivo = document.getElementById("adicionarArquivo");
const previewCapa = document.getElementById("previewCapa");

const nomeMusicaInput = document.getElementById("nomeMusica");
const linkMusicaInput = document.getElementById("linkMusica");
const btnAddMusica = document.getElementById("addMusica");

const playerAudio = document.getElementById("playerAudio");
const nomeAtual = document.getElementById("nomeAtual");

let imagemBase64 = "";
let albumAtualId = null;

// ================= BUSCA =================
inputBusca.addEventListener("input", async () => {
  const termo = inputBusca.value.toLowerCase();
  const dados = await buscar();

  grid.innerHTML = "";

  if (!termo) return carregarAlbuns();

  for (let id in dados) {
    const album = dados[id];

    const matchAlbum = album.titulo.toLowerCase().includes(termo);

    let matchMusica = false;
    (album.musicas || []).forEach(m => {
      if (m.nome.toLowerCase().includes(termo)) {
        matchMusica = true;
      }
    });

    if (matchAlbum || matchMusica) {
      criarCard(album, id);
    }
  }

  if (grid.innerHTML === "") {
    grid.innerHTML = "<p>Nada encontrado...</p>";
  }
});

// ================= IR PARA HOME =================
window.irHome = () => {
  // fechar telas
  document.getElementById("telaAlbum").style.display = "none";
  document.getElementById("caixaAlbum").style.display = "none";
  document.getElementById("caixaAdicionarMusica").style.display = "none";

  // mostrar grid novamente
  document.getElementById("gridAlbuns").style.display = "grid";

  // limpar busca se existir
  const busca = document.getElementById("busca");
  inputBusca.value = "";
  if (busca) busca.value = "";

  // recarregar álbuns
  carregarAlbuns();
};

// ================= CAPA =================
btnArquivo.onclick = () => inputCapa.click();

inputCapa.onchange = () => {
  const file = inputCapa.files[0];
  const reader = new FileReader();

  reader.onload = () => {
    imagemBase64 = reader.result;
    previewCapa.src = imagemBase64;
    previewCapa.style.display = "block";
  };

  reader.readAsDataURL(file);
};

// ================= SALVAR ÁLBUM =================
btnSalvar.onclick = async () => {
  if (!titulo.value || !imagemBase64) return alert("Preencha tudo");

  await salvar({
    titulo: titulo.value,
    capa: imagemBase64,
    descricao: descricao.value,
    musicas: [],
    favorito: false
  });

  titulo.value = "";
  descricao.value = "";
  imagemBase64 = "";
  previewCapa.style.display = "none";

  document.getElementById("caixaAlbum").style.display = "none";

  carregarAlbuns();
};

// ================= PLAYER =================
window.tocarMusica = async (arquivo, nome) => {
  playerAudio.src = arquivo;
  playerAudio.play();
  nomeAtual.textContent = nome;

  // salvar histórico
  localStorage.setItem("ultimaMusica", JSON.stringify({
    nome,
    arquivo,
    data: Date.now(),
    albumId: albumAtualId
  }));

  // contar plays
  let plays = JSON.parse(localStorage.getItem("plays")) || {};
  plays[nome] = (plays[nome] || 0) + 1;
  localStorage.setItem("plays", JSON.stringify(plays));
};

// ================= CURTIDAS =================
window.favoritarMusica = async (nome, arquivo) => {
  let dados = await buscar();

  let favId = null;

  // 🔎 procura qualquer nome de favoritos existente
  for (let id in dados) {
    if (NOMES_FAVORITOS.includes(dados[id].titulo)) {
      favId = id;
      break;
    }
  }

  // 🆕 se não existir nenhum, cria um padrão
  if (!favId) {
    const novo = {
      titulo: "Favoritos",
      capa: "https://cdn-icons-png.flaticon.com/512/833/833472.png",
      descricao: "Músicas favoritas",
      musicas: []
    };

    await salvar(novo);

    dados = await buscar();

    for (let id in dados) {
      if (dados[id].titulo === "Favoritos") {
        favId = id;
      }
    }
  }

  const favAlbum = dados[favId];
  favAlbum.musicas = favAlbum.musicas || [];

  // 🚫 evita duplicar música
  const jaExiste = favAlbum.musicas.some(m => m.nome === nome);

  if (jaExiste) {
    alert("Essa música já está nos favoritos");
    return;
  }

  favAlbum.musicas.push({ nome, arquivo });

  await atualizar(favId, { musicas: favAlbum.musicas });

  alert("Adicionado aos favoritos!");
};

// ================= ABRIR FAVORITOS =================
window.abrirFavoritos = async () => {
  const dados = await buscar();

  let favId = null;

  for (let id in dados) {
    if (NOMES_FAVORITOS.includes(dados[id].titulo)) {
      favId = id;
      break;
    }
  }

  if (!favId) {
    alert("Nenhuma música favoritada ainda");
    return;
  }

  abrirAlbum(favId);
};

window.verBiblioteca = async () => {
  document.getElementById("telaAlbum").style.display = "none";
  document.getElementById("caixaAlbum").style.display = "none";
  document.getElementById("caixaAdicionarMusica").style.display = "none";

  grid.style.display = "grid";
  inputBusca.value = "";

  const dados = await buscar();
  grid.innerHTML = "";

  // 🔥 ordenar por mais recente tocado
  const ultima = JSON.parse(localStorage.getItem("ultimaMusica"));

  let lista = Object.entries(dados);

  if (ultima) {
    lista.sort((a, b) => {
      if (a[0] === ultima.albumId) return -1;
      if (b[0] === ultima.albumId) return 1;
      return 0;
    });
  }

  // render álbuns
  lista.forEach(([id, album]) => {
    criarCard(album, id);
  });

  // ================= DESTAQUES =================
  renderDestaques(dados);
};

function renderDestaques(dados) {
  const plays = JSON.parse(localStorage.getItem("plays")) || {};

  let musicaTop = null;
  let max = 0;

  // 🎵 música mais ouvida
  for (let nome in plays) {
    if (plays[nome] > max) {
      max = plays[nome];
      musicaTop = nome;
    }
  }

  let musicaArquivo = "";
  let albumTopId = null;
  let albumTop = null;
  let maxAlbum = 0;

  // 🔎 encontrar dados da música e álbum
  for (let id in dados) {
    const album = dados[id];

    let total = 0;

    (album.musicas || []).forEach(m => {
      if (m.nome === musicaTop) {
        musicaArquivo = m.arquivo;
        albumTopId = id;
        albumTop = album;
      }

      total += plays[m.nome] || 0;
    });

    if (total > maxAlbum) {
      maxAlbum = total;
      albumTopId = id;
      albumTop = album;
    }
  }

  const container = document.createElement("div");
  container.style.marginTop = "40px";

  container.innerHTML = `
    <h2><i class="ri-mv-ai-fill"></i> Destaques</h2>

    <div style="display: flex; gap: 20px; margin-top: 20px;">

      <div class="card" style="width: 200px;">
        <h3><i class="ri-music-ai-fill"></i> Mais ouvida</h3>
        <p>${musicaTop || "Nenhuma"}</p>
        ${
          musicaTop
            ? `<button onclick="tocarMusica('${musicaArquivo}', '${musicaTop}')">▶ Tocar</button>`
            : ""
        }
      </div>

      <div class="card" style="width: 200px; cursor:pointer;" 
           onclick="abrirAlbum('${albumTopId}')">
        <h3><i class="ri-album-fill"></i> Álbum mais ouvido</h3>
        ${
          albumTop
            ? `<img src="${albumTop.capa}">
               <p>${albumTop.titulo}</p>`
            : "<p>Nenhum</p>"
        }
      </div>

    </div>
  `;

  grid.appendChild(container);
}

// ================= ABRIR ÁLBUM =================
window.abrirAlbum = async (id) => {
  albumAtualId = id;

  const dados = await buscar();
  const album = dados[id];

  grid.style.display = "none";
  document.getElementById("telaAlbum").style.display = "block";

  document.getElementById("albumTitulo").textContent = album.titulo;
  document.getElementById("albumCapa").src = album.capa;

  const lista = document.getElementById("musicasAlbum");
  lista.innerHTML = "";

  (album.musicas || []).forEach((m, i) => {
    const li = document.createElement("li");

    li.innerHTML = `
      <p>${m.nome}</p>
      <button onclick="tocarMusica('${m.arquivo}', '${m.nome}')">▶</button>
     <button onclick="favoritarMusica('${m.nome}', '${m.arquivo}')"><i class="ri-heart-line"></i></button>
      <button onclick="removerMusica(${i})">Excluir</button>
    `;

    lista.appendChild(li);
  });

  document.getElementById("btnAddMusicaAlbum").onclick = () => {
    document.getElementById("caixaAdicionarMusica").style.display = "flex";
  };
};

// ================= SALVAR MÚSICA =================
btnAddMusica.onclick = async () => {
 
  const nome = nomeMusicaInput.value;
  const link = linkMusicaInput.value;

  if (!nome || !link) return alert("Preencha tudo");

  const dados = await buscar();
  const album = dados[albumAtualId];

 album.musicas = album.musicas || [];

  album.musicas.push({ nome, arquivo: link });

  await atualizar(albumAtualId, { musicas: album.musicas });

  nomeMusicaInput.value = "";
  linkMusicaInput.value = "";

  document.getElementById("caixaAdicionarMusica").style.display = "none";

  abrirAlbum(albumAtualId);
};

// ================= VOLTAR =================
window.voltar = () => {
  grid.style.display = "grid";
  document.getElementById("telaAlbum").style.display = "none";
};

// ================= CARDS =================
function criarCard(album, id) {
  const div = document.createElement("div");
  div.classList.add("card");

  div.innerHTML = `
    <img src="${album.capa}">
    <h3>${album.titulo}</h3>
    <button onclick="abrirAlbum('${id}')">Abrir</button>
    <button onclick="remover('${id}')">Excluir</button>
  `;

  grid.appendChild(div);
}

// ================= LISTAR =================
async function carregarAlbuns() {
  const dados = await buscar();
  grid.innerHTML = "";

  for (let id in dados) {
    criarCard(dados[id], id);
  }
}

// ================= DELETAR =================
window.remover = async (id) => {
  await deletar(id);
  carregarAlbuns();
};

carregarAlbuns();