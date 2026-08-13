"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

const tiposComercio = [
  "Açaíteria",
  "Pizzaria",
  "Mercantil",
  "Barbearia",
  "Lanchonete",
  "Restaurante",
  "Padaria",
  "Loja de roupas",
  "Loja de variedades",
  "Salão de beleza",
  "Pet Shop",
  "Oficina",
  "Outro",
];

export default function CriarEmpresaPage() {
  const router = useRouter();

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState("");
  const [documento, setDocumento] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function criarEmpresa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");

    if (!nome.trim()) {
      setError("Digite o nome da empresa.");
      return;
    }

    if (!tipo) {
      setError("Selecione o tipo de comércio.");
      return;
    }

    setLoading(true);

    try {
      /*
       * Primeiro tentamos descobrir o usuário atualmente
       * conectado.
       */
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw userError;
      }

      if (!user) {
        setError(
          "Você precisa estar conectado para criar uma empresa."
        );

        router.push("/login");
        return;
      }

      /*
       * Cria a empresa.
       */
      const { data: empresa, error: empresaError } =
        await supabase
          .from("companies")
          .insert({
            name: nome.trim(),
            trade_name: nome.trim(),
            business_type: tipo,
            document: documento.trim() || null,
            phone: telefone.trim() || null,
            email: email.trim() || null,
            owner_id: user.id,
          })
          .select()
          .single();

      if (empresaError) {
        throw empresaError;
      }

      if (!empresa) {
        throw new Error(
          "A empresa não foi criada corretamente."
        );
      }

      /*
       * Vai para a página da empresa recém-criada.
       */
      router.push(`/empresa/${empresa.id}`);
    } catch (err: any) {
      console.error("Erro ao criar empresa:", err);

      setError(
        err?.message ||
          "Não foi possível criar a empresa."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto flex min-h-screen max-w-3xl items-center px-4 py-10">
        <div className="w-full rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200 sm:p-8">
          <button
            type="button"
            onClick={() => router.back()}
            className="mb-6 text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            ← Voltar
          </button>

          <div className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900">
              Criar minha empresa
            </h1>

            <p className="mt-2 text-slate-500">
              Cadastre seu comércio para começar a utilizar
              o GestorPro.
            </p>
          </div>

          {error && (
            <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form
            onSubmit={criarEmpresa}
            className="space-y-6"
          >
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Nome da empresa *
              </label>

              <input
                type="text"
                value={nome}
                onChange={(event) =>
                  setNome(event.target.value)
                }
                placeholder="Ex.: Açaí do João"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Tipo de comércio *
              </label>

              <select
                value={tipo}
                onChange={(event) =>
                  setTipo(event.target.value)
                }
                className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Selecione o tipo de comércio
                </option>

                {tiposComercio.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  CNPJ/CPF
                </label>

                <input
                  type="text"
                  value={documento}
                  onChange={(event) =>
                    setDocumento(event.target.value)
                  }
                  placeholder="Digite o documento"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Telefone
                </label>

                <input
                  type="tel"
                  value={telefone}
                  onChange={(event) =>
                    setTelefone(event.target.value)
                  }
                  placeholder="(00) 00000-0000"
                  className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                E-mail da empresa
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="empresa@email.com"
                className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
              <strong>Importante:</strong> o tipo de comércio
              escolhido será utilizado pelo GestorPro para
              preparar os recursos específicos da sua empresa.
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-5 py-4 font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Criando empresa..."
                : "Criar minha empresa"}
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}