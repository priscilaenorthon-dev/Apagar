create extension if not exists "pgcrypto";

create table if not exists public.clinics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  document text,
  role text,
  sector text,
  clinic_id uuid references public.clinics(id) on delete set null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('curso', 'aso')),
  email text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists public.due_dates (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees(id) on delete cascade,
  exam_type text not null check (exam_type in ('ASO', 'NR10', 'NR35')),
  due_date date not null,
  status text not null default 'pendente' check (status in ('pendente', 'enviado', 'concluido')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists due_dates_due_date_idx on public.due_dates(due_date);
create index if not exists due_dates_employee_idx on public.due_dates(employee_id);

alter table public.clinics enable row level security;
alter table public.employees enable row level security;
alter table public.suppliers enable row level security;
alter table public.due_dates enable row level security;

create policy "public read clinics" on public.clinics for select using (true);
create policy "public insert clinics" on public.clinics for insert with check (true);
create policy "public update clinics" on public.clinics for update using (true);
create policy "public delete clinics" on public.clinics for delete using (true);

create policy "public read employees" on public.employees for select using (true);
create policy "public insert employees" on public.employees for insert with check (true);
create policy "public update employees" on public.employees for update using (true);
create policy "public delete employees" on public.employees for delete using (true);

create policy "public read suppliers" on public.suppliers for select using (true);
create policy "public insert suppliers" on public.suppliers for insert with check (true);
create policy "public update suppliers" on public.suppliers for update using (true);
create policy "public delete suppliers" on public.suppliers for delete using (true);

create policy "public read due dates" on public.due_dates for select using (true);
create policy "public insert due dates" on public.due_dates for insert with check (true);
create policy "public update due dates" on public.due_dates for update using (true);
create policy "public delete due dates" on public.due_dates for delete using (true);
