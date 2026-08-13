"use client";

import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-slate-100">

      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              GestorPro
            </h1>

            <p className="text-sm text-slate-500">
              Sistema de gestão para seu comércio
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/login")}
            className="rounded-lg bg-blue-600 px-5 py-2.5 font-semibold text-white hover:bg-blue-700"
          >
            Entrar
          </button>

        </div>
      </header>

      <section className="mx-auto max-w-7xl px-6 py-20">

        <div className="max-w-3xl">

          <span className="rounded-full bg-blue-100 px-4 py-2 text-sm font-semibold text-blue-700">
            Gestão completa
          </span>

          <h2 className="mt-6 text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
            Controle seu comércio em um só lugar.
          </h2>

          <p className="mt-6 text-lg leading-8 text-slate-600">
            Gerencie produtos, estoque, vendas, caixa e financeiro
            de forma simples e organizada.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">

            <button
              type="button"
              onClick={() => router.push("/login")}
              className="rounded-xl bg-blue-600 px-6 py-4 font-bold text-white hover:bg-blue-700"
            >
              Acessar sistema
            </button>

            <button
              type="button"
              onClick={() => router.push("/dashboard")}
              className="rounded-xl border border-slate-300 bg-white px-6 py-4 font-bold text-slate-700 hover:bg-slate-50"
            >
              Dashboard
            </button>

          </div>

        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">🛒</div>

            <h3 className="mt-4 font-bold text-slate-900">
              Vendas
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Registre suas vendas de balcão rapidamente.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">📦</div>

            <h3 className="mt-4 font-bold text-slate-900">
              Estoque
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Controle produtos, entradas e saídas.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">💵</div>

            <h3 className="mt-4 font-bold text-slate-900">
              Caixa
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Abra, acompanhe e feche seu caixa.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">📊</div>

            <h3 className="mt-4 font-bold text-slate-900">
              Financeiro
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Acompanhe receitas e movimentações.
            </p>
          </div>

        </div>

      </section>

      <footer className="border-t bg-white py-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} GestorPro
      </footer>

    </main>
  );
}