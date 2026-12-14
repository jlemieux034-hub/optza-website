const MAX_RESUME = 5 * 1024 * 1024;
const FRENCH = document.documentElement.lang.startsWith("fr");
const t = (en, fr) => (FRENCH ? fr : en);

function readBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result.split(",")[1]);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

document.querySelectorAll("form[data-kind]").forEach((form) => {
  const status = form.querySelector(".status");
  const button = form.querySelector("button[type=submit]");
  const say = (text, tone) => {
    status.textContent = text;
    status.className = "status " + (tone || "");
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = { kind: form.dataset.kind, lang: FRENCH ? "fr" : "en", fields: {} };
    for (const [name, value] of new FormData(form)) {
      if (typeof value === "string") data.fields[name] = value.trim();
    }

    const file = form.querySelector("input[type=file]")?.files[0];
    if (file) {
      if (!/\.(pdf|docx?)$/i.test(file.name)) return say(t("Please attach a PDF or Word file.", "Veuillez joindre un fichier PDF ou Word."), "bad");
      if (file.size > MAX_RESUME) return say(t("That file is over 5 MB. Please attach a smaller one.", "Ce fichier dépasse 5 Mo. Veuillez en joindre un plus petit."), "bad");
    }

    if (!window.FORM_ENDPOINT) {
      return say(t("Preview only: nothing was sent. Once set up, this goes to Justin and Jesse.", "Aperçu seulement : rien n'a été envoyé. Une fois activé, le message ira à Justin et à Jesse."));
    }

    button.disabled = true;
    say(t("Sending…", "Envoi en cours…"));
    try {
      if (file) data.resume = { name: file.name, base64: await readBase64(file) };
      // Sent as plain text so the browser does not need a CORS pre-check, which Apps Script cannot answer.
      const response = await fetch(window.FORM_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(data),
      });
      const result = await response.json();
      if (!result.ok) throw new Error(result.error);
      form.reset();
      say(t("Thanks, we got it. We'll be in touch.", "Merci, c'est bien reçu. Nous vous répondrons."), "ok");
    } catch (error) {
      say(t("Sorry, that didn't send. Please try again, or call one of our stores.", "Désolé, l'envoi a échoué. Réessayez ou appelez une de nos succursales."), "bad");
    } finally {
      button.disabled = false;
    }
  });
});
