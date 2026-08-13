"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Movement = {
  id: string;
  company_id: string;
  cash_register_id: string | null;
  type: "sale" | "withdrawal" | "deposit" | "adjustment";
  amount: number;
  description: string | null;
  created_by: string | null;
  created_at: string;
};

type Payment = {
  id: string;
  sale_id: string | null;
  method: string;
  amount: number;
  created_at: string;
};

export default function FinanceiroPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [movimentacoes, setMovimentacoes] = useState<Movement[]>([]);
  const [pagamentos, setPagamentos] = useState<Payment[]>([]);

  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  const [filtro, setFiltro] = useState<
    "hoje" | "7dias" | "30dias" | "todas"
  >("hoje");

  useEffect(() => {
    carregarFinanceiro();
  }, [companyId]);

  async function carregarFinanceiro() {
    try {
      setLoading(true);
      setErro("");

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
        router.push("/login");
        return;
      }

      const { data: movementsData, error: movementsError } =
        await supabase
          .from("cash_movements")
          .select(
            `
              id,
              company_id,
              cash_register_id,
              type,
              amount,
              description,
              created_by,
              created_at
            `
          )
          .eq("company_id", companyId)
          .order("created_at", { ascending: false });

      if (movementsError) {
        throw movementsError;
      }

      const { data: paymentsData, error: paymentsError } =
        await supabase
          .from("payments")
          .select(
            `
              id,
              sale_id,
              method,
              amount,
              created_at
            `
          )
          .eq("company_id", companyId)
          .order("created_at", { ascending: false });

      if (paymentsError) {
        throw paymentsError;
      }

      setMovimentacoes(
        (movementsData || []) as Movement[]
      );

      setPagamentos(
        (paymentsData || []) as Payment[]
      );
    } catch (error: any) {
      console.error(
        "ERRO AO CARREGAR FINANCEIRO:",
        error
      );

      setErro(
        error?.message ||
          "Não foi possível carregar o financeiro."
      );
    } finally {
      setLoading(false);
    }
  }

  function formatarMoeda(valor: number) {
    return Number(valor || 0).toLocaleString(
      "pt-BR",
      {
        style: "currency",
        currency: "BRL",
      }
    );
  }

  function formatarData(data: string) {
    return new Date(data).toLocaleString(
      "pt-BR",
      {
        dateStyle: "short",
        timeStyle: "short",
      }
    );
  }

  function inicioPeriodo() {
    const agora = new Date();

    if (filtro === "hoje") {
      agora.setHours(0, 0, 0, 0);
      return agora;
    }

    if (filtro === "7dias") {
      agora.setDate(agora.getDate() - 7);
      return agora;
    }

    if (filtro === "30dias") {
      agora.setDate(agora.getDate() - 30);
      return agora;
    }

    return null;
  }

  const movimentacoesFiltradas = useMemo(() => {
    const inicio = inicioPeriodo();

    if (!inicio) {
      return movimentacoes;
    }

    return movimentacoes.filter((movimento) => {
      return (
        new Date(movimento.created_at) >= inicio
      );
    });
  }, [movimentacoes, filtro]);

  const resumo = useMemo(() => {
    let vendas = 0;
    let depositos = 0;
    let retiradas = 0;
    let ajustes = 0;

    movimentacoesFiltradas.forEach(
      (movimento) => {
        const valor =
          Number(movimento.amount) || 0;

        if (movimento.type === "sale") {
          vendas += valor;
        }

        if (movimento.type === "deposit") {
          depositos += valor;
        }

        if (movimento.type === "withdrawal") {
          retiradas += valor;
        }

        if (movimento.type === "adjustment") {
          ajustes += valor;
        }
      }
    );

    const saldo =
      vendas +
      depositos -
      retiradas +
      ajustes;

    return {
      vendas,
      depositos,
      retiradas,
      ajustes,
      saldo,
    };
  }, [movimentacoesFiltradas]);

  const resumoPagamentos = useMemo(() => {
    const resultado = {
      pix: 0,
      dinheiro: 0,
      debito: 0,
      credito: 0,
      outros: 0,
    };

    pagamentos.forEach((pagamento) => {
      const valor =
        Number(pagamento.amount) || 0;

      const metodo =
        String(
          pagamento.method || ""
        ).toLowerCase();

      if (metodo === "pix") {
        resultado.pix += valor;
      } else if (
        metodo === "cash" ||
        metodo === "dinheiro"
      ) {
        resultado.dinheiro += valor;
      } else if (
        metodo === "debit_card" ||
        metodo === "debito"
      ) {
        resultado.debito += valor;
      } else if (
        metodo === "credit_card" ||
        metodo === "credito"
      ) {
        resultado.credito += valor;
      } else {
        resultado.outros += valor;
      }
    });

    return resultado;
  }, [pagamentos]);

  function nomeTipo(
    tipo: Movement["type"]
  ) {
    if (tipo === "sale") {
      return "Venda";
    }

    if (tipo === "withdrawal") {
      return "Retirada";
    }

    if (tipo === "deposit") {
      return "Depósito";
    }

    return "Ajuste";
  }

  function sinalTipo(
    tipo: Movement["type"]
  ) {
    if (tipo === "withdrawal") {
      return "-";
    }

    return "+";
  }

  function classeTipo(
    tipo: Movement["type"]
  ) {
    if (tipo === "withdrawal") {
      return "text-red-600";
    }

    if (tipo === "sale") {
      return "text-green-600";
    }

    if (tipo === "deposit") {
      return "text-blue-600";
    }

    return "text-orange-600";
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6">

      <div className="mx-auto max-w-7xl">

        {/* CABEÇALHO */}

        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              💰 Controle Financeiro
            </h1>

            <p className="mt-1 text-slate-600">
              Acompanhe as movimentações financeiras da empresa.
            </p>
          </div>

          <div className="flex gap-2">

            <button
              type="button"
              onClick={carregarFinanceiro}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:bg-slate-400"
            >
              🔄 Atualizar
            </button>

            <button
              type="button"
              onClick={() =>
                router.push(
                  `/empresa/${companyId}`
                )
              }
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
            >
              Voltar
            </button>

          </div>

        </div>

        {/* ERRO */}

        {erro && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            <strong>Erro:</strong> {erro}
          </div>
        )}

        {/* FILTRO */}

        <div className="mb-6 rounded-xl bg-white p-4 shadow">

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

            <div>
              <p className="font-semibold text-slate-800">
                Período
              </p>

              <p className="text-sm text-slate-500">
                Escolha o período para os indicadores.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">

              <button
                type="button"
                onClick={() =>
                  setFiltro("hoje")
                }
                className={`rounded-lg px-4 py-2 font-semibold ${
                  filtro === "hoje"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                Hoje
              </button>

              <button
                type="button"
                onClick={() =>
                  setFiltro("7dias")
                }
                className={`rounded-lg px-4 py-2 font-semibold ${
                  filtro === "7dias"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                7 dias
              </button>

              <button
                type="button"
                onClick={() =>
                  setFiltro("30dias")
                }
                className={`rounded-lg px-4 py-2 font-semibold ${
                  filtro === "30dias"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                30 dias
              </button>

              <button
                type="button"
                onClick={() =>
                  setFiltro("todas")
                }
                className={`rounded-lg px-4 py-2 font-semibold ${
                  filtro === "todas"
                    ? "bg-blue-600 text-white"
                    : "border border-slate-300 bg-white text-slate-700"
                }`}
              >
                Todas
              </button>

            </div>

          </div>

        </div>

        {/* CARDS */}

        {loading ? (
          <div className="rounded-xl bg-white p-10 text-center shadow">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />

            <p className="text-slate-600">
              Carregando financeiro...
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

              {/* SALDO */}

              <div className="rounded-2xl bg-white p-6 shadow">

                <p className="text-sm font-medium text-slate-500">
                  Saldo
                </p>

                <p
                  className={`mt-3 text-3xl font-bold ${
                    resumo.saldo >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}
                >
                  {formatarMoeda(
                    resumo.saldo
                  )}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Resultado das movimentações
                </p>

              </div>

              {/* VENDAS */}

              <div className="rounded-2xl bg-white p-6 shadow">

                <p className="text-sm font-medium text-slate-500">
                  Vendas
                </p>

                <p className="mt-3 text-3xl font-bold text-green-600">
                  {formatarMoeda(
                    resumo.vendas
                  )}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Total vendido
                </p>

              </div>

              {/* DEPÓSITOS */}

              <div className="rounded-2xl bg-white p-6 shadow">

                <p className="text-sm font-medium text-slate-500">
                  Depósitos
                </p>

                <p className="mt-3 text-3xl font-bold text-blue-600">
                  {formatarMoeda(
                    resumo.depositos
                  )}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Entradas manuais
                </p>

              </div>

              {/* RETIRADAS */}

              <div className="rounded-2xl bg-white p-6 shadow">

                <p className="text-sm font-medium text-slate-500">
                  Retiradas
                </p>

                <p className="mt-3 text-3xl font-bold text-red-600">
                  {formatarMoeda(
                    resumo.retiradas
                  )}
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Saídas de dinheiro
                </p>

              </div>

            </div>

            {/* FORMAS DE PAGAMENTO */}

            <div className="mt-6 rounded-2xl bg-white p-6 shadow">

              <h2 className="text-xl font-bold text-slate-900">
                💳 Vendas por forma de pagamento
              </h2>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    PIX
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatarMoeda(
                      resumoPagamentos.pix
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Dinheiro
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatarMoeda(
                      resumoPagamentos.dinheiro
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Débito
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatarMoeda(
                      resumoPagamentos.debito
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Crédito
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatarMoeda(
                      resumoPagamentos.credito
                    )}
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-sm text-slate-500">
                    Outros
                  </p>

                  <p className="mt-2 text-xl font-bold text-slate-900">
                    {formatarMoeda(
                      resumoPagamentos.outros
                    )}
                  </p>
                </div>

              </div>

            </div>

            {/* MOVIMENTAÇÕES */}

            <div className="mt-6 rounded-2xl bg-white shadow">

              <div className="border-b border-slate-200 p-6">

                <h2 className="text-xl font-bold text-slate-900">
                  📋 Movimentações
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Histórico financeiro da empresa.
                </p>

              </div>

              {movimentacoesFiltradas.length ===
              0 ? (
                <div className="p-10 text-center">

                  <div className="text-5xl">
                    💰
                  </div>

                  <p className="mt-4 font-semibold text-slate-700">
                    Nenhuma movimentação encontrada.
                  </p>

                  <p className="mt-1 text-sm text-slate-500">
                    As vendas realizadas aparecerão aqui.
                  </p>

                </div>
              ) : (
                <div className="overflow-x-auto">

                  <table className="w-full text-left">

                    <thead className="bg-slate-50">

                      <tr>

                        <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                          Data
                        </th>

                        <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                          Tipo
                        </th>

                        <th className="px-6 py-4 text-sm font-semibold text-slate-600">
                          Descrição
                        </th>

                        <th className="px-6 py-4 text-right text-sm font-semibold text-slate-600">
                          Valor
                        </th>

                      </tr>

                    </thead>

                    <tbody className="divide-y divide-slate-200">

                      {movimentacoesFiltradas.map(
                        (movimento) => (
                          <tr
                            key={movimento.id}
                            className="hover:bg-slate-50"
                          >

                            <td className="px-6 py-4 text-sm text-slate-600">
                              {formatarData(
                                movimento.created_at
                              )}
                            </td>

                            <td className="px-6 py-4">

                              <span
                                className={`font-semibold ${classeTipo(
                                  movimento.type
                                )}`}
                              >
                                {nomeTipo(
                                  movimento.type
                                )}
                              </span>

                            </td>

                            <td className="px-6 py-4 text-sm text-slate-600">
                              {movimento.description ||
                                "-"}
                            </td>

                            <td
                              className={`px-6 py-4 text-right font-bold ${classeTipo(
                                movimento.type
                              )}`}
                            >
                              {sinalTipo(
                                movimento.type
                              )}{" "}
                              {formatarMoeda(
                                Number(
                                  movimento.amount
                                ) || 0
                              )}
                            </td>

                          </tr>
                        )
                      )}

                    </tbody>

                  </table>

                </div>
              )}

            </div>

          </>
        )}

      </div>

    </main>
  );
}