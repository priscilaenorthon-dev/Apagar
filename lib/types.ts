export type ExamType = "ASO" | "NR10" | "NR35";

export type Clinic = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  created_at: string;
};

export type Employee = {
  id: string;
  name: string;
  document: string | null;
  role: string | null;
  sector: string | null;
  clinic_id: string | null;
  active: boolean;
  created_at: string;
};

export type Supplier = {
  id: string;
  name: string;
  type: "curso" | "aso";
  email: string | null;
  phone: string | null;
  created_at: string;
};

export type DueDate = {
  id: string;
  employee_id: string;
  exam_type: ExamType;
  due_date: string;
  status: "pendente" | "enviado" | "concluido";
  notes: string | null;
  created_at: string;
  employees?: Pick<Employee, "name" | "role" | "sector" | "clinic_id"> & {
    clinics?: Pick<Clinic, "name" | "email"> | null;
  };
};

export type DueWithEmployee = DueDate & {
  employees: Pick<Employee, "name" | "role" | "sector" | "clinic_id"> & {
    clinics: Pick<Clinic, "name" | "email"> | null;
  };
};
