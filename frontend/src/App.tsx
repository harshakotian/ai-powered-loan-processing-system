import React, { useState, useEffect, useRef } from 'react';
import { 
  Briefcase, 
  ChevronRight, 
  FileText, 
  FileUp, 
  CheckCircle2, 
  AlertCircle, 
  Clock, 
  User, 
  DollarSign, 
  ShieldCheck, 
  Moon, 
  Sun, 
  Search, 
  Filter, 
  MessageSquare, 
  Send, 
  ArrowLeft, 
  Check, 
  X, 
  Cpu, 
  Percent, 
  TrendingUp,
  Award
} from 'lucide-react';
import { api, LoanApplicationSummary, LoanApplicationDetail, DashboardStats } from './services/api';

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [currentView, setCurrentView] = useState<'dashboard' | 'new-loan' | 'loan-details'>('dashboard');
  const [selectedLoanId, setSelectedLoanId] = useState<string | null>(null);

  // Data states
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loans, setLoans] = useState<LoanApplicationSummary[]>([]);
  const [currentLoan, setCurrentLoan] = useState<LoanApplicationDetail | null>(null);
  
  // Controls
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Chatbot State
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Apply Theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Load Dashboard stats & Loans list
  useEffect(() => {
    if (currentView === 'dashboard') {
      const loadDashboardData = async () => {
        setLoading(true);
        try {
          const fetchedStats = await api.getDashboardStats();
          setStats(fetchedStats);
          const fetchedLoans = await api.getLoanApplications(searchTerm, statusFilter);
          setLoans(fetchedLoans);
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      };
      loadDashboardData();
    }
  }, [currentView, searchTerm, statusFilter, refreshTrigger]);

  // Load Loan Details
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined;
    if (currentView === 'loan-details' && selectedLoanId) {
      const loadLoanDetails = async () => {
        setLoading(true);
        try {
          const detail = await api.getLoanApplicationById(selectedLoanId);
          setCurrentLoan(detail);
          setChatHistory([
            { sender: 'ai', text: `Hi ${detail.customer.firstName}! I am LendWise AI, your automated underwriting assistant. I have reviewed your loan application for $${detail.amountRequested.toLocaleString()} and documents. You can ask me any questions about our assessment, rates, or terms.` }
          ]);
        } catch (err) {
          console.error(err);
        } finally {
          setLoading(false);
        }
      };

      loadLoanDetails();

      // Set up polling for pending loan assessments
      interval = setInterval(async () => {
        try {
          const detail = await api.getLoanApplicationById(selectedLoanId);
          if (detail.status !== 'PendingAiAssessment') {
            setCurrentLoan(detail);
            if (interval) clearInterval(interval);
          }
        } catch (e) {
          // ignore
        }
      }, 3000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [currentView, selectedLoanId, refreshTrigger]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleCreateLoan = async (loanData: any) => {
    setLoading(true);
    try {
      const newId = await api.createLoanApplication(loanData);
      setSelectedLoanId(newId);
      setCurrentView('loan-details');
    } catch (err) {
      alert('Error creating application. Make sure the backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    try {
      await api.updateLoanStatus(id, newStatus);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim() || !selectedLoanId) return;

    const userMsg = chatMessage;
    setChatMessage('');
    setChatHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setChatLoading(true);

    try {
      const responseText = await api.chatAboutLoan(selectedLoanId, userMsg, chatHistory);
      setChatHistory(prev => [...prev, { sender: 'ai', text: responseText }]);
    } catch (err) {
      setChatHistory(prev => [...prev, { sender: 'ai', text: 'Sorry, I encountered an issue retrieving that information. Please check your network connection.' }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header Navbar */}
      <header className="glass-card" style={{ borderRadius: 0, borderTop: 'none', borderLeft: 'none', borderRight: 'none', position: 'sticky', top: 0, zIndex: 50, padding: '12px 24px' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: 'pointer' }} onClick={() => setCurrentView('dashboard')}>
            <div style={{ background: 'linear-gradient(135deg, var(--primary), var(--secondary))', padding: '8px', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
              <Cpu size={24} />
            </div>
            <div>
              <h1 style={{ fontSize: '20px', fontFamily: 'var(--font-display)', fontWeight: 800, background: 'linear-gradient(135deg, var(--text-primary), var(--secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>LendWise AI</h1>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', marginTop: '-2px', fontWeight: 600 }}>INTELLIGENT LOAN UNDERWRITING</span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <button 
              className={`btn-secondary`} 
              style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
              onClick={() => setCurrentView('dashboard')}
            >
              Dashboard
            </button>
            <button 
              className="btn-primary" 
              style={{ padding: '8px 18px', display: 'flex', alignItems: 'center', gap: '6px' }}
              onClick={() => setCurrentView('new-loan')}
            >
              New Application <ChevronRight size={16} />
            </button>
            <button onClick={toggleTheme} style={{ background: 'none', border: '1px solid var(--border-color)', borderRadius: '10px', padding: '8px', cursor: 'pointer', color: 'var(--text-primary)', display: 'flex', alignItems: 'center' }}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
          </div>

        </div>
      </header>

      {/* Main Content Area */}
      <main style={{ flex: 1, padding: '30px 24px', maxWidth: '1400px', width: '100%', margin: '0 auto' }}>
        
        {currentView === 'dashboard' && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
            
            {/* KPI STATS ROW */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
              
              <div className="glass-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', borderRadius: '14px', padding: '12px' }}>
                  <Briefcase size={28} />
                </div>
                <div>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Total Loan Submissions</span>
                  <h3 style={{ fontSize: '28px', marginTop: '2px' }}>{stats?.totalApplications ?? 0}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Portfolio Volume: ${(stats?.totalAmountRequested ?? 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="glass-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)', color: '#10b981', borderRadius: '14px', padding: '12px' }}>
                  <CheckCircle2 size={28} />
                </div>
                <div>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Approved Applications</span>
                  <h3 style={{ fontSize: '28px', marginTop: '2px' }}>{stats?.approvedCount ?? 0}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Approved Volume: ${(stats?.approvedAmount ?? 0).toLocaleString()}</span>
                </div>
              </div>

              <div className="glass-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)', color: '#f59e0b', borderRadius: '14px', padding: '12px' }}>
                  <Clock size={28} />
                </div>
                <div>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Pending Review</span>
                  <h3 style={{ fontSize: '28px', marginTop: '2px' }}>{(stats?.pendingCount ?? 0) + (stats?.underReviewCount ?? 0)}</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Awaiting decision</span>
                </div>
              </div>

              <div className="glass-card" style={{ padding: '24px', display: 'flex', alignItems: 'center', gap: '20px' }}>
                <div style={{ backgroundColor: 'rgba(139, 92, 246, 0.1)', color: '#8b5cf6', borderRadius: '14px', padding: '12px' }}>
                  <Award size={28} />
                </div>
                <div>
                  <span style={{ fontSize: '13px', color: 'var(--text-secondary)', fontWeight: 600 }}>Avg AI Credit Score</span>
                  <h3 style={{ fontSize: '28px', marginTop: '2px' }}>{(stats?.averageAiScore ?? 0).toFixed(1)}/100</h3>
                  <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>AI-Scored underwriting tier</span>
                </div>
              </div>

            </div>

            {/* VISUAL CHARTS PANEL */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(450px, 1fr))', gap: '20px' }}>
              
              {/* Chart 1: Volume Trend */}
              <div className="glass-card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}><TrendingUp size={18} color="var(--primary)" /> Loan Volume Monthly Distribution</h3>
                </div>
                {stats?.monthlyStats && stats.monthlyStats.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {stats.monthlyStats.map((item, idx) => (
                      <div key={idx}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', fontWeight: 500 }}>
                          <span>{item.month}</span>
                          <span style={{ color: 'var(--text-secondary)' }}>{item.count} loans (${item.volume.toLocaleString()})</span>
                        </div>
                        <div style={{ width: '100%', height: '10px', backgroundColor: 'var(--border-color)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                          <div 
                            style={{ 
                              height: '100%', 
                              background: 'linear-gradient(90deg, var(--primary), var(--secondary))', 
                              width: `${(item.volume / Math.max(...stats.monthlyStats.map(m => m.volume))) * 100}%`,
                              borderRadius: 'var(--radius-full)'
                            }} 
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No statistics compiled yet. Submit applications to build chart data.</div>
                )}
              </div>

              {/* Chart 2: Status breakdown */}
              <div className="glass-card" style={{ padding: '24px' }}>
                <h3 style={{ fontSize: '16px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '8px' }}><ShieldCheck size={18} color="var(--secondary)" /> Applications Decision Distribution</h3>
                {stats?.statusDistribution && stats.statusDistribution.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    {stats.statusDistribution.map((item, idx) => {
                      const color = item.status === 'Approved' ? 'var(--success)' : 
                                    item.status === 'Rejected' ? 'var(--danger)' : 
                                    item.status === 'UnderReview' ? 'var(--warning)' : 'var(--primary)';
                      return (
                        <div key={idx}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '4px', fontWeight: 500 }}>
                            <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: color }} />
                              {item.status}
                            </span>
                            <span style={{ color: 'var(--text-secondary)' }}>{item.count} ({item.percentage.toFixed(0)}%)</span>
                          </div>
                          <div style={{ width: '100%', height: '10px', backgroundColor: 'var(--border-color)', borderRadius: 'var(--radius-full)', overflow: 'hidden' }}>
                            <div 
                              style={{ 
                                height: '100%', 
                                backgroundColor: color, 
                                width: `${item.percentage}%`,
                                borderRadius: 'var(--radius-full)'
                              }} 
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ height: '140px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>No statistics compiled yet.</div>
                )}
              </div>

            </div>

            {/* FILTER & DATA TABLE */}
            <div className="glass-card" style={{ padding: '24px' }}>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
                <h2 style={{ fontSize: '18px', fontWeight: 600 }}>Loan Processing Pipeline</h2>
                
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Search size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                    <input 
                      type="text" 
                      placeholder="Search applicant or email..." 
                      className="form-input" 
                      style={{ paddingLeft: '36px', width: '240px', height: '40px' }}
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>

                  <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                    <Filter size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                    <select 
                      className="form-input" 
                      style={{ paddingLeft: '36px', width: '160px', height: '40px', cursor: 'pointer' }}
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                    >
                      <option value="">All Statuses</option>
                      <option value="0">Submitted</option>
                      <option value="1">Pending AI</option>
                      <option value="2">Under Review</option>
                      <option value="3">Approved</option>
                      <option value="4">Rejected</option>
                    </select>
                  </div>
                </div>
              </div>

              {loading ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '200px', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ border: '3px solid var(--border-color)', borderTop: '3px solid var(--primary)', borderRadius: '50%', width: '32px', height: '32px', animation: 'spin 1s linear infinite' }} />
                  <span style={{ color: 'var(--text-muted)', fontSize: '14px' }}>Loading application files...</span>
                </div>
              ) : loans.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid var(--border-color)' }}>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>APPLICANT</th>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>REQUEST AMOUNT</th>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>SUBMITTED DATE</th>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>STATUS</th>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>AI RECOMMENDATION</th>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600 }}>AI RISK SCORE</th>
                        <th style={{ padding: '12px 16px', color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600, textAlign: 'right' }}>ACTIONS</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loans.map((loan) => (
                        <tr 
                          key={loan.id} 
                          style={{ borderBottom: '1px solid var(--border-color)', cursor: 'pointer', transition: 'var(--transition-fast)' }}
                          onClick={() => { setSelectedLoanId(loan.id); setCurrentView('loan-details'); }}
                          className="table-row-hover"
                        >
                          <td style={{ padding: '16px' }}>
                            <div style={{ fontWeight: 600, fontSize: '14px' }}>{loan.customerName}</div>
                            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>{loan.customerEmail}</div>
                          </td>
                          <td style={{ padding: '16px', fontWeight: 500 }}>
                            ${loan.amountRequested.toLocaleString()}
                            <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>{loan.termMonths} Months</div>
                          </td>
                          <td style={{ padding: '16px', fontSize: '13px', color: 'var(--text-secondary)' }}>
                            {new Date(loan.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </td>
                          <td style={{ padding: '16px' }}>
                            <span className={`badge badge-${loan.status.replace(/_/g, '-').toLowerCase()}`}>
                              {loan.status === 'PendingAiAssessment' ? <Clock size={12} /> : 
                               loan.status === 'Approved' ? <CheckCircle2 size={12} /> : 
                               loan.status === 'Rejected' ? <AlertCircle size={12} /> : <Clock size={12} />}
                              {loan.status === 'PendingAiAssessment' ? 'Pending AI' : loan.status}
                            </span>
                          </td>
                          <td style={{ padding: '16px' }}>
                            {loan.decisionRecommendation ? (
                              <span style={{ 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: '4px',
                                fontSize: '13px', 
                                fontWeight: 600, 
                                color: loan.decisionRecommendation === 'Approved' ? 'var(--success)' : 
                                       loan.decisionRecommendation === 'Rejected' ? 'var(--danger)' : 'var(--warning)'
                              }}>
                                {loan.decisionRecommendation}
                              </span>
                            ) : (
                              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>Evaluating...</span>
                            )}
                          </td>
                          <td style={{ padding: '16px' }}>
                            {loan.aiScore !== null && loan.aiScore !== undefined ? (
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <div style={{ width: '60px', height: '6px', backgroundColor: 'var(--border-color)', borderRadius: '3px', overflow: 'hidden' }}>
                                  <div 
                                    style={{ 
                                      height: '100%', 
                                      backgroundColor: loan.aiScore >= 80 ? 'var(--success)' : loan.aiScore >= 60 ? 'var(--warning)' : 'var(--danger)', 
                                      width: `${loan.aiScore}%` 
                                    }} 
                                  />
                                </div>
                                <span style={{ fontSize: '13px', fontWeight: 600 }}>{loan.aiScore}</span>
                              </div>
                            ) : (
                              <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>—</span>
                            )}
                          </td>
                          <td style={{ padding: '16px', textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                            <button 
                              className="btn-secondary" 
                              style={{ padding: '6px 12px', fontSize: '12px' }}
                              onClick={() => { setSelectedLoanId(loan.id); setCurrentView('loan-details'); }}
                            >
                              Analyze File
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <FileText size={48} style={{ opacity: 0.3, marginBottom: '12px' }} />
                  <p>No loan applications found matching filters.</p>
                </div>
              )}
            </div>

          </div>
        )}

        {/* NEW LOAN WIZARD */}
        {currentView === 'new-loan' && (
          <div className="animate-slide-up" style={{ maxWidth: '750px', margin: '0 auto' }}>
            <button className="btn-secondary" style={{ marginBottom: '24px', padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => setCurrentView('dashboard')}>
              <ArrowLeft size={16} /> Back to Dashboard
            </button>

            <LoanWizardForm onSubmit={handleCreateLoan} loading={loading} />
          </div>
        )}

        {/* LOAN DETAILS & AI UNDERWRITING PANEL */}
        {currentView === 'loan-details' && selectedLoanId && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn-secondary" style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: '6px' }} onClick={() => setCurrentView('dashboard')}>
                <ArrowLeft size={16} /> Back to Dashboard
              </button>

              {currentLoan && (
                <div style={{ display: 'flex', gap: '10px' }}>
                  <button 
                    className="btn-secondary" 
                    style={{ border: '1px solid var(--success)', color: 'var(--success)', display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
                    onClick={() => handleUpdateStatus(currentLoan.id, '3')} // 3 = Approved
                  >
                    <Check size={16} /> Approve Application
                  </button>
                  <button 
                    className="btn-secondary" 
                    style={{ border: '1px solid var(--danger)', color: 'var(--danger)', display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px' }}
                    onClick={() => handleUpdateStatus(currentLoan.id, '4')} // 4 = Rejected
                  >
                    <X size={16} /> Reject Application
                  </button>
                </div>
              )}
            </div>

            {loading && !currentLoan ? (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '300px' }}>
                <div style={{ border: '3px solid var(--border-color)', borderTop: '3px solid var(--primary)', borderRadius: '50%', width: '32px', height: '32px', animation: 'spin 1s linear infinite' }} />
              </div>
            ) : currentLoan ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', alignItems: 'start' }}>
                
                {/* LEFT PANEL: Demographics & Documents */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                  
                  {/* Customer detail card */}
                  <div className="glass-card" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}><User size={18} color="var(--primary)" /> Applicant Demographics</h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>FULL NAME</span>
                        <span style={{ fontSize: '14px', fontWeight: 600 }}>{currentLoan.customer.firstName} {currentLoan.customer.lastName}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>EMAIL ADDRESS</span>
                        <span style={{ fontSize: '14px', fontWeight: 600 }}>{currentLoan.customer.email}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>PHONE NUMBER</span>
                        <span style={{ fontSize: '14px', fontWeight: 600 }}>{currentLoan.customer.phoneNumber}</span>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>ANNUAL INCOME</span>
                          <span style={{ fontSize: '14px', fontWeight: 600 }}>${currentLoan.customer.annualIncome.toLocaleString()}</span>
                        </div>
                        <div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>CREDIT SCORE</span>
                          <span style={{ fontSize: '14px', fontWeight: 600, color: currentLoan.customer.creditScore >= 700 ? 'var(--success)' : currentLoan.customer.creditScore >= 600 ? 'var(--warning)' : 'var(--danger)' }}>
                            {currentLoan.customer.creditScore}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Loan info card */}
                  <div className="glass-card" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}><DollarSign size={18} color="var(--primary)" /> Requested Loan Details</h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                        <div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>AMOUNT REQUESTED</span>
                          <span style={{ fontSize: '15px', fontWeight: 700, color: 'var(--primary)' }}>${currentLoan.amountRequested.toLocaleString()}</span>
                        </div>
                        <div>
                          <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>TERM MONTHS</span>
                          <span style={{ fontSize: '14px', fontWeight: 600 }}>{currentLoan.termMonths} Months</span>
                        </div>
                      </div>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>LOAN PURPOSE</span>
                        <span style={{ fontSize: '14px', fontWeight: 500 }}>{currentLoan.purpose}</span>
                      </div>
                      <div>
                        <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'block', fontWeight: 600 }}>SUBMISSION TRACK ID</span>
                        <code style={{ fontSize: '11px', backgroundColor: 'var(--border-color)', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', marginTop: '2px' }}>{currentLoan.id}</code>
                      </div>
                    </div>
                  </div>

                  {/* Documents checklist */}
                  <div className="glass-card" style={{ padding: '24px' }}>
                    <h3 style={{ fontSize: '16px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '16px' }}><FileText size={18} color="var(--primary)" /> Supporting Documentation</h3>
                    
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {currentLoan.documents.length > 0 ? currentLoan.documents.map((doc) => (
                        <div key={doc.id} style={{ display: 'flex', alignItems: 'center', justifyItems: 'space-between', padding: '10px', backgroundColor: 'var(--bg-app)', border: '1px solid var(--border-color)', borderRadius: '8px' }}>
                          <FileText size={18} style={{ color: 'var(--primary)', marginRight: '8px' }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{doc.fileName}</div>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{doc.documentType}</span>
                          </div>
                          <span style={{ fontSize: '10px', color: 'var(--success)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '2px' }}>
                            <Check size={12} /> Verified
                          </span>
                        </div>
                      )) : (
                        <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '12px' }}>No documents uploaded.</div>
                      )}
                    </div>
                  </div>

                </div>

                {/* MIDDLE/RIGHT PANEL: AI Report & Interactive Chat */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', gridColumn: 'span 2' }}>
                  
                  {/* Underwriting report */}
                  <div className="glass-card" style={{ padding: '24px', position: 'relative', overflow: 'hidden' }}>
                    
                    {/* Glowing card border side based on approval status */}
                    <div style={{ 
                      position: 'absolute', 
                      top: 0, 
                      left: 0, 
                      bottom: 0, 
                      width: '6px', 
                      backgroundColor: currentLoan.status === 'Approved' ? 'var(--success)' : 
                                      currentLoan.status === 'Rejected' ? 'var(--danger)' : 
                                      currentLoan.status === 'UnderReview' ? 'var(--warning)' : 'var(--primary)'
                    }} />

                    {currentLoan.status === 'PendingAiAssessment' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '40px', gap: '16px', textAlign: 'center' }}>
                        <div style={{ position: 'relative' }}>
                          <Cpu size={48} style={{ color: 'var(--primary)', animation: 'pulse-glow 1.5s infinite ease-in-out' }} />
                          <div style={{ border: '2px solid transparent', borderTop: '2px solid var(--secondary)', borderRadius: '50%', width: '64px', height: '64px', position: 'absolute', top: '-8px', left: '-8px', animation: 'spin 2s linear infinite' }} />
                        </div>
                        <div>
                          <h3 style={{ fontSize: '16px', fontWeight: 600 }}>LendWise Automated Decision Engine is Processing</h3>
                          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '380px' }}>
                            This application has been successfully submitted to Azure Service Bus. The background AI underwriter is validating tax credentials and evaluating default thresholds.
                          </p>
                        </div>
                      </div>
                    ) : currentLoan.assessmentResult ? (
                      <div>
                        {/* Summary Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', marginBottom: '20px' }}>
                          <div>
                            <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.05em' }}>AUTOMATED RISK ASSESSMENT RESULT</span>
                            <h2 style={{ fontSize: '22px', fontWeight: 800, marginTop: '2px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                              Decision: 
                              <span style={{ 
                                color: currentLoan.assessmentResult.decisionRecommendation === 'Approved' ? 'var(--success)' : 
                                       currentLoan.assessmentResult.decisionRecommendation === 'Rejected' ? 'var(--danger)' : 'var(--warning)'
                              }}>
                                {currentLoan.assessmentResult.decisionRecommendation}
                              </span>
                            </h2>
                          </div>
                          
                          {/* Circle Progress Score */}
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div style={{ position: 'relative', width: '64px', height: '64px' }}>
                              <svg style={{ transform: 'rotate(-90deg)', width: '64px', height: '64px' }}>
                                <circle cx="32" cy="32" r="28" fill="transparent" stroke="var(--border-color)" strokeWidth="6" />
                                <circle 
                                  cx="32" 
                                  cy="32" 
                                  r="28" 
                                  fill="transparent" 
                                  stroke={
                                    currentLoan.assessmentResult.aiScore >= 80 ? 'var(--success)' : 
                                    currentLoan.assessmentResult.aiScore >= 60 ? 'var(--warning)' : 'var(--danger)'
                                  } 
                                  strokeWidth="6" 
                                  strokeDasharray={`${2 * Math.PI * 28}`}
                                  strokeDashoffset={`${2 * Math.PI * 28 * (1 - currentLoan.assessmentResult.aiScore / 100)}`}
                                  strokeLinecap="round"
                                />
                              </svg>
                              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '15px' }}>
                                {currentLoan.assessmentResult.aiScore}
                              </div>
                            </div>
                            <div style={{ fontSize: '12px' }}>
                              <div style={{ fontWeight: 600 }}>Risk Score</div>
                              <div style={{ color: 'var(--text-muted)' }}>Confidence: {(currentLoan.assessmentResult.confidenceScore * 100).toFixed(0)}%</div>
                            </div>
                          </div>
                        </div>

                        {/* Markdown explanation render */}
                        <div style={{ fontSize: '14px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                          {currentLoan.assessmentResult.explanation.split('\n').map((line, idx) => {
                            if (line.startsWith('###')) {
                              return <h3 key={idx} style={{ color: 'var(--text-primary)', marginTop: '16px', marginBottom: '8px', fontSize: '15px' }}>{line.replace('###', '')}</h3>;
                            }
                            if (line.startsWith('**') && line.endsWith('**')) {
                              return <p key={idx} style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{line.replace(/\*\*/g, '')}</p>;
                            }
                            if (line.startsWith('*')) {
                              return <li key={idx} style={{ marginLeft: '20px', listStyleType: 'square' }}>{line.replace('*', '').trim()}</li>;
                            }
                            return <p key={idx} style={{ marginBottom: '8px' }}>{line}</p>;
                          })}
                        </div>
                      </div>
                    ) : (
                      <div style={{ color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center', padding: '24px' }}>Assessment unavailable.</div>
                    )}

                  </div>

                  {/* CHAT INTERACTIVE PANEL */}
                  <div className="glass-card" style={{ padding: '24px', display: 'flex', flexDirection: 'column', height: '420px' }}>
                    <h3 style={{ fontSize: '15px', display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px', marginBottom: '12px' }}>
                      <MessageSquare size={18} color="var(--secondary)" /> LendWise AI Virtual Assistant
                    </h3>

                    {/* Messages thread */}
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', paddingRight: '6px', marginBottom: '12px' }}>
                      {chatHistory.map((chat, idx) => (
                        <div 
                          key={idx} 
                          style={{ 
                            alignSelf: chat.sender === 'user' ? 'flex-end' : 'flex-start',
                            backgroundColor: chat.sender === 'user' ? 'var(--primary)' : 'var(--bg-app)',
                            color: chat.sender === 'user' ? 'white' : 'var(--text-primary)',
                            padding: '10px 14px',
                            borderRadius: '12px',
                            borderBottomRightRadius: chat.sender === 'user' ? '2px' : '12px',
                            borderBottomLeftRadius: chat.sender === 'ai' ? '2px' : '12px',
                            maxWidth: '85%',
                            fontSize: '13.5px',
                            lineHeight: '1.4',
                            border: chat.sender === 'ai' ? '1px solid var(--border-color)' : 'none',
                            boxShadow: 'var(--shadow-sm)'
                          }}
                        >
                          {chat.text}
                        </div>
                      ))}
                      {chatLoading && (
                        <div style={{ alignSelf: 'flex-start', backgroundColor: 'var(--bg-app)', color: 'var(--text-muted)', padding: '10px 14px', borderRadius: '12px', borderBottomLeftRadius: '2px', fontSize: '13px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ border: '2px solid transparent', borderTop: '2px solid var(--text-muted)', borderRadius: '50%', width: '12px', height: '12px', animation: 'spin 1s linear infinite' }} />
                          Evaluating context...
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>

                    {/* Chat Input form */}
                    <form onSubmit={handleSendChatMessage} style={{ display: 'flex', gap: '8px' }}>
                      <input 
                        type="text" 
                        placeholder="Ask AI e.g., 'What is the debt-to-income ratio?' or 'Suggest counter terms'" 
                        className="form-input" 
                        value={chatMessage}
                        onChange={(e) => setChatMessage(e.target.value)}
                        disabled={chatLoading}
                        style={{ height: '42px' }}
                      />
                      <button type="submit" className="btn-primary" style={{ padding: '0 16px', height: '42px', flexShrink: 0 }} disabled={chatLoading}>
                        <Send size={16} />
                      </button>
                    </form>

                  </div>

                </div>

              </div>
            ) : null}

          </div>
        )}

      </main>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-color)', padding: '20px 24px', backgroundColor: 'var(--bg-app)', color: 'var(--text-muted)', fontSize: '12px', marginTop: 'auto' }}>
        <div style={{ maxWidth: '1400px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <span>© 2026 LendWise AI Inc. All rights reserved.</span>
          <div style={{ display: 'flex', gap: '16px', fontWeight: 500 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><Cpu size={12} /> Powered by Azure OpenAI & .NET 8</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><ShieldCheck size={12} /> Bank-grade Underwriting Criteria</span>
          </div>
        </div>
      </footer>

      {/* CSS spin definition */}
      <style>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
        .table-row-hover:hover {
          background-color: rgba(var(--color-primary), 0.02) !important;
        }
        [data-theme="dark"] .table-row-hover:hover {
          background-color: rgba(var(--color-primary), 0.04) !important;
        }
      `}</style>
    </div>
  );
}

// LOAN APPLICATION MULTI-STEP WIZARD
interface LoanWizardProps {
  onSubmit: (data: any) => void;
  loading: boolean;
}

function LoanWizardForm({ onSubmit, loading }: LoanWizardProps) {
  const [step, setStep] = useState(1);
  
  // Step 1: Personal Profile
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');

  // Step 2: Financial Background
  const [annualIncome, setAnnualIncome] = useState('75000');
  const [creditScore, setCreditScore] = useState('680');

  // Step 3: Loan Parameters
  const [amountRequested, setAmountRequested] = useState('25000');
  const [termMonths, setTermMonths] = useState('36');
  const [purpose, setPurpose] = useState('Debt Consolidation');

  // Step 4: Documents Upload Simulation
  const [uploadedFiles, setUploadedFiles] = useState<Array<{ fileName: string; documentType: string; storageUrl: string }>>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const handleSimulateUpload = (type: string) => {
    let baseName = '';
    if (type === 'PayStub') baseName = `paystub_current_${firstName.toLowerCase() || 'applicant'}.pdf`;
    else if (type === 'TaxReturn') baseName = `w2_tax_return_2025.pdf`;
    else baseName = `drivers_license_scan.jpg`;

    setUploadedFiles(prev => [
      ...prev,
      {
        fileName: baseName,
        documentType: type,
        storageUrl: `https://lendwiseblob.blob.core.windows.net/documents/${baseName}`
      }
    ]);
  };

  const handleNext = () => {
    // Basic checks
    if (step === 1 && (!firstName || !lastName || !email)) {
      alert('Please fill out all required fields.');
      return;
    }
    setStep(prev => prev + 1);
  };

  const handleBack = () => {
    setStep(prev => prev - 1);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      firstName,
      lastName,
      email,
      phoneNumber,
      annualIncome: parseFloat(annualIncome),
      creditScore: parseInt(creditScore),
      amountRequested: parseFloat(amountRequested),
      termMonths: parseInt(termMonths),
      purpose,
      documents: uploadedFiles
    });
  };

  return (
    <div className="glass-card" style={{ padding: '32px' }}>
      
      {/* Wizard Steps Progress Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '30px', position: 'relative' }}>
        
        {/* Connection line */}
        <div style={{ position: 'absolute', top: '15px', left: '20px', right: '20px', height: '2px', backgroundColor: 'var(--border-color)', zIndex: 1 }} />
        <div style={{ position: 'absolute', top: '15px', left: '20px', right: '20px', height: '2px', backgroundColor: 'var(--primary)', width: `${((step - 1) / 3) * 100}%`, transition: 'var(--transition-smooth)', zIndex: 2 }} />

        {[
          { label: 'Applicant Profile', icon: <User size={14} /> },
          { label: 'Financial Profile', icon: <Percent size={14} /> },
          { label: 'Loan Request', icon: <DollarSign size={14} /> },
          { label: 'Documents Upload', icon: <FileUp size={14} /> }
        ].map((item, idx) => {
          const stepNum = idx + 1;
          const isActive = step >= stepNum;
          const isCurrent = step === stepNum;
          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 3, position: 'relative' }}>
              <div style={{ 
                width: '32px', 
                height: '32px', 
                borderRadius: '50%', 
                backgroundColor: isCurrent ? 'var(--primary)' : isActive ? 'var(--primary)' : 'var(--bg-app)', 
                border: isActive ? '2px solid var(--primary)' : '2px solid var(--border-color)',
                color: isActive ? 'white' : 'var(--text-muted)',
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center',
                boxShadow: isCurrent ? '0 0 10px var(--glow-primary)' : 'none',
                transition: 'var(--transition-smooth)'
              }}>
                {isActive && step > stepNum ? <Check size={14} /> : item.icon}
              </div>
              <span style={{ fontSize: '11px', marginTop: '6px', fontWeight: isActive ? 600 : 500, color: isActive ? 'var(--text-primary)' : 'var(--text-muted)' }}>{item.label}</span>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} style={{ minHeight: '260px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        
        {/* Step 1: Personal Info */}
        {step === 1 && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '6px' }}>Applicant Personal Profile</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>First Name *</label>
                <input type="text" className="form-input" required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="e.g. John" />
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Last Name *</label>
                <input type="text" className="form-input" required value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="e.g. Doe" />
              </div>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Email Address *</label>
              <input type="email" className="form-input" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="e.g. john.doe@example.com" />
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Phone Number</label>
              <input type="text" className="form-input" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} placeholder="e.g. +1 (555) 019-2834" />
            </div>
          </div>
        )}

        {/* Step 2: Financial Background */}
        {step === 2 && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '6px' }}>Financial Health Profile</h3>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Verified Annual Income ($) *</label>
              <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                <DollarSign size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                <input type="number" className="form-input" style={{ paddingLeft: '32px' }} required value={annualIncome} onChange={(e) => setAnnualIncome(e.target.value)} />
              </div>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>Provide gross annual earnings as reported on recent tax transcript.</span>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>FICO Credit Score (300-850) *</label>
              <input type="number" min="300" max="850" className="form-input" required value={creditScore} onChange={(e) => setCreditScore(e.target.value)} />
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>Underwriting tier classification uses standard FICO rating limits.</span>
            </div>
          </div>
        )}

        {/* Step 3: Loan Parameters */}
        {step === 3 && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '6px' }}>Requested Loan Parameters</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Requested Loan Amount ($) *</label>
                <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                  <DollarSign size={16} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)' }} />
                  <input type="number" className="form-input" style={{ paddingLeft: '32px' }} required value={amountRequested} onChange={(e) => setAmountRequested(e.target.value)} />
                </div>
              </div>
              <div>
                <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Amortization Term (Months) *</label>
                <select className="form-input" required value={termMonths} onChange={(e) => setTermMonths(e.target.value)}>
                  <option value="12">12 Months (1 Year)</option>
                  <option value="24">24 Months (2 Years)</option>
                  <option value="36">36 Months (3 Years)</option>
                  <option value="48">48 Months (4 Years)</option>
                  <option value="60">60 Months (5 Years)</option>
                </select>
              </div>
            </div>
            <div>
              <label style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: '6px' }}>Reason & Purpose for Loan *</label>
              <input type="text" className="form-input" required value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Commercial Inventory Expansion" />
            </div>
          </div>
        )}

        {/* Step 4: Documents Upload Simulation */}
        {step === 4 && (
          <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>Upload Support Documents</h3>
            
            {/* Drag & Drop Area */}
            <div 
              style={{
                border: isDragOver ? '2px dashed var(--primary)' : '2px dashed var(--border-color)',
                backgroundColor: isDragOver ? 'var(--glow-primary)' : 'var(--bg-app)',
                borderRadius: '12px',
                padding: '24px',
                textAlign: 'center',
                cursor: 'pointer',
                transition: 'var(--transition-fast)'
              }}
              onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setIsDragOver(false); handleSimulateUpload('PayStub'); }}
            >
              <FileUp size={36} style={{ color: 'var(--primary)', marginBottom: '8px', opacity: 0.8 }} />
              <p style={{ fontSize: '13px', fontWeight: 600 }}>Drag files here to upload or click below to simulate</p>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '4px' }}>Accepts PDF, JPG, PNG up to 10MB</p>
            </div>

            {/* Simulations trigger buttons */}
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'center' }}>
              <button type="button" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleSimulateUpload('PayStub')}>+ Add Pay Stub</button>
              <button type="button" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleSimulateUpload('TaxReturn')}>+ Add W2 / Tax Return</button>
              <button type="button" className="btn-secondary" style={{ padding: '6px 12px', fontSize: '12px' }} onClick={() => handleSimulateUpload('IdentityProof')}>+ Add Driver's License</button>
            </div>

            {/* Uploaded items checklist */}
            {uploadedFiles.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                <h4 style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>Attached Files ({uploadedFiles.length})</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {uploadedFiles.map((file, idx) => (
                    <div key={idx} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 12px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: '6px', fontSize: '12px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 500 }}>
                        <FileText size={14} color="var(--primary)" />
                        {file.fileName}
                      </span>
                      <span style={{ color: 'var(--text-muted)', fontSize: '11px' }}>{file.documentType}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wizard Controls Footer */}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--border-color)', paddingTop: '20px', marginTop: '24px' }}>
          {step > 1 ? (
            <button type="button" className="btn-secondary" onClick={handleBack} disabled={loading}>
              Back
            </button>
          ) : (
            <div />
          )}

          {step < 4 ? (
            <button type="button" className="btn-primary" onClick={handleNext}>
              Next Step <ChevronRight size={16} />
            </button>
          ) : (
            <button type="submit" className="btn-primary" disabled={loading} style={{ background: 'linear-gradient(135deg, var(--success), var(--primary))' }}>
              {loading ? 'Submitting...' : 'Submit Application to AI'}
            </button>
          )}
        </div>

      </form>
    </div>
  );
}
