import { useState } from "react";
import type { Mode } from "../types";
import { createAccount, firebaseErrorMessage, googleSignIn, resetPassword, signInEmail } from "../firebase/auth";

type Tone = "error" | "ok";

export function LoginScreen({ role }: { role: Mode }) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<{ text: string; tone: Tone } | null>(null);
  const [busy, setBusy] = useState(false);

  const heading = role === "pilot" ? "Acesso do piloto" : "Acesso da família";

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (error) {
      setMessage({ text: firebaseErrorMessage(error), tone: "error" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main role="main" className="mx-auto flex min-h-full w-full max-w-sm flex-col justify-center gap-5 p-6" aria-label={`Login ${role === "pilot" ? "do piloto" : "da família"}`}>
      <div className="rounded-3xl border border-line bg-panel/80 p-6 shadow-2xl backdrop-blur">
        <p className="text-[0.65rem] font-bold tracking-[0.09em] text-muted uppercase">{heading}</p>
        <h1 className="mb-5 text-2xl font-extrabold text-ink">Entrar</h1>

        {message && (
          <div className={`mb-4 rounded-lg px-3 py-2 text-sm font-semibold ${message.tone === "error" ? "bg-danger/15 text-danger" : "bg-off/15 text-off"}`} role="alert">
            {message.text}
          </div>
        )}

        <button
          type="button"
          disabled={busy}
          onClick={() => run(googleSignIn)}
          className="w-full rounded-xl bg-white py-3 text-center font-bold text-slate-900 transition hover:bg-slate-100 disabled:opacity-60"
        >
          Entrar com Google
        </button>

        {!showPassword ? (
          <button type="button" onClick={() => setShowPassword(true)} className="mt-3 w-full py-2 text-center text-sm font-bold text-muted hover:text-ink">
            Acesso sem Google
          </button>
        ) : (
          <form
            className="mt-4 space-y-3"
            onSubmit={(event) => {
              event.preventDefault();
              void run(() => signInEmail(email, password));
            }}
          >
            <label className="block text-xs font-semibold text-muted">
              Email
              <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@email.com" className="mt-1 w-full rounded-lg border border-line bg-navy px-3 py-2.5 text-ink outline-none focus:border-flight" />
            </label>
            <label className="block text-xs font-semibold text-muted">
              Senha
              <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Digite sua senha" className="mt-1 w-full rounded-lg border border-line bg-navy px-3 py-2.5 text-ink outline-none focus:border-flight" />
            </label>
            <button type="button" onClick={() => run(() => resetPassword(email).then(() => setMessage({ text: "Se esse email tiver conta, enviaremos um link de redefinição.", tone: "ok" })))} className="text-xs font-semibold text-muted hover:text-ink">
              Esqueci minha senha
            </button>
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-flight py-3 font-bold text-white transition hover:brightness-110 disabled:opacity-60">
              Entrar
            </button>
            <button type="button" disabled={busy} onClick={() => run(() => createAccount(email, password))} className="w-full rounded-xl border border-line py-2.5 font-semibold text-ink hover:bg-panel disabled:opacity-60">
              Criar conta
            </button>
          </form>
        )}

        <a href={role === "pilot" ? "/" : "/piloto/"} className="mt-5 block text-center text-sm font-semibold text-muted hover:text-ink">
          {role === "pilot" ? "Voltar para o portal da família" : "Acessar portal do piloto"}
        </a>
      </div>
    </main>
  );
}
