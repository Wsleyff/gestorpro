"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Company = {
  id: string;
  name: string;
  commerce_type: string;
  custom_commerce_type: string | null;
  status: string;
};

type CompanyUserRow = {
  company_id: string;
  is_active: boolean;
  companies:
    | Company
    | Company[]
    | null;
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

export default function DashboardPage() {
  const router = useRouter();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    loadDashboard();
  }, []);

  async function loadDashboard() {
    setLoading(true);
    setError("");

    try {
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

      setUserEmail(user.email ?? "");

      const { data, error: companiesError } = await supabase
        .from("company_users")
        .select(
          `
            company_id,
            is_active,
            companies (
              id,
              name,
              commerce_type,
              custom_commerce_type,
              status
            )
          `
        )
        .eq("user_id", user.id)
        .eq("is_active", true);

      if (companiesError) {
        throw companiesError;
      }

      const rows = (data ?? []) as CompanyUserRow[];

      const loadedCompanies: Company[] = [];

      for (const row of rows) {
        if (!row.companies) {
          continue;
        }

        const company = Array.isArray(row.companies)
          ? row.companies[0]
          : row.companies;

        if (company) {
          loadedCompanies.push(company);
        }
      }

      setCompanies(loadedCompanies);
    } catch (err) {
      console.error("Erro ao carregar dashboard:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Não foi possível carregar suas empresas.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) {
      return;
    }

    setLoggingOut(true);

    try {
      await supabase.auth.signOut();

      localStorage.removeItem("gestorpro_company_id");

      router.replace("/");
    } catch (err) {
      console.error("Erro ao sair:", err);

      setError("Não foi possível sair da conta.");
      setLoggingOut(false);
    }
  }

  function openCompany(company: Company) {
    localStorage.setItem(
      "gestorpro_company_id",
      company.id
    );

router.push(`/empresa/${company.id}/inicio`);  }

  function getCommerceIcon(company: Company) {
    return (
      commerceIcons[company.commerce_type] ??
      "🏪"
    );
  }

  function getCommerceName(company: Company) {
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

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center">
        <div className="text-center">
          <div className="text-5xl mb-4">
            🚀
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            GestorPro
          </h1>

          <p className="text-slate-500 mt-2">
            Carregando suas empresas...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-5 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">
                🚀 GestorPro
              </h1>

              <p className="text-sm text-slate-500 mt-1">
                {userEmail}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() =>
                  router.push("/criar-empresa")
                }
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg font-semibold text-sm transition"
              >
                + Nova empresa
              </button>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="border border-slate-300 hover:bg-slate-50 disabled:opacity-50 text-slate-700 px-4 py-2.5 rounded-lg font-semibold text-sm transition"
              >
                {loggingOut ? "Saindo..." : "Sair"}
              </button>
            </div>
          </div>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-5 py-10">
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-slate-900">
            Minhas empresas
          </h2>

          <p className="text-slate-500 mt-2">
            Selecione uma empresa para acessar o
            sistema de gestão.
          </p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-5">
            <p className="font-semibold text-red-800">
              Ocorreu um problema
            </p>

            <p className="text-red-700 text-sm mt-1">
              {error}
            </p>

            <button
              type="button"
              onClick={loadDashboard}
              className="mt-4 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-semibold"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {companies.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10 text-center">
            <div className="text-6xl mb-5">
              🏪
            </div>

            <h3 className="text-2xl font-bold text-slate-900">
              Nenhuma empresa cadastrada
            </h3>

            <p className="text-slate-500 max-w-md mx-auto mt-3">
              Crie sua primeira empresa para começar
              a controlar vendas, estoque, clientes,
              financeiro e muito mais.
            </p>

            <button
              type="button"
              onClick={() =>
                router.push("/criar-empresa")
              }
              className="mt-7 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold transition"
            >
              + Criar minha primeira empresa
            </button>
          </div>
        ) : (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {companies.map((company) => (
                <button
                  key={company.id}
                  type="button"
                  onClick={() => openCompany(company)}
                  className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-blue-500 hover:shadow-lg text-left p-6 transition"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="w-14 h-14 rounded-xl bg-blue-50 flex items-center justify-center text-3xl">
                      {getCommerceIcon(company)}
                    </div>

                    <span className="text-xs font-semibold bg-green-100 text-green-700 px-3 py-1 rounded-full">
                      {company.status === "trial"
                        ? "Teste grátis"
                        : "Ativa"}
                    </span>
                  </div>

                  <h3 className="text-xl font-bold text-slate-900 mt-6">
                    {company.name}
                  </h3>

                  <p className="text-slate-500 mt-2">
                    {getCommerceName(company)}
                  </p>

                  <div className="mt-6 flex items-center justify-between">
                    <span className="text-blue-600 font-semibold group-hover:underline">
                      Abrir empresa
                    </span>

                    <span className="text-blue-600 text-xl">
                      →
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() =>
                router.push("/criar-empresa")
              }
              className="mt-6 w-full bg-white border-2 border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50 rounded-2xl p-6 text-center transition"
            >
              <span className="text-2xl">
                +
              </span>

              <span className="ml-2 font-semibold text-slate-700">
                Adicionar outra empresa
              </span>
            </button>
          </>
        )}
      </section>
    </main>
  );
}