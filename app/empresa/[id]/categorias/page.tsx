"use client";

import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Category = {
  id: string;
  company_id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
};

export default function CategoriasPage() {
  const params = useParams();
  const router = useRouter();

  const companyId = String(params.id);

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);

  const [search, setSearch] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function loadCategories() {
    try {
      setLoading(true);
      setError("");

      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .eq("company_id", companyId)
        .order("name", { ascending: true });

      if (error) {
        throw error;
      }

      setCategories(data || []);
    } catch (err) {
      console.error(err);

      setError(
        "Não foi possível carregar as categorias. Verifique se a tabela categories está configurada no Supabase."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (companyId) {
      loadCategories();
    }
  }, [companyId]);

  function clearMessages() {
    setError("");
    setSuccess("");
  }

  function startEdit(category: Category) {
    clearMessages();

    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description || "");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setName("");
    setDescription("");
    clearMessages();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    clearMessages();

    const categoryName = name.trim();
    const categoryDescription = description.trim();

    if (!categoryName) {
      setError("Digite o nome da categoria.");
      return;
    }

    if (categoryName.length < 2) {
      setError("O nome da categoria precisa ter pelo menos 2 caracteres.");
      return;
    }

    try {
      setSaving(true);

      if (editingId) {
        const { error } = await supabase
          .from("categories")
          .update({
            name: categoryName,
            description: categoryDescription || null,
          })
          .eq("id", editingId)
          .eq("company_id", companyId);

        if (error) {
          throw error;
        }

        setSuccess("Categoria atualizada com sucesso.");
      } else {
        const { error } = await supabase.from("categories").insert({
          company_id: companyId,
          name: categoryName,
          description: categoryDescription || null,
          is_active: true,
        });

        if (error) {
          throw error;
        }

        setSuccess("Categoria criada com sucesso.");
      }

      setEditingId(null);
      setName("");
      setDescription("");

      await loadCategories();
    } catch (err: any) {
      console.error(err);

      if (err?.code === "23505") {
        setError("Já existe uma categoria com esse nome nesta empresa.");
      } else {
        setError(
          err?.message ||
            "Não foi possível salvar a categoria."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  async function toggleCategory(category: Category) {
    clearMessages();

    try {
      const { error } = await supabase
        .from("categories")
        .update({
          is_active: !category.is_active,
        })
        .eq("id", category.id)
        .eq("company_id", companyId);

      if (error) {
        throw error;
      }

      setSuccess(
        category.is_active
          ? "Categoria desativada."
          : "Categoria ativada."
      );

      await loadCategories();
    } catch (err: any) {
      console.error(err);

      setError(
        err?.message ||
          "Não foi possível alterar o status da categoria."
      );
    }
  }

  async function deleteCategory(category: Category) {
    clearMessages();

    const confirmed = window.confirm(
      `Tem certeza que deseja excluir a categoria "${category.name}"?`
    );

    if (!confirmed) {
      return;
    }

    try {
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", category.id)
        .eq("company_id", companyId);

      if (error) {
        throw error;
      }

      setSuccess("Categoria excluída com sucesso.");

      if (editingId === category.id) {
        cancelEdit();
      }

      await loadCategories();
    } catch (err: any) {
      console.error(err);

      setError(
        "Não foi possível excluir esta categoria. Ela pode estar sendo utilizada por algum produto."
      );
    }
  }

  const filteredCategories = categories.filter((category) => {
    const text =
      `${category.name} ${category.description || ""}`.toLowerCase();

    return text.includes(search.toLowerCase());
  });

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Categorias
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Organize os produtos da sua empresa por categorias.
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.back()}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            ← Voltar
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">
        {error && (
          <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {success}
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId
                ? "Editar categoria"
                : "Nova categoria"}
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              {editingId
                ? "Altere as informações da categoria."
                : "Cadastre uma nova categoria para sua empresa."}
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="grid gap-5 md:grid-cols-2"
          >
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Nome da categoria *
              </label>

              <input
                type="text"
                value={name}
                onChange={(event) =>
                  setName(event.target.value)
                }
                placeholder="Ex.: Açaís"
                maxLength={100}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Descrição
              </label>

              <input
                type="text"
                value={description}
                onChange={(event) =>
                  setDescription(event.target.value)
                }
                placeholder="Ex.: Produtos de açaí"
                maxLength={255}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="flex gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Salvando..."
                  : editingId
                  ? "Salvar alterações"
                  : "Cadastrar categoria"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-6">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Categorias cadastradas
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  {categories.length}{" "}
                  {categories.length === 1
                    ? "categoria cadastrada"
                    : "categorias cadastradas"}
                </p>
              </div>

              <input
                type="text"
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
                placeholder="Pesquisar categoria..."
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 md:w-72"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-10 text-center text-slate-500">
              Carregando categorias...
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="p-10 text-center">
              <div className="mb-3 text-4xl">📂</div>

              <h3 className="font-semibold text-slate-900">
                Nenhuma categoria encontrada
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Cadastre sua primeira categoria acima.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Categoria
                    </th>

                    <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Descrição
                    </th>

                    <th className="px-6 py-4 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Status
                    </th>

                    <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {filteredCategories.map((category) => (
                    <tr
                      key={category.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900">
                          {category.name}
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm text-slate-500">
                        {category.description || "—"}
                      </td>

                      <td className="px-6 py-4 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            toggleCategory(category)
                          }
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            category.is_active
                              ? "bg-green-100 text-green-700"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {category.is_active
                            ? "Ativa"
                            : "Inativa"}
                        </button>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              startEdit(category)
                            }
                            className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-100"
                          >
                            Editar
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              deleteCategory(category)
                            }
                            className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-100"
                          >
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}