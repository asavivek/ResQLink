import { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { VolunteerLayout } from '../../components/layout/VolunteerLayout';
import { Button } from '../../components/common/Button';
import { Chip } from '../../components/common/Chip';
import { ErrorBanner } from '../../components/common/ErrorBanner';
import { Input } from '../../components/common/Input';
import { Loader } from '../../components/common/Loader';
import { Select } from '../../components/common/Select';
import { Toast } from '../../components/common/Toast';
import { useAuth } from '../../hooks/useAuth';
import {
  VOLUNTEER_SKILL_OPTIONS,
  volunteerService,
} from '../../services/volunteerService';
import { LANGUAGES } from '../../utils/constants';
import { formatPhoneDisplay } from '../../utils/formatters';
import { can } from '../../utils/permissions';

const EXPERIENCE_OPTIONS = [
  { value: 'COMMUNITY_VOLUNTEER', label: 'Community volunteer' },
  { value: 'TRAINED_RESPONDER', label: 'Trained emergency responder' },
  { value: 'CERTIFIED_MEDICAL_RESCUE', label: 'Certified medical / rescue specialist' },
];

export function VolunteerProfile() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState({ message: '', tone: 'info' });

  const [skills, setSkills] = useState([]);
  const [languages, setLanguages] = useState(['en']);
  const [experienceLevel, setExperienceLevel] = useState('COMMUNITY_VOLUNTEER');
  const [locality, setLocality] = useState('');
  const [travelRadiusKm, setTravelRadiusKm] = useState('10');
  const [available, setAvailable] = useState(true);
  const [locationSharingConsent, setLocationSharingConsent] = useState(true);
  const [metrics, setMetrics] = useState({
    reliabilityScore: 80,
    activeHoursToday: 0,
    completedCount: 0,
  });

  const canEdit = can(user, 'volunteer:profile_edit');

  useEffect(() => {
    let active = true;
    volunteerService
      .getProfile(user)
      .then((prof) => {
        if (!active || !prof) return;
        setSkills(Array.isArray(prof.skills) ? prof.skills : []);
        setLanguages(Array.isArray(prof.languages) ? prof.languages : ['en']);
        setExperienceLevel(prof.experienceLevel || 'COMMUNITY_VOLUNTEER');
        setLocality(prof.locality || '');
        setTravelRadiusKm(String(prof.travelRadiusKm || 10));
        setAvailable(Boolean(prof.available));
        setLocationSharingConsent(Boolean(prof.locationSharingConsent));
        setMetrics({
          reliabilityScore: prof.reliabilityScore ?? 80,
          activeHoursToday: prof.activeHoursToday ?? 0,
          completedCount: prof.completedCount ?? 0,
        });
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Unable to load volunteer profile.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const toggleSelection = (list, setter, code) => {
    setter(list.includes(code) ? list.filter((item) => item !== code) : [...list, code]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canEdit) return;
    if (skills.length === 0) {
      setError('Select at least one response skill for matching.');
      return;
    }
    if (languages.length === 0) {
      setError('Select at least one spoken language.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await volunteerService.saveProfile(user, {
        skills,
        languages,
        experienceLevel,
        locality,
        travelRadiusKm: Number(travelRadiusKm),
        available,
        locationSharingConsent,
      });
      setToast({
        message: 'Volunteer skills and profile saved.',
        tone: 'success',
      });
    } catch (err) {
      setError(err?.message || 'Could not save volunteer profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <VolunteerLayout
      breadcrumbs={[
        { label: 'Volunteer portal', to: '/volunteer/dashboard' },
        { label: 'Volunteer profile' },
      ]}
    >
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="border-b border-border pb-4">
          <h1 className="text-28 font-bold text-ink-900">
            Volunteer skills & profile
          </h1>
          <p className="mt-1 text-16 text-text-secondary">
            Account: {user?.fullName || 'Volunteer'} ({formatPhoneDisplay(user?.phone)})
          </p>
        </div>

        <dl
          aria-label="Responder metrics"
          className="grid grid-cols-3 divide-x divide-border rounded border border-border bg-surface"
        >
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Reliability
            </dt>
            <dd className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-22 font-bold text-signal-normal-text tabular-nums">
              <Award size={18} aria-hidden="true" />
              {metrics.reliabilityScore}/100
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Hours today
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {metrics.activeHoursToday} h
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-mono text-14 uppercase text-text-secondary">
              Completed
            </dt>
            <dd className="mt-0.5 font-mono text-22 font-bold text-ink-900 tabular-nums">
              {metrics.completedCount}
            </dd>
          </div>
        </dl>

        {toast.message && (
          <Toast
            message={toast.message}
            tone={toast.tone}
            onDismiss={() => setToast({ message: '', tone: 'info' })}
          />
        )}

        {error && <ErrorBanner title="Profile notice" message={error} />}

        {loading ? (
          <Loader label="Loading volunteer profile..." />
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="rounded-card border border-ink-200 bg-white p-6 shadow-soft space-y-6">
              <div className="space-y-2.5">
                <p className="text-16 font-semibold text-ink-900">
                  Verified response skills
                </p>
                <p className="text-14 text-ink-500">
                  Select every capability you are trained to deliver during emergencies.
                </p>
                <div className="flex flex-wrap gap-2">
                  {VOLUNTEER_SKILL_OPTIONS.map((opt) => (
                    <Chip
                      key={opt.code}
                      tone="neutral"
                      selected={skills.includes(opt.code)}
                      onClick={() => toggleSelection(skills, setSkills, opt.code)}
                    >
                      {opt.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="text-16 font-semibold text-ink-900">
                  Spoken languages
                </p>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map((lang) => (
                    <Chip
                      key={lang.value}
                      tone="teal"
                      selected={languages.includes(lang.value)}
                      onClick={() =>
                        toggleSelection(languages, setLanguages, lang.value)
                      }
                    >
                      {lang.label}
                    </Chip>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Select
                  id="profile-experience"
                  label="Experience level"
                  options={EXPERIENCE_OPTIONS}
                  value={experienceLevel}
                  onChange={(e) => setExperienceLevel(e.target.value)}
                />
                <Input
                  id="profile-locality"
                  label="Home / base locality"
                  value={locality}
                  onChange={(e) => setLocality(e.target.value)}
                  required
                />
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" variant="primary" size="md" loading={saving}>
                  Save volunteer profile
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>
    </VolunteerLayout>
  );
}
