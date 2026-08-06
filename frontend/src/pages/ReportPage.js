import React, { useState } from 'react';
import { API_BASE } from '../config';
import { useAuth } from '../contexts/AuthContext';

const ReportPage = () => {
  const { currentUser } = useAuth();
  const [form, setForm] = useState({ name: '', address: '', age: '', phone: '', problem: '', symptoms: '' });
  const [status, setStatus] = useState({ loading: false, error: '', success: '' });
  const [reports, setReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);

  React.useEffect(() => {
    if (currentUser?.role === 'admin') {
      setLoadingReports(true);
      fetch(`${API_BASE}/api/reports`)
        .then(res => res.json())
        .then(data => {
          setReports(Array.isArray(data) ? data : []);
          setLoadingReports(false);
        })
        .catch(() => setLoadingReports(false));
    }
  }, [currentUser]);

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus({ loading: true, error: '', success: '' });
    try {
      const res = await fetch(`${API_BASE}/api/reports`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, userId: currentUser?.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed');
      setStatus({ loading: false, error: '', success: 'Report submitted successfully' });
      setForm({ name: '', address: '', age: '', phone: '', problem: '', symptoms: '' });
    } catch (err) {
      setStatus({ loading: false, error: err.message || 'Failed to submit report', success: '' });
    }
  };

  if (currentUser?.role === 'admin') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-3xl mx-auto p-6">
          <h1 className="text-3xl font-bold mb-4">Submitted Health Reports</h1>
          {loadingReports ? (
            <div>Loading reports...</div>
          ) : reports.length === 0 ? (
            <div>No reports found.</div>
          ) : (
            <div className="space-y-4">
              {reports.map((r) => (
                <div key={r.id} className="bg-white p-4 rounded-xl shadow border">
                  <div><strong>Name:</strong> {r.name}</div>
                  <div><strong>Age:</strong> {r.age}</div>
                  <div><strong>Phone:</strong> {r.phone}</div>
                  <div><strong>Address:</strong> {r.address}</div>
                  <div><strong>Problem:</strong> {r.problem}</div>
                  <div><strong>Symptoms:</strong> {r.symptoms}</div>
                  <div><strong>Submitted:</strong> {r.createdAt}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-4">Report a Health Issue</h1>
        <p className="text-gray-600 mb-6">Please provide your details and describe the symptoms/problems.</p>
        {status.error && <div className="mb-4 p-3 bg-red-100 border border-red-300 text-red-800 rounded">{status.error}</div>}
        {status.success && <div className="mb-4 p-3 bg-green-100 border border-green-300 text-green-800 rounded">{status.success}</div>}
        <form onSubmit={onSubmit} className="space-y-4 bg-white p-6 rounded-xl shadow">
          <div className="grid md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input name="name" value={form.name} onChange={onChange} required className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
              <input name="age" type="number" value={form.age} onChange={onChange} required className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
              <input name="phone" value={form.phone} onChange={onChange} required className="w-full border rounded-lg px-3 py-2" />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
              <input name="address" value={form.address} onChange={onChange} required className="w-full border rounded-lg px-3 py-2" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">What problem are you facing?</label>
            <textarea name="problem" value={form.problem} onChange={onChange} rows={3} className="w-full border rounded-lg px-3 py-2" placeholder="e.g., High fever, cough, severe headache" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Describe your symptoms</label>
            <textarea name="symptoms" value={form.symptoms} onChange={onChange} rows={6} className="w-full border rounded-lg px-3 py-2" placeholder="Details about symptoms, onset, duration, severity" />
          </div>
          <button type="submit" disabled={status.loading} className="bg-blue-600 text-white px-6 py-3 rounded-lg">
            {status.loading ? 'Submitting...' : 'Submit Report'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ReportPage;
