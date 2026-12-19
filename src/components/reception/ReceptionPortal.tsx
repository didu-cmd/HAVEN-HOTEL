import React, { useEffect, useState } from 'react';
import { useHotel } from '../../context/HotelContext';
import {
  fetchCurrentStaff,
  fetchReceptionAuthStatus,
  getReceptionToken,
  logoutReception,
  ReceptionStaffMember,
  setReceptionToken,
} from '../../services/api';
import { ReceptionDashboard } from './ReceptionDashboard';
import { ReceptionLoginView } from './ReceptionLoginView';

export const ReceptionPortal: React.FC = () => {
  const { navigate } = useHotel();
  const [loading, setLoading] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [envConfigured, setEnvConfigured] = useState(false);
  const [staff, setStaff] = useState<ReceptionStaffMember | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const status = await fetchReceptionAuthStatus();
        if (!active) return;
        setSetupRequired(status.setupRequired);
        setEnvConfigured(status.envConfigured);

        if (getReceptionToken()) {
          try {
            const me = await fetchCurrentStaff();
            if (active) setStaff(me.staff);
          } catch {
            setReceptionToken(null);
            if (active) setStaff(null);
          }
        }
      } catch (err) {
        if (active) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to reach Haven Hotel Reception server.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = async () => {
    await logoutReception();
    setStaff(null);
    setSetupRequired(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#161311] text-[#F5F1EA] flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-full border border-[#DFBF86]/60 text-[#DFBF86] flex items-center justify-center font-serif text-xl mx-auto">
            H
          </div>
          <p className="text-xs tracking-[0.18em] uppercase text-[#A99E90]">
            Connecting to Haven Hotel Reception...
          </p>
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="min-h-screen bg-[#161311] text-[#F5F1EA] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#FCFBF8] text-[#1D1916] p-8 text-center space-y-4">
          <h1 className="font-serif text-3xl">Haven Hotel Reception</h1>
          <p className="text-sm text-[#6B6156]">{loadError}</p>
          <button
            type="button"
            onClick={() => navigate('home')}
            className="px-6 py-2.5 rounded-full bg-[#1D1916] text-[#FCFBF8] text-xs font-semibold cursor-pointer"
          >
            Return to Public Website
          </button>
        </div>
      </div>
    );
  }

  if (!staff) {
    return (
      <ReceptionLoginView
        setupRequired={setupRequired}
        envConfigured={envConfigured}
        onAuthenticated={(authenticatedStaff, token) => {
          setReceptionToken(token);
          setStaff(authenticatedStaff);
          setSetupRequired(false);
        }}
        onExitToSite={() => navigate('home')}
      />
    );
  }

  return (
    <ReceptionDashboard
      staff={staff}
      onLogout={handleLogout}
      onExitToSite={() => navigate('home')}
    />
  );
};
