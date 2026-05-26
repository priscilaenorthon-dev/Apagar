"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Building2,
  Check,
  GraduationCap,
  Mail,
  Plus,
  RefreshCw,
  Search,
  Stethoscope,
  Users
} from "lucide-react";
import { createBrowserSupabase } from "@/lib/supabase-browser";
import { dueBadge, formatDate } from "@/lib/date";
import type { Clinic, DueWithEmployee, Employee, ExamType, Supplier } from "@/lib/types";

type FormStatus = { type: "success" | "error"; message: string } | null;

const examTypes: ExamType[] = ["ASO", "NR10", "NR35"];

export default function Home() {
  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [dues, setDues] = useState<DueWithEmployee[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [status, setStatus] = useState<FormStatus>(null);

  const getSupabase = useCallback(() => {
    try {
      return createBrowserSupabase();
    } catch (error) {
      setStatus({
        type: "error",
        message: error instanceof Error ? error.message : "Configure as variaveis do Supabase."
      });
      return null;
    }
  }, []);

  const loadData = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }

    setLoading(true);
    const [clinicsResult, employeesResult, suppliersResult, duesResult] = await Promise.all([
      supabase.from("clinics").select("*").order("name"),
      supabase.from("employees").select("*").order("name"),
      supabase.from("suppliers").select("*").order("created_at", { ascending: false }),
      supabase
        .from("due_dates")
        .select("*, employees(name, role, sector, clinic_id, clinics(name, email))")
        .order("due_date", { ascending: true })
    ]);

    if (clinicsResult.error || employeesResult.error || suppliersResult.error || duesResult.error) {
      setStatus({ type: "error", message: "Nao foi possivel carregar os dados. Confira as variaveis do Supabase." });
    } else {
      setClinics((clinicsResult.data ?? []) as Clinic[]);
      setEmployees((employeesResult.data ?? []) as Employee[]);
      setSuppliers((suppliersResult.data ?? []) as Supplier[]);
      setDues((duesResult.data ?? []) as DueWithEmployee[]);
    }
    setLoading(false);
  }, [getSupabase]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredDues = dues.filter((due) => {
    const text = `${due.exam_type} ${due.employees?.name ?? ""} ${due.employees?.role ?? ""} ${
      due.employees?.sector ?? ""
    } ${due.employees?.clinics?.name ?? ""}`.toLowerCase();
    return text.includes(query.toLowerCase());
  });

  const urgentCount = dues.filter((due) => ["danger", "warning"].includes(dueBadge(due).tone)).length;
  const asoCount = dues.filter((due) => due.exam_type === "ASO").length;
  const nrCount = dues.filter((due) => due.exam_type === "NR10" || due.exam_type === "NR35").length;

  async function handleSubmit(formData: FormData, table: string, successMessage: string) {
    const supabase = getSupabase();
    if (!supabase) return;

    setStatus(null);
    const payload = Object.fromEntries(formData.entries());
    const { error } = await supabase.from(table).insert(payload);

    if (error) {
      setStatus({ type: "error", message: error.message });
      return;
    }

    setStatus({ type: "success", message: successMessage });
    await loadData();
  }

  async function completeDue(id: string) {
    const supabase = getSupabase();
    if (!supabase) return;

    const { error } = await supabase.from("due_dates").update({ status: "concluido" }).eq("id", id);
    if (error) setStatus({ type: "error", message: error.message });
    await loadData();
  }

  async function sendEmail(dueId: string) {
    setSendingId(dueId);
    setStatus(null);
    const response = await fetch("/api/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dueId })
    });
    const result = await response.json();
    setSendingId(null);

    if (!response.ok) {
      setStatus({ type: "error", message: result.error ?? "Erro ao enviar e-mail." });
      return;
    }

    setStatus({ type: "success", message: "E-mail enviado para a clinica." });
    await loadData();
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">SaaS financeiro operacional</p>
          <h1>Controle de vencimentos</h1>
        </div>
        <button className="iconButton" onClick={loadData} title="Atualizar dados">
          <RefreshCw size={18} />
        </button>
      </header>

      {status ? <div className={`alert ${status.type}`}>{status.message}</div> : null}

      <section className="metrics">
        <Metric icon={<Activity />} label="Alertas ate 10 dias" value={urgentCount} />
        <Metric icon={<Stethoscope />} label="Vencimentos ASO" value={asoCount} />
        <Metric icon={<GraduationCap />} label="NR10 e NR35" value={nrCount} />
        <Metric icon={<Users />} label="Colaboradores" value={employees.length} />
      </section>

      <section className="workspace">
        <div className="panel wide">
          <div className="panelHeader">
            <div>
              <h2>Vencimentos</h2>
              <p>ASO, NR10 e NR35 ordenados por data.</p>
            </div>
            <label className="search">
              <Search size={17} />
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar" />
            </label>
          </div>

          <div className="tableWrap">
            <table>
              <thead>
                <tr>
                  <th>Colaborador</th>
                  <th>Tipo</th>
                  <th>Vencimento</th>
                  <th>Clinica</th>
                  <th>Status</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={6}>Carregando...</td>
                  </tr>
                ) : filteredDues.length === 0 ? (
                  <tr>
                    <td colSpan={6}>Nenhum vencimento cadastrado.</td>
                  </tr>
                ) : (
                  filteredDues.map((due) => {
                    const badge = dueBadge(due);
                    return (
                      <tr key={due.id}>
                        <td>
                          <strong>{due.employees?.name}</strong>
                          <span>{[due.employees?.role, due.employees?.sector].filter(Boolean).join(" / ")}</span>
                        </td>
                        <td>{due.exam_type}</td>
                        <td>{formatDate(due.due_date)}</td>
                        <td>{due.employees?.clinics?.name ?? "-"}</td>
                        <td>
                          <span className={`badge ${badge.tone}`}>{badge.label}</span>
                        </td>
                        <td className="actions">
                          <button onClick={() => sendEmail(due.id)} title="Enviar e-mail para clinica">
                            <Mail size={16} />
                            {sendingId === due.id ? "Enviando" : "E-mail"}
                          </button>
                          <button onClick={() => completeDue(due.id)} title="Marcar como concluido">
                            <Check size={16} />
                            OK
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="formGrid">
          <FormCard icon={<Building2 />} title="Clinica">
            <form action={(data) => handleSubmit(data, "clinics", "Clinica cadastrada.")}>
              <input name="name" placeholder="Nome da clinica" required />
              <input name="email" type="email" placeholder="E-mail da clinica" required />
              <input name="phone" placeholder="Telefone" />
              <SubmitButton />
            </form>
          </FormCard>

          <FormCard icon={<Users />} title="Colaborador">
            <form action={(data) => handleSubmit(data, "employees", "Colaborador cadastrado.")}>
              <input name="name" placeholder="Nome" required />
              <input name="document" placeholder="CPF ou documento" />
              <input name="role" placeholder="Cargo" />
              <input name="sector" placeholder="Setor" />
              <select name="clinic_id" defaultValue="">
                <option value="">Clinica responsavel</option>
                {clinics.map((clinic) => (
                  <option key={clinic.id} value={clinic.id}>
                    {clinic.name}
                  </option>
                ))}
              </select>
              <SubmitButton />
            </form>
          </FormCard>

          <FormCard icon={<GraduationCap />} title="Fornecedor">
            <form action={(data) => handleSubmit(data, "suppliers", "Fornecedor cadastrado.")}>
              <input name="name" placeholder="Nome do fornecedor" required />
              <select name="type" defaultValue="curso">
                <option value="curso">Fornecedor de curso</option>
                <option value="aso">Fornecedor de ASO</option>
              </select>
              <input name="email" type="email" placeholder="E-mail" />
              <input name="phone" placeholder="Telefone" />
              <SubmitButton />
            </form>
          </FormCard>

          <FormCard icon={<Stethoscope />} title="Novo vencimento">
            <form action={(data) => handleSubmit(data, "due_dates", "Vencimento cadastrado.")}>
              <select name="employee_id" defaultValue="" required>
                <option value="">Colaborador</option>
                {employees.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.name}
                  </option>
                ))}
              </select>
              <select name="exam_type" defaultValue="ASO">
                {examTypes.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
              <input name="due_date" type="date" required />
              <textarea name="notes" placeholder="Observacoes" />
              <SubmitButton />
            </form>
          </FormCard>
        </div>
      </section>

      <section className="panel listPanel">
        <h2>Fornecedores cadastrados</h2>
        <div className="supplierList">
          {suppliers.length === 0 ? (
            <p>Nenhum fornecedor cadastrado.</p>
          ) : (
            suppliers.map((supplier) => (
              <div key={supplier.id} className="supplierItem">
                <strong>{supplier.name}</strong>
                <span>{supplier.type === "curso" ? "Curso" : "ASO"}</span>
                <small>{supplier.email ?? supplier.phone ?? "Sem contato"}</small>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: number }) {
  return (
    <div className="metric">
      <div className="metricIcon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function FormCard({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <div className="panel formCard">
      <h2>
        <span>{icon}</span>
        {title}
      </h2>
      {children}
    </div>
  );
}

function SubmitButton() {
  return (
    <button className="primary" type="submit">
      <Plus size={16} />
      Cadastrar
    </button>
  );
}
