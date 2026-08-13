"use client";

import { useParams, useRouter } from "next/navigation";

export default function EstoquePage() {
  const params = useParams();
  const router = useRouter();

  const empresaId = params.id as string;

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              GestorPro
            </h1>

            <p className="text-sm text-slate-500">
              Controle de estoque
            </p>
          </div>

          <button
            onClick={() => router.push(`/empresa/${empresaId}`)}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ← Voltar para empresa
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Estoque
          </h2>

          <p className="mt-2 text-slate-500">
            Controle produtos, entradas, saídas e movimentações.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">📦</div>

            <p className="mt-4 text-sm text-slate-500">
              Produtos
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-900">
              0
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">⚠️</div>

            <p className="mt-4 text-sm text-slate-500">
              Estoque baixo
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-900">
              0
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">⬆️</div>

            <p className="mt-4 text-sm text-slate-500">
              Entradas hoje
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-900">
              0
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="text-3xl">⬇️</div>

            <p className="mt-4 text-sm text-slate-500">
              Saídas hoje
            </p>

            <p className="mt-1 text-2xl font-bold text-slate-900">
              0
            </p>
          </div>
        </div>

        <div className="mt-8 rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <div className="text-center">
            <div className="text-5xl">📦</div>

            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Estoque vazio
            </h3>

            <p className="mx-auto mt-2 max-w-md text-slate-500">
              Cadastre produtos para começar a controlar o
              estoque da sua empresa.
            </p>

            <button
              onClick={() =>
                router.push(`/empresa/${empresaId}/produtos`)
              }
              className="mt-6 rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Cadastrar produtos
            </button>
          </div>
        </div>
      </div>
    </main>
  );
}