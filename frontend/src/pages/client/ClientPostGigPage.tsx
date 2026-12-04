import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Trash2, CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LocationMapCard } from '../../components/LocationMapCard';
import { api, getErrorMessage } from '../../services/api';
import { INDIAN_DISTRICTS, type Category, type ProjectType, type Skill } from '../../types';

export function ClientPostGigPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 1
  const [projectType, setProjectType] = useState<ProjectType>('hybrid');

  // Step 2
  const [title, setTitle] = useState('');
  const [titleBn, setTitleBn] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [selectedSkillIds, setSelectedSkillIds] = useState<number[]>([]);
  const [budgetMinInr, setBudgetMinInr] = useState(3000);
  const [budgetMaxInr, setBudgetMaxInr] = useState(6000);
  const [deadline, setDeadline] = useState(
    new Date(Date.now() + 14 * 86400 * 1000).toISOString().slice(0, 10)
  );

  // Step 3
  const [district, setDistrict] = useState('Bankura');
  const [stateName, setStateName] = useState('West Bengal');
  const [city, setCity] = useState('Bishnupur');
  const [pincode, setPincode] = useState('722122');
  const [locationAddress, setLocationAddress] = useState('');

  // Step 4
  const [milestones, setMilestones] = useState([
    { title: 'Initial Milestone & Draft', deliverables: 'First milestone deliverables', amountInr: 2000, dueDate: '' },
    { title: 'Final Delivery & Sign-off', deliverables: 'Final verified files / items', amountInr: 3000, dueDate: '' },
  ]);

  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data,
  });

  const { data: skills = [] } = useQuery<Skill[]>({
    queryKey: ['skills'],
    queryFn: async () => (await api.get('/skills')).data.data,
  });

  const matchedDist = INDIAN_DISTRICTS.find((d) => d.district === district);

  const toggleSkill = (id: number) => {
    setSelectedSkillIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const addMilestone = () => {
    setMilestones((prev) => [
      ...prev,
      { title: '', deliverables: '', amountInr: 1000, dueDate: '' },
    ]);
  };

  const handlePublish = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post('/gigs', {
        title,
        titleBn: titleBn || undefined,
        description,
        categoryId: Number(categoryId),
        projectType,
        budgetMinInr: Number(budgetMinInr),
        budgetMaxInr: Number(budgetMaxInr),
        state: stateName,
        district,
        city,
        pincode,
        locationAddress,
        lat: matchedDist?.lat,
        lng: matchedDist?.lng,
        deadline: new Date(deadline).toISOString(),
        skillIds: selectedSkillIds,
        milestoneTemplates: milestones.filter((m) => m.title.trim() && m.deliverables.trim()),
      });
      navigate(`/gigs/${res.data.data.id}`);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to publish project.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout
      portal="client"
      title="Post a Phygital Project"
      subtitle="5-step wizard for Digital, Physical / On-ground, and Hybrid projects."
    >
      {/* Stepper */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          '1. Project Type',
          '2. Scope & Budget',
          '3. District Location',
          '4. Milestones',
          '5. Review & Publish',
        ].map((label, idx) => {
          const sNum = idx + 1;
          return (
            <button
              key={label}
              type="button"
              onClick={() => setStep(sNum)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold cursor-pointer ${
                step === sNum
                  ? 'bg-[#047857] text-white'
                  : step > sNum
                    ? 'bg-emerald-50 text-[#047857]'
                    : 'border border-[#E7D7B9] bg-white text-[#4A5A52]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="bharat-card max-w-3xl p-6">
        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-800">
            {error}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">Step 1: Select Project Mode</h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {(
                [
                  { id: 'digital', title: 'Digital', desc: 'Remote tasks: voice-over, content, data entry, web dev.' },
                  { id: 'physical', title: 'Physical / On-ground', desc: 'Soil sampling, field surveys, photography, inspections.' },
                  { id: 'hybrid', title: 'Hybrid / Phygital', desc: 'Local craft sourcing + digital catalog & dispatch.' },
                ] as const
              ).map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setProjectType(mode.id)}
                  className={`rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    projectType === mode.id
                      ? 'border-[#047857] bg-emerald-50/60 ring-2 ring-[#047857]/20'
                      : 'border-[#E7D7B9] bg-white'
                  }`}
                >
                  <p className="text-sm font-extrabold text-[#17211C]">{mode.title}</p>
                  <p className="mt-1 text-xs text-[#4A5A52]">{mode.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">Step 2: Scope, Category, Budget & Skills</h2>
            <div>
              <label className="mb-1 block text-xs font-bold">Project Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Source & Photograph 20 Bankura Terracotta Lamps"
                className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Optional Bengali Title (বাংলা শিরোনাম)</label>
              <input
                type="text"
                value={titleBn}
                onChange={(e) => setTitleBn(e.target.value)}
                className="w-full rounded-xl border border-[#E7D7B9] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Detailed Project Description *</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe clear deliverables, language requirements, and expectations..."
                className="w-full rounded-xl border border-[#E7D7B9] p-3 text-sm"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">Category</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.nameEn}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Deadline</label>
                <input
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Min Budget (₹ INR)</label>
                <input
                  type="number"
                  value={budgetMinInr}
                  onChange={(e) => setBudgetMinInr(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Max Budget (₹ INR)</label>
                <input
                  type="number"
                  value={budgetMaxInr}
                  onChange={(e) => setBudgetMaxInr(Number(e.target.value))}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold">Required Skills</label>
              <div className="flex flex-wrap gap-2">
                {skills.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => toggleSkill(s.id)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      selectedSkillIds.includes(s.id)
                        ? 'border-[#047857] bg-[#047857] text-white'
                        : 'border-[#E7D7B9] bg-white'
                    }`}
                  >
                    {s.nameEn}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">Step 3: District & Location</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">District</label>
                <select
                  value={district}
                  onChange={(e) => {
                    const found = INDIAN_DISTRICTS.find((d) => d.district === e.target.value);
                    setDistrict(e.target.value);
                    if (found) setStateName(found.state);
                  }}
                  className="w-full rounded-xl border border-[#E7D7B9] bg-white px-3 py-2 text-sm"
                >
                  {INDIAN_DISTRICTS.map((d) => (
                    <option key={d.district} value={d.district}>{d.district}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">State</label>
                <input
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">City / Block</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">PIN Code</label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold">Specific Cluster / Landmark</label>
              <input
                type="text"
                value={locationAddress}
                onChange={(e) => setLocationAddress(e.target.value)}
                placeholder="e.g. Panchmura Craft Cluster or Remote"
                className="w-full rounded-xl border border-[#E7D7B9] px-3 py-2 text-sm"
              />
            </div>
            <LocationMapCard
              district={district}
              state={stateName}
              city={city}
              pincode={pincode}
              lat={matchedDist?.lat}
              lng={matchedDist?.lng}
            />
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Step 4: Project Milestones</h2>
              <button
                type="button"
                onClick={addMilestone}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F9F5EB] px-3 py-1.5 text-xs font-bold text-[#047857] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" /> Add Milestone
              </button>
            </div>
            <div className="space-y-3">
              {milestones.map((m, idx) => (
                <div key={idx} className="rounded-xl border border-[#EFE7D6] bg-[#FFFDF7] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#B45309]">Milestone {idx + 1}</span>
                    {milestones.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={m.title}
                      onChange={(e) =>
                        setMilestones((prev) => prev.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                      }
                      placeholder="Milestone Name"
                      className="rounded-lg border border-[#E7D7B9] px-3 py-1.5 text-xs sm:col-span-2"
                    />
                    <input
                      type="number"
                      value={m.amountInr}
                      onChange={(e) =>
                        setMilestones((prev) =>
                          prev.map((x, i) => (i === idx ? { ...x, amountInr: Number(e.target.value) } : x))
                        )
                      }
                      placeholder="Amount ₹"
                      className="rounded-lg border border-[#E7D7B9] px-3 py-1.5 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={m.deliverables}
                    onChange={(e) =>
                      setMilestones((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, deliverables: e.target.value } : x))
                      )
                    }
                    placeholder="Expected deliverables..."
                    className="w-full rounded-lg border border-[#E7D7B9] px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-extrabold">Step 5: Review & Publish</h2>
            <div className="rounded-xl bg-[#F9F5EB] p-4 text-sm space-y-1.5">
              <p><strong>Mode:</strong> {projectType.toUpperCase()}</p>
              <p><strong>Title:</strong> {title || '(Not set)'}</p>
              <p><strong>Budget:</strong> ₹{budgetMinInr} – ₹{budgetMaxInr}</p>
              <p><strong>Location:</strong> {city}, {district}, {stateName} ({pincode})</p>
              <p><strong>Milestones:</strong> {milestones.length}</p>
              <p className="text-xs text-[#4A5A52] pt-2">{description}</p>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="mt-6 flex items-center justify-between border-t border-[#F3ECE0] pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E7D7B9] px-4 py-2 text-xs font-bold disabled:opacity-40 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </button>

          {step < 5 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(5, s + 1))}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#047857] px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
            >
              Next Step <ArrowRight className="h-3.5 w-3.5" />
            </button>
          ) : (
            <button
              type="button"
              disabled={submitting}
              onClick={handlePublish}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-6 py-2.5 text-xs font-extrabold text-white cursor-pointer"
            >
              <CheckCircle2 className="h-4 w-4" />
              {submitting ? 'Publishing...' : 'Confirm & Publish Gig'}
            </button>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
