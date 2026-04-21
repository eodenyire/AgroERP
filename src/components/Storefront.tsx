import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, onSnapshot, addDoc, query, where } from 'firebase/firestore';
import { ShoppingCart, Search, Filter, Plus, Minus, X, CheckCircle2, ArrowLeftRight, Info } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';

export function Storefront({ user, agrovetConfig }: { user: any, agrovetConfig: any }) {
  const [products, setProducts] = useState<any[]>([]);
  const [cart, setCart] = useState<any[]>([]);
  const [compareList, setCompareList] = useState<any[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState('all');
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'products'), (snapshot) => {
      setProducts(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return unsub;
  }, []);

  const addToCart = (product: any) => {
    const existing = cart.find(item => item.id === product.id);
    if (existing) {
      setCart(cart.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    toast.success(`${product.name} added to cart`);
  };

  const toggleCompare = (product: any) => {
    const isAlreadyIn = compareList.find(p => p.id === product.id);
    if (isAlreadyIn) {
      setCompareList(compareList.filter(p => p.id !== product.id));
    } else {
      if (compareList.length >= 4) {
        toast.error('You can compare up to 4 products at a time');
        return;
      }
      setCompareList([...compareList, product]);
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const updateQuantity = (id: string, delta: number) => {
    setCart(cart.map(item => {
      if (item.id === id) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const total = cart.reduce((acc, item) => acc + (item.price * item.quantity), 0);

  const handleCheckout = async () => {
    if (!user) {
      toast.error('Please login to place an order');
      return;
    }
    if (!phoneNumber.match(/^(254|0)[17]\d{8}$/)) {
      toast.error('Please enter a valid M-Pesa phone number');
      return;
    }

    setIsCheckingOut(true);
    try {
      // 1. Create order in Firestore
      const orderData = {
        customerId: user.uid,
        customerName: user.displayName,
        items: cart.map(item => ({
          productId: item.id,
          name: item.name,
          quantity: item.quantity,
          price: item.price
        })),
        totalAmount: total,
        status: 'pending',
        paymentMethod: 'mpesa',
        createdAt: new Date().toISOString()
      };
      const orderRef = await addDoc(collection(db, 'orders'), orderData);

      // 2. Initiate M-Pesa STK Push via backend
      const response = await axios.post('/api/mpesa/stkpush', {
        phoneNumber: phoneNumber.startsWith('0') ? '254' + phoneNumber.slice(1) : phoneNumber,
        amount: total,
        orderId: orderRef.id
      });

      if (response.data.ResponseCode === '0') {
        toast.success('M-Pesa payment initiated. Please check your phone.');
        setCart([]);
        setIsCartOpen(false);
        setIsCheckingOut(false);
      } else {
        throw new Error('Payment initiation failed');
      }
    } catch (error) {
      console.error(error);
      toast.error('Checkout failed. Please try again.');
      setIsCheckingOut(false);
    }
  };

  const filteredProducts = products.filter(p => 
    (category === 'all' || p.category === category) &&
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="relative rounded-3xl overflow-hidden bg-green-900 h-[300px] flex items-center px-8 sm:px-16">
        <div className="absolute inset-0 opacity-20">
          <img src="https://picsum.photos/seed/farm/1920/1080" alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
        </div>
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 tracking-tight">Quality Agricultural Inputs for Your Farm</h1>
          <p className="text-green-100 text-lg mb-6">Order foliar, fertilizers, chemicals and tools online. Fast delivery to your doorstep.</p>
          <div className="flex bg-white rounded-xl p-1 shadow-lg max-w-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search products..."
                className="w-full pl-10 pr-4 py-3 outline-none text-gray-900"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
        {['all', 'foliar', 'fertilizer', 'chemical', 'tool'].map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-6 py-2 rounded-full text-sm font-medium transition-all capitalize whitespace-nowrap ${category === cat ? 'bg-green-600 text-white shadow-md' : 'bg-white text-gray-600 border border-gray-200 hover:border-green-300'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {filteredProducts.map((product) => (
          <div key={product.id} className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden group hover:shadow-md transition-all relative">
            <div className="aspect-square bg-gray-100 relative overflow-hidden">
              {product.imageUrl ? (
                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-gray-300">
                  <ShoppingCart className="w-12 h-12" />
                </div>
              )}
              <div className="absolute top-2 right-2 flex flex-col gap-2">
                <span className="bg-white/90 backdrop-blur-sm px-2 py-1 rounded-lg text-xs font-bold text-green-700 shadow-sm capitalize">
                  {product.category}
                </span>
                <button
                  onClick={() => toggleCompare(product)}
                  className={`p-1.5 rounded-lg backdrop-blur-sm transition-colors shadow-sm ${compareList.find(p => p.id === product.id) ? 'bg-green-600 text-white' : 'bg-white/90 text-gray-500 hover:text-green-600'}`}
                  title="Compare product"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-bold text-gray-900 mb-1 truncate">{product.name}</h3>
              <p className="text-xs text-gray-500 mb-3 line-clamp-2">{product.description || 'No description available.'}</p>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-lg font-bold text-green-700">KES {product.price.toLocaleString()}</p>
                  <p className="text-[10px] text-gray-400">per {product.unit}</p>
                </div>
                <button
                  onClick={() => addToCart(product)}
                  disabled={product.stock <= 0}
                  className={`p-2 rounded-xl transition-colors ${product.stock > 0 ? 'bg-green-50 text-green-600 hover:bg-green-600 hover:text-white' : 'bg-gray-100 text-gray-400 cursor-not-allowed'}`}
                >
                  <Plus className="w-5 h-5" />
                </button>
              </div>
              {product.stock <= 0 && <p className="text-[10px] text-red-500 mt-2 font-medium">Out of Stock</p>}
            </div>
          </div>
        ))}
      </div>

      {/* Comparison Modal */}
      {isCompareOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-5xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <div>
                <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
                  <ArrowLeftRight className="w-6 h-6 text-green-600" />
                  Product Comparison
                </h2>
                <p className="text-sm text-gray-500 mt-1">Comparing {compareList.length} products side-by-side</p>
              </div>
              <button onClick={() => setIsCompareOpen(false)} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
                <X className="w-6 h-6 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-8 bg-gray-100/30">
              <div 
                className="grid gap-[2px] bg-gray-200 rounded-2xl border border-gray-200 overflow-hidden isolate"
                style={{ gridTemplateColumns: `160px repeat(${compareList.length}, minmax(240px, 1fr))` }}
              >
                {/* Header Row */}
                <div className="bg-gray-50 p-6 font-bold text-gray-500 text-xs uppercase tracking-wider flex items-center sticky top-0 left-0 z-30 shadow-[1px_1px_0_rgba(0,0,0,0.1)]">
                  Attributes
                </div>
                {compareList.map(p => (
                  <div key={p.id} className="bg-white p-6 text-center sticky top-0 z-20 shadow-[0_1px_0_rgba(0,0,0,0.1)]">
                    <div className="w-24 h-24 mx-auto mb-4 bg-gray-100 rounded-xl overflow-hidden ring-1 ring-gray-200 shadow-inner">
                      {p.imageUrl ? <img src={p.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <ShoppingCart className="w-8 h-8 m-8 text-gray-300" />}
                    </div>
                    <h4 className="font-bold text-gray-900 text-sm mb-1 leading-tight">{p.name}</h4>
                    <button onClick={() => toggleCompare(p)} className="text-[10px] text-red-500 font-bold hover:underline">Remove from comparison</button>
                  </div>
                ))}

                {/* Category Row */}
                <div className="bg-gray-50 p-6 font-bold text-gray-500 text-xs uppercase tracking-wider flex items-center sticky left-0 z-10 shadow-[1px_0_0_rgba(0,0,0,0.1)]">
                  Category
                </div>
                {compareList.map(p => (
                  <div key={p.id} className="bg-white p-6 text-sm text-gray-900 capitalize text-center flex items-center justify-center font-medium">{p.category}</div>
                ))}

                {/* Price Row */}
                <div className="bg-gray-50 p-6 font-bold text-gray-500 text-xs uppercase tracking-wider flex items-center sticky left-0 z-10 shadow-[1px_0_0_rgba(0,0,0,0.1)]">
                  Price
                </div>
                {compareList.map(p => (
                  <div key={p.id} className="bg-white p-6 text-center flex flex-col justify-center">
                    <p className="font-bold text-green-700 text-lg">KES {p.price.toLocaleString()}</p>
                    <p className="text-[10px] text-gray-400 font-medium">per {p.unit}</p>
                  </div>
                ))}

                {/* Stock Row */}
                <div className="bg-gray-50 p-6 font-bold text-gray-500 text-xs uppercase tracking-wider flex items-center sticky left-0 z-10 shadow-[1px_0_0_rgba(0,0,0,0.1)]">
                  Stock Status
                </div>
                {compareList.map(p => (
                  <div key={p.id} className="bg-white p-6 text-sm text-center flex items-center justify-center">
                    <span className={`inline-flex items-center px-3 py-1 rounded-full font-bold text-[11px] ${p.stock > 0 ? 'bg-green-50 text-green-700 ring-1 ring-green-100' : 'bg-red-50 text-red-700 ring-1 ring-red-100'}`}>
                      {p.stock > 0 ? `${p.stock} ${p.unit} in stock` : 'Out of Stock'}
                    </span>
                  </div>
                ))}

                {/* Description Row */}
                <div className="bg-gray-50 p-6 font-bold text-gray-500 text-xs uppercase tracking-wider flex items-center sticky left-0 z-10 shadow-[1px_0_0_rgba(0,0,0,0.1)]">
                  Description
                </div>
                {compareList.map(p => (
                  <div key={p.id} className="bg-white p-6 text-xs text-gray-600 leading-relaxed text-center flex items-center justify-center italic">
                    {p.description || 'No detailed description provided.'}
                  </div>
                ))}

                {/* Action Row */}
                <div className="bg-gray-50 p-6 font-bold text-gray-500 text-xs uppercase tracking-wider flex items-center sticky left-0 z-10 shadow-[1px_0_0_rgba(0,0,0,0.1)]">
                  Action
                </div>
                {compareList.map(p => (
                  <div key={p.id} className="bg-white p-6 text-center flex items-center justify-center shadow-inner bg-gray-50/20">
                    <button
                      onClick={() => addToCart(p)}
                      disabled={p.stock <= 0}
                      className="w-full py-3 bg-green-600 text-white rounded-xl text-xs font-bold hover:bg-green-700 disabled:opacity-50 transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Add to Cart
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cart Sidebar */}
      {isCartOpen && (
        <div className="fixed inset-0 z-[100] overflow-hidden">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <div className="absolute inset-y-0 right-0 max-w-md w-full bg-white shadow-2xl flex flex-col">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <ShoppingCart className="w-5 h-5" />
                Your Cart
              </h2>
              <button onClick={() => setIsCartOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
                  <ShoppingCart className="w-16 h-16 opacity-20" />
                  <p>Your cart is empty</p>
                  <button onClick={() => setIsCartOpen(false)} className="text-green-600 font-medium hover:underline">Start Shopping</button>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="flex gap-4">
                    <div className="w-20 h-20 bg-gray-100 rounded-xl flex-shrink-0 overflow-hidden">
                      {item.imageUrl ? <img src={item.imageUrl} alt="" className="w-full h-full object-cover" referrerPolicy="no-referrer" /> : <ShoppingCart className="w-8 h-8 m-6 text-gray-300" />}
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between mb-1">
                        <h4 className="font-bold text-gray-900 text-sm">{item.name}</h4>
                        <button onClick={() => removeFromCart(item.id)} className="text-gray-400 hover:text-red-500">
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-gray-500 mb-3">KES {item.price.toLocaleString()} / {item.unit}</p>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center border border-gray-200 rounded-lg">
                          <button onClick={() => updateQuantity(item.id, -1)} className="p-1 hover:bg-gray-50"><Minus className="w-3 h-3" /></button>
                          <span className="px-3 text-xs font-bold">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} className="p-1 hover:bg-gray-50"><Plus className="w-3 h-3" /></button>
                        </div>
                        <p className="font-bold text-gray-900 text-sm">KES {(item.price * item.quantity).toLocaleString()}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-gray-200 bg-gray-50 space-y-4">
                <div className="flex justify-between text-lg font-bold text-gray-900">
                  <span>Total</span>
                  <span>KES {total.toLocaleString()}</span>
                </div>
                
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider">M-Pesa Phone Number</label>
                  <input
                    type="tel"
                    placeholder="0712345678"
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 outline-none"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                  />
                </div>

                <button
                  onClick={handleCheckout}
                  disabled={isCheckingOut}
                  className="w-full bg-green-600 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-700 transition-all shadow-lg shadow-green-200 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isCheckingOut ? (
                    <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      Pay with M-Pesa
                    </>
                  )}
                </button>
                <p className="text-[10px] text-center text-gray-400">Secure payments powered by Safaricom Daraja API</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Floating Action Buttons */}
      <div className="fixed bottom-8 right-8 flex flex-col gap-4 z-50">
        {compareList.length >= 2 && (
          <button
            onClick={() => setIsCompareOpen(true)}
            className="bg-blue-600 text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-transform flex items-center gap-2"
          >
            <ArrowLeftRight className="w-6 h-6" />
            <span className="bg-white text-blue-600 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center">
              {compareList.length}
            </span>
          </button>
        )}
        
        {cart.length > 0 && !isCartOpen && (
          <button
            onClick={() => setIsCartOpen(true)}
            className="bg-green-600 text-white p-4 rounded-full shadow-2xl hover:scale-110 transition-transform flex items-center gap-2"
          >
            <ShoppingCart className="w-6 h-6" />
            <span className="bg-white text-green-600 w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center">
              {cart.reduce((acc, item) => acc + item.quantity, 0)}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

