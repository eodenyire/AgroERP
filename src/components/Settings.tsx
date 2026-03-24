import React, { useState } from 'react';
import { db } from '../firebase';
import { doc, setDoc } from 'firebase/firestore';
import { Save, Building2, Phone, Mail, MapPin, CreditCard } from 'lucide-react';
import { toast } from 'sonner';

export function Settings({ agrovetConfig }: { agrovetConfig: any }) {
  const [formData, setFormData] = useState({
    name: agrovetConfig?.name || '',
    contact: agrovetConfig?.contact || '',
    email: agrovetConfig?.email || '',
    address: agrovetConfig?.address || '',
    mpesaShortcode: agrovetConfig?.mpesaShortcode || ''
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'config', 'agrovet'), formData);
      toast.success('Settings updated successfully');
    } catch (error) {
      toast.error('Update failed');
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Agrovet Settings</h1>
        <p className="text-sm text-gray-500">Configure your business details and payment options.</p>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="w-5 h-5 text-green-600" />
              Business Details
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Agrovet Name</label>
                <input
                  type="text"
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Contact Phone</label>
                  <input
                    type="tel"
                    required
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={formData.contact}
                    onChange={(e) => setFormData({ ...formData, contact: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
                  <input
                    type="email"
                    className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Physical Address</label>
                <textarea
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                />
              </div>
            </div>
          </div>

          <hr className="border-gray-100" />

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-green-600" />
              Payment Integration
            </h3>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">M-Pesa Shortcode / Till Number</label>
              <input
                type="text"
                placeholder="e.g., 123456"
                className="w-full px-4 py-2 border border-gray-300 rounded-xl outline-none focus:ring-2 focus:ring-green-500"
                value={formData.mpesaShortcode}
                onChange={(e) => setFormData({ ...formData, mpesaShortcode: e.target.value })}
              />
              <p className="mt-1 text-xs text-gray-400 italic">This will be used for online order payments via STK Push.</p>
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center px-6 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-all shadow-lg shadow-green-100"
            >
              <Save className="w-5 h-5 mr-2" />
              Save Configuration
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
