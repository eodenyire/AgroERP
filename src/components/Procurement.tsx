import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, doc, updateDoc, increment, query, orderBy } from 'firebase/firestore';
import { Plus, Truck, Package, CheckCircle2, X, Clock, FileText, Search, Filter } from 'lucide-react';
import { toast } from 'sonner';

export function Procurement() {
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [formData, setFormData] = useState({
    supplierId: '',
    items: [] as any[],
    status: 'draft' as const
  });

  useEffect(() => {
    const unsubPO = onSnapshot(query(collection(db, 'purchaseOrders'), orderBy('createdAt', 'desc')), (snapshot) => {
      setPurchaseOrders(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubSuppliers = onSnapshot(collection(db, 'suppliers'), (snapshot) => {
      setSuppliers(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    const unsubProducts = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => {
      unsubPO();
      unsubSuppliers();
      unsubProducts();
    };
  }, []);

  const handleAddItem = (productId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    setFormData({
      ...formData,
      items: [...formData.items, { productId, name: product.name, quantity: 1, costPrice: product.price * 0.8 }]
    });
  };

  const handleUpdateItem = (index: number, field: string, value: any) => {
    const newItems = [...formData.items];
    newItems[index] = { ...newItems[index], [field]: value };
    setFormData({ ...formData, items: newItems });
  };

  const handleRemoveItem = (index: number) => {
    setFormData({ ...formData, items: formData.items.filter((_, i) => i !== index) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.supplierId || formData.items.length === 0) {
      toast.error('Please select a supplier and add items');
      return;
    }
    const supplier = suppliers.find(s => s.id === formData.supplierId);
    const totalAmount = formData.items.reduce((acc, item) => acc + (item.costPrice * item.quantity), 0);

    try {
      await addDoc(collection(db, 'purchaseOrders'), {
        ...formData,
        supplierName: supplier.name,
        totalAmount,
        createdAt: new Date().toISOString()
      });
      toast.success('Purchase Order created');
      setIsModalOpen(false);
      setFormData({ supplierId: '', items: [], status: 'draft' });
    } catch (error) {
      toast.error('Failed to create PO');
    }
  };

  const handleReceiveStock = async (po: any) => {
    if (window.confirm('Mark this PO as received? Stock will be updated.')) {
      try {
        // 1. Update PO status
        await updateDoc(doc(db, 'purchaseOrders', po.id), { status: 'received' });

        // 2. Update product stock
        for (const item of po.items) {
          await updateDoc(doc(db, 'products', item.productId), {
            stock: increment(item.quantity)
          });
        }
        toast.success('Stock updated successfully');
      } catch (error) {
        toast.error('Failed to update stock');
      }
    }
  };

  const updatePOStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'purchaseOrders', id), { status });
      toast.success(`Order marked as ${status}`);
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'received': return 'bg-green-100 text-green-700 border-green-200';
      case 'sent': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Procurement & POs</h1>
          <p className="text-sm text-gray-500">Manage supply chain and stock replenishment.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 mr-2" />
          New Purchase Order
        </button>
      </div>

      {/* Filter Section */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 flex items-center gap-4">
        <Filter className="w-4 h-4 text-gray-400" />
        <div className="flex gap-2">
          {['all', 'draft', 'sent', 'received', 'cancelled'].map(status => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-all ${
                statusFilter === status 
                  ? 'bg-blue-600 text-white shadow-md' 
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {purchaseOrders
          .filter(po => statusFilter === 'all' || po.status === statusFilter)
          .map(po => (
            <div key={po.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-xl ${po.status === 'received' ? 'bg-green-50 text-green-600' : 'bg-blue-50 text-blue-600'}`}>
                <Truck className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-gray-900">{po.supplierName}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-widest border ${getStatusColor(po.status)}`}>
                    {po.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mb-2">PO ID: {po.id.slice(0, 8)} • {new Date(po.createdAt).toLocaleDateString()}</p>
                <div className="flex flex-wrap gap-2">
                  {po.items.map((item: any, idx: number) => (
                    <span key={idx} className="text-[10px] bg-gray-50 text-gray-600 px-2 py-1 rounded-md border border-gray-100 font-medium">
                      {item.name} (x{item.quantity})
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-4 md:pt-0">
              <div className="text-right mr-4">
                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">Total Value</p>
                <p className="text-lg font-bold text-gray-900">KES {po.totalAmount.toLocaleString()}</p>
              </div>
              
              <div className="flex gap-2">
                {po.status === 'draft' && (
                  <>
                    <button
                      onClick={() => updatePOStatus(po.id, 'sent')}
                      className="inline-flex items-center px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all text-[11px] font-bold border border-blue-100"
                    >
                      Mark as Sent
                    </button>
                    <button
                      onClick={() => updatePOStatus(po.id, 'cancelled')}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                      title="Cancel PO"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}

                {po.status === 'sent' && (
                  <>
                    <button
                      onClick={() => handleReceiveStock(po)}
                      className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all text-sm font-bold shadow-sm"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Receive Stock
                    </button>
                    <button
                      onClick={() => updatePOStatus(po.id, 'cancelled')}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                      title="Cancel PO"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                )}

                {po.status === 'received' && (
                  <div className="flex items-center text-green-600 gap-1 text-sm font-bold bg-green-50 px-3 py-1.5 rounded-lg border border-green-100">
                    <CheckCircle2 className="w-4 h-4" />
                    Fulfilled
                  </div>
                )}

                {po.status === 'cancelled' && (
                  <div className="flex items-center text-red-400 gap-1 text-sm font-bold bg-red-50 px-3 py-1.5 rounded-lg border border-red-100">
                    <X className="w-4 h-4" />
                    Cancelled
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* PO Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-900">Create Purchase Order</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">&times;</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6 overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Supplier</label>
                  <select
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    value={formData.supplierId}
                    onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                  >
                    <option value="">Choose a supplier...</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Add Product to PO</label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
                    onChange={(e) => { if (e.target.value) handleAddItem(e.target.value); e.target.value = ''; }}
                  >
                    <option value="">Search products...</option>
                    {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">Order Items</h4>
                {formData.items.length === 0 ? (
                  <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-300 text-gray-400 text-sm">
                    No items added yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {formData.items.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-4 bg-gray-50 p-3 rounded-xl border border-gray-100">
                        <div className="flex-1">
                          <p className="text-sm font-bold text-gray-900">{item.name}</p>
                        </div>
                        <div className="w-24">
                          <label className="text-[10px] text-gray-500 block">Quantity</label>
                          <input
                            type="number"
                            className="w-full bg-transparent border-b border-gray-300 outline-none text-sm"
                            value={item.quantity}
                            onChange={(e) => handleUpdateItem(idx, 'quantity', Number(e.target.value))}
                          />
                        </div>
                        <div className="w-32">
                          <label className="text-[10px] text-gray-500 block">Cost Price (KES)</label>
                          <input
                            type="number"
                            className="w-full bg-transparent border-b border-gray-300 outline-none text-sm"
                            value={item.costPrice}
                            onChange={(e) => handleUpdateItem(idx, 'costPrice', Number(e.target.value))}
                          />
                        </div>
                        <button onClick={() => handleRemoveItem(idx)} className="p-2 text-gray-400 hover:text-red-500">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-100">
                <div className="text-lg font-bold text-gray-900">
                  Total: KES {formData.items.reduce((acc, item) => acc + (item.costPrice * item.quantity), 0).toLocaleString()}
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-md"
                  >
                    Create PO
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
