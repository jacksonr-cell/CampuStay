import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Check,
  X,
  ExternalLink,
  Activity,
  RefreshCw,
  AlertCircle,
  Building2,
  ClipboardList
} from 'lucide-react';
import type { Report, User, AuditLog, Property, AccommodationBooking } from '../types.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { campusStayApi } from '../api/client.ts';
import { isSafeHttpOrAssetUrl } from '../utils/assetUrl.ts';

export const AdminDashboard: React.FC = () => {
  const { currentUser } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [pendingLandlords, setPendingLandlords] = useState<User[]>([]);
  const [pendingProperties, setPendingProperties] = useState<Property[]>([]);
  const [adminInquiries, setAdminInquiries] = useState<AccommodationBooking[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [contactNotifications, setContactNotifications] = useState<
    Array<{ id: string; senderLabel: string; topic: string; recipientEmail: string; timestamp: string }>
  >([]);
  const [loading, setLoading] = useState(true);

  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [actionNotes, setActionNotes] = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    if (!selectedReport) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedReport(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedReport]);

  const fetchAdminData = async () => {
    if (!currentUser || currentUser.role !== 'admin') return;
    setLoading(true);
    try {
      const [st, reps, lls, pendingProps, inqs, logs, contactMsgs] = await Promise.all([
        campusStayApi.getAdminStats(),
        campusStayApi.getReports(),
        campusStayApi.getPendingKycLandlords(),
        campusStayApi.getPendingProperties(),
        campusStayApi.getAdminInquiries(),
        campusStayApi.getAuditLogs(),
        campusStayApi.getContactNotifications().catch(() => [])
      ]);
      setStats(st);
      setReports(reps);
      setPendingLandlords(lls);
      setPendingProperties(pendingProps);
      setAdminInquiries(inqs);
      setAuditLogs(logs);
      setContactNotifications(contactMsgs);
    } catch {
      setActionError('Unable to load moderation records. Try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAdminData();
  }, [currentUser?.id]);

  if (!currentUser || currentUser.role !== 'admin') {
    return null;
  }

  const handleVerifyLandlord = async (landlordId: string, approved: boolean) => {
    setActionError('');
    try {
      await campusStayApi.verifyLandlord(landlordId, currentUser.id, approved);
      await fetchAdminData();
    } catch (err: any) {
      setActionError(err.message || 'Verification update failed');
    }
  };

  const handleVerifyProperty = async (propertyId: string, approved: boolean) => {
    setActionError('');
    try {
      await campusStayApi.verifyProperty(propertyId, approved);
      await fetchAdminData();
    } catch (err: any) {
      setActionError(err.message || 'Listing verification update failed');
    }
  };

  const handleActionReport = async (status: 'actioned' | 'dismissed') => {
    if (!selectedReport) return;
    setActionError('');
    try {
      await campusStayApi.actionReport(
        selectedReport.id,
        currentUser.id,
        status,
        actionNotes || `Marked as ${status}`
      );
      setSelectedReport(null);
      setActionNotes('');
      await fetchAdminData();
    } catch (err: any) {
      setActionError(err.message || 'Failed to update report');
    }
  };

  return (
    <div className="animate-ops-enter max-w-7xl mx-auto px-5 sm:px-8 pt-24 pb-14 space-y-8 text-[#F4EFE6]">
      {/* Operational Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#F4EFE6]/12 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-[0.18em] font-semibold text-[#C9894B]">
            CampusStay · Trust, Safety & Governance Desk
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F4EFE6] tracking-tight">
            Platform Moderation Operations
          </h1>
          <p className="text-xs text-[#B8B1A5]">
            {currentUser.fullName} ({currentUser.email}) · Kenya Data Protection Act 2019 Oversight Officer
          </p>
        </div>

        <button
          type="button"
          onClick={fetchAdminData}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#242722] hover:bg-[#2E322B] border border-[#F4EFE6]/15 text-[#F4EFE6] text-xs font-semibold self-start transition-colors duration-150 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-[#C9894B] ${loading ? 'opacity-60' : ''}`} />
          <span>Refresh Records</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Platform Health Stats */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
            <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Listed Properties</p>
            <p className="text-2xl font-bold font-mono text-[#F4EFE6] mt-1.5 tabular-nums">
              {stats.totalProperties}
            </p>
            <p className="text-[11px] font-mono text-[#4ADE80] mt-1 tabular-nums">{stats.verifiedProperties} verified</p>
          </div>
          <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
            <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Active Vacancies</p>
            <p className="text-2xl font-bold font-mono text-[#F4EFE6] mt-1.5 tabular-nums">
              {stats.activeVacancies}
            </p>
            <p className="text-[11px] text-[#B8B1A5] mt-1">Confirmed by landlords</p>
          </div>
          <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
            <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Pending Landlord KYC</p>
            <p className="text-2xl font-bold font-mono text-[#C9894B] mt-1.5 tabular-nums">
              {stats.pendingKycLandlords}
            </p>
            <p className="text-[11px] text-[#B8B1A5] mt-1">Awaiting document vetting</p>
          </div>
          <div className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12">
            <p className="text-[11px] text-[#B8B1A5] font-mono uppercase tracking-wider">Open Reports</p>
            <p className="text-2xl font-bold font-mono text-rose-400 mt-1.5 tabular-nums">
              {stats.pendingReports}
            </p>
            <p className="text-[11px] text-[#B8B1A5] mt-1">Flagged by students</p>
          </div>
        </div>
      )}

      {/* 2-Column Moderation Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Landlord KYC Review Queue */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#F4EFE6] flex items-center gap-2 tabular-nums">
              <UserCheck className="w-5 h-5 text-[#4ADE80]" />
              <span>Landlord KYC Vetting Queue ({pendingLandlords.length})</span>
            </h2>
          </div>

          {loading ? (
            <div className="h-32 rounded-xl bg-[#242722] border border-[#F4EFE6]/12" />
          ) : pendingLandlords.length === 0 ? (
            <div className="p-6 text-center bg-[#242722] rounded-xl border border-[#F4EFE6]/12">
              <ShieldCheck className="w-8 h-8 text-[#4ADE80] mx-auto mb-1.5" />
              <p className="text-xs font-bold text-[#F4EFE6]">All Landlords Vetted</p>
              <p className="text-[11px] text-[#B8B1A5] mt-0.5">
                No pending ownership document submissions.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {pendingLandlords.map((landlord) => (
                <div
                  key={landlord.id}
                  className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12 space-y-3"
                >
                  <div className="flex justify-between items-start gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold text-[#F4EFE6] text-sm">{landlord.fullName}</p>
                      <p className="text-[#B8B1A5] font-mono mt-0.5 truncate">
                        {landlord.email} · {landlord.phoneNumber}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C9894B] shrink-0">
                      KYC Pending
                    </span>
                  </div>

                  {landlord.kycDocumentUrl && (
                    <div className="p-2.5 rounded-lg bg-[#1A1C18] flex items-center justify-between gap-3 text-xs border border-[#F4EFE6]/10">
                      <span className="truncate text-[#B8B1A5] font-mono text-[11px]">
                        Attached: {landlord.kycDocumentUrl.split('/').pop()}
                      </span>
                      {isSafeHttpOrAssetUrl(landlord.kycDocumentUrl) ? (
                        <a
                          href={landlord.kycDocumentUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#C9894B] hover:underline flex items-center gap-1 font-semibold text-[11px] shrink-0"
                        >
                          <span>Inspect Proof</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-[11px] font-mono text-rose-300 shrink-0">
                          Invalid Proof URL
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex gap-2 justify-end pt-2 border-t border-[#F4EFE6]/10">
                    <button
                      type="button"
                      onClick={() => handleVerifyLandlord(landlord.id, false)}
                      className="px-3.5 py-2 bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 rounded-lg text-xs font-semibold transition-colors duration-150 cursor-pointer"
                    >
                      Reject Proof
                    </button>
                    <button
                      type="button"
                      onClick={() => handleVerifyLandlord(landlord.id, true)}
                      className="px-4 py-2 bg-[#F4EFE6] hover:bg-[#4ADE80] text-[#1A1C18] rounded-lg text-xs font-bold transition-colors duration-150 cursor-pointer"
                    >
                      Approve & Verify Landlord
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Complaints & Discrepancy Desk */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#F4EFE6] flex items-center gap-2 tabular-nums">
              <AlertTriangle className="w-5 h-5 text-[#C9894B]" />
              <span>Complaints & Discrepancy Desk ({reports.length})</span>
            </h2>
          </div>

          {loading ? (
            <div className="h-32 rounded-xl bg-[#242722] border border-[#F4EFE6]/12" />
          ) : reports.length === 0 ? (
            <div className="p-6 text-center bg-[#242722] rounded-xl border border-[#F4EFE6]/12">
              <Check className="w-8 h-8 text-[#4ADE80] mx-auto mb-1.5" />
              <p className="text-xs font-bold text-[#F4EFE6]">Clean Platform Standing</p>
              <p className="text-[11px] text-[#B8B1A5] mt-0.5">
                No student complaints or scam reports filed.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((rep) => (
                <div
                  key={rep.id}
                  className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12 space-y-2.5"
                >
                  <div className="flex justify-between items-start gap-3 text-xs">
                    <div className="min-w-0">
                      <span className="font-mono font-semibold text-[#C9894B] uppercase text-[10px] tracking-wider">
                        {rep.reason.replace('_', ' ')}
                      </span>
                      <h4 className="font-bold text-[#F4EFE6] text-sm mt-0.5 truncate">
                        Target: {rep.targetTitle}
                      </h4>
                    </div>
                    <span
                      className={`font-mono text-[11px] font-semibold uppercase tracking-wider shrink-0 ${
                        rep.status === 'actioned'
                          ? 'text-[#4ADE80]'
                          : rep.status === 'dismissed'
                          ? 'text-[#B8B1A5]'
                          : 'text-rose-300'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>

                  <p className="text-xs text-[#F4EFE6]/90 bg-[#1A1C18] p-3 rounded-lg border border-[#F4EFE6]/10">
                    "{rep.description}"
                  </p>

                  <div className="flex items-center justify-between text-[11px] font-mono text-[#B8B1A5] tabular-nums">
                    <span>Filed by: {rep.reporterName}</span>
                    <span>{new Date(rep.createdAt).toLocaleDateString('en-KE')}</span>
                  </div>

                  {rep.moderatorNotes && (
                    <p className="text-[11px] text-[#4ADE80]">
                      Resolution Note: {rep.moderatorNotes}
                    </p>
                  )}

                  {rep.status === 'pending' && (
                    <div className="flex justify-end gap-2 pt-2 border-t border-[#F4EFE6]/10">
                      <button
                        type="button"
                        onClick={() => setSelectedReport(rep)}
                        className="px-4 py-2 bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] text-xs font-bold rounded-lg transition-colors duration-150 cursor-pointer"
                      >
                        Action Report
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Pending Property Verification Queue */}
      <div className="space-y-4 pt-6 border-t border-[#F4EFE6]/12">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#F4EFE6] flex items-center gap-2 tabular-nums">
            <Building2 className="w-5 h-5 text-[#C9894B]" />
            <span>Pending Property Listings Review ({pendingProperties.length})</span>
          </h2>
        </div>

        {pendingProperties.length === 0 ? (
          <p className="text-xs text-[#B8B1A5] italic">
            All submitted property listings have been reviewed.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingProperties.map((prop) => (
              <div
                key={prop.id}
                className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12 space-y-2.5 text-xs"
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#F4EFE6] truncate">{prop.title}</p>
                    <p className="text-[#B8B1A5] truncate">
                      {prop.landlordName} · {prop.neighborhood}, {prop.city}
                    </p>
                    <p className="font-mono text-[#C9894B] mt-0.5 tabular-nums">
                      KES {prop.pricePerMonth.toLocaleString()} / mo · {prop.nearestUniversityName}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-amber-300 shrink-0">
                    Unverified
                  </span>
                </div>
                <p className="text-[#B8B1A5] line-clamp-2">{prop.description}</p>
                <div className="flex justify-end gap-2 pt-2 border-t border-[#F4EFE6]/10">
                  <button
                    type="button"
                    onClick={() => handleVerifyProperty(prop.id, false)}
                    className="px-3 py-1.5 bg-rose-500/10 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 rounded-lg font-semibold cursor-pointer"
                  >
                    Reject Listing
                  </button>
                  <button
                    type="button"
                    onClick={() => handleVerifyProperty(prop.id, true)}
                    className="px-3.5 py-1.5 bg-[#F4EFE6] hover:bg-[#4ADE80] text-[#1A1C18] rounded-lg font-bold cursor-pointer"
                  >
                    Approve &amp; Publish
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Student Applications & Viewing Inquiries Oversight */}
      <div className="space-y-4 pt-6 border-t border-[#F4EFE6]/12">
        <h2 className="text-base font-bold text-[#F4EFE6] flex items-center gap-2 tabular-nums">
          <ClipboardList className="w-5 h-5 text-[#4ADE80]" />
          <span>Recent Student Viewing Inquiries ({adminInquiries.length})</span>
        </h2>
        {adminInquiries.length === 0 ? (
          <p className="text-xs text-[#B8B1A5] italic">No student viewing inquiries logged yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {adminInquiries.slice(0, 6).map((inq) => (
              <div
                key={inq.id}
                className="p-3.5 rounded-xl bg-[#242722] border border-[#F4EFE6]/12 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#F4EFE6] truncate">{inq.propertyTitle}</span>
                  <span className="font-mono text-[10px] uppercase text-[#C9894B] shrink-0">
                    {inq.status}
                  </span>
                </div>
                <p className="text-[#B8B1A5] truncate">
                  {inq.studentName} ({inq.studentEmail})
                </p>
                <p className="text-[11px] font-mono text-[#B8B1A5] tabular-nums">
                  {new Date(inq.createdAt).toLocaleDateString('en-KE')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Platform Audit Log Stream */}
      <div className="space-y-4 pt-6 border-t border-[#F4EFE6]/12">
        <h2 className="text-base font-bold text-[#F4EFE6] flex items-center gap-2">
          <Activity className="w-5 h-5 text-[#C9894B]" />
          <span>System Audit Log & Activity Stream</span>
        </h2>

        <div className="w-full max-w-full bg-[#242722] rounded-xl border border-[#F4EFE6]/12 overflow-hidden">
          <div className="w-full max-w-full overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#1A1C18] border-b border-[#F4EFE6]/12 font-mono text-[11px] uppercase tracking-wider text-[#B8B1A5]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Timestamp</th>
                  <th className="py-3 px-4 font-semibold">Actor</th>
                  <th className="py-3 px-4 font-semibold">Action</th>
                  <th className="py-3 px-4 font-semibold">Entity</th>
                  <th className="py-3 px-4 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4EFE6]/10">
                {auditLogs.slice(0, 10).map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-[#2E322B]/60 transition-colors duration-150"
                  >
                    <td className="py-2.5 px-4 font-mono text-[#B8B1A5] whitespace-nowrap tabular-nums">
                      {new Date(log.timestamp).toLocaleTimeString('en-KE')}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#F4EFE6] whitespace-nowrap">
                      {log.actorName}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#C9894B] font-semibold whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-4 text-[#B8B1A5] whitespace-nowrap">
                      {log.entityType}
                    </td>
                    <td className="py-2.5 px-4 text-[#F4EFE6]/90">
                      {log.details}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Verification Desk Incoming Notifications */}
      <div className="space-y-4 pt-6 border-t border-[#F4EFE6]/12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#F4EFE6]">
            Verification Desk Contact Queue ({contactNotifications.length})
          </h2>
          <span className="text-xs font-mono text-[#B8B1A5]">
            jacksonkipchumba001@gmail.com · +254706181466
          </span>
        </div>
        {contactNotifications.length === 0 ? (
          <p className="text-xs text-[#B8B1A5] italic">No contact desk enquiries logged yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {contactNotifications.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl bg-[#242722] border border-[#F4EFE6]/12 space-y-1.5 text-xs"
              >
                <p className="font-bold text-[#F4EFE6] truncate">{item.topic}</p>
                <p className="text-[#B8B1A5]">
                  From {item.senderLabel} · {new Date(item.timestamp).toLocaleString('en-KE')}
                </p>
                <p className="text-[11px] font-mono text-[#4ADE80]">Ref: {item.id}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Modal: Action Report (fast <200ms ops transition) */}
      {selectedReport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0F0C]/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="action-report-title"
        >
          <div className="animate-ops-enter w-full max-w-md bg-[#242722] rounded-2xl p-6 border border-[#F4EFE6]/15 shadow-2xl space-y-4 text-[#F4EFE6]">
            <div className="flex justify-between items-center">
              <h3
                id="action-report-title"
                className="font-bold text-base text-[#F4EFE6]"
              >
                Resolve Complaint on {selectedReport.targetTitle}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReport(null)}
                aria-label="Close modal"
                className="p-1 rounded-lg text-[#B8B1A5] hover:text-[#F4EFE6] hover:bg-[#2E322B] transition-colors duration-150 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#B8B1A5]">
              Reason: {selectedReport.reason.replace('_', ' ')} · Reporter: {selectedReport.reporterName}
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#F4EFE6] mb-1">
                Administrative Notes / Action Taken
              </label>
              <textarea
                rows={3}
                value={actionNotes}
                onChange={(e) => setActionNotes(e.target.value)}
                placeholder="e.g. Landlord contacted; price updated to correct rate / Listing suspended..."
                className="w-full p-2.5 text-xs bg-[#1A1C18] border border-[#F4EFE6]/15 rounded-lg text-[#F4EFE6] placeholder-[#B8B1A5]/50 focus:outline-none focus:border-[#C9894B] transition-colors duration-150"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => handleActionReport('dismissed')}
                className="px-3.5 py-2 text-xs font-semibold bg-[#1A1C18] hover:bg-[#2E322B] border border-[#F4EFE6]/15 text-[#F4EFE6] rounded-lg transition-colors duration-150 cursor-pointer"
              >
                Dismiss (No Violation)
              </button>
              <button
                type="button"
                onClick={() => handleActionReport('actioned')}
                className="px-4 py-2 text-xs font-bold bg-[#F4EFE6] text-[#1A1C18] hover:bg-[#C9894B] rounded-lg transition-colors duration-150 cursor-pointer"
              >
                Enforce Action & Resolve
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
