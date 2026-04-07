import React, { useState } from "react";  
import axios from "axios"; 
import { useNavigate, Link } from "react-router-dom"; 
import { API_BASE_URL } from "../utils/api";
const LoginPage = () => {  
  const [org_id, setorg] = useState('');  
  const [user_id, setUsername] = useState('');  
  const [password, setPassword] = useState('');  
  const [error, setError] = useState(null);
  const navigate = useNavigate();  
  const handleLogin = () => {
    window.location.href = `${API_BASE_URL}/auth/google`;
  };

  
  const handleSubmit = async (event) => {  
    event.preventDefault();  
   try {  
    axios.post(`${API_BASE_URL}/login/`, {   
      org_id,  
      user_id,   
      password,   
    }) 
    .then((response) => {  
      if (response.data.success) {   
        const userData = { user_id: response.data.user_id, org_id: response.data.org_id, role: response.data.role, warehouse: response.data.warehouse , email: response.data.email };  
        console.log(userData);
        localStorage.setItem('user_data', JSON.stringify(userData));   
       navigate('/dashboard',{ state: response.data });  
       // Redirect to protected route   
      } else {   
       setError(response.data.message);   
      }  
    })  
    .catch((error) => {  
      setError(error.message);  
    }); 
     
   } catch (error) {  
    setError(error.message);  
   }  
  };  
  
  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-br from-slate-100 via-slate-200/70 to-slate-100 p-6 text-[#3C3D37]">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col-reverse gap-10 rounded-[2.5rem] bg-white/40 p-8 shadow-2xl ring-1 ring-white/30 backdrop-blur-xl md:flex-row md:items-center md:justify-between md:p-12">
        <div className="w-full max-w-md rounded-[2rem] border border-white/30 bg-white/70 p-8 shadow-lg ring-1 ring-white/40 backdrop-blur">
          <div className="mb-8 text-center">
            <img src="/logo.png" alt="StockSnap" className="mx-auto mb-4 h-14 w-auto" />
            <h2 className="text-3xl font-bold tracking-tight">Welcome back</h2>
            <p className="mt-2 text-sm text-[#3C3D37]/70">
              Sign in with your organization credentials to continue.
            </p>
          </div>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="Org_id" className="text-xs font-semibold uppercase tracking-[0.18em] text-[#3C3D37]/70">
                Organization ID
              </label>
              <input
                type="text"
                id="Org_id"
                value={org_id}
                onChange={(event) => setorg(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-[#3C3D37]/20 bg-[#3C3D37] px-4 py-3 text-sm font-medium text-white shadow-inner focus:border-[#697565] focus:outline-none focus:ring-2 focus:ring-[#697565]/40 placeholder-white/60"
                placeholder="Enter organization ID"
              />
            </div>

            <div>
              <label htmlFor="user_id" className="text-xs font-semibold uppercase tracking-[0.18em] text-[#3C3D37]/70">
                User ID
              </label>
              <input
                type="text"
                id="user_id"
                value={user_id}
                onChange={(event) => setUsername(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-[#3C3D37]/20 bg-[#3C3D37] px-4 py-3 text-sm font-medium text-white shadow-inner focus:border-[#697565] focus:outline-none focus:ring-2 focus:ring-[#697565]/40 placeholder-white/60"
                placeholder="Enter user ID"
              />
            </div>

            <div>
              <label htmlFor="password" className="text-xs font-semibold uppercase tracking-[0.18em] text-[#3C3D37]/70">
                Password
              </label>
              <input
                type="password"
                id="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-[#3C3D37]/20 bg-[#3C3D37] px-4 py-3 text-sm font-medium text-white shadow-inner focus:border-[#697565] focus:outline-none focus:ring-2 focus:ring-[#697565]/40 placeholder-white/60"
                placeholder="Enter password"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between text-sm font-medium text-[#3C3D37]/70">
              <Link
                to="/forgot"
                className="rounded-full border border-transparent px-3 py-1 transition hover:border-[#697565]/40 hover:bg-[#697565]/10 hover:text-[#3C3D37]"
              >
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center rounded-full border border-transparent bg-gradient-to-r from-[#697565] to-[#566253] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#697565]/30 transition hover:from-[#566253] hover:to-[#4b5447] focus:outline-none focus:ring-2 focus:ring-[#697565]/40"
            >
              Sign in
            </button>
            {/* <button
              type="button"
              className="inline-flex w-full items-center justify-center rounded-full border border-[#697565]/30 bg-transparent px-4 py-3 text-sm font-semibold text-[#3C3D37] transition hover:bg-[#697565]/10 focus:outline-none focus:ring-2 focus:ring-[#697565]/30"
              onClick={handleLogin}
            >
              Continue with Google
            </button> */}
          </form>
        </div>

        <div className="flex w-full flex-1 flex-col items-center justify-center gap-6 text-center">
          <img src="/login.png" alt="Inventory visualization" className="max-w-sm md:max-w-md" />
          <div className="max-w-md rounded-2xl border border-white/30 bg-white/30 px-6 py-4 text-sm font-medium text-[#3C3D37] shadow-lg ring-1 ring-white/40 backdrop-blur">
            Stay in control of your stock counts with streamlined approvals and exports. StockSnap
            keeps your warehouse data accurate, secure, and ready for the next audit.
          </div>
        </div>
      </div>
    </div>
  );
};  
  
export default LoginPage;
