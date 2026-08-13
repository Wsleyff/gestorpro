"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabase";

type Company = {
  id: string;
  name: string;
  commerce_type: string;
  custom_commerce_type: string | null;
  status: string;
};

export default function InicioEmpresaPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [company, setCompany] = useState<Company | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    carregarEmpresa();
  }, [companyId]);

  async function carregarEmpresa() {
    try {
      setLoading(true);
      setError("");

      if (!companyId || companyId === "undefined") {
        throw new Error("Empresa não identificada.");
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/");
        return;
      }

      const { data, error: companyError } = await supabase
        .from("companies")
        .select(
          `
          id,
          name,
          commerce_type,
          custom_commerce_type,
          status
        `
        )
        .eq("id", companyId)
        .single();

      if (companyError) {
        throw companyError;
      }

      if (!data) {
        throw new Error("Empresa não encontrada.");
      }

      setCompany(data as Company);
    } catch (err) {
      console.error("Erro ao carregar empresa:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a empresa."
      );
    } finally {
      setLoading(false);
    }
  }

  function voltarDashboard() {
    router.push("/dashboard");
  }

  function abrirPagina(caminho: string) {
    router.push(`/empresa/${companyId}/${caminho}`);
  }

  function nomeComercio() {
    if (
      company?.commerce_type === "outro" &&
      company.custom_commerce_type
    ) {
      return company.custom_commerce_type;
    }

    const nomes: Record<string, string> = {
      acaiteria: "Açaiteria",
      pizzaria: "Pizzaria",
      mercantil: "Mercantil",
      barbearia: "Barbearia",
      restaurante: "Restaurante",
      lanchonete: "Lanchonete",
      loja_roupas: "Loja de roupas",
      farmacia: "Farmácia",
      outro: "Outro comércio",
    };

    return (
      nomes[company?.commerce_type || ""] ||
      "Comércio"
    );
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <h1 className="text-xl font-bold text-slate-900">
            GestorPro
          </h1>

          <p className="mt-2 text-slate-500">
            Carregando empresa...
          </p>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="min-h-screen bg-slate-100 p-6">
        <div className="mx-auto max-w-2xl">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
            <h1 className="text-xl font-bold text-red-800">
              Erro ao carregar empresa
            </h1>

            <p className="mt-2 text-red-700">
              {error}
            </p>

            <button
              type="button"
              onClick={voltarDashboard}
              className="mt-5 rounded-lg bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Voltar para minhas empresas
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">

      {/* CABEÇALHO */}

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-5 py-5">

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

            <div>
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl">
                  🏪
                </div>

                <div>
                  <h1 className="text-2xl font-bold text-slate-900">
                    {company?.name}
                  </h1>

                  <p className="text-sm text-slate-500">
                    {nomeComercio()}
                  </p>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={voltarDashboard}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Minhas empresas
            </button>

          </div>

        </div>
      </header>

      {/* CONTEÚDO */}

      <section className="mx-auto max-w-7xl px-5 py-10">

        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Painel da empresa
          </h2>

          <p className="mt-2 text-slate-500">
            Escolha uma opção para acessar o sistema.
          </p>
        </div>

        {/* MENU PRINCIPAL */}

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">

          {/* PRODUTOS */}

          <button
            type="button"
            onClick={() => abrirPagina("produtos")}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-blue-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
              📦
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Produtos
            </h3>

            <p className="mt-2 text-slate-500">
              Cadastre e gerencie seus produtos.
            </p>

            <div className="mt-5 font-semibold text-blue-600">
              Acessar →
            </div>
          </button>

          {/* VENDAS */}

          <button
            type="button"
            onClick={() => abrirPagina("vendas")}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-green-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-green-50 text-3xl">
              🛒
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Vendas
            </h3>

            <p className="mt-2 text-slate-500">
              Registre vendas de balcão e acompanhe o carrinho.
            </p>

            <div className="mt-5 font-semibold text-green-600">
              Fazer venda →
            </div>
          </button>

          {/* ESTOQUE */}

          <button
            type="button"
            onClick={() => abrirPagina("estoque")}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-orange-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-orange-50 text-3xl">
              📊
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Estoque
            </h3>

            <p className="mt-2 text-slate-500">
              Consulte e controle seu estoque.
            </p>

            <div className="mt-5 font-semibold text-orange-600">
              Acessar →
            </div>
          </button>

          {/* CAIXA */}

          <button
            type="button"
            onClick={() => abrirPagina("caixa")}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-emerald-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50 text-3xl">
              💰
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Caixa
            </h3>

            <p className="mt-2 text-slate-500">
              Abra, acompanhe e feche o caixa.
            </p>

            <div className="mt-5 font-semibold text-emerald-600">
              Acessar →
            </div>
          </button>

          {/* CATEGORIAS */}

          <button
            type="button"
            onClick={() => abrirPagina("categorias")}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-purple-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-purple-50 text-3xl">
              📁
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Categorias
            </h3>

            <p className="mt-2 text-slate-500">
              Organize os produtos por categorias.
            </p>

            <div className="mt-5 font-semibold text-purple-600">
              Acessar →
            </div>
          </button>

          {/* FINANCEIRO */}

{/* RELATÓRIOS */}

<button
type="button"
onClick={() => abrirPagina("relatorios")}
className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-red-500 hover:shadow-lg"

>

  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-red-50 text-3xl">
    📈
  </div>

  <h3 className="mt-5 text-xl font-bold text-slate-900">
    Relatórios
  </h3>

  <p className="mt-2 text-slate-500">
    Consulte suas vendas e gere relatórios em PDF.
  </p>

  <div className="mt-5 font-semibold text-red-600">
    Acessar →
  </div>
</button>

          <button
            type="button"
            onClick={() => abrirPagina("financeiro")}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:border-cyan-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-cyan-50 text-3xl">
              💵
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Financeiro
            </h3>

            <p className="mt-2 text-slate-500">
              Acompanhe receitas e movimentações financeiras.
            </p>

            <div className="mt-5 font-semibold text-cyan-600">
              Acessar →
            </div>
          </button>

        </div>

      </section>

    </main>
  );
}