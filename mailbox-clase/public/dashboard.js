import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  addDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { db } from "./firebase-config.js";

const ADMIN_PASSWORD = "153";
const SESSION_KEY = "mailboxAdminLoggedIn";

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginForm = document.getElementById("loginForm");
const passwordInput = document.getElementById("password");
const loginMessage = document.getElementById("loginMessage");
const dashboardMessage = document.getElementById("dashboardMessage");
const questionsList = document.getElementById("questionsList");
const questionCount = document.getElementById("questionCount");
const logoutButton = document.getElementById("logoutButton");

// Elementos de la competencia
const coffeeForm = document.getElementById("coffeeForm");
const studentNameInput = document.getElementById("studentName");
const coffeeMessage = document.getElementById("coffeeMessage");
const coffeeSubmitButton = document.getElementById("coffeeSubmitButton");
const adminCompetitorList = document.getElementById("adminCompetitorList");

let unsubscribe = null;
let unsubscribeCoffee = null;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setMessage(element, text, type) {
  element.textContent = text;
  element.className = type ? `message ${type}` : "message";
}

function formatDate(timestamp) {
  if (!timestamp) {
    return "Fecha pendiente";
  }

  return timestamp.toDate().toLocaleString("es-CL", {
    dateStyle: "medium",
    timeStyle: "short"
  });
}

function showLogin() {
  loginView.classList.remove("hidden");
  dashboardView.classList.add("hidden");

  if (unsubscribe) {
    unsubscribe();
    unsubscribe = null;
  }
  if (unsubscribeCoffee) {
    unsubscribeCoffee();
    unsubscribeCoffee = null;
  }
}

function showDashboard() {
  loginView.classList.add("hidden");
  dashboardView.classList.remove("hidden");
  listenForQuestions();
  listenForCompetitors();
}

function renderQuestions(snapshot) {
  questionsList.innerHTML = "";
  questionCount.textContent = `${snapshot.size} pregunta${snapshot.size === 1 ? "" : "s"} guardada${snapshot.size === 1 ? "" : "s"}.`;

  if (snapshot.empty) {
    questionsList.innerHTML = '<div class="card empty-state">No hay preguntas guardadas todavia.</div>';
    return;
  }

  snapshot.forEach((questionDoc) => {
    const data = questionDoc.data();
    const article = document.createElement("article");
    article.className = "card question-card";
    article.innerHTML = `
      <div class="question-meta">
        <div>
          <p class="question-name">Pregunta anonima</p>
          <p class="question-date">${escapeHtml(formatDate(data.createdAt))}</p>
        </div>
        <button class="button danger-button" type="button" data-id="${escapeHtml(questionDoc.id)}">Eliminar</button>
      </div>
      <p class="question-text">${escapeHtml(data.question || "")}</p>
    `;
    questionsList.appendChild(article);
  });
}

function listenForQuestions() {
  if (unsubscribe) {
    return;
  }

  const questionsQuery = query(collection(db, "questions"), orderBy("createdAt", "desc"));

  unsubscribe = onSnapshot(
    questionsQuery,
    renderQuestions,
    (error) => {
      console.error("Error al escuchar preguntas:", error);
      setMessage(dashboardMessage, "No se pudieron cargar las preguntas desde Firebase.", "error");
    }
  );
}

function listenForCompetitors() {
  if (unsubscribeCoffee) {
    return;
  }

  const compQuery = query(collection(db, "coffee_competition"), orderBy("createdAt", "desc"));

  unsubscribeCoffee = onSnapshot(
    compQuery,
    (snapshot) => {
      adminCompetitorList.innerHTML = "";
      if (snapshot.empty) {
        adminCompetitorList.innerHTML = '<div class="card empty-state">No hay competidores registrados.</div>';
        return;
      }
      snapshot.forEach((compDoc) => {
        const data = compDoc.data();
        const article = document.createElement("article");
        article.className = "card question-card";
        article.innerHTML = `
          <div class="question-meta">
            <div>
              <p class="question-name">${escapeHtml(data.name)}</p>
              <p class="question-date">Puntaje: ${escapeHtml(data.score)} / 3</p>
            </div>
            <button class="button danger-button delete-coffee" type="button" data-id="${escapeHtml(compDoc.id)}">Eliminar</button>
          </div>
        `;
        adminCompetitorList.appendChild(article);
      });
    },
    (error) => {
      console.error("Error al escuchar competidores:", error);
      setMessage(coffeeMessage, "No se pudieron cargar los competidores.", "error");
    }
  );
}

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  setMessage(loginMessage, "", "");

  if (passwordInput.value === ADMIN_PASSWORD) {
    sessionStorage.setItem(SESSION_KEY, "true");
    passwordInput.value = "";
    showDashboard();
    return;
  }

  setMessage(loginMessage, "Clave incorrecta.", "error");
});

logoutButton.addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  setMessage(dashboardMessage, "", "");
  setMessage(coffeeMessage, "", "");
  showLogin();
});

questionsList.addEventListener("click", async (event) => {
  const deleteButton = event.target.closest("[data-id]");

  if (!deleteButton) {
    return;
  }

  const questionId = deleteButton.dataset.id;
  const shouldDelete = confirm("Eliminar esta pregunta?");

  if (!shouldDelete) {
    return;
  }

  deleteButton.disabled = true;
  deleteButton.textContent = "Eliminando...";
  setMessage(dashboardMessage, "", "");

  try {
    await deleteDoc(doc(db, "questions", questionId));
    setMessage(dashboardMessage, "Pregunta eliminada correctamente.", "success");
  } catch (error) {
    console.error("Error al eliminar la pregunta:", error);
    setMessage(dashboardMessage, "No se pudo eliminar la pregunta desde Firebase.", "error");
    deleteButton.disabled = false;
    deleteButton.textContent = "Eliminar";
  }
});

coffeeForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage(coffeeMessage, "", "");

  const name = studentNameInput.value.trim();
  const scoreInput = document.querySelector('input[name="studentScore"]:checked');

  if (!name || !scoreInput) {
    setMessage(coffeeMessage, "Por favor ingresa un nombre y selecciona un puntaje.", "error");
    return;
  }

  coffeeSubmitButton.disabled = true;
  coffeeSubmitButton.textContent = "Guardando...";

  try {
    await addDoc(collection(db, "coffee_competition"), {
      name,
      score: parseInt(scoreInput.value, 10),
      createdAt: serverTimestamp()
    });

    coffeeForm.reset();
    setMessage(coffeeMessage, "Progreso del alumno guardado correctamente.", "success");
  } catch (error) {
    console.error("Error al guardar competidor:", error);
    setMessage(coffeeMessage, "No se pudo guardar la información en Firebase.", "error");
  } finally {
    coffeeSubmitButton.disabled = false;
    coffeeSubmitButton.textContent = "Guardar progreso";
  }
});

adminCompetitorList.addEventListener("click", async (event) => {
  const deleteButton = event.target.closest(".delete-coffee");
  if (!deleteButton) return;

  const compId = deleteButton.dataset.id;
  if (!confirm("¿Eliminar este registro de competencia?")) return;

  deleteButton.disabled = true;
  deleteButton.textContent = "Eliminando...";
  setMessage(coffeeMessage, "", "");

  try {
    await deleteDoc(doc(db, "coffee_competition", compId));
    setMessage(coffeeMessage, "Registro eliminado correctamente.", "success");
  } catch (error) {
    console.error("Error al eliminar competidor:", error);
    setMessage(coffeeMessage, "No se pudo eliminar el registro.", "error");
    deleteButton.disabled = false;
    deleteButton.textContent = "Eliminar";
  }
});

if (sessionStorage.getItem(SESSION_KEY) === "true") {
  showDashboard();
} else {
  showLogin();
}
