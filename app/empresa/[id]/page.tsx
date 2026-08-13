"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Company = {
  id: string;
  name: string;
  commerce_type: string;
  custom_commerce_type: string | null;
  status: string;
};

const commerceIcons: Record<string, string> = {
  acaiteria: "🍧",
  pizzaria: "🍕",
  mercantil: "🛒",
  barbearia: "💈",
  restaurante: "🍽️",
  lanchonete: "🍔",
  loja_roupas: "👕",
  farmacia: "💊",
  outro: "🏪",
};

const commerceNames: Record<string, string> = {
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

export default function EmpresaPage() {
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
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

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

      const mensagem =
        err instanceof Error
          ? err.message
          : "Não foi possível carregar a empresa.";

      setError(mensagem);
    } finally {
      setLoading(false);
    }
  }

  function getCommerceIcon() {
    if (!company) {
      return "🏪";
    }

    return commerceIcons[company.commerce_type] ?? "🏪";
  }

  function getCommerceName() {
    if (!company) {
      return "";
    }

    if (
      company.commerce_type === "outro" &&
      company.custom_commerce_type
    ) {
      return company.custom_commerce_type;
    }

    return (
      commerceNames[company.commerce_type] ??
      "Outro comércio"
    );
  }

  function abrirProdutos() {
    router.push(`/empresa/${companyId}/produtos`);
  }

  function abrirVendas() {
    router.push(`/empresa/${companyId}/vendas`);
  }

  function abrirCaixa() {
    router.push(`/empresa/${companyId}/caixa`);
  }

  function abrirEstoque() {
    // O controle de estoque está dentro da página de produtos.
    router.push(`/empresa/${companyId}/produtos`);
  }

  function voltarParaEmpresas() {
    router.push("/dashboard");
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

  if (error || !company) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-2xl bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-5xl">
            ⚠️
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            Não foi possível abrir a empresa
          </h1>

          <p className="mt-3 text-slate-500">
            {error || "Empresa não encontrada."}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <button
              type="button"
              onClick={carregarEmpresa}
              className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
            >
              Tentar novamente
            </button>

            <button
              type="button"
              onClick={voltarParaEmpresas}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Voltar para empresas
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
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
                {getCommerceIcon()}
              </div>

              <div>
                <h1 className="text-2xl font-bold text-slate-900">
                  {company.name}
                </h1>

                <p className="mt-1 text-sm text-slate-500">
                  {getCommerceName()}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={voltarParaEmpresas}
              className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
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
            Escolha uma opção para continuar.
          </p>
        </div>

        {/* OPÇÕES PRINCIPAIS */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* PRODUTOS */}
          <button
            type="button"
            onClick={abrirProdutos}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-blue-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-3xl">
              📦
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Produtos
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Cadastre produtos, preços, categorias,
              códigos e informações dos produtos.
            </p>

            <div className="mt-5 font-semibold text-blue-600 group-hover:underline">
              Abrir produtos →
            </div>
          </button>

          {/* VENDAS */}
          <button
            type="button"
            onClick={abrirVendas}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-green-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-green-50 text-3xl">
              🛒
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Vendas
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Registre vendas, adicione produtos ao
              carrinho e escolha a forma de pagamento.
            </p>

            <div className="mt-5 font-semibold text-green-600 group-hover:underline">
              Abrir vendas →
            </div>
          </button>

          {/* CAIXA */}
          <button
            type="button"
            onClick={abrirCaixa}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-emerald-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-emerald-50 text-3xl">
              💰
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Caixa
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Abra e feche o caixa e acompanhe as
              movimentações financeiras.
            </p>

            <div className="mt-5 font-semibold text-emerald-600 group-hover:underline">
              Abrir caixa →
            </div>
          </button>

          {/* ESTOQUE */}
          <button
            type="button"
            onClick={abrirEstoque}
            className="group rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-orange-500 hover:shadow-lg"
          >
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-orange-50 text-3xl">
              📋
            </div>

            <h3 className="mt-5 text-xl font-bold text-slate-900">
              Estoque
            </h3>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              Consulte quantidades, estoque mínimo,
              preços e produtos com estoque baixo.
            </p>

            <div className="mt-5 font-semibold text-orange-600 group-hover:underline">
              Abrir estoque →
            </div>
          </button>
        </div>

        {/* OUTRAS OPÇÕES */}
        <div className="mt-10">
          <h2 className="mb-5 text-xl font-bold text-slate-900">
            Outras opções
          </h2>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* CLIENTES */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-50 text-2xl">
                👥
              </div>

              <h3 className="mt-4 font-bold text-slate-900">
                Clientes
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Gerenciamento de clientes.
              </p>

              <span className="mt-4 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                Em breve
              </span>
            </div>

            {/* FINANCEIRO */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-yellow-50 text-2xl">
                💳
              </div>

              <h3 className="mt-4 font-bold text-slate-900">
                Financeiro
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Controle financeiro da empresa.
              </p>

              <span className="mt-4 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                Em breve
              </span>
            </div>

            {/* RELATÓRIOS */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-2xl">
                📊
              </div>

              <h3 className="mt-4 font-bold text-slate-900">
                Relatórios
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Relatórios de vendas e resultados.
              </p>

              <span className="mt-4 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                Em breve
              </span>
            </div>

            {/* CONFIGURAÇÕES */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-2xl">
                ⚙️
              </div>

              <h3 className="mt-4 font-bold text-slate-900">
                Configurações
              </h3>

              <p className="mt-2 text-sm text-slate-500">
                Configurações da empresa e do sistema.
              </p>

              <span className="mt-4 inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                Em breve
              </span>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}