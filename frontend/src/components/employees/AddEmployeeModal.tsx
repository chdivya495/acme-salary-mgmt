import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";
import { Button, Input, Select } from "../ui";
import type { Department } from "../../types";
import { X, UserPlus, ArrowRight, ArrowLeft, CheckCircle2, DollarSign } from "lucide-react";

interface Props {
  departments: Department[];
  onClose: () => void;
}

export default function AddEmployeeModal({ departments, onClose }: Props) {
  const qc = useQueryClient();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    employee_id: "", first_name: "", last_name: "", email: "",
    hire_date: "", job_title: "", employment_type: "full_time",
    status: "active", department_id: "", country: "", city: "",
    currency: "USD", gender: "",
    // Salary (created after employee)
    base_salary: "", bonus: "", pay_grade: "", salary_notes: "",
  });
  const [error, setError] = useState<string | null>(null);

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);

  const mutation = useMutation({
    mutationFn: async (payload: any) => {
      const { base_salary, bonus, pay_grade, salary_notes, ...empPayload } = payload;
      // Single transactional request — backend creates employee + salary atomically
      const { data } = await axios.post(
        `${import.meta.env.VITE_API_URL || "http://localhost:3001/api/v1"}/employees`,
        {
          employee: empPayload,
          salary: {
            base_salary: Number(base_salary),
            bonus: bonus ? Number(bonus) : 0,
            currency: empPayload.currency || "USD",
            pay_grade,
            notes: salary_notes || "Initial salary on hire",
          },
        }
      );
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["employees"] });
      onClose();
    },
    onError: (err: any) => {
      setError(err.response?.data?.errors?.join(", ") ?? "Failed to create employee");
    },
  });

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = () => {
    setError(null);
    const payload: any = { ...form };
    if (payload.department_id) payload.department_id = Number(payload.department_id);
    mutation.mutate(payload);
  };

  const canNext = form.employee_id && form.first_name && form.last_name && form.email && form.hire_date;
  const canSubmit = form.base_salary && Number(form.base_salary) > 0;

  return createPortal(
    <div
      style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999 }}
      className="flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg animate-scale-in">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Add New Employee</h2>
              <p className="text-xs text-gray-400">Step {step} of 2 — {step === 1 ? "Personal Info" : "Role & Location"}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-xl text-gray-400 hover:bg-gray-100 transition-colors">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step indicator */}
        <div className="flex gap-1.5 px-6 pt-4">
          {[1, 2].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                s <= step ? "bg-indigo-500" : "bg-gray-100"
              }`}
            />
          ))}
        </div>

        {/* Error */}
        {error && (
          <div className="mx-6 mt-3 p-3 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Step 1 — Personal Info */}
        {step === 1 && (
          <div className="px-6 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Employee ID *</label>
                <Input
                  value={form.employee_id}
                  onChange={(e) => set("employee_id", e.target.value)}
                  placeholder="ACME-10001"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Hire Date *</label>
                <Input
                  type="date"
                  value={form.hire_date}
                  onChange={(e) => set("hire_date", e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">First Name *</label>
                <Input
                  value={form.first_name}
                  onChange={(e) => set("first_name", e.target.value)}
                  placeholder="Jane"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Last Name *</label>
                <Input
                  value={form.last_name}
                  onChange={(e) => set("last_name", e.target.value)}
                  placeholder="Doe"
                />
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Email *</label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="jane.doe@acme.com"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Gender</label>
              <Select
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
                placeholder="Select gender"
                options={[
                  { value: "male", label: "Male" },
                  { value: "female", label: "Female" },
                  { value: "non_binary", label: "Non-binary" },
                  { value: "prefer_not_to_say", label: "Prefer not to say" },
                ]}
              />
            </div>
          </div>
        )}

        {/* Step 2 — Role, Location & Salary */}
        {step === 2 && (
          <div className="px-6 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Job Title</label>
                <Input value={form.job_title} onChange={(e) => set("job_title", e.target.value)} placeholder="Software Engineer" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Department</label>
                <Select value={form.department_id} onChange={(e) => set("department_id", e.target.value)} placeholder="Select dept"
                  options={departments.map((d) => ({ value: String(d.id), label: d.name }))} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Employment Type</label>
                <Select value={form.employment_type} onChange={(e) => set("employment_type", e.target.value)} options={[
                  { value: "full_time", label: "Full Time" }, { value: "part_time", label: "Part Time" },
                  { value: "contract", label: "Contract" }, { value: "intern", label: "Intern" },
                ]} />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Country</label>
                <Input value={form.country} onChange={(e) => set("country", e.target.value)} placeholder="United States" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">City</label>
                <Input value={form.city} onChange={(e) => set("city", e.target.value)} placeholder="San Francisco" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 mb-1 block">Currency</label>
                <Select value={form.currency} onChange={(e) => set("currency", e.target.value)}
                  options={["USD","GBP","EUR","INR","CAD","AUD","SGD"].map((c) => ({ value: c, label: c }))} />
              </div>
            </div>

            {/* Salary section */}
            <div className="pt-3 border-t border-gray-100">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-500 mb-2 flex items-center gap-1.5">
                <DollarSign className="h-3.5 w-3.5" />
                Starting Salary (required)
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Base Salary *</label>
                  <Input type="number" required value={form.base_salary}
                    onChange={(e) => set("base_salary", e.target.value)} placeholder="90000" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Annual Bonus</label>
                  <Input type="number" value={form.bonus}
                    onChange={(e) => set("bonus", e.target.value)} placeholder="10000" />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Pay Grade</label>
                  <Select value={form.pay_grade} onChange={(e) => set("pay_grade", e.target.value)} placeholder="Select grade"
                    options={["L1","L2","L3","L4","L5","L6","L7","L8"].map((g) => ({ value: g, label: g }))} />
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 mb-1 block">Notes</label>
                  <Input value={form.salary_notes} onChange={(e) => set("salary_notes", e.target.value)} placeholder="Offer accepted" />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 bg-gray-50/50 rounded-b-2xl">
          {step === 1 ? (
            <>
              <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
              <Button
                variant="gradient"
                className="flex-1"
                disabled={!canNext}
                onClick={() => setStep(2)}
              >
                Next
                <ArrowRight className="h-4 w-4" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button
                variant="gradient"
                className="flex-1"
                loading={mutation.isPending}
                disabled={!canSubmit}
                onClick={handleSubmit}
              >
                <CheckCircle2 className="h-4 w-4" />
                Create Employee
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  , document.body);
}
