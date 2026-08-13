"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function entrar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErro("");
    setSucesso("");

    if (!email.trim()) {
      setErro("Informe seu e-mail.");
      return;
    }

    if (!senha) {
      setErro("Informe sua senha.");
      return;
    }

    try {
      setLoading(true);

      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password: senha,
      });

      if (error) {
        throw error;
      }

      setSucesso("Login realizado com sucesso!");

      router.push("/dashboard");
      router.refresh();
    } catch (error: any) {
      console.error("ERRO AO FAZER LOGIN:", error);

      if (
        error?.message?.toLowerCase().includes("invalid login credentials")
      ) {
        setErro("E-mail ou senha incorretos.");
      } else if (
        error?.message?.toLowerCase().includes("email not confirmed")
      ) {
        setErro(
          "Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada."
        );
      } else {
        setErro(
          error?.message ||
            "Não foi possível entrar. Tente novamente."
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-10">
      <div className="mx-auto flex min-h-[80vh] max-w-md items-center justify-center">
        <div className="w-full rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
          <div className="mb-8 text-center">
            <div className="mb-3 text-5xl">🏪</div>

            <h1 className="text-3xl font-bold text-slate-900">
              GestorPro
            </h1>

            <p className="mt-2 text-slate-500">
              Entre na sua conta
            </p>
          </div>

          {erro && (
            <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <strong>Erro:</strong> {erro}
            </div>
          )}

          {sucesso && (
            <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
              {sucesso}
            </div>
          )}

          <form onSubmit={entrar} className="space-y-5">
            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                E-mail
              </label>

              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                autoComplete="email"
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="mb-2 block font-semibold text-slate-700">
                Senha
              </label>

              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                disabled={loading}
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-4 py-4 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {loading ? "Entrando..." : "ENTRAR"}
            </button>
          </form>

          <div className="mt-6 border-t border-slate-200 pt-6 text-center">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="text-sm font-medium text-slate-600 hover:text-blue-600"
            >
              ← Voltar para o início
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}