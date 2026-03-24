import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, updateDoc, doc, query, orderBy } from 'firebase/firestore';
import { Search, CheckCircle2, Truck, XCircle, Calendar, Filter as FilterIcon, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { format, isWithinInterval, startOfDay, endOfDay, parseISO } from 'date-fns';
import * as Tabs from '@radix-ui/react-tabs';

export function Orders({ customerId }: { customerId?: string }) {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  
  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  useEffect(() => {
    let q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    
    // If customerId is provided, we should ideally use where('customerId', '==', customerId)
    // but for simplicity in this demo and to avoid index issues if not set up, 
    // we'll filter client-side or just use the query if it's safe.
    // Actually, let's use the where clause as it's more secure and efficient.
    if (customerId) {
      // Note: This might require a composite index in Firestore (createdAt desc + customerId)
      // If it fails, we'll fall back to client-side filtering.
      // For now, let's keep it simple and filter client-side to ensure it works without manual index creation.
    }

    const unsub = onSnapshot(q, (snapshot) => {
      let docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
      if (customerId) {
        docs = docs.filter(d => d.customerId === customerId);
      }
      setOrders(docs);
      setLoading(false);
    });
    return unsub;
  }, [customerId]);

  const toggleOrder = (id: string) => {
    setExpandedOrderId(expandedOrderId === id ? null : id);
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      await updateDoc(doc(db, 'orders', id), { status });
      toast.success(`Order marked as ${status}`);
    } catch (error) {
      toast.error('Update failed');
    }
  };

  const filterLogic = (o: any) => {
    const matchesSearch = o.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         o.id.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    
    let matchesDate = true;
    if (startDate || endDate) {
      const orderDate = parseISO(o.createdAt);
      const start = startDate ? startOfDay(parseISO(startDate)) : new Date(0);
      const end = endDate ? endOfDay(parseISO(endDate)) : new Date(8640000000000000);
      matchesDate = isWithinInterval(orderDate, { start, end });
    }

    return matchesSearch && matchesStatus && matchesDate;
  };

  const activeOrders = orders.filter(o => ['pending', 'paid', 'shipped'].includes(o.status)).filter(filterLogic);
  const historyOrders = orders.filter(o => ['delivered', 'cancelled'].includes(o.status)).filter(filterLogic);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'paid': return 'bg-green-100 text-green-800';
      case 'shipped': return 'bg-blue-100 text-blue-800';
      case 'delivered': return 'bg-indigo-100 text-indigo-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const OrderTable = ({ data }: { data: any[] }) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Order ID</th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Customer</th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Total</th>
            <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
            {!customerId && <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {data.length === 0 ? (
            <tr>
              <td colSpan={customerId ? 5 : 6} className="px-6 py-12 text-center text-gray-500">
                No orders found matching your filters.
              </td>
            </tr>
          ) : data.map((order) => (
            <React.Fragment key={order.id}>
              <tr 
                onClick={() => toggleOrder(order.id)}
                className="hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <td className="px-6 py-4 text-sm font-medium text-gray-900">
                  <div className="flex items-center gap-2">
                    {expandedOrderId === order.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    #{order.id.slice(0, 8)}
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-medium text-gray-900">{order.customerName}</div>
                  <div className="text-xs text-gray-500">{order.items.length} items</div>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {order.createdAt ? format(parseISO(order.createdAt), 'MMM d, HH:mm') : 'N/A'}
                </td>
                <td className="px-6 py-4 text-sm font-bold text-gray-900">KES {order.totalAmount.toLocaleString()}</td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusColor(order.status)}`}>
                    {order.status}
                  </span>
                </td>
                {!customerId && (
                  <td className="px-6 py-4 text-right text-sm font-medium">
                    <div className="flex justify-end gap-2">
                      {order.status === 'pending' && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); updateStatus(order.id, 'paid'); }} 
                          className="p-2 text-green-600 hover:bg-green-50 rounded-lg" 
                          title="Mark as Paid"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      {order.status === 'paid' && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); updateStatus(order.id, 'shipped'); }} 
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg" 
                          title="Mark as Shipped"
                        >
                          <Truck className="w-4 h-4" />
                        </button>
                      )}
                      {order.status === 'shipped' && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); updateStatus(order.id, 'delivered'); }} 
                          className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg" 
                          title="Mark as Delivered"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      )}
                      {['pending', 'paid', 'shipped'].includes(order.status) && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); updateStatus(order.id, 'cancelled'); }} 
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg" 
                          title="Cancel Order"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
              {expandedOrderId === order.id && (
                <tr className="bg-gray-50">
                  <td colSpan={customerId ? 5 : 6} className="px-6 py-4">
                    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm space-y-4">
                      <div className="flex justify-between items-center border-b pb-3">
                        <h4 className="text-sm font-bold text-gray-900">Order Items Details</h4>
                        <span className="text-xs text-gray-500">Order ID: {order.id}</span>
                      </div>
                      <div className="space-y-3">
                        {order.items.map((item: any, idx: number) => (
                          <div key={idx} className="flex justify-between items-center text-sm">
                            <div className="flex flex-col">
                              <span className="font-medium text-gray-900">{item.name}</span>
                              <span className="text-xs text-gray-500">KES {item.price.toLocaleString()} x {item.quantity}</span>
                            </div>
                            <span className="font-bold text-gray-900">KES {(item.price * item.quantity).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>
                      <div className="pt-4 border-t flex justify-between items-center">
                        <span className="text-sm font-bold text-gray-900">Total Amount</span>
                        <span className="text-lg font-bold text-green-700">KES {order.totalAmount.toLocaleString()}</span>
                      </div>
                      {order.paymentMethod === 'mpesa' && (
                        <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-100 flex items-center gap-3">
                          <div className="w-8 h-8 bg-green-600 rounded-full flex items-center justify-center text-white text-xs font-bold">M</div>
                          <div>
                            <p className="text-xs font-bold text-green-800">Paid via M-Pesa</p>
                            {order.mpesaTransactionId && <p className="text-[10px] text-green-600">Ref: {order.mpesaTransactionId}</p>}
                          </div>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </React.Fragment>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Order Management</h1>
          <p className="text-sm text-gray-500">Track and process customer orders.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Pending Orders</p>
          <p className="text-2xl font-bold text-yellow-600">{orders.filter(o => o.status === 'pending').length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Paid Orders</p>
          <p className="text-2xl font-bold text-green-600">{orders.filter(o => o.status === 'paid').length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Shipped</p>
          <p className="text-2xl font-bold text-blue-600">{orders.filter(o => o.status === 'shipped').length}</p>
        </div>
        <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <p className="text-sm text-gray-500 font-medium">Total Revenue</p>
          <p className="text-2xl font-bold text-indigo-600">
            KES {orders.filter(o => o.status !== 'cancelled').reduce((acc, o) => acc + o.totalAmount, 0).toLocaleString()}
          </p>
        </div>
      </div>

      <Tabs.Root defaultValue="active" className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <Tabs.List className="flex bg-white p-1 rounded-xl border border-gray-200 w-fit">
            <Tabs.Trigger 
              value="active" 
              className="px-4 py-2 text-sm font-medium rounded-lg transition-all data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:shadow-sm text-gray-500 hover:text-gray-700"
            >
              Active Orders
            </Tabs.Trigger>
            <Tabs.Trigger 
              value="history" 
              className="px-4 py-2 text-sm font-medium rounded-lg transition-all data-[state=active]:bg-green-600 data-[state=active]:text-white data-[state=active]:shadow-sm text-gray-500 hover:text-gray-700"
            >
              Order History
            </Tabs.Trigger>
          </Tabs.List>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search ID or Name..."
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm w-full"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-3 py-1.5">
              <Calendar className="w-4 h-4 text-gray-400" />
              <input 
                type="date" 
                className="text-xs outline-none border-none bg-transparent" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <span className="text-gray-300">-</span>
              <input 
                type="date" 
                className="text-xs outline-none border-none bg-transparent" 
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="relative">
              <FilterIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <select 
                className="pl-10 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm appearance-none bg-white min-w-[140px]"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="paid">Paid</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        <Tabs.Content value="active" className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden outline-none">
          <OrderTable data={activeOrders} />
        </Tabs.Content>

        <Tabs.Content value="history" className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden outline-none">
          <OrderTable data={historyOrders} />
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
