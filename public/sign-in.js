(() => {
  const form = document.querySelector('[data-demo-sign-in="true"]');

  if (!(form instanceof HTMLFormElement)) {
    return;
  }

  const error = document.getElementById("sign-in-error");
  const submitButton = form.querySelector('button[type="submit"]');

  if (!(error instanceof HTMLParagraphElement) || !(submitButton instanceof HTMLButtonElement)) {
    return;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    error.textContent = "";
    error.hidden = true;
    submitButton.disabled = true;
    submitButton.textContent = "Signing in…";

    try {
      const formData = new FormData(form);
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: formData.get("phone"),
          password: formData.get("password")
        })
      });

      const result = await response.json();

      if (!response.ok) {
        error.textContent = result.error?.message ?? "Sign-in failed. Please try again.";
        error.hidden = false;
        return;
      }

      window.location.assign("/");
    } catch {
      error.textContent = "Unable to reach the demo right now. Please try again.";
      error.hidden = false;
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Sign in to browse";
    }
  });
})();
