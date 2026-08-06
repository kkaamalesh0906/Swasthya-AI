import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import { API_BASE } from '../config';

const AdminDashboard = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState([]);
  const [reports, setReports] = useState([]);
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'admin') {
      navigate('/login');
      return;
    }
    const fetchData = async () => {
      try {
        setLoading(true);
        const [aRes, rRes, repRes, mRes] = await Promise.all([
          fetch(`${API_BASE}/api/chat/analytics`),
          fetch(`${API_BASE}/api/chat/recent`),
          fetch(`${API_BASE}/api/reports`),
          fetch(`${API_BASE}/metrics`)
        ]);
        const a = await aRes.json();
        const r = await rRes.json();
        const rep = await repRes.json();
        const m = await mRes.json();
        setStats(a);
        setRecent(r);
        setReports(Array.isArray(rep) ? rep : []);
        setMetrics(m);
        setError('');
      } catch (e) {
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [currentUser, navigate]);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">Loading admin analytics…</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-purple-600 to-pink-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold">👑</span>
              </div>
              <span className="ml-3 text-xl font-bold text-gray-900">Admin Portal</span>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center">
                <div className="w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-purple-600 font-semibold text-sm">A</span>
                </div>
                <span className="ml-2 text-gray-700">Admin</span>
              </div>
              <button onClick={handleLogout} className="text-gray-500 hover:text-gray-700">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-100 text-red-700 border border-red-300">{error}</div>
        )}
        {/* Stats Cards */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white p-6 rounded-2xl">
            <div className="text-3xl mb-2">👥</div>
            <h3 className="text-2xl font-bold">{stats?.totalUsers ?? 0}</h3>
            <p className="opacity-90">Total Users</p>
          </div>
          <div className="bg-gradient-to-r from-green-500 to-green-600 text-white p-6 rounded-2xl">
            <div className="text-3xl mb-2">💬</div>
            <h3 className="text-2xl font-bold">{stats?.activeChats24h ?? 0}</h3>
            <p className="opacity-90">Active Chats (24h)</p>
          </div>
          <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-6 rounded-2xl">
            <div className="text-3xl mb-2">📈</div>
            <h3 className="text-2xl font-bold">{stats?.messagesLast7d ?? 0}</h3>
            <p className="opacity-90">Messages (7 days)</p>
          </div>
          <div className="bg-gradient-to-r from-purple-500 to-purple-600 text-white p-6 rounded-2xl">
            <div className="text-3xl mb-2">⚡</div>
            <h3 className="text-2xl font-bold">{stats?.totalMessages ?? 0}</h3>
            <p className="opacity-90">Total Messages</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {[
                { id: 'overview', label: 'Overview', icon: '📊' },
                { id: 'users', label: 'Users', icon: '👥' },
                { id: 'chats', label: 'Chat Logs', icon: '💬' },
                { id: 'reports', label: 'Reports', icon: '📝' },
                { id: 'alerts', label: 'Alerts', icon: '🔔' },
                { id: 'settings', label: 'Settings', icon: '⚙️' },
                { id: 'metrics', label: 'Metrics', icon: '📈' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-2 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-purple-500 text-purple-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <span className="mr-2">{tab.icon}</span>
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          <div className="p-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">System Overview</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <h4 className="font-semibold mb-4">Language Distribution</h4>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      {stats && Object.entries(stats.languageCounts || {}).map(([k, v]) => (
                        <div key={k} className="flex justify-between"><span>{k.toUpperCase()}</span><span className="font-semibold">{v}</span></div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <h4 className="font-semibold mb-4">Top Users</h4>
                    <div className="space-y-2 text-sm">
                      {(stats?.topUsers || []).map((u) => (
                        <div key={u.userId} className="flex justify-between">
                          <span className="truncate mr-2">{u.userId}</span>
                          <span className="font-semibold">{u.count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'users' && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">User Management</h3>
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      <tr>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                              <span className="text-blue-600 font-semibold text-sm">D</span>
                            </div>
                            <span className="ml-3">Demo User</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-gray-600">user@demo.com</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="px-2 py-1 text-xs bg-green-100 text-green-800 rounded-full">Active</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <button className="text-blue-600 hover:text-blue-800 text-sm">Edit</button>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'chats' && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">Chat Monitoring</h3>
                <div className="space-y-4">
                  {recent.map((item, idx) => (
                    <div key={idx} className="bg-white border border-gray-200 p-4 rounded-xl">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-medium">{item.userId}</span>
                          <p className="text-sm text-gray-600">User: {item.user}</p>
                          <p className="text-sm text-gray-600">AI: {item.ai}</p>
                        </div>
                        <span className="text-xs text-gray-500">{new Date(item.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                  {recent.length === 0 && (
                    <div className="text-sm text-gray-500">No recent chats yet.</div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'reports' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold">📝 Submitted Health Reports</h3>
                  <span className="text-sm text-gray-500">Total: {reports.length}</span>
                </div>

                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Submitted</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Name</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Age</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Phone</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Problem / Symptoms</th>
                        <th className="px-4 py-3 text-left font-medium text-gray-500 uppercase">Address</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {reports.map((rep) => (
                        <tr key={rep.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 whitespace-nowrap text-gray-600">{rep.createdAt ? new Date(rep.createdAt).toLocaleString() : '-'}</td>
                          <td className="px-4 py-3 font-medium text-gray-900">{rep.name || '-'}</td>
                          <td className="px-4 py-3 text-gray-700">{rep.age || '-'}</td>
                          <td className="px-4 py-3 text-gray-700">{rep.phone || '-'}</td>
                          <td className="px-4 py-3 text-gray-700">
                            {(rep.problem || rep.symptoms || '-')
                              .toString()
                              .slice(0, 80)}{(rep.problem || rep.symptoms || '').toString().length > 80 ? '…' : ''}
                          </td>
                          <td className="px-4 py-3 text-gray-700">
                            {(rep.address || '-')
                              .toString()
                              .slice(0, 60)}{(rep.address || '').toString().length > 60 ? '…' : ''}
                          </td>
                        </tr>
                      ))}
                      {reports.length === 0 && (
                        <tr>
                          <td colSpan="6" className="px-4 py-6 text-center text-gray-500">No reports submitted yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'alerts' && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">Health Alert Management</h3>
                <button className="bg-blue-600 text-white px-4 py-2 rounded-lg">Create New Alert</button>
                <div className="space-y-4">
                  <div className="bg-red-50 border border-red-200 p-4 rounded-xl">
                    <h4 className="font-semibold text-red-800">High Priority Alert</h4>
                    <p className="text-red-600">Dengue outbreak reported in Mumbai</p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">System Settings</h3>
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white border border-gray-200 p-6 rounded-xl">
                    <h4 className="font-semibold mb-4">AI Configuration</h4>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Response Language</label>
                        <select className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                          <option>Auto-detect</option>
                          <option>English</option>
                          <option>Hindi</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">AI Model</label>
                        <select className="w-full px-3 py-2 border border-gray-300 rounded-lg">
                          <option>Gemini 1.5 Flash</option>
                          <option>Gemini Pro</option>
                        </select>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white border border-gray-200 p-6 rounded-xl">
                    <h4 className="font-semibold mb-4">System Maintenance</h4>
                    <div className="space-y-4">
                      <button className="w-full bg-blue-600 text-white py-2 rounded-lg">Backup Database</button>
                      <button className="w-full bg-yellow-600 text-white py-2 rounded-lg">Clear Chat Logs</button>
                      <button className="w-full bg-red-600 text-white py-2 rounded-lg">System Restart</button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'metrics' && (
              <div className="space-y-6">
                <h3 className="text-xl font-semibold">System Metrics</h3>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <h4 className="font-semibold mb-2">Uptime</h4>
                    <div className="text-2xl font-bold">{metrics ? `${metrics.uptimeSeconds}s` : '-'}</div>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <h4 className="font-semibold mb-2">Memory (MB)</h4>
                    <div className="text-sm">
                      <div>RSS: {metrics ? (metrics.memory.rss / (1024*1024)).toFixed(1) : '-'}</div>
                      <div>Heap Used: {metrics ? (metrics.memory.heapUsed / (1024*1024)).toFixed(1) : '-'}</div>
                    </div>
                  </div>
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <h4 className="font-semibold mb-2">Rasa</h4>
                    <div className={metrics?.rasa?.ok ? 'text-green-700' : 'text-red-700'}>
                      {metrics?.rasa?.ok ? 'Online' : 'Offline'}
                    </div>
                  </div>
                </div>
                <div className="bg-white border border-gray-200 p-4 rounded-xl">
                  <h4 className="font-semibold mb-3">Features</h4>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>Reminders: <span className={metrics?.features?.remindersEnabled ? 'text-green-700' : 'text-gray-500'}>{metrics?.features?.remindersEnabled ? 'Enabled' : 'Disabled'}</span></div>
                    <div>History: <span className={metrics?.features?.historyEnabled ? 'text-green-700' : 'text-gray-500'}>{metrics?.features?.historyEnabled ? 'Enabled' : 'Disabled'}</span></div>
                    <div>WhatsApp: <span className={metrics?.features?.whatsappEnabled ? 'text-green-700' : 'text-gray-500'}>{metrics?.features?.whatsappEnabled ? 'Enabled' : 'Disabled'}</span></div>
                  </div>
                </div>
                <div className="grid md:grid-cols-3 gap-6">
                  <div className="bg-gray-50 p-6 rounded-xl">
                    <h4 className="font-semibold mb-2">Reminders</h4>
                    {metrics?.reminders ? (
                      <div className="text-sm">
                        <div>Total: <span className="font-semibold">{metrics.reminders.total || 0}</span></div>
                        <div>Scheduled: <span className="font-semibold">{metrics.reminders.scheduled || 0}</span></div>
                        <div>Sent: <span className="font-semibold">{metrics.reminders.sent || 0}</span></div>
                        <div>Failed: <span className="font-semibold">{metrics.reminders.failed || 0}</span></div>
                      </div>
                    ) : (
                      <div className="text-gray-500">No data</div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;