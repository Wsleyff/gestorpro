"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type CashRegister = {
  id: string;
  company_id: string;
  opened_by: string | null;
  closed_by: string | null;
  opening_amount: number;
  closing_amount: number | null;
  status: string;
  opened_at: string;
  closed_at: string | null;
};

type CashMovement = {
  id: string;
  company_id: string;
  cash_register_id: string | null;
  type: string;
  amount: number;
  description: string | null;
  created_by: string | null;
  created_at: string;
};

export default function CaixaPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [usuarioId, setUsuarioId] = useState("");

  const [caixaAtual, setCaixaAtual] =
    useState<CashRegister | null>(null);

  const [caixasAnteriores, setCaixasAnteriores] =
    useState<CashRegister[]>([]);

  const [movimentacoes, setMovimentacoes] =
    useState<CashMovement[]>([]);

  const [valorAbertura, setValorAbertura] =
    useState("");

  const [valorFechamento, setValorFechamento] =
    useState("");

  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    if (companyId && companyId !== "undefined") {
      carregarCaixa();
    }
  }, [companyId]);

  async function carregarCaixa() {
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

      setUsuarioId(user.id);

      // =====================================================
      // CAIXA ABERTO
      // =====================================================

      const {
        data: caixaAberto,
        error: caixaAbertoError,
      } = await supabase
        .from("cash_registers")
        .select(
          `
          id,
          company_id,
          opened_by,
          closed_by,
          opening_amount,
          closing_amount,
          status,
          opened_at,
          closed_at
        `
        )
        .eq("company_id", companyId)
        .eq("status", "open")
        .order("opened_at", {
          ascending: false,
        })
        .limit(1)
        .maybeSingle();

      if (caixaAbertoError) {
        throw caixaAbertoError;
      }

      setCaixaAtual(
        caixaAberto
          ? (caixaAberto as CashRegister)
          : null
      );

      // =====================================================
      // MOVIMENTAÇÕES DO CAIXA ATUAL
      // =====================================================

      if (caixaAberto) {
        const {
          data: movimentos,
          error: movimentosError,
        } = await supabase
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
          .eq(
            "cash_register_id",
            caixaAberto.id
          )
          .order("created_at", {
            ascending: false,
          });

        if (movimentosError) {
          throw movimentosError;
        }

        setMovimentacoes(
          (movimentos || []) as CashMovement[]
        );
      } else {
        setMovimentacoes([]);
      }

      // =====================================================
      // HISTÓRICO DE CAIXAS
      // =====================================================

      const {
        data: historico,
        error: historicoError,
      } = await supabase
        .from("cash_registers")
        .select(
          `
          id,
          company_id,
          opened_by,
          closed_by,
          opening_amount,
          closing_amount,
          status,
          opened_at,
          closed_at
        `
        )
        .eq("company_id", companyId)
        .eq("status", "closed")
        .order("closed_at", {
          ascending: false,
        })
        .limit(20);

      if (historicoError) {
        throw historicoError;
      }

      setCaixasAnteriores(
        (historico || []) as CashRegister[]
      );
    } catch (error: any) {
      console.error(
        "ERRO AO CARREGAR CAIXA:",
        error
      );

      setErro(
        error?.message ||
          "Não foi possível carregar o caixa."
      );
    } finally {
      setLoading(false);
    }
  }

  // =========================================================
  // FORMATAÇÃO
  // =========================================================

  function moeda(valor: number) {
    return Number(valor || 0).toLocaleString(
      "pt-BR",
      {
        style: "currency",
        currency: "BRL",
      }
    );
  }

  function dataHora(data: string | null) {
    if (!data) return "-";

    return new Date(data).toLocaleString(
      "pt-BR"
    );
  }

  function valorNumerico(valor: string) {
    const limpo = valor
      .replace(/\./g, "")
      .replace(",", ".");

    const numero = Number(limpo);

    return Number.isFinite(numero)
      ? numero
      : 0;
  }

  // =========================================================
  // RESUMO DO CAIXA
  // =========================================================

  const resumo = useMemo(() => {
    let vendas = 0;
    let depositos = 0;
    let retiradas = 0;
    let ajustes = 0;

    for (const movimento of movimentacoes) {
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

    const abertura =
      Number(caixaAtual?.opening_amount) || 0;

    const saldoEsperado =
      abertura +
      vendas +
      depositos -
      retiradas +
      ajustes;

    return {
      abertura,
      vendas,
      depositos,
      retiradas,
      ajustes,
      saldoEsperado,
    };
  }, [caixaAtual, movimentacoes]);

  // =========================================================
  // ABRIR CAIXA
  // =========================================================

  async function abrirCaixa() {
    try {
      setSalvando(true);
      setErro("");
      setSucesso("");

      if (!usuarioId) {
        throw new Error(
          "Usuário não identificado."
        );
      }

      if (caixaAtual) {
        throw new Error(
          "Já existe um caixa aberto para esta empresa."
        );
      }

      const abertura =
        valorNumerico(valorAbertura);

      if (abertura < 0) {
        throw new Error(
          "O valor de abertura não pode ser negativo."
        );
      }

      const {
        data: caixaExistente,
        error: caixaExistenteError,
      } = await supabase
        .from("cash_registers")
        .select("id")
        .eq("company_id", companyId)
        .eq("status", "open")
        .maybeSingle();

      if (caixaExistenteError) {
        throw caixaExistenteError;
      }

      if (caixaExistente) {
        throw new Error(
          "Já existe um caixa aberto para esta empresa."
        );
      }

      const {
        data: novoCaixa,
        error,
      } = await supabase
        .from("cash_registers")
        .insert({
          company_id: companyId,
          opened_by: usuarioId,
          opening_amount: abertura,
          status: "open",
        })
        .select()
        .single();

      if (error) {
        throw error;
      }

      if (!novoCaixa) {
        throw new Error(
          "O caixa não foi criado."
        );
      }

      setValorAbertura("");

      setSucesso(
        `Caixa aberto com sucesso com ${moeda(
          abertura
        )}.`
      );

      await carregarCaixa();
    } catch (error: any) {
      console.error(
        "ERRO AO ABRIR CAIXA:",
        error
      );

      setErro(
        error?.message ||
          "Não foi possível abrir o caixa."
      );
    } finally {
      setSalvando(false);
    }
  }

  // =========================================================
  // FECHAR CAIXA
  // =========================================================

  async function fecharCaixa() {
    try {
      setSalvando(true);
      setErro("");
      setSucesso("");

      if (!caixaAtual) {
        throw new Error(
          "Não existe caixa aberto."
        );
      }

      if (!usuarioId) {
        throw new Error(
          "Usuário não identificado."
        );
      }

      const fechamento =
        valorNumerico(valorFechamento);

      if (fechamento < 0) {
        throw new Error(
          "O valor de fechamento não pode ser negativo."
        );
      }

      const diferenca =
        fechamento - resumo.saldoEsperado;

      const {
        data: caixaFechado,
        error,
      } = await supabase
        .from("cash_registers")
        .update({
          closing_amount: fechamento,
          closed_by: usuarioId,
          closed_at: new Date().toISOString(),
          status: "closed",
        })
        .eq("id", caixaAtual.id)
        .eq("company_id", companyId)
        .eq("status", "open")
        .select()
        .single();

      if (error) {
        throw error;
      }

      if (!caixaFechado) {
        throw new Error(
          "Não foi possível fechar o caixa."
        );
      }

      setValorFechamento("");

      if (Math.abs(diferenca) < 0.01) {
        setSucesso(
          `Caixa fechado corretamente. Saldo: ${moeda(
            fechamento
          )}.`
        );
      } else if (diferenca > 0) {
        setSucesso(
          `Caixa fechado. Houve uma sobra de ${moeda(
            diferenca
          )}.`
        );
      } else {
        setSucesso(
          `Caixa fechado. Houve uma diferença de ${moeda(
            Math.abs(diferenca)
          )} para menos.`
        );
      }

      await carregarCaixa();
    } catch (error: any) {
      console.error(
        "ERRO AO FECHAR CAIXA:",
        error
      );

      setErro(
        error?.message ||
          "Não foi possível fechar o caixa."
      );
    } finally {
      setSalvando(false);
    }
  }

  // =========================================================
  // MOVIMENTAÇÃO
  // =========================================================

  function nomeTipoMovimento(
    tipo: string
  ) {
    switch (tipo) {
      case "sale":
        return "Venda";

      case "deposit":
        return "Depósito";

      case "withdrawal":
        return "Retirada";

      case "adjustment":
        return "Ajuste";

      default:
        return tipo;
    }
  }

  function corMovimento(
    tipo: string
  ) {
    switch (tipo) {
      case "sale":
      case "deposit":
        return "text-green-600";

      case "withdrawal":
        return "text-red-600";

      case "adjustment":
        return "text-blue-600";

      default:
        return "text-slate-600";
    }
  }

  // =========================================================
  // CARREGANDO
  // =========================================================

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="rounded-2xl bg-white p-8 text-center shadow">
          <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />

          <p className="text-slate-600">
            Carregando caixa...
          </p>
        </div>
      </main>
    );
  }

  // =========================================================
  // TELA
  // =========================================================

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl">

        {/* CABEÇALHO */}

        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Caixa
            </h1>

            <p className="mt-1 text-slate-600">
              Controle de abertura, fechamento e
              movimentações financeiras.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push(
                `/empresa/${companyId}`
              )
            }
            className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            Voltar
          </button>

        </div>

        {/* MENSAGENS */}

        {erro && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            <strong>Erro:</strong> {erro}
          </div>
        )}

        {sucesso && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-green-700">
            <strong>Sucesso:</strong>{" "}
            {sucesso}
          </div>
        )}

        {/* =================================================
            CAIXA FECHADO
        ================================================= */}

        {!caixaAtual && (
          <section className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">

            <div className="mb-6 flex items-center gap-4">
              <div className="rounded-xl bg-green-100 p-4 text-3xl">
                💰
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900">
                  Caixa fechado
                </h2>

                <p className="text-slate-500">
                  Abra o caixa para começar a
                  registrar as vendas.
                </p>
              </div>
            </div>

            <div className="max-w-md">

              <label className="mb-2 block font-semibold text-slate-700">
                Valor inicial do caixa
              </label>

              <input
                type="text"
                inputMode="decimal"
                value={valorAbertura}
                onChange={(e) =>
                  setValorAbertura(
                    e.target.value
                  )
                }
                placeholder="Ex.: 100,00"
                className="w-full rounded-xl border border-slate-300 px-4 py-4 text-lg outline-none focus:border-blue-500"
              />

              <button
                type="button"
                onClick={abrirCaixa}
                disabled={salvando}
                className="mt-4 w-full rounded-xl bg-green-600 px-5 py-4 text-lg font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {salvando
                  ? "Abrindo caixa..."
                  : "🟢 ABRIR CAIXA"}
              </button>

            </div>
          </section>
        )}

        {/* =================================================
            CAIXA ABERTO
        ================================================= */}

        {caixaAtual && (
          <>
            <section className="mb-6 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">

              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

                <div className="flex items-center gap-4">

                  <div className="rounded-xl bg-green-100 p-4 text-3xl">
                    🟢
                  </div>

                  <div>
                    <h2 className="text-2xl font-bold text-slate-900">
                      Caixa aberto
                    </h2>

                    <p className="text-sm text-slate-500">
                      Aberto em{" "}
                      {dataHora(
                        caixaAtual.opened_at
                      )}
                    </p>
                  </div>

                </div>

                <div className="rounded-xl bg-green-50 px-5 py-3 text-center text-green-700">
                  <div className="text-sm">
                    Saldo esperado
                  </div>

                  <div className="text-2xl font-bold">
                    {moeda(
                      resumo.saldoEsperado
                    )}
                  </div>
                </div>

              </div>

            </section>

            {/* RESUMO */}

            <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">
                  Abertura
                </p>

                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {moeda(
                    resumo.abertura
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">
                  Vendas
                </p>

                <p className="mt-2 text-2xl font-bold text-green-600">
                  {moeda(
                    resumo.vendas
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">
                  Depósitos
                </p>

                <p className="mt-2 text-2xl font-bold text-green-600">
                  {moeda(
                    resumo.depositos
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">
                  Retiradas
                </p>

                <p className="mt-2 text-2xl font-bold text-red-600">
                  {moeda(
                    resumo.retiradas
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">
                  Saldo esperado
                </p>

                <p className="mt-2 text-2xl font-bold text-blue-600">
                  {moeda(
                    resumo.saldoEsperado
                  )}
                </p>
              </div>

            </div>

            <div className="grid gap-6 lg:grid-cols-3">

              {/* MOVIMENTAÇÕES */}

              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 lg:col-span-2">

                <div className="mb-5 flex items-center justify-between">

                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Movimentações
                    </h2>

                    <p className="text-sm text-slate-500">
                      Entradas e saídas deste caixa.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={carregarCaixa}
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Atualizar
                  </button>

                </div>

                {movimentacoes.length ===
                0 ? (
                  <div className="rounded-xl bg-slate-50 p-8 text-center text-slate-500">
                    Nenhuma movimentação
                    registrada neste caixa.
                  </div>
                ) : (
                  <div className="space-y-3">

                    {movimentacoes.map(
                      (movimento) => (
                        <div
                          key={
                            movimento.id
                          }
                          className="flex flex-col gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between"
                        >

                          <div>

                            <div className="font-semibold text-slate-900">
                              {nomeTipoMovimento(
                                movimento.type
                              )}
                            </div>

                            <div className="text-sm text-slate-500">
                              {movimento.description ||
                                "Sem descrição"}
                            </div>

                            <div className="mt-1 text-xs text-slate-400">
                              {dataHora(
                                movimento.created_at
                              )}
                            </div>

                          </div>

                          <div
                            className={`text-lg font-bold ${corMovimento(
                              movimento.type
                            )}`}
                          >
                            {movimento.type ===
                              "withdrawal" &&
                            "- "}

                            {moeda(
                              Number(
                                movimento.amount
                              ) || 0
                            )}
                          </div>

                        </div>
                      )
                    )}

                  </div>
                )}

              </section>

              {/* FECHAR CAIXA */}

              <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">

                <div className="mb-5">
                  <h2 className="text-xl font-bold text-slate-900">
                    Fechar caixa
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Conte o dinheiro disponível e
                    informe o valor encontrado.
                  </p>
                </div>

                <div className="rounded-xl bg-slate-50 p-4">

                  <div className="flex justify-between text-sm text-slate-600">
                    <span>
                      Saldo esperado
                    </span>

                    <strong className="text-slate-900">
                      {moeda(
                        resumo.saldoEsperado
                      )}
                    </strong>
                  </div>

                </div>

                <label className="mt-5 mb-2 block font-semibold text-slate-700">
                  Valor contado no caixa
                </label>

                <input
                  type="text"
                  inputMode="decimal"
                  value={valorFechamento}
                  onChange={(e) =>
                    setValorFechamento(
                      e.target.value
                    )
                  }
                  placeholder="Ex.: 500,00"
                  className="w-full rounded-xl border border-slate-300 px-4 py-4 text-lg outline-none focus:border-blue-500"
                />

                {valorFechamento && (
                  <div className="mt-4 rounded-xl bg-blue-50 p-4">

                    <p className="text-sm text-blue-700">
                      Diferença
                    </p>

                    <p className="mt-1 text-xl font-bold text-blue-900">
                      {moeda(
                        valorNumerico(
                          valorFechamento
                        ) -
                          resumo.saldoEsperado
                      )}
                    </p>

                  </div>
                )}

                <button
                  type="button"
                  onClick={fecharCaixa}
                  disabled={salvando}
                  className="mt-5 w-full rounded-xl bg-red-600 px-5 py-4 text-lg font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {salvando
                    ? "Fechando caixa..."
                    : "🔴 FECHAR CAIXA"}
                </button>

              </section>

            </div>
          </>
        )}

        {/* =================================================
            HISTÓRICO
        ================================================= */}

        <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">

          <div className="mb-5">
            <h2 className="text-xl font-bold text-slate-900">
              Histórico de caixas
            </h2>

            <p className="text-sm text-slate-500">
              Últimos caixas fechados.
            </p>
          </div>

          {caixasAnteriores.length ===
          0 ? (
            <div className="rounded-xl bg-slate-50 p-8 text-center text-slate-500">
              Nenhum caixa fechado ainda.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[700px] text-left">

                <thead>
                  <tr className="border-b border-slate-200 text-sm text-slate-500">

                    <th className="px-4 py-3">
                      Abertura
                    </th>

                    <th className="px-4 py-3">
                      Fechamento
                    </th>

                    <th className="px-4 py-3">
                      Valor inicial
                    </th>

                    <th className="px-4 py-3">
                      Valor final
                    </th>

                    <th className="px-4 py-3">
                      Status
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {caixasAnteriores.map(
                    (caixa) => (
                      <tr
                        key={caixa.id}
                        className="border-b border-slate-100"
                      >

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {dataHora(
                            caixa.opened_at
                          )}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {dataHora(
                            caixa.closed_at
                          )}
                        </td>

                        <td className="px-4 py-4 font-semibold">
                          {moeda(
                            Number(
                              caixa.opening_amount
                            ) || 0
                          )}
                        </td>

                        <td className="px-4 py-4 font-semibold">
                          {moeda(
                            Number(
                              caixa.closing_amount
                            ) || 0
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                            Fechado
                          </span>
                        </td>

                      </tr>
                    )
                  )}

                </tbody>

              </table>

            </div>
          )}

        </section>

      </div>
    </main>
  );
}