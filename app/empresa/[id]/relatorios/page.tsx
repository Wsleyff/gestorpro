"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import jsPDF from "jspdf";

type Sale = {
  id: string;
  created_at: string;
  subtotal: number;
  discount: number;
  addition: number;
  total: number;
  payment_method: string | null;
  sale_type: string | null;
  status: string | null;
};

type SaleItem = {
  id: string;
  sale_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  total: number;
};

type Product = {
  id: string;
  name: string;
  unit: string | null;
};

type ReportItem = SaleItem & {
  productName: string;
  unit: string;
};

const PAYMENT_NAMES: Record<string, string> = {
  pix: "PIX",
  cash: "Dinheiro",
  debit_card: "Débito",
  credit_card: "Crédito",
};

function dataLocalHoje() {
  const agora = new Date();

  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");
  const dia = String(agora.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function primeiroDiaMes() {
  const agora = new Date();

  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, "0");

  return `${ano}-${mes}-01`;
}

export default function RelatorioVendasPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [inicio, setInicio] = useState(primeiroDiaMes());
  const [fim, setFim] = useState(dataLocalHoje());

  const [sales, setSales] = useState<Sale[]>([]);
  const [items, setItems] = useState<ReportItem[]>([]);

  const [loading, setLoading] = useState(true);
  const [gerandoPdf, setGerandoPdf] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [filtroTipo, setFiltroTipo] = useState("todos");
  const [filtroPagamento, setFiltroPagamento] =
    useState("todos");

  useEffect(() => {
    carregarRelatorio();
  }, [companyId]);

  async function carregarRelatorio() {
    try {
      setLoading(true);
      setError("");
      setSuccess("");

      if (!companyId || companyId === "undefined") {
        throw new Error("Empresa não identificada.");
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      if (!inicio || !fim) {
        throw new Error(
          "Informe o período do relatório."
        );
      }

      if (inicio > fim) {
        throw new Error(
          "A data inicial não pode ser maior que a data final."
        );
      }

      const dataInicial = `${inicio}T00:00:00`;
      const dataFinal = `${fim}T23:59:59.999`;

      const {
        data: vendas,
        error: vendasError,
      } = await supabase
        .from("sales")
        .select(`
          id,
          created_at,
          subtotal,
          discount,
          addition,
          total,
          payment_method,
          sale_type,
          status
        `)
        .eq("company_id", companyId)
        .eq("status", "completed")
        .gte("created_at", dataInicial)
        .lte("created_at", dataFinal)
        .order("created_at", {
          ascending: false,
        });

      if (vendasError) {
        throw vendasError;
      }

      const vendasLista = (vendas || []) as Sale[];

      setSales(vendasLista);

      if (!vendasLista.length) {
        setItems([]);
        return;
      }

      const vendaIds = vendasLista.map(
        (venda) => venda.id
      );

      const {
        data: itensVenda,
        error: itensError,
      } = await supabase
        .from("sale_items")
        .select(`
          id,
          sale_id,
          product_id,
          quantity,
          unit_price,
          total
        `)
        .in("sale_id", vendaIds);

      if (itensError) {
        throw itensError;
      }

      const itens = (itensVenda || []) as SaleItem[];

      const produtoIds = Array.from(
        new Set(
          itens.map(
            (item) => item.product_id
          )
        )
      );

      let produtos: Product[] = [];

      if (produtoIds.length) {
        const {
          data: produtosData,
          error: produtosError,
        } = await supabase
          .from("products")
          .select("id, name, unit")
          .in("id", produtoIds);

        if (produtosError) {
          throw produtosError;
        }

        produtos = (produtosData || []) as Product[];
      }

      const produtosMap = new Map<string, Product>();

      produtos.forEach((produto) => {
        produtosMap.set(produto.id, produto);
      });

      const itensRelatorio: ReportItem[] =
        itens.map((item) => {
          const produto = produtosMap.get(
            item.product_id
          );

          return {
            ...item,
            productName:
              produto?.name ||
              "Produto não encontrado",
            unit:
              produto?.unit ||
              "un",
          };
        });

      setItems(itensRelatorio);
    } catch (err: any) {
      console.error(
        "ERRO AO CARREGAR RELATÓRIO:",
        err
      );

      setError(
        err?.message ||
          "Não foi possível carregar o relatório."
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
    if (!data) {
      return "-";
    }

    return new Date(data).toLocaleString(
      "pt-BR",
      {
        dateStyle: "short",
        timeStyle: "short",
      }
    );
  }

  function nomePagamento(
    pagamento: string | null
  ) {
    if (!pagamento) {
      return "-";
    }

    return (
      PAYMENT_NAMES[pagamento] ||
      pagamento
    );
  }

  function nomeTipoVenda(
    tipo: string | null
  ) {
    if (tipo === "delivery") {
      return "Delivery";
    }

    return "Balcão";
  }

  const vendasFiltradas = useMemo(() => {
    return sales.filter((venda) => {
      const tipoOk =
        filtroTipo === "todos" ||
        venda.sale_type === filtroTipo;

      const pagamentoOk =
        filtroPagamento === "todos" ||
        venda.payment_method ===
          filtroPagamento;

      return tipoOk && pagamentoOk;
    });
  }, [
    sales,
    filtroTipo,
    filtroPagamento,
  ]);

  const totalVendido = useMemo(() => {
    return vendasFiltradas.reduce(
      (total, venda) =>
        total +
        Number(venda.total || 0),
      0
    );
  }, [vendasFiltradas]);

  const totalDescontos = useMemo(() => {
    return vendasFiltradas.reduce(
      (total, venda) =>
        total +
        Number(venda.discount || 0),
      0
    );
  }, [vendasFiltradas]);

  const totalAcrescimos = useMemo(() => {
    return vendasFiltradas.reduce(
      (total, venda) =>
        total +
        Number(venda.addition || 0),
      0
    );
  }, [vendasFiltradas]);

  const quantidadeVendas =
    vendasFiltradas.length;

  const totalBalcao = useMemo(() => {
    return vendasFiltradas
      .filter(
        (venda) =>
          venda.sale_type === "balcao"
      )
      .reduce(
        (total, venda) =>
          total +
          Number(venda.total || 0),
        0
      );
  }, [vendasFiltradas]);

  const totalDelivery = useMemo(() => {
    return vendasFiltradas
      .filter(
        (venda) =>
          venda.sale_type === "delivery"
      )
      .reduce(
        (total, venda) =>
          total +
          Number(venda.total || 0),
        0
      );
  }, [vendasFiltradas]);

  const totalPix = useMemo(() => {
    return vendasFiltradas
      .filter(
        (venda) =>
          venda.payment_method === "pix"
      )
      .reduce(
        (total, venda) =>
          total +
          Number(venda.total || 0),
        0
      );
  }, [vendasFiltradas]);

  const totalDinheiro = useMemo(() => {
    return vendasFiltradas
      .filter(
        (venda) =>
          venda.payment_method === "cash"
      )
      .reduce(
        (total, venda) =>
          total +
          Number(venda.total || 0),
        0
      );
  }, [vendasFiltradas]);

  const totalDebito = useMemo(() => {
    return vendasFiltradas
      .filter(
        (venda) =>
          venda.payment_method ===
          "debit_card"
      )
      .reduce(
        (total, venda) =>
          total +
          Number(venda.total || 0),
        0
      );
  }, [vendasFiltradas]);

  const totalCredito = useMemo(() => {
    return vendasFiltradas
      .filter(
        (venda) =>
          venda.payment_method ===
          "credit_card"
      )
      .reduce(
        (total, venda) =>
          total +
          Number(venda.total || 0),
        0
      );
  }, [vendasFiltradas]);

  const produtosMaisVendidos =
    useMemo(() => {
      const mapa = new Map<
        string,
        {
          nome: string;
          quantidade: number;
          total: number;
          unidade: string;
        }
      >();

      items.forEach((item) => {
        const vendaPertence =
          vendasFiltradas.some(
            (venda) =>
              venda.id === item.sale_id
          );

        if (!vendaPertence) {
          return;
        }

        const atual =
          mapa.get(item.product_id);

        if (!atual) {
          mapa.set(item.product_id, {
            nome: item.productName,
            quantidade:
              Number(item.quantity) || 0,
            total:
              Number(item.total) || 0,
            unidade: item.unit,
          });
        } else {
          atual.quantidade +=
            Number(item.quantity) || 0;

          atual.total +=
            Number(item.total) || 0;
        }
      });

      return Array.from(
        mapa.values()
      ).sort(
        (a, b) =>
          b.total - a.total
      );
    }, [items, vendasFiltradas]);

  async function gerarPDF() {
    try {
      setGerandoPdf(true);
      setError("");
      setSuccess("");

      if (!vendasFiltradas.length) {
        throw new Error(
          "Não existem vendas no período selecionado."
        );
      }

      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const margem = 15;

      const larguraPagina =
        doc.internal.pageSize.getWidth();

      const alturaPagina =
        doc.internal.pageSize.getHeight();

      let y = 15;

      function verificarPagina(
        alturaNecessaria = 10
      ) {
        if (
          y + alturaNecessaria >
          alturaPagina - 15
        ) {
          doc.addPage();
          y = 15;
        }
      }

      function titulo(
        texto: string,
        tamanho = 16
      ) {
        verificarPagina(10);

        doc.setFontSize(tamanho);
        doc.setFont(
          "helvetica",
          "bold"
        );

        doc.text(
          texto,
          margem,
          y
        );

        y += tamanho * 0.55;
      }

      function texto(
        valor: string,
        tamanho = 9
      ) {
        verificarPagina(7);

        doc.setFontSize(tamanho);
        doc.setFont(
          "helvetica",
          "normal"
        );

        doc.text(
          valor,
          margem,
          y
        );

        y += 5;
      }

      function linha() {
        verificarPagina(5);

        doc.setDrawColor(
          200,
          200,
          200
        );

        doc.line(
          margem,
          y,
          larguraPagina - margem,
          y
        );

        y += 5;
      }

      doc.setFontSize(20);

      doc.setFont(
        "helvetica",
        "bold"
      );

      doc.text(
        "RELATORIO DE VENDAS",
        margem,
        y
      );

      y += 9;

      doc.setFontSize(10);

      doc.setFont(
        "helvetica",
        "normal"
      );

      doc.text(
        `Periodo: ${inicio
          .split("-")
          .reverse()
          .join("/")} a ${fim
          .split("-")
          .reverse()
          .join("/")}`,
        margem,
        y
      );

      y += 5;

      doc.text(
        `Gerado em: ${new Date().toLocaleString(
          "pt-BR"
        )}`,
        margem,
        y
      );

      y += 10;

      linha();

      titulo("RESUMO", 13);

      texto(
        `Quantidade de vendas: ${quantidadeVendas}`
      );

      texto(
        `Total vendido: ${formatarMoeda(
          totalVendido
        )}`
      );

      texto(
        `Descontos: ${formatarMoeda(
          totalDescontos
        )}`
      );

      texto(
        `Acrescimos: ${formatarMoeda(
          totalAcrescimos
        )}`
      );

      texto(
        `Balcao: ${formatarMoeda(
          totalBalcao
        )}`
      );

      texto(
        `Delivery: ${formatarMoeda(
          totalDelivery
        )}`
      );

      y += 3;

      linha();

      titulo(
        "FORMAS DE PAGAMENTO",
        13
      );

      texto(
        `PIX: ${formatarMoeda(
          totalPix
        )}`
      );

      texto(
        `Dinheiro: ${formatarMoeda(
          totalDinheiro
        )}`
      );

      texto(
        `Debito: ${formatarMoeda(
          totalDebito
        )}`
      );

      texto(
        `Credito: ${formatarMoeda(
          totalCredito
        )}`
      );

      y += 3;

      linha();

      titulo(
        "PRODUTOS MAIS VENDIDOS",
        13
      );

      produtosMaisVendidos
        .slice(0, 15)
        .forEach(
          (produto, index) => {
            verificarPagina(10);

            const quantidade =
              produto.quantidade
                .toFixed(3)
                .replace(
                  ".",
                  ","
                );

            texto(
              `${index + 1}. ${
                produto.nome
              } - ${quantidade} ${
                produto.unidade
              } - ${formatarMoeda(
                produto.total
              )}`
            );
          }
        );

      y += 3;

      linha();

      titulo("VENDAS", 13);

      vendasFiltradas.forEach(
        (venda) => {
          verificarPagina(31);

          doc.setFont(
            "helvetica",
            "bold"
          );

          doc.setFontSize(10);

          doc.text(
            `Venda #${String(
              venda.id
            ).substring(0, 8)}`,
            margem,
            y
          );

          y += 5;

          doc.setFont(
            "helvetica",
            "normal"
          );

          doc.setFontSize(9);

          doc.text(
            `Data: ${formatarData(
              venda.created_at
            )}`,
            margem,
            y
          );

          y += 5;

          doc.text(
            `Tipo: ${nomeTipoVenda(
              venda.sale_type
            )}`,
            margem,
            y
          );

          y += 5;

          doc.text(
            `Pagamento: ${nomePagamento(
              venda.payment_method
            )}`,
            margem,
            y
          );

          y += 5;

          doc.text(
            `Total: ${formatarMoeda(
              Number(venda.total)
            )}`,
            margem,
            y
          );

          y += 6;

          linha();
        }
      );

      const paginas =
        doc.getNumberOfPages();

      for (
        let pagina = 1;
        pagina <= paginas;
        pagina++
      ) {
        doc.setPage(pagina);

        doc.setFontSize(8);

        doc.setFont(
          "helvetica",
          "normal"
        );

        doc.text(
          `Pagina ${pagina} de ${paginas}`,
          larguraPagina - 35,
          alturaPagina - 8
        );
      }

      const nomeArquivo =
        `relatorio-vendas-${inicio}-${fim}.pdf`;

      doc.save(nomeArquivo);

      setSuccess(
        "Relatório PDF gerado com sucesso."
      );
    } catch (err: any) {
      console.error(
        "ERRO AO GERAR PDF:",
        err
      );

      setError(
        err?.message ||
          "Não foi possível gerar o PDF."
      );
    } finally {
      setGerandoPdf(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl">

        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Relatório de Vendas
            </h1>

            <p className="text-slate-600">
              Consulte suas vendas e baixe o relatório em PDF.
            </p>
          </div>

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

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            <strong>Erro:</strong>{" "}
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            <strong>Sucesso:</strong>{" "}
            {success}
          </div>
        )}

        <section className="mb-6 rounded-xl bg-white p-5 shadow">

          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Filtros
          </h2>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Data inicial
              </label>

              <input
                type="date"
                value={inicio}
                onChange={(e) =>
                  setInicio(
                    e.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Data final
              </label>

              <input
                type="date"
                value={fim}
                onChange={(e) =>
                  setFim(
                    e.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Tipo da venda
              </label>

              <select
                value={filtroTipo}
                onChange={(e) =>
                  setFiltroTipo(
                    e.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              >
                <option value="todos">
                  Todos
                </option>

                <option value="balcao">
                  Balcão
                </option>

                <option value="delivery">
                  Delivery
                </option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Pagamento
              </label>

              <select
                value={filtroPagamento}
                onChange={(e) =>
                  setFiltroPagamento(
                    e.target.value
                  )
                }
                className="w-full rounded-lg border border-slate-300 px-3 py-3 outline-none focus:border-blue-500"
              >
                <option value="todos">
                  Todos
                </option>

                <option value="pix">
                  PIX
                </option>

                <option value="cash">
                  Dinheiro
                </option>

                <option value="debit_card">
                  Débito
                </option>

                <option value="credit_card">
                  Crédito
                </option>
              </select>
            </div>

          </div>

          <div className="mt-5 flex flex-col gap-3 md:flex-row">

            <button
              type="button"
              onClick={carregarRelatorio}
              disabled={loading}
              className="rounded-lg bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-700 disabled:bg-slate-400"
            >
              {loading
                ? "Carregando..."
                : "Atualizar relatório"}
            </button>

            <button
              type="button"
              onClick={gerarPDF}
              disabled={
                gerandoPdf ||
                loading ||
                !vendasFiltradas.length
              }
              className="rounded-lg bg-red-600 px-5 py-3 font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {gerandoPdf
                ? "Gerando PDF..."
                : "📄 Baixar PDF"}
            </button>

          </div>

        </section>

        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">

          <div className="rounded-xl bg-white p-5 shadow">
            <div className="text-sm text-slate-500">
              Vendas
            </div>

            <div className="mt-2 text-2xl font-bold text-slate-900">
              {quantidadeVendas}
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <div className="text-sm text-slate-500">
              Total vendido
            </div>

            <div className="mt-2 text-2xl font-bold text-green-600">
              {formatarMoeda(
                totalVendido
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <div className="text-sm text-slate-500">
              Balcão
            </div>

            <div className="mt-2 text-2xl font-bold text-blue-600">
              {formatarMoeda(
                totalBalcao
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <div className="text-sm text-slate-500">
              Delivery
            </div>

            <div className="mt-2 text-2xl font-bold text-orange-600">
              {formatarMoeda(
                totalDelivery
              )}
            </div>
          </div>

          <div className="rounded-xl bg-white p-5 shadow">
            <div className="text-sm text-slate-500">
              Descontos
            </div>

            <div className="mt-2 text-2xl font-bold text-red-600">
              {formatarMoeda(
                totalDescontos
              )}
            </div>
          </div>

        </section>

        <section className="mb-6 rounded-xl bg-white p-5 shadow">

          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Resumo por pagamento
          </h2>

          <div className="grid gap-4 md:grid-cols-4">

            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-sm text-slate-500">
                PIX
              </div>

              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatarMoeda(
                  totalPix
                )}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-sm text-slate-500">
                Dinheiro
              </div>

              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatarMoeda(
                  totalDinheiro
                )}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-sm text-slate-500">
                Débito
              </div>

              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatarMoeda(
                  totalDebito
                )}
              </div>
            </div>

            <div className="rounded-lg bg-slate-50 p-4">
              <div className="text-sm text-slate-500">
                Crédito
              </div>

              <div className="mt-1 text-xl font-bold text-slate-900">
                {formatarMoeda(
                  totalCredito
                )}
              </div>
            </div>

          </div>

        </section>

        <section className="mb-6 rounded-xl bg-white p-5 shadow">

          <h2 className="mb-4 text-xl font-bold text-slate-900">
            Produtos mais vendidos
          </h2>

          {!produtosMaisVendidos.length ? (
            <div className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
              Nenhum produto vendido no período.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[650px] text-left">

                <thead>
                  <tr className="border-b border-slate-200 text-sm text-slate-500">

                    <th className="px-3 py-3">
                      Produto
                    </th>

                    <th className="px-3 py-3">
                      Quantidade
                    </th>

                    <th className="px-3 py-3">
                      Total
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {produtosMaisVendidos
                    .slice(0, 20)
                    .map(
                      (
                        produto,
                        index
                      ) => (
                        <tr
                          key={
                            produto.nome +
                            index
                          }
                          className="border-b border-slate-100"
                        >

                          <td className="px-3 py-3 font-semibold text-slate-900">
                            {produto.nome}
                          </td>

                          <td className="px-3 py-3 text-slate-600">
                            {produto.quantidade
                              .toFixed(3)
                              .replace(
                                ".",
                                ","
                              )}{" "}
                            {
                              produto.unidade
                            }
                          </td>

                          <td className="px-3 py-3 font-semibold text-green-600">
                            {formatarMoeda(
                              produto.total
                            )}
                          </td>

                        </tr>
                      )
                    )}

                </tbody>

              </table>

            </div>
          )}

        </section>

        <section className="rounded-xl bg-white p-5 shadow">

          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Vendas
              </h2>

              <p className="text-sm text-slate-500">
                Vendas concluídas no período selecionado.
              </p>
            </div>

            <div className="text-lg font-bold text-green-600">
              Total:{" "}
              {formatarMoeda(
                totalVendido
              )}
            </div>

          </div>

          {loading ? (
            <div className="py-10 text-center text-slate-500">
              Carregando vendas...
            </div>
          ) : !vendasFiltradas.length ? (
            <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
              Nenhuma venda encontrada para os filtros selecionados.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[900px] text-left">

                <thead>
                  <tr className="border-b border-slate-200 text-sm text-slate-500">

                    <th className="px-3 py-3">
                      Venda
                    </th>

                    <th className="px-3 py-3">
                      Data
                    </th>

                    <th className="px-3 py-3">
                      Tipo
                    </th>

                    <th className="px-3 py-3">
                      Pagamento
                    </th>

                    <th className="px-3 py-3">
                      Subtotal
                    </th>

                    <th className="px-3 py-3">
                      Desconto
                    </th>

                    <th className="px-3 py-3">
                      Total
                    </th>

                  </tr>
                </thead>

                <tbody>

                  {vendasFiltradas.map(
                    (venda) => (
                      <tr
                        key={venda.id}
                        className="border-b border-slate-100 hover:bg-slate-50"
                      >

                        <td className="px-3 py-4 font-semibold text-slate-900">
                          #
                          {String(
                            venda.id
                          ).substring(
                            0,
                            8
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600">
                          {formatarData(
                            venda.created_at
                          )}
                        </td>

                        <td className="px-3 py-4">

                          <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${
                              venda.sale_type ===
                              "delivery"
                                ? "bg-orange-100 text-orange-700"
                                : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {venda.sale_type ===
                            "delivery"
                              ? "🛵 Delivery"
                              : "🛒 Balcão"}
                          </span>

                        </td>

                        <td className="px-3 py-4 text-sm font-medium text-slate-700">
                          {nomePagamento(
                            venda.payment_method
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-slate-600">
                          {formatarMoeda(
                            Number(
                              venda.subtotal ||
                                0
                            )
                          )}
                        </td>

                        <td className="px-3 py-4 text-sm text-red-600">
                          {formatarMoeda(
                            Number(
                              venda.discount ||
                                0
                            )
                          )}
                        </td>

                        <td className="px-3 py-4 font-bold text-green-600">
                          {formatarMoeda(
                            Number(
                              venda.total ||
                                0
                            )
                          )}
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