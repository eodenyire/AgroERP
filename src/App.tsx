import React, { useState, useEffect } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signInWithPopup, GoogleAuthProvider, signOut, User } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot, collection } from 'firebase/firestore';
import { Inventory } from './components/Inventory';
import { Supplies } from './components/Supplies';
import { Debts } from './components/Debts';
import { Orders } from './components/Orders';
import { Settings } from './components/Settings';
import { Storefront } from './components/Storefront';
import { Users as UsersList } from './components/Users';
import { POS } from './components/POS';
import { Accounting } from './components/Accounting';
import { Procurement } from './components/Procurement';
import { Services } from './components/Services';
import { Toaster } from 'sonner';
import { 
  LogIn, 
  ShoppingCart, 
  LayoutDashboard, 
  Package, 
  Truck, 
  Receipt, 
  Settings as SettingsIcon, 
  Store, 
  Users as UsersIcon, 
  History,
  Monitor,
  Calculator,
  ClipboardList,
  Sprout,
  BarChart3
} from 'lucide-react';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('store'); // Default to storefront
  const [agrovetConfig, setAgrovetConfig] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          setUserProfile(userDoc.data());
        } else {
          // Create default profile for new users
          const newProfile = {
            displayName: user.displayName,
            email: user.email,
            role: 'customer',
            joinedAt: new Date().toISOString()
          };
          await setDoc(doc(db, 'users', user.uid), newProfile);
          setUserProfile(newProfile);
        }
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    });

    // Listen to agrovet config
    const unsubConfig = onSnapshot(doc(db, 'config', 'agrovet'), (doc) => {
      if (doc.exists()) {
        setAgrovetConfig(doc.data());
      }
    });

    return () => {
      unsubscribe();
      unsubConfig();
    };
  }, []);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Login failed", error);
    }
  };

  const handleLogout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5f5]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  const isAdmin = userProfile?.role === 'admin';
  const isStaff = userProfile?.role === 'staff';
  const isAdminOrStaff = isAdmin || isStaff;

  return (
    <div className="min-h-screen bg-[#f5f5f5] font-sans text-[#1a1a1a]">
      <Toaster position="top-right" />
      
      {/* Navigation Bar */}
      <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center gap-2">
                <div className="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center text-white font-bold">A</div>
                <span className="text-xl font-bold tracking-tight">{agrovetConfig?.name || 'AgroERP'}</span>
              </div>
              <div className="hidden lg:ml-8 lg:flex lg:space-x-4">
                <button 
                  onClick={() => setActiveTab('store')}
                  className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'store' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                >
                  <Store className="w-4 h-4 mr-2" />
                  Store
                </button>
                {user && !isAdminOrStaff && (
                  <button 
                    onClick={() => setActiveTab('my-orders')}
                    className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'my-orders' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                  >
                    <History className="w-4 h-4 mr-2" />
                    My Orders
                  </button>
                )}
                {isAdminOrStaff && (
                  <>
                    <button 
                      onClick={() => setActiveTab('pos')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'pos' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <Monitor className="w-4 h-4 mr-2" />
                      POS
                    </button>
                    <button 
                      onClick={() => setActiveTab('inventory')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'inventory' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Inventory
                    </button>
                    <button 
                      onClick={() => setActiveTab('orders')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'orders' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <LayoutDashboard className="w-4 h-4 mr-2" />
                      Orders
                    </button>
                    <button 
                      onClick={() => setActiveTab('accounting')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'accounting' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <Calculator className="w-4 h-4 mr-2" />
                      Accounting
                    </button>
                    <button 
                      onClick={() => setActiveTab('procurement')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'procurement' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <ClipboardList className="w-4 h-4 mr-2" />
                      Procurement
                    </button>
                    <button 
                      onClick={() => setActiveTab('services')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'services' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <Sprout className="w-4 h-4 mr-2" />
                      Services
                    </button>
                    <button 
                      onClick={() => setActiveTab('debts')}
                      className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${activeTab === 'debts' ? 'border-green-500 text-gray-900' : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'}`}
                    >
                      <Receipt className="w-4 h-4 mr-2" />
                      Debts
                    </button>
                  </>
                )}
              </div>
            </div>
            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-4">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-gray-900">{user.displayName}</p>
                    <p className="text-xs text-gray-500 capitalize">{userProfile?.role}</p>
                  </div>
                  <div className="relative group">
                    <img className="h-8 w-8 rounded-full border border-gray-200" src={user.photoURL || ''} alt="" referrerPolicy="no-referrer" />
                    <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg py-1 ring-1 ring-black ring-opacity-5 hidden group-hover:block z-50">
                      {isAdmin && (
                        <>
                          <button onClick={() => setActiveTab('users')} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left">
                            <UsersIcon className="w-4 h-4 inline mr-2" /> Users
                          </button>
                          <button onClick={() => setActiveTab('settings')} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 w-full text-left">
                            <SettingsIcon className="w-4 h-4 inline mr-2" /> Settings
                          </button>
                        </>
                      )}
                      <button onClick={handleLogout} className="block px-4 py-2 text-sm text-red-600 hover:bg-gray-100 w-full text-left">
                        Logout
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleLogin}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                >
                  <LogIn className="w-4 h-4 mr-2" />
                  Login
                </button>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {activeTab === 'store' && <Storefront user={user} agrovetConfig={agrovetConfig} />}
        {activeTab === 'my-orders' && user && !isAdminOrStaff && <Orders customerId={user.uid} />}
        {activeTab === 'pos' && isAdminOrStaff && <POS />}
        {activeTab === 'inventory' && isAdminOrStaff && <Inventory />}
        {activeTab === 'orders' && isAdminOrStaff && <Orders />}
        {activeTab === 'accounting' && isAdminOrStaff && <Accounting />}
        {activeTab === 'procurement' && isAdminOrStaff && <Procurement />}
        {activeTab === 'services' && isAdminOrStaff && <Services />}
        {activeTab === 'supplies' && isAdminOrStaff && <Supplies />}
        {activeTab === 'debts' && isAdminOrStaff && <Debts />}
        {activeTab === 'users' && isAdmin && <UsersList />}
        {activeTab === 'settings' && isAdmin && <Settings agrovetConfig={agrovetConfig} />}
      </main>
    </div>

  );
}
