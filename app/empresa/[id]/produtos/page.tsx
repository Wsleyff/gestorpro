"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "../../../../lib/supabase";

type Category = {
  id: string;
  name: string;
};

type Product = {
  id: string;
  company_id: string;
  category_id: string | null;
  name: string;
  description: string | null;
  sku: string | null;
  barcode: string | null;
  unit: string | null;
  cost_price: number | null;
  sale_price: number | null;
  stock_quantity: number | null;
  minimum_stock: number | null;
  is_active: boolean;
  created_at: string;
};

type ProductForm = {
  name: string;
  description: string;
  category_id: string;
  sku: string;
  barcode: string;
  unit: string;
  cost_price: string;
  sale_price: string;
  stock_quantity: string;
  minimum_stock: string;
  is_active: boolean;
};

const emptyForm: ProductForm = {
  name: "",
  description: "",
  category_id: "",
  sku: "",
  barcode: "",
  unit: "UN",
  cost_price: "",
  sale_price: "",
  stock_quantity: "0",
  minimum_stock: "0",
  is_active: true,
};

export default function ProdutosPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [form, setForm] = useState<ProductForm>(emptyForm);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!companyId || companyId === "undefined") {
      setError("Empresa não encontrada.");
      setLoading(false);
      return;
    }

    carregarDados();
  }, [companyId]);

  async function carregarDados() {
    setLoading(true);
    setError("");

    try {
      const [productsResult, categoriesResult] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("company_id", companyId)
          .order("name", { ascending: true }),

        supabase
          .from("categories")
          .select("id, name")
          .eq("company_id", companyId)
          .order("name", { ascending: true }),
      ]);

      if (productsResult.error) {
        throw productsResult.error;
      }

      if (categoriesResult.error) {
        throw categoriesResult.error;
      }

      setProducts((productsResult.data || []) as Product[]);
      setCategories((categoriesResult.data || []) as Category[]);
    } catch (err) {
      console.error(err);

      setError(
        "Não foi possível carregar os produtos. Verifique se as tabelas do banco foram criadas corretamente."
      );
    } finally {
      setLoading(false);
    }
  }

  function abrirNovoProduto() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
    setShowForm(true);
  }

  function abrirEdicao(product: Product) {
    setEditingId(product.id);

    setForm({
      name: product.name || "",
      description: product.description || "",
      category_id: product.category_id || "",
      sku: product.sku || "",
      barcode: product.barcode || "",
      unit: product.unit || "UN",
      cost_price:
        product.cost_price !== null && product.cost_price !== undefined
          ? String(product.cost_price)
          : "",
      sale_price:
        product.sale_price !== null && product.sale_price !== undefined
          ? String(product.sale_price)
          : "",
      stock_quantity:
        product.stock_quantity !== null &&
        product.stock_quantity !== undefined
          ? String(product.stock_quantity)
          : "0",
      minimum_stock:
        product.minimum_stock !== null &&
        product.minimum_stock !== undefined
          ? String(product.minimum_stock)
          : "0",
      is_active: product.is_active !== false,
    });

    setMessage("");
    setError("");
    setShowForm(true);
  }

  function fecharForm() {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setError("");
  }

  async function salvarProduto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setError("");

    if (!form.name.trim()) {
      setError("Digite o nome do produto.");
      return;
    }

    const salePrice = Number(form.sale_price.replace(",", "."));
    const costPrice = Number(form.cost_price.replace(",", "."));
    const stockQuantity = Number(
      form.stock_quantity.replace(",", ".")
    );
    const minimumStock = Number(
      form.minimum_stock.replace(",", ".")
    );

    if (Number.isNaN(salePrice) || salePrice < 0) {
      setError("Digite um preço de venda válido.");
      return;
    }

    if (Number.isNaN(costPrice) || costPrice < 0) {
      setError("Digite um preço de custo válido.");
      return;
    }

    if (Number.isNaN(stockQuantity) || stockQuantity < 0) {
      setError("Digite um estoque válido.");
      return;
    }

    if (Number.isNaN(minimumStock) || minimumStock < 0) {
      setError("Digite um estoque mínimo válido.");
      return;
    }

    setSaving(true);

    try {
      const productData = {
        company_id: companyId,
        category_id: form.category_id || null,
        name: form.name.trim(),
        description: form.description.trim() || null,
        sku: form.sku.trim() || null,
        barcode: form.barcode.trim() || null,
        unit: form.unit.trim() || "UN",
        cost_price: costPrice,
        sale_price: salePrice,
        stock_quantity: stockQuantity,
        minimum_stock: minimumStock,
        is_active: form.is_active,
      };

      if (editingId) {
        const { error: updateError } = await supabase
          .from("products")
          .update(productData)
          .eq("id", editingId)
          .eq("company_id", companyId);

        if (updateError) {
          throw updateError;
        }

        setMessage("Produto atualizado com sucesso.");
      } else {
        const { error: insertError } = await supabase
          .from("products")
          .insert(productData);

        if (insertError) {
          throw insertError;
        }

        setMessage("Produto cadastrado com sucesso.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await carregarDados();
} catch (err: any) {
  console.log("ERRO COMPLETO AO SALVAR PRODUTO:", err);

  const mensagem =
    [
      err?.message,
      err?.details,
      err?.hint,
      err?.code,
    ]
      .filter(Boolean)
      .join(" | ") ||
    JSON.stringify(err);

  setError(
    `Erro ao salvar produto: ${mensagem}`
  );
} finally {
      setSaving(false);
    }
  }

  async function excluirProduto(product: Product) {
    const confirmar = window.confirm(
      `Deseja realmente excluir o produto "${product.name}"?`
    );

    if (!confirmar) return;

    setDeleting(product.id);
    setError("");
    setMessage("");

    try {
      const { error: deleteError } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id)
        .eq("company_id", companyId);

      if (deleteError) {
        throw deleteError;
      }

      setMessage("Produto excluído com sucesso.");

      await carregarDados();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.message ||
          "Não foi possível excluir o produto."
      );
    } finally {
      setDeleting(null);
    }
  }

  async function alternarStatus(product: Product) {
    setError("");
    setMessage("");

    try {
      const { error: updateError } = await supabase
        .from("products")
        .update({
          is_active: !product.is_active,
        })
        .eq("id", product.id)
        .eq("company_id", companyId);

      if (updateError) {
        throw updateError;
      }

      await carregarDados();

      setMessage(
        product.is_active
          ? "Produto desativado."
          : "Produto ativado."
      );
    } catch (err: any) {
      console.error(err);

      setError(
        err?.message ||
          "Não foi possível alterar o status do produto."
      );
    }
  }

  const produtosFiltrados = useMemo(() => {
    const termo = search.trim().toLowerCase();

    if (!termo) return products;

    return products.filter((product) => {
      return (
        product.name?.toLowerCase().includes(termo) ||
        product.sku?.toLowerCase().includes(termo) ||
        product.barcode?.toLowerCase().includes(termo)
      );
    });
  }, [products, search]);

  const totalProdutos = products.length;

  const produtosAtivos = products.filter(
    (product) => product.is_active
  ).length;

  const estoqueBaixo = products.filter((product) => {
    const estoque = Number(product.stock_quantity || 0);
    const minimo = Number(product.minimum_stock || 0);

    return estoque <= minimo;
  }).length;

  const valorEstoque = products.reduce((total, product) => {
    const estoque = Number(product.stock_quantity || 0);
    const custo = Number(product.cost_price || 0);

    return total + estoque * custo;
  }, 0);

  function formatarMoeda(value: number) {
    return value.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  }

  function nomeCategoria(categoryId: string | null) {
    if (!categoryId) return "Sem categoria";

    const category = categories.find(
      (item) => item.id === categoryId
    );

    return category?.name || "Sem categoria";
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* CABEÇALHO */}
        <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <button
              onClick={() => router.push(`/empresa/${companyId}`)}
              className="mb-3 text-sm font-medium text-blue-600 hover:text-blue-800"
            >
              ← Voltar para a empresa
            </button>

            <h1 className="text-3xl font-bold text-slate-900">
              Produtos
            </h1>

            <p className="mt-1 text-slate-500">
              Gerencie produtos, preços e estoque desta empresa.
            </p>
          </div>

          <button
            onClick={abrirNovoProduto}
            className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            + Novo produto
          </button>
        </div>

        {/* MENSAGENS */}
        {message && (
          <div className="mb-6 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-700">
            {message}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {/* RESUMO */}
        <section className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">
              Total de produtos
            </p>

            <p className="mt-2 text-3xl font-bold text-slate-900">
              {totalProdutos}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">
              Produtos ativos
            </p>

            <p className="mt-2 text-3xl font-bold text-green-600">
              {produtosAtivos}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">
              Estoque baixo
            </p>

            <p className="mt-2 text-3xl font-bold text-orange-500">
              {estoqueBaixo}
            </p>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <p className="text-sm text-slate-500">
              Valor em estoque
            </p>

            <p className="mt-2 text-2xl font-bold text-blue-600">
              {formatarMoeda(valorEstoque)}
            </p>
          </div>
        </section>

        {/* PESQUISA */}
        <section className="mb-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <label className="mb-2 block text-sm font-semibold text-slate-700">
            Pesquisar produto
          </label>

          <input
            type="text"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Digite o nome, SKU ou código de barras..."
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </section>

        {/* FORMULÁRIO */}
        {showForm && (
          <section className="mb-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {editingId
                    ? "Editar produto"
                    : "Cadastrar produto"}
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Preencha as informações do produto.
                </p>
              </div>

              <button
                type="button"
                onClick={fecharForm}
                className="rounded-lg px-3 py-2 text-slate-500 hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={salvarProduto}
              className="space-y-6"
            >
              {/* INFORMAÇÕES BÁSICAS */}
              <div>
                <h3 className="mb-4 font-semibold text-slate-800">
                  Informações básicas
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Nome do produto *
                    </label>

                    <input
                      type="text"
                      value={form.name}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          name: event.target.value,
                        })
                      }
                      placeholder="Ex.: Açaí 500ml"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Categoria
                    </label>

                    <select
                      value={form.category_id}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          category_id: event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="">
                        Sem categoria
                      </option>

                      {categories.map((category) => (
                        <option
                          key={category.id}
                          value={category.id}
                        >
                          {category.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Unidade
                    </label>

                    <select
                      value={form.unit}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          unit: event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="UN">
                        Unidade
                      </option>
                      <option value="KG">
                        Quilograma
                      </option>
                      <option value="G">
                        Grama
                      </option>
                      <option value="L">
                        Litro
                      </option>
                      <option value="ML">
                        Mililitro
                      </option>
                      <option value="CX">
                        Caixa
                      </option>
                      <option value="PCT">
                        Pacote
                      </option>
                      <option value="DZ">
                        Dúzia
                      </option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Descrição
                    </label>

                    <textarea
                      value={form.description}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          description: event.target.value,
                        })
                      }
                      placeholder="Descrição do produto..."
                      rows={3}
                      className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              {/* CÓDIGOS */}
              <div>
                <h3 className="mb-4 font-semibold text-slate-800">
                  Identificação
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      SKU
                    </label>

                    <input
                      type="text"
                      value={form.sku}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          sku: event.target.value,
                        })
                      }
                      placeholder="Ex.: ACAI-500"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Código de barras
                    </label>

                    <input
                      type="text"
                      value={form.barcode}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          barcode: event.target.value,
                        })
                      }
                      placeholder="Código de barras"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              {/* PREÇOS */}
              <div>
                <h3 className="mb-4 font-semibold text-slate-800">
                  Valores
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Preço de custo
                    </label>

                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.cost_price}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          cost_price: event.target.value,
                        })
                      }
                      placeholder="0,00"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Preço de venda *
                    </label>

                    <input
                      type="text"
                      inputMode="decimal"
                      value={form.sale_price}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          sale_price: event.target.value,
                        })
                      }
                      placeholder="0,00"
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* ESTOQUE */}
              <div>
                <h3 className="mb-4 font-semibold text-slate-800">
                  Estoque
                </h3>

                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Estoque atual
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.stock_quantity}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          stock_quantity:
                            event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm font-medium text-slate-700">
                      Estoque mínimo
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.minimum_stock}
                      onChange={(event) =>
                        setForm({
                          ...form,
                          minimum_stock:
                            event.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              </div>

              {/* STATUS */}
              <div className="rounded-xl bg-slate-50 p-4">
                <label className="flex cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        is_active:
                          event.target.checked,
                      })
                    }
                    className="h-5 w-5 rounded border-slate-300"
                  />

                  <div>
                    <p className="font-medium text-slate-800">
                      Produto ativo
                    </p>

                    <p className="text-sm text-slate-500">
                      Produtos inativos não deverão aparecer
                      nas vendas.
                    </p>
                  </div>
                </label>
              </div>

              {/* BOTÕES */}
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={fecharForm}
                  disabled={saving}
                  className="rounded-xl border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Salvando..."
                    : editingId
                    ? "Salvar alterações"
                    : "Cadastrar produto"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* LISTA */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="font-bold text-slate-900">
              Lista de produtos
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {produtosFiltrados.length} produto(s) encontrado(s)
            </p>
          </div>

          {loading ? (
            <div className="px-5 py-12 text-center text-slate-500">
              Carregando produtos...
            </div>
          ) : produtosFiltrados.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mb-3 text-4xl">📦</div>

              <h3 className="font-semibold text-slate-800">
                Nenhum produto encontrado
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Cadastre o primeiro produto desta empresa.
              </p>

              <button
                onClick={abrirNovoProduto}
                className="mt-5 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
              >
                + Cadastrar produto
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Produto
                    </th>

                    <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wide text-slate-500">
                      Categoria
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                      Custo
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                      Venda
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                      Estoque
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wide text-slate-500">
                      Status
                    </th>

                    <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wide text-slate-500">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {produtosFiltrados.map((product) => {
                    const estoque = Number(
                      product.stock_quantity || 0
                    );

                    const minimo = Number(
                      product.minimum_stock || 0
                    );

                    const estoqueEstaBaixo =
                      estoque <= minimo;

                    return (
                      <tr
                        key={product.id}
                        className="hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <div>
                            <p className="font-semibold text-slate-900">
                              {product.name}
                            </p>

                            <div className="mt-1 flex gap-3 text-xs text-slate-500">
                              {product.sku && (
                                <span>
                                  SKU: {product.sku}
                                </span>
                              )}

                              {product.barcode && (
                                <span>
                                  Código: {product.barcode}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {nomeCategoria(
                            product.category_id
                          )}
                        </td>

                        <td className="px-5 py-4 text-right text-sm text-slate-600">
                          {formatarMoeda(
                            Number(product.cost_price || 0)
                          )}
                        </td>

                        <td className="px-5 py-4 text-right font-semibold text-slate-900">
                          {formatarMoeda(
                            Number(product.sale_price || 0)
                          )}
                        </td>

                        <td className="px-5 py-4 text-right">
                          <span
                            className={
                              estoqueEstaBaixo
                                ? "font-bold text-orange-600"
                                : "font-semibold text-slate-800"
                            }
                          >
                            {estoque}
                          </span>

                          <span className="ml-1 text-xs text-slate-400">
                            {product.unit || "UN"}
                          </span>

                          {estoqueEstaBaixo && (
                            <div className="mt-1 text-xs font-medium text-orange-600">
                              Estoque baixo
                            </div>
                          )}
                        </td>

                        <td className="px-5 py-4 text-center">
                          {product.is_active ? (
                            <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                              Ativo
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                              Inativo
                            </span>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() =>
                                abrirEdicao(product)
                              }
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                              Editar
                            </button>

                            <button
                              onClick={() =>
                                alternarStatus(product)
                              }
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                              {product.is_active
                                ? "Desativar"
                                : "Ativar"}
                            </button>

                            <button
                              onClick={() =>
                                excluirProduto(product)
                              }
                              disabled={
                                deleting === product.id
                              }
                              className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              {deleting === product.id
                                ? "Excluindo..."
                                : "Excluir"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}