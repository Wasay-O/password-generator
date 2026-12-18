import { DEFAULTS, MIN_LENGTH, MAX_LENGTH, generate, strengthLabel } from "./lib/generator-core.js";

const COLORS = { "Very strong": "#1a7f37", Strong: "#2da44e", Reasonable: "#bf8700", Weak: "#cf222e" };

export default {
  main() {
    const state = { ...DEFAULTS, password: "" };

    // Adds the CSS for the page. The @media rule at the bottom changes the
    // layout on small screens (phones) so the controls stack vertically.
    const style = document.createElement("style");
    style.textContent = `
      body { font-family: system-ui, sans-serif; margin: 0; padding: 16px; background: #f6f8fa; color: #1f2328; }
      .card { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #d0d7de; border-radius: 10px; padding: 20px; }
      h1 { font-size: 20px; margin: 0 0 4px; }
      .sub { color: #57606a; font-size: 14px; margin: 0 0 16px; }
      .output { display: flex; gap: 8px; align-items: stretch; }
      .output input { flex: 1; font-family: ui-monospace, Menlo, monospace; font-size: 16px; padding: 10px; border: 1px solid #d0d7de; border-radius: 6px; min-width: 0; }
      button { font: inherit; padding: 10px 14px; border-radius: 6px; border: 1px solid #d0d7de; background: #f6f8fa; cursor: pointer; }
      button.primary { background: #1f883d; color: #fff; border-color: #1f883d; }
      .meter { height: 8px; background: #eaeef2; border-radius: 4px; overflow: hidden; margin: 10px 0 4px; }
      .meter > div { height: 100%; width: 0; transition: width .2s; }
      .meta { font-size: 13px; color: #57606a; display: flex; justify-content: space-between; }
      .row { display: flex; align-items: center; justify-content: space-between; margin: 12px 0; gap: 12px; }
      .row label { font-size: 14px; }
      .checks { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 8px; }
      .checks label { font-size: 14px; display: flex; gap: 6px; align-items: center; }
      input[type=range] { width: 100%; }
      .error { color: #cf222e; font-size: 14px; margin-top: 8px; min-height: 18px; }
      .note { font-size: 12px; color: #57606a; margin-top: 16px; line-height: 1.5; }
      @media (max-width: 480px) { .checks { grid-template-columns: 1fr; } .output { flex-direction: column; } }
    `;
    document.head.appendChild(style);

    // ---------------------------------------------------------------------------
    // 7. Page layout
    // ---------------------------------------------------------------------------

    // Builds the HTML for the page. Each id="..." is used below to find the
    // element and attach behavior to it.
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h1>Password Generator</h1>
      <p class="sub">AI-written practice project. Passwords are generated in your browser and never sent to a server.</p>
      <div class="output">
        <input id="pw" type="text" readonly autocomplete="off" spellcheck="false" aria-label="Generated password" />
        <button id="copy" type="button">Copy</button>
      </div>
      <div class="meter"><div id="bar"></div></div>
      <div class="meta"><span id="strength"></span><span id="bits"></span></div>
      <div class="error" id="err" role="status"></div>
      <div class="row">
        <label for="len">Length: <strong id="lenVal"></strong></label>
      </div>
      <input type="range" id="len" min="${MIN_LENGTH}" max="${MAX_LENGTH}" step="1" />
      <div class="checks">
        <label><input type="checkbox" id="lower" /> Lowercase (a-z)</label>
        <label><input type="checkbox" id="upper" /> Uppercase (A-Z)</label>
        <label><input type="checkbox" id="digits" /> Numbers (0-9)</label>
        <label><input type="checkbox" id="symbols" /> Symbols</label>
        <label><input type="checkbox" id="avoidAmbiguous" /> Avoid look-alikes (0 O 1 l I |)</label>
      </div>
      <div class="row" style="justify-content:flex-start">
        <button id="regen" class="primary" type="button">Generate new password</button>
      </div>
      <p class="note">
        Tips: use a unique password for every account, and store them in a password manager.
        Turn on two-factor authentication wherever it's offered. Anything shown here is only as safe as the device it's on.
      </p>
    `;
    document.body.appendChild(card);

    // Short helper: el("pw") is the same as document.getElementById("pw").
    const el = (id) => document.getElementById(id);

    // Copies the saved settings into the form controls (used once at startup).
    function syncControls() {
      el("len").value = state.length;
      el("lenVal").textContent = state.length;
      for (const k of ["lower", "upper", "digits", "symbols", "avoidAmbiguous"]) el(k).checked = state[k];
    }

    // Makes a new password and updates the screen: the output box, the
    // strength meter, the entropy text, and any error message.
    function render() {
      let result;
      try {
        result = generate(state);
      } catch {
        result = { password: "", error: "Secure randomness is unavailable in this browser." };
      }
      state.password = result.password;
      el("pw").value = result.password;
      el("err").textContent = result.error;
      el("copy").disabled = !result.password;
      const s = strengthLabel(result.entropy);
      // The meter bar is scaled so 128 bits fills it completely.
      el("bar").style.width = result.password ? Math.min(100, (result.entropy / 128) * 100) + "%" : "0";
      el("bar").style.background = COLORS[s] || "transparent";
      el("strength").textContent = result.password ? s : "";
      el("bits").textContent = result.password ? `${result.entropy} bits of min-entropy` : "";
    }

    // ---------------------------------------------------------------------------
    // 8. Event listeners (what happens when the user does something)
    // ---------------------------------------------------------------------------

    // Length slider: save the new length and regenerate right away.
    el("len").addEventListener("input", (e) => {
      state.length = Number(e.target.value);
      el("lenVal").textContent = state.length;
      render();
    });

    // Each checkbox: save its on/off state and regenerate.
    for (const k of ["lower", "upper", "digits", "symbols", "avoidAmbiguous"]) {
      el(k).addEventListener("change", (e) => {
        state[k] = e.target.checked;
        render();
      });
    }

    // "Generate new password" button.
    el("regen").addEventListener("click", render);

    // Copy button. The clipboard API can be blocked inside some iframes,
    // so if it fails we select the text and let the user copy it themselves.
    el("copy").addEventListener("click", async () => {
      if (!state.password) return;
      try {
        await navigator.clipboard.writeText(state.password);
        el("copy").textContent = "Copied";
      } catch (e) {
        el("pw").select();
        el("err").textContent = "Copy was blocked. The password is selected so you can copy it manually.";
        return;
      }
      // Change the button text back after 1.5 seconds.
      setTimeout(() => (el("copy").textContent = "Copy"), 1500);
    });

    // Startup: fill in the controls, then make the first password.
    syncControls();
    render();
  },
};
