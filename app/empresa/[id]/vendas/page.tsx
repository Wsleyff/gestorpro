"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Product = {
  id: string;
  company_id: string;
  name: string;
  sale_price: number;
  stock_quantity: number;
  unit: string;
};

type CartItem = {
  product: Product;
  quantity: number;
};

type PaymentMethod =
  | "pix"
  | "cash"
  | "debit_card"
  | "credit_card";

type SaleType = "balcao" | "delivery";

type CashRegister = {
  id: string;
  company_id: string;
  status: string;
};

export default function VendasPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("pix");

  const [saleType, setSaleType] =
    useState<SaleType>("balcao");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  /*
   * =========================================================
   * CARREGAR PRODUTOS
   * =========================================================
   */

  useEffect(() => {
    if (!companyId || companyId === "undefined") {
      setError("Empresa não identificada.");
      setLoading(false);
      return;
    }

    carregarProdutos();
  }, [companyId]);

  async function carregarProdutos() {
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
        router.push("/login");
        return;
      }

      const { data, error } = await supabase
        .from("products")
        .select(
          "id, company_id, name, sale_price, stock_quantity, unit"
        )
        .eq("company_id", companyId)
        .eq("is_active", true)
        .order("name", {
          ascending: true,
        });

      if (error) {
        throw error;
      }

      setProducts((data || []) as Product[]);
    } catch (err: any) {
      console.error(
        "ERRO AO CARREGAR PRODUTOS:",
        err
      );

      setError(
        err?.message ||
          "Não foi possível carregar os produtos."
      );
    } finally {
      setLoading(false);
    }
  }

  /*
   * =========================================================
   * PRODUTO POR PESO
   * =========================================================
   */

  function ehProdutoPorPeso(product: Product) {
    const unit = String(product.unit || "")
      .trim()
      .toLowerCase();

    return [
      "kg",
      "quilo",
      "quilo(s)",
      "g",
      "grama",
      "gramas",
    ].includes(unit);
  }

  /*
   * =========================================================
   * FORMATAÇÃO
   * =========================================================
   */

  function formatarMoeda(valor: number) {
    return valor.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function formatarQuantidade(
    qtd: number,
    product: Product
  ) {
    if (ehProdutoPorPeso(product)) {
      return `${qtd.toFixed(3)} kg`;
    }

    return `${qtd} ${product.unit || "un"}`;
  }

  function nomePagamento() {
    const nomes: Record<
      PaymentMethod,
      string
    > = {
      pix: "PIX",
      cash: "Dinheiro",
      debit_card: "Débito",
      credit_card: "Crédito",
    };

    return nomes[paymentMethod];
  }

  function nomeTipoVenda() {
    return saleType === "delivery"
      ? "Delivery"
      : "Balcão";
  }

  /*
   * =========================================================
   * ADICIONAR PRODUTO
   * =========================================================
   */

  function adicionarProduto(product: Product) {
    setError("");
    setSuccess("");

    const estoque =
      Number(product.stock_quantity) || 0;

    if (estoque <= 0) {
      setError(
        `O produto "${product.name}" está sem estoque.`
      );
      return;
    }

    /*
     * PRODUTO VENDIDO POR PESO
     */

    if (ehProdutoPorPeso(product)) {
      const entrada = window.prompt(
        `Peso de "${product.name}" em gramas.\n\n` +
          `Exemplo: 450 = 450 g = 0,450 kg.\n\n` +
          `Preço: ${formatarMoeda(
            Number(product.sale_price) || 0
          )} por kg.`
      );

      if (entrada === null) {
        return;
      }

      const gramas = Number(
        entrada.trim().replace(",", ".")
      );

      if (
        !Number.isFinite(gramas) ||
        gramas <= 0
      ) {
        setError(
          "Informe um peso válido em gramas. Exemplo: 450."
        );
        return;
      }

      const kg = gramas / 1000;

      if (kg > estoque) {
        setError(
          `Peso maior que o estoque disponível: ${estoque.toFixed(
            3
          )} kg.`
        );
        return;
      }

      setCart((atual) => {
        const existente = atual.find(
          (item) =>
            item.product.id === product.id
        );

        if (!existente) {
          return [
            ...atual,
            {
              product,
              quantity: Number(
                kg.toFixed(3)
              ),
            },
          ];
        }

        const nova =
          existente.quantity + kg;

        if (nova > estoque) {
          setError(
            `Estoque insuficiente para "${product.name}".`
          );

          return atual;
        }

        return atual.map((item) =>
          item.product.id === product.id
            ? {
                ...item,
                quantity: Number(
                  nova.toFixed(3)
                ),
              }
            : item
        );
      });

      return;
    }

    /*
     * PRODUTO POR UNIDADE
     */

    setCart((atual) => {
      const existente = atual.find(
        (item) =>
          item.product.id === product.id
      );

      if (!existente) {
        return [
          ...atual,
          {
            product,
            quantity: 1,
          },
        ];
      }

      if (
        existente.quantity + 1 >
        estoque
      ) {
        setError(
          `Estoque insuficiente para "${product.name}".`
        );

        return atual;
      }

      return atual.map((item) =>
        item.product.id === product.id
          ? {
              ...item,
              quantity:
                item.quantity + 1,
            }
          : item
      );
    });
  }

  /*
   * =========================================================
   * AUMENTAR QUANTIDADE
   * =========================================================
   */

  function aumentarQuantidade(
    productId: string
  ) {
    setError("");

    setCart((atual) =>
      atual.map((item) => {
        if (
          item.product.id !== productId
        ) {
          return item;
        }

        const estoque =
          Number(
            item.product.stock_quantity
          ) || 0;

        const passo = ehProdutoPorPeso(
          item.product
        )
          ? 0.1
          : 1;

        const nova = Number(
          (
            item.quantity + passo
          ).toFixed(3)
        );

        if (nova > estoque) {
          setError(
            `Estoque insuficiente para "${item.product.name}".`
          );

          return item;
        }

        return {
          ...item,
          quantity: nova,
        };
      })
    );
  }

  /*
   * =========================================================
   * DIMINUIR QUANTIDADE
   * =========================================================
   */

  function diminuirQuantidade(
    productId: string
  ) {
    setError("");

    setCart((atual) =>
      atual
        .map((item) => {
          if (
            item.product.id !== productId
          ) {
            return item;
          }

          const passo = ehProdutoPorPeso(
            item.product
          )
            ? 0.1
            : 1;

          return {
            ...item,
            quantity: Number(
              Math.max(
                0,
                item.quantity - passo
              ).toFixed(3)
            ),
          };
        })
        .filter(
          (item) =>
            item.quantity > 0
        )
    );
  }

  /*
   * =========================================================
   * REMOVER
   * =========================================================
   */

  function removerProduto(
    productId: string
  ) {
    setError("");

    setCart((atual) =>
      atual.filter(
        (item) =>
          item.product.id !== productId
      )
    );
  }

  /*
   * =========================================================
   * FILTRO
   * =========================================================
   */

  const produtosFiltrados = useMemo(() => {
    const texto = search
      .toLowerCase()
      .trim();

    if (!texto) {
      return products;
    }

    return products.filter((product) =>
      product.name
        .toLowerCase()
        .includes(texto)
    );
  }, [products, search]);

  /*
   * =========================================================
   * SUBTOTAL
   * =========================================================
   */

  const subtotal = useMemo(() => {
    return cart.reduce(
      (total, item) => {
        const preco =
          Number(
            item.product.sale_price
          ) || 0;

        return (
          total +
          preco * item.quantity
        );
      },
      0
    );
  }, [cart]);

  const total = Number(
    subtotal.toFixed(2)
  );

  /*
   * =========================================================
   * LOCALIZAR CAIXA ABERTO
   * =========================================================
   *
   * IMPORTANTE:
   * A venda precisa estar vinculada ao caixa.
   */

  async function buscarCaixaAberto(): Promise<string> {
    /*
     * Primeiro tenta status = open
     */

    const {
      data: caixaOpen,
      error: erroOpen,
    } = await supabase
      .from("cash_registers")
      .select(
        "id, company_id, status"
      )
      .eq("company_id", companyId)
      .eq("status", "open")
      .order("opened_at", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

    if (!erroOpen && caixaOpen) {
      return caixaOpen.id;
    }

    /*
     * Caso o sistema utilize "aberto"
     * como valor do status.
     */

    const {
      data: caixaAberto,
      error: erroAberto,
    } = await supabase
      .from("cash_registers")
      .select(
        "id, company_id, status"
      )
      .eq("company_id", companyId)
      .eq("status", "aberto")
      .order("opened_at", {
        ascending: false,
      })
      .limit(1)
      .maybeSingle();

    if (!erroAberto && caixaAberto) {
      return caixaAberto.id;
    }

    /*
     * Se não encontrou, mostra um erro
     * claro para o usuário.
     */

    if (erroOpen) {
      console.error(
        "ERRO AO PROCURAR CAIXA:",
        erroOpen
      );
    }

    if (erroAberto) {
      console.error(
        "ERRO AO PROCURAR CAIXA ABERTO:",
        erroAberto
      );
    }

    throw new Error(
      "Não existe um caixa aberto para esta empresa. Abra o caixa antes de realizar a venda."
    );
  }

  /*
   * =========================================================
   * FINALIZAR VENDA
   * =========================================================
   */

  async function finalizarVenda() {
    if (!cart.length) {
      setError(
        "Adicione pelo menos um produto à venda."
      );
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      /*
       * USUÁRIO
       */

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error(
          "Usuário não autenticado. Faça login novamente."
        );
      }

      if (
        !companyId ||
        companyId === "undefined"
      ) {
        throw new Error(
          "Empresa não identificada."
        );
      }

      /*
       * =====================================================
       * 1. LOCALIZAR CAIXA ABERTO
       * =====================================================
       */

      const cashRegisterId =
        await buscarCaixaAberto();

      /*
       * =====================================================
       * 2. CONFERIR ESTOQUE ATUAL
       * =====================================================
       */

      const produtosAtuais: Record<
        string,
        Product
      > = {};

      for (const item of cart) {
        const {
          data,
          error,
        } = await supabase
          .from("products")
          .select(
            "id, company_id, name, sale_price, stock_quantity, unit"
          )
          .eq(
            "id",
            item.product.id
          )
          .eq(
            "company_id",
            companyId
          )
          .single();

        if (error) {
          throw error;
        }

        if (!data) {
          throw new Error(
            `Produto "${item.product.name}" não encontrado.`
          );
        }

        produtosAtuais[
          item.product.id
        ] = data as Product;

        const estoqueAtual =
          Number(
            data.stock_quantity
          ) || 0;

        if (
          estoqueAtual <
          item.quantity
        ) {
          throw new Error(
            `Estoque insuficiente para "${data.name}". Disponível: ${formatarQuantidade(
              estoqueAtual,
              data as Product
            )}.`
          );
        }
      }

      /*
       * =====================================================
       * 3. CRIAR VENDA
       * =====================================================
       */

      const {
        data: venda,
        error: vendaError,
      } = await supabase
        .from("sales")
        .insert({
          company_id: companyId,
          customer_id: null,
          seller_id: user.id,
          user_id: user.id,
          status: "completed",
          subtotal: total,
          discount: 0,
          addition: 0,
          total: total,
          payment_method:
            paymentMethod,
          sale_type: saleType,
        })
        .select()
        .single();

      if (vendaError) {
        throw vendaError;
      }

      if (!venda) {
        throw new Error(
          "A venda não foi criada."
        );
      }

      /*
       * =====================================================
       * 4. ITENS DA VENDA
       * =====================================================
       */

      const itens = cart.map(
        (item) => {
          const preco =
            Number(
              item.product.sale_price
            ) || 0;

          return {
            company_id:
              companyId,

            sale_id:
              venda.id,

            product_id:
              item.product.id,

            quantity: Number(
              item.quantity.toFixed(3)
            ),

            unit_price:
              preco,

            total: Number(
              (
                preco *
                item.quantity
              ).toFixed(2)
            ),
          };
        }
      );

      const {
        error: itensError,
      } = await supabase
        .from("sale_items")
        .insert(itens);

      if (itensError) {
        await supabase
          .from("sales")
          .delete()
          .eq(
            "id",
            venda.id
          );

        throw itensError;
      }

      /*
       * =====================================================
       * 5. BAIXAR ESTOQUE
       * =====================================================
       */

      for (const item of cart) {
        const estoque =
          Number(
            produtosAtuais[
              item.product.id
            ].stock_quantity
          ) || 0;

        const novoEstoque =
          Number(
            (
              estoque -
              item.quantity
            ).toFixed(3)
          );

        const {
          error,
        } = await supabase
          .from("products")
          .update({
            stock_quantity:
              novoEstoque,
          })
          .eq(
            "id",
            item.product.id
          )
          .eq(
            "company_id",
            companyId
          );

        if (error) {
          /*
           * Restaurar itens
           */

          await supabase
            .from("sale_items")
            .delete()
            .eq(
              "sale_id",
              venda.id
            );

          /*
           * Restaurar venda
           */

          await supabase
            .from("sales")
            .delete()
            .eq(
              "id",
              venda.id
            );

          throw error;
        }
      }

      /*
       * =====================================================
       * 6. REGISTRAR PAGAMENTO
       * =====================================================
       */

      const {
        error: pagamentoError,
      } = await supabase
        .from("payments")
        .insert({
          company_id:
            companyId,

          sale_id:
            venda.id,

          method:
            paymentMethod,

          amount:
            total,
        });

      if (pagamentoError) {
        /*
         * Restaurar estoque
         */

        for (const item of cart) {
          const estoqueAnterior =
            Number(
              produtosAtuais[
                item.product.id
              ].stock_quantity
            ) || 0;

          await supabase
            .from("products")
            .update({
              stock_quantity:
                estoqueAnterior,
            })
            .eq(
              "id",
              item.product.id
            )
            .eq(
              "company_id",
              companyId
            );
        }

        await supabase
          .from("sale_items")
          .delete()
          .eq(
            "sale_id",
            venda.id
          );

        await supabase
          .from("sales")
          .delete()
          .eq(
            "id",
            venda.id
          );

        throw new Error(
          `Venda criada, mas não foi possível registrar o pagamento: ${pagamentoError.message}`
        );
      }

      /*
       * =====================================================
       * 7. REGISTRAR VENDA NO CAIXA
       * =====================================================
       *
       * ESTA É A CORREÇÃO PRINCIPAL.
       *
       * Antes estava:
       *
       * cash_register_id: null
       *
       * Agora usamos:
       *
       * cash_register_id: cashRegisterId
       */

      const {
        error: movimentoError,
      } = await supabase
        .from("cash_movements")
        .insert({
          company_id:
            companyId,

          cash_register_id:
            cashRegisterId,

          type: "sale",

          amount:
            total,

          description:
            `Venda #${venda.id} - ${nomePagamento()} - ${nomeTipoVenda()}`,

          created_by:
            user.id,
        });

      if (movimentoError) {
        /*
         * Apagar pagamento
         */

        await supabase
          .from("payments")
          .delete()
          .eq(
            "sale_id",
            venda.id
          );

        /*
         * Restaurar estoque
         */

        for (const item of cart) {
          const estoqueAnterior =
            Number(
              produtosAtuais[
                item.product.id
              ].stock_quantity
            ) || 0;

          await supabase
            .from("products")
            .update({
              stock_quantity:
                estoqueAnterior,
            })
            .eq(
              "id",
              item.product.id
            )
            .eq(
              "company_id",
              companyId
            );
        }

        /*
         * Apagar itens
         */

        await supabase
          .from("sale_items")
          .delete()
          .eq(
            "sale_id",
            venda.id
          );

        /*
         * Apagar venda
         */

        await supabase
          .from("sales")
          .delete()
          .eq(
            "id",
            venda.id
          );

        throw new Error(
          `Não foi possível registrar a venda no caixa: ${movimentoError.message}`
        );
      }

      /*
       * =====================================================
       * 8. VENDA CONCLUÍDA
       * =====================================================
       */

      setCart([]);

      setSuccess(
        `Venda registrada com sucesso! ${formatarMoeda(
          total
        )} - ${nomePagamento()} - ${nomeTipoVenda()}`
      );

      /*
       * Atualizar produtos imediatamente
       */

      await carregarProdutos();
    } catch (err: any) {
      console.error(
        "ERRO AO FINALIZAR VENDA:",
        err
      );

      setError(
        err?.message ||
          err?.details ||
          "Não foi possível finalizar a venda."
      );
    } finally {
      setSaving(false);
    }
  }

  /*
   * =========================================================
   * TELA
   * =========================================================
   */

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-7xl">

        {/* CABEÇALHO */}

        <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">

          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Venda de Balcão
            </h1>

            <p className="text-slate-600">
              Venda rápida por unidade ou por peso.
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

        {/* MENSAGEM DE ERRO */}

        {error && (
          <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
            <strong>Erro:</strong>{" "}
            {error}
          </div>
        )}

        {/* MENSAGEM DE SUCESSO */}

        {success && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
            <strong>Sucesso:</strong>{" "}
            {success}
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-3">

          {/* =================================================
              PRODUTOS
          ================================================= */}

          <section className="rounded-xl bg-white p-5 shadow lg:col-span-2">

            <input
              type="text"
              value={search}
              onChange={(e) =>
                setSearch(
                  e.target.value
                )
              }
              placeholder="Buscar produto..."
              className="mb-5 w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500"
            />

            {loading ? (
              <div className="py-10 text-center text-slate-500">
                Carregando produtos...
              </div>
            ) : produtosFiltrados.length ===
              0 ? (
              <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                Nenhum produto encontrado.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                {produtosFiltrados.map(
                  (product) => (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() =>
                        adicionarProduto(
                          product
                        )
                      }
                      disabled={
                        Number(
                          product.stock_quantity
                        ) <= 0
                      }
                      className="rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-blue-500 hover:shadow disabled:cursor-not-allowed disabled:opacity-50"
                    >

                      <div className="mb-2 font-semibold text-slate-900">
                        {product.name}
                      </div>

                      <div className="mb-3 text-xl font-bold text-blue-600">
                        {formatarMoeda(
                          Number(
                            product.sale_price
                          ) || 0
                        )}

                        {ehProdutoPorPeso(
                          product
                        ) && (
                          <span className="ml-1 text-sm font-medium text-slate-500">
                            /kg
                          </span>
                        )}
                      </div>

                      <div className="text-sm text-slate-500">
                        Unidade:{" "}
                        {product.unit ||
                          "un"}
                      </div>

                      <div className="mt-2 text-sm text-slate-500">
                        Estoque:{" "}
                        {ehProdutoPorPeso(
                          product
                        )
                          ? `${Number(
                              product.stock_quantity
                            ).toFixed(
                              3
                            )} kg`
                          : product.stock_quantity}
                      </div>

                      <div className="mt-4 rounded-lg bg-blue-600 px-3 py-2 text-center font-semibold text-white">
                        {ehProdutoPorPeso(
                          product
                        )
                          ? "⚖️ Informar peso"
                          : "+ Adicionar"}
                      </div>

                    </button>
                  )
                )}

              </div>
            )}

          </section>

          {/* =================================================
              CARRINHO
          ================================================= */}

          <section className="rounded-xl bg-white p-5 shadow">

            <h2 className="mb-4 text-xl font-bold text-slate-900">
              Carrinho
            </h2>

            {!cart.length ? (
              <div className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
                Nenhum produto adicionado.
              </div>
            ) : (
              <div className="space-y-4">

                {cart.map((item) => {
                  const preco =
                    Number(
                      item.product.sale_price
                    ) || 0;

                  const porPeso =
                    ehProdutoPorPeso(
                      item.product
                    );

                  return (
                    <div
                      key={
                        item.product.id
                      }
                      className="border-b border-slate-200 pb-4"
                    >

                      <div className="font-semibold text-slate-900">
                        {item.product.name}
                      </div>

                      <div className="mt-1 text-sm text-slate-500">
                        {formatarMoeda(
                          preco
                        )}

                        {porPeso
                          ? " / kg"
                          : " cada"}
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2">

                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            onClick={() =>
                              diminuirQuantidade(
                                item.product.id
                              )
                            }
                            className="h-8 w-8 rounded bg-slate-200 font-bold"
                          >
                            -
                          </button>

                          <span className="min-w-24 text-center font-semibold">
                            {formatarQuantidade(
                              item.quantity,
                              item.product
                            )}
                          </span>

                          <button
                            type="button"
                            onClick={() =>
                              aumentarQuantidade(
                                item.product.id
                              )
                            }
                            className="h-8 w-8 rounded bg-blue-600 font-bold text-white"
                          >
                            +
                          </button>

                        </div>

                        <div className="font-bold">
                          {formatarMoeda(
                            preco *
                              item.quantity
                          )}
                        </div>

                      </div>

                      {porPeso && (
                        <button
                          type="button"
                          onClick={() =>
                            adicionarProduto(
                              item.product
                            )
                          }
                          className="mt-2 text-sm font-medium text-blue-600 hover:underline"
                        >
                          ⚖️ Adicionar mais peso
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          removerProduto(
                            item.product.id
                          )
                        }
                        className="mt-2 block text-sm text-red-600 hover:underline"
                      >
                        Remover
                      </button>

                    </div>
                  );
                })}

                {/* TOTAL */}

                <div className="border-t border-slate-200 pt-4">

                  <div className="flex justify-between text-slate-600">
                    <span>
                      Subtotal
                    </span>

                    <span>
                      {formatarMoeda(
                        subtotal
                      )}
                    </span>
                  </div>

                  <div className="mt-2 flex justify-between text-2xl font-bold text-slate-900">
                    <span>
                      Total
                    </span>

                    <span>
                      {formatarMoeda(
                        total
                      )}
                    </span>
                  </div>

                </div>

                {/* TIPO DA VENDA */}

                <div>

                  <label className="mb-2 block font-semibold text-slate-700">
                    Tipo da venda
                  </label>

                  <div className="grid grid-cols-2 gap-2">

                    <button
                      type="button"
                      onClick={() =>
                        setSaleType(
                          "balcao"
                        )
                      }
                      className={`rounded-lg border px-3 py-4 font-semibold transition ${
                        saleType ===
                        "balcao"
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      🛒

                      <div>
                        Balcão
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSaleType(
                          "delivery"
                        )
                      }
                      className={`rounded-lg border px-3 py-4 font-semibold transition ${
                        saleType ===
                        "delivery"
                          ? "border-orange-600 bg-orange-600 text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      🛵

                      <div>
                        Delivery
                      </div>
                    </button>

                  </div>

                </div>

                {/* PAGAMENTO */}

                <div>

                  <label className="mb-2 block font-semibold text-slate-700">
                    Forma de pagamento
                  </label>

                  <div className="grid grid-cols-2 gap-2">

                    {(
                      [
                        "pix",
                        "cash",
                        "debit_card",
                        "credit_card",
                      ] as PaymentMethod[]
                    ).map(
                      (method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() =>
                            setPaymentMethod(
                              method
                            )
                          }
                          className={`rounded-lg border px-3 py-3 font-semibold ${
                            paymentMethod ===
                            method
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-300 bg-white text-slate-700"
                          }`}
                        >
                          {method ===
                          "pix"
                            ? "PIX"
                            : method ===
                              "cash"
                            ? "Dinheiro"
                            : method ===
                              "debit_card"
                            ? "Débito"
                            : "Crédito"}
                        </button>
                      )
                    )}

                  </div>

                </div>

                {/* RESUMO */}

                <div className="rounded-lg bg-slate-50 p-4">

                  <div className="flex justify-between text-sm text-slate-600">
                    <span>
                      Tipo
                    </span>

                    <strong className="text-slate-900">
                      {saleType ===
                      "delivery"
                        ? "🛵 Delivery"
                        : "🛒 Balcão"}
                    </strong>
                  </div>

                  <div className="mt-2 flex justify-between text-sm text-slate-600">
                    <span>
                      Pagamento
                    </span>

                    <strong className="text-slate-900">
                      {nomePagamento()}
                    </strong>
                  </div>

                  <div className="mt-2 flex justify-between text-lg font-bold text-slate-900">
                    <span>
                      Total
                    </span>

                    <span>
                      {formatarMoeda(
                        total
                      )}
                    </span>
                  </div>

                </div>

                {/* FINALIZAR */}

                <button
                  type="button"
                  disabled={
                    saving ||
                    !cart.length
                  }
                  onClick={
                    finalizarVenda
                  }
                  className="w-full rounded-lg bg-green-600 px-4 py-4 text-lg font-bold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                >
                  {saving
                    ? "Registrando venda..."
                    : `FINALIZAR VENDA • ${formatarMoeda(
                        total
                      )}`}
                </button>

              </div>
            )}

          </section>

        </div>
      </div>
    </main>
  );
}