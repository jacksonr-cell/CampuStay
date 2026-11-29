import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Lock
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi } from '../api/client.ts';

interface ComplianceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ComplianceDrawer: React.FC<ComplianceDrawerProps> = ({ isOpen, onClose }) => {
  const { currentUser, logout } = useAuth();
  const [downloading, setDownloading] = useState(false);
  const [confirmingErasure, setConfirmingErasure] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [erasureDone, setErasureDone] = useState(false);
  const [statusError, setStatusError] = useState('');

  if (!isOpen) return null;

  const handleExportData = async () => {
    if (!currentUser) {
      setStatusError('Please sign in to export your CampusStay account data.');
      return;
    }
    setDownloading(true);
    setStatusError('');
    try {
      const data = await campusStayApi.exportUserData(currentUser.id);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `campusstay_data_subject_export_${currentUser.id}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setStatusError(err?.message || 'Data export failed. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  const handleErasure = async () => {
    if (!currentUser) {
      setStatusError('Please sign in to submit a Right to Erasure request.');
      return;
    }
    setDeleting(true);
    setStatusError('');
    try {
      await campusStayApi.deleteUserData(currentUser.id);
      setErasureDone(true);
      setConfirmingErasure(false);
      setTimeout(() => {
        void logout();
        onClose();
        setErasureDone(false);
      }, 1800);
    } catch (err: any) {
      setStatusError(err?.message || 'Failed to process erasure request.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0F0C]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-[#242722] rounded-2xl p-6 sm:p-8 border border-[#F4EFE6]/15 shadow-2xl max-h-[90vh] overflow-y-auto space-y-6 text-[#F4EFE6]">
        <div className="flex justify-between items-start border-b border-[#F4EFE6]/12 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#1A1C18] border border-[#F4EFE6]/15 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-[#4ADE80]" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#F4EFE6]">
                CampusStay · KDPA 2019 Privacy & Compliance
              </h2>
              <p className="text-xs text-[#B8B1A5]">
                Statutory Data Subject Rights & Office of the Data Protection Commissioner Framework
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close privacy drawer"
            className="text-[#B8B1A5] hover:text-[#F4EFE6] p-1 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-xs text-[#B8B1A5] leading-relaxed">
          <div className="p-3.5 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/10 space-y-1.5">
            <h4 className="font-bold text-[#F4EFE6] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#4ADE80]" />
              <span>Data Minimisation & Lawful Processing</span>
            </h4>
            <p>
              CampusStay collects only information strictly necessary to facilitate verified student housing transactions and prevent deposit fraud: university email, student enrolment details, and landlord ownership documentation. Phone numbers are shared solely upon active inquiry confirmation.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg border border-[#F4EFE6]/12 bg-[#1A1C18]">
              <p className="font-semibold text-[#F4EFE6]">Retention Schedule</p>
              <p className="text-[11px] text-[#B8B1A5] mt-1">
                Property reviews and inquiry logs are retained for 24 months after tenancy completion and anonymized thereafter.
              </p>
            </div>
            <div className="p-3 rounded-lg border border-[#F4EFE6]/12 bg-[#1A1C18]">
              <p className="font-semibold text-[#F4EFE6]">Encrypted Cloud SQL Infrastructure</p>
              <p className="text-[11px] text-[#B8B1A5] mt-1">
                Hosted on encrypted PostgreSQL Cloud SQL with Part IV Data Protection Act safeguards.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-[#F4EFE6]/12 space-y-4">
          <h3 className="text-xs font-mono font-bold text-[#C9894B] uppercase tracking-wider">
            Your Statutory Data Subject Rights
          </h3>

          {!currentUser ? (
            <p className="text-xs text-[#B8B1A5] p-3.5 rounded-xl bg-[#1A1C18] border border-[#F4EFE6]/12">
              Sign in with your CampusStay account to export your personal data JSON or exercise your Right to Erasure directly. You may also contact the Data Protection Officer below.
            </p>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={handleExportData}
                disabled={downloading}
                className="flex-1 p-3.5 rounded-xl border border-[#F4EFE6]/15 bg-[#1A1C18] hover:border-[#C9894B] text-left transition-colors flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-[#F4EFE6]">
                    Right to Access & Portability
                  </p>
                  <p className="text-[11px] text-[#B8B1A5] mt-0.5">
                    Export complete copy of your CampusStay profile and inquiries (JSON).
                  </p>
                </div>
                <Download className="w-4 h-4 text-[#C9894B] shrink-0 ml-2" />
              </button>

              <button
                type="button"
                onClick={() => setConfirmingErasure(true)}
                disabled={deleting}
                className="flex-1 p-3.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-left transition-colors flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-bold text-rose-300">Right to Erasure (Section 40)</p>
                  <p className="text-[11px] text-rose-300/80 mt-0.5">
                    Anonymize personal identifier tokens and purge active records.
                  </p>
                </div>
                <Trash2 className="w-4 h-4 text-rose-300 shrink-0 ml-2" />
              </button>
            </div>
          )}

          {confirmingErasure && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-3 text-xs">
              <p className="text-rose-200">
                Confirm anonymizing your CampusStay account under Section 40 of KDPA 2019?
              </p>
              <div className="flex items-center gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => setConfirmingErasure(false)}
                  className="px-3 py-1.5 rounded-lg bg-[#1A1C18] border border-[#F4EFE6]/15 text-[#B8B1A5] hover:text-[#F4EFE6] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleErasure}
                  disabled={deleting}
                  className="px-4 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-[#F4EFE6] font-semibold cursor-pointer"
                >
                  {deleting ? 'Processing...' : 'Confirm Erasure'}
                </button>
              </div>
            </div>
          )}

          {statusError && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{statusError}</span>
            </div>
          )}

          {erasureDone && (
            <div className="p-3 bg-[#4ADE80]/10 border border-[#4ADE80]/35 text-[#F4EFE6] text-xs rounded-lg flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#4ADE80]" />
              <span>Right to Erasure executed. Signing out cleanly.</span>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[#F4EFE6]/12 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-[#B8B1A5]">
            <span>Data Protection &amp; Verification Officer:</span>
            <div className="flex flex-wrap items-center gap-3 font-mono text-[#F4EFE6]">
              <a
                href="mailto:jacksonkipchumba001@gmail.com?subject=CampusStay%20KDPA%202019%20Data%20Privacy%20Request"
                className="text-[#C9894B] hover:underline"
              >
                jacksonkipchumba001@gmail.com
              </a>
              <span aria-hidden="true">·</span>
              <a href="tel:+254706181466" className="hover:text-[#C9894B] transition-colors">
                +254706181466
              </a>
              <span aria-hidden="true">·</span>
              <a
                href="https://wa.me/254706181466?text=Hello%20CampusStay%20Data%20Protection%20Desk%2C%20I%20have%20a%20KDPA%202019%20privacy%20inquiry."
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#4ADE80] hover:underline"
              >
                WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
