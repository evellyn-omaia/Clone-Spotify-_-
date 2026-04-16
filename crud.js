import { initializeApp } from "https://www.gstatic.com/firebasejs/12.11.0/firebase-app.js";
import { getDatabase, ref, push, get, remove, update } 
from "https://www.gstatic.com/firebasejs/12.11.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyA6Z4v4DZVkRxW_Nxd-oFopox6MA9UjHxc",
  authDomain: "spotify-clone-e9b01.firebaseapp.com",
  databaseURL: "https://spotify-clone-e9b01-default-rtdb.firebaseio.com/",
  projectId: "spotify-clone-e9b01",
  storageBucket: "spotify-clone-e9b01.appspot.com",
  messagingSenderId: "1087702397562",
  appId: "1:1087702397562:web:e5e89ff70d939d304401c3"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// CREATE
export async function salvar(album) {
  await push(ref(db, "albuns"), album);
}

// READ
export async function buscar() {
  const snapshot = await get(ref(db, "albuns"));
  return snapshot.val();
}

// UPDATE
export async function atualizar(id, dados) {
  await update(ref(db, "albuns/" + id), dados);
}

// DELETE
export async function deletar(id) {
  await remove(ref(db, "albuns/" + id));
}