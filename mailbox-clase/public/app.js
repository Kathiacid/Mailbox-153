import { addDoc, collection, serverTimestamp, onSnapshot, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { db } from "./firebase-config.js";

const form = document.getElementById("questionForm");
const questionInput = document.getElementById("question");
const submitButton = document.getElementById("submitButton");
const message = document.getElementById("message");
const charCount = document.getElementById("charCount");

function setMessage(text, type) {
  message.textContent = text;
  message.className = type ? `message ${type}` : "message";
}

function updateCharCount() {
  charCount.textContent = questionInput.value.length.toString();
}

questionInput.addEventListener("input", updateCharCount);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("", "");

  const question = questionInput.value.trim();

  if (question.length < 5 || question.length > 1000) {
    setMessage("La pregunta debe tener entre 5 y 1000 caracteres.", "error");
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Enviando...";

  try {
    await addDoc(collection(db, "questions"), {
      question,
      createdAt: serverTimestamp()
    });

    form.reset();
    updateCharCount();
    setMessage("Pregunta enviada de forma anonima.", "success");
  } catch (error) {
    console.error("Error al guardar la pregunta:", error);
    setMessage("No se pudo enviar la pregunta. Revisa la conexion o Firebase.", "error");
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Enviar pregunta";
  }
});

updateCharCount();

/* --- Lógica de la Competencia --- */
const competitorList = document.getElementById("competitorList");
const congratsModal = document.getElementById("congratsModal");
const congratsMessage = document.getElementById("congratsMessage");
const closeModal = document.getElementById("closeModal");
let hasShownWinnerModal = false;

if (closeModal && congratsModal) {
  closeModal.addEventListener("click", () => {
    congratsModal.classList.add("hidden");
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function listenForCompetitors() {
  console.log("Conectando con Firebase para obtener competidores...");

  const compQuery = query(collection(db, "coffee_competition"), orderBy("createdAt", "desc"));
  
  onSnapshot(
    compQuery,
    (snapshot) => {
      competitorList.innerHTML = "";
      
      if (snapshot.empty) {
        competitorList.innerHTML = '<p class="helper" style="text-align: left;">Aún no hay alumnos con puntaje.</p>';
        return;
      }
      
      let winners = [];

      snapshot.forEach((doc) => {
        const data = doc.data();
        const score = Number(data.score) || 0;
        const percentage = Math.min((score / 3) * 100, 100);
        
        if (score >= 3) {
          winners.push(escapeHtml(data.name));
        }
        
        const isComplete = score >= 3;
        const fillClass = isComplete ? "progress-fill success" : "progress-fill";
        const mascotHtml = isComplete 
          ? `<span class="progress-cat party-emoji">🥳</span>` 
          : `<img src="gato-panzon.png" class="progress-cat" alt="Gatito progreso">`;

        const compDiv = document.createElement("div");
        compDiv.className = "competitor";
        compDiv.innerHTML = `
          <div class="competitor-header">
            <p class="competitor-name">${escapeHtml(data.name)}</p>
            <span class="competitor-score">${score} / 3</span>
          </div>
          <div class="progress-track">
            <div class="${fillClass}" style="width: ${percentage}%">
              ${mascotHtml}
            </div>
          </div>
        `;
        competitorList.appendChild(compDiv);
      });

      // Mostrar modal si hay ganadores y no se ha mostrado aún en esta sesión
      if (winners.length > 0 && !hasShownWinnerModal && congratsModal) {
        const names = winners.join(" y ");
        congratsMessage.textContent = `¡${names} ganó un café Juan Valdez!`;
        congratsModal.classList.remove("hidden");
        hasShownWinnerModal = true;
      }
    },
    (error) => {
      console.error("Error al cargar competidores:", error);
      competitorList.innerHTML = '<p class="helper" style="text-align: left; color: var(--error);">Error al cargar progreso.</p>';
    }
  );
}

listenForCompetitors();
