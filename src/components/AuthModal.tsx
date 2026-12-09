import { useState } from 'react';
import { X, Loader2 } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { UserProfile } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  onClose: () => void;
  onSuccess: (token: string, user: UserProfile) => void;
}

const DEPARTMENTS = [
  'B.Tech CSE',
  'B.Tech ECE',
  'B.Tech Mechanical',
  'B.Tech Civil',
  'BCA / MCA',
  'MBA / BBA',
  'B.Pharm',
  'Other',
];

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG / Masters'];

export function AuthModal({
  isOpen,
  initialMode = 'login',
  onClose,
  onSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [universityId, setUniversityId] = useState('');
  const [department, setDepartment] = useState('B.Tech CSE');
  const [year, setYear] = useState('2nd Year');
  const [hostelOrBlock, setHostelOrBlock] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/login', {
          method: 'POST',
          body: { email, password },
        });
        onSuccess(res.token, res.user);
      } else {
        const res = await apiRequest<{ token: string; user: UserProfile }>('/api/auth/register', {
          method: 'POST',
          body: {
            name,
            email,
            password,
            universityId,
            department,
            year,
            hostelOrBlock: hostelOrBlock || 'Day Scholar',
            phone,
          },
        });
        onSuccess(res.token, res.user);
      }
      setPassword('');
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please check your details.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-[#FAF9F6] border border-[#E5E3DC] rounded-lg shadow-xl overflow-hidden my-8">
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E5E3DC] bg-white">
          <div>
            <h2 id="auth-modal-title" className="text-xl font-semibold text-[#161615]">
              {mode === 'login' ? 'Sign in to GLA Market' : 'Create Student Account'}
            </h2>
            <p className="text-xs text-[#5C5B57] mt-0.5">
              {mode === 'login'
                ? 'Fresh sign-in required each visit for campus account privacy'
                : 'Unique verified profile for buying, selling, and swapping on campus'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="p-2 text-[#5C5B57] hover:text-[#161615] rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 pt-5">
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#EFECE5] rounded-md">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                mode === 'login'
                  ? 'bg-white text-[#161615] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#161615]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`py-2 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                mode === 'register'
                  ? 'bg-white text-[#161615] shadow-xs'
                  : 'text-[#5C5B57] hover:text-[#161615]'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 text-xs font-medium text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md"
            >
              {error}
            </div>
          )}

          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-[#161615] mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Kulkarni"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#161615] mb-1.5">
              Student Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@gla.ac.in"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#161615] mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'register' ? 'Minimum 6 characters' : 'Enter your password'}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
            />
          </div>

          {mode === 'register' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#161615] mb-1.5">
                    Department
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#161615] mb-1.5">
                    Academic Year
                  </label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                  >
                    {YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#161615] mb-1.5">
                    University Roll ID
                  </label>
                  <input
                    type="text"
                    value={universityId}
                    onChange={(e) => setUniversityId(e.target.value)}
                    placeholder="e.g. 2415000123"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#161615] mb-1.5">
                    Hostel / Day Scholar
                  </label>
                  <input
                    type="text"
                    value={hostelOrBlock}
                    onChange={(e) => setHostelOrBlock(e.target.value)}
                    placeholder="e.g. Wing-B / Day Scholar"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#161615] mb-1.5">
                  Campus Contact Number (Optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Only visible on your private profile"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D8D5CD] rounded-md focus:outline-none focus:border-[#C2410C]"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 bg-[#C2410C] hover:bg-[#9A3412] disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
