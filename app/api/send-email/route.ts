import { NextResponse } from "next/server";
import { Resend } from "resend";
import { createAdminSupabase } from "@/lib/supabase-admin";
import { formatDate } from "@/lib/date";
import type { DueWithEmployee } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const { dueId } = (await request.json()) as { dueId?: string };

    if (!dueId) {
      return NextResponse.json({ error: "Informe o vencimento." }, { status: 400 });
    }

    const supabase = createAdminSupabase();
    const { data, error } = await supabase
      .from("due_dates")
      .select("*, employees(name, role, sector, clinic_id, clinics(name, email))")
      .eq("id", dueId)
      .single<DueWithEmployee>();

    if (error || !data) {
      return NextResponse.json({ error: "Vencimento nao encontrado." }, { status: 404 });
    }

    const clinic = data.employees?.clinics;
    if (!clinic?.email) {
      return NextResponse.json({ error: "Colaborador sem clinica ou e-mail cadastrado." }, { status: 400 });
    }

    const resendKey = process.env.RESEND_API_KEY;
    const emailFrom = process.env.EMAIL_FROM;

    if (!resendKey || !emailFrom) {
      return NextResponse.json({ error: "Configure RESEND_API_KEY e EMAIL_FROM." }, { status: 500 });
    }

    const resend = new Resend(resendKey);
    const subject = `Agendamento ${data.exam_type} - ${data.employees.name}`;
    const html = `
      <div style="font-family: Arial, sans-serif; color: #1f2933; line-height: 1.5;">
        <h2 style="margin: 0 0 16px;">Solicitacao de agendamento</h2>
        <p>O colaborador abaixo possui vencimento para acompanhamento:</p>
        <table style="border-collapse: collapse; margin-top: 12px;">
          <tr><td style="padding: 6px 12px 6px 0;"><strong>Colaborador</strong></td><td>${data.employees.name}</td></tr>
          <tr><td style="padding: 6px 12px 6px 0;"><strong>Tipo</strong></td><td>${data.exam_type}</td></tr>
          <tr><td style="padding: 6px 12px 6px 0;"><strong>Vencimento</strong></td><td>${formatDate(data.due_date)}</td></tr>
          <tr><td style="padding: 6px 12px 6px 0;"><strong>Cargo</strong></td><td>${data.employees.role ?? "-"}</td></tr>
          <tr><td style="padding: 6px 12px 6px 0;"><strong>Setor</strong></td><td>${data.employees.sector ?? "-"}</td></tr>
        </table>
        <p style="margin-top: 18px;">Por favor, retornar com a melhor data para atendimento.</p>
      </div>
    `;

    await resend.emails.send({
      from: emailFrom,
      to: clinic.email,
      subject,
      html
    });

    await supabase.from("due_dates").update({ status: "enviado" }).eq("id", dueId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado ao enviar e-mail.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
