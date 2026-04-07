import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, Link } from 'react-router-dom'; 
import { API_BASE_URL } from "../utils/api";



function ForgotPassword() {
  const [error, setError] = useState(null);
    const [organizationId, setOrganizationId] = useState("");
  const [userId, setUserId] = useState("");
  const [emailId, setEmailId] = useState("");
  const handleGetEmail = () => {
    // Logic for retrieving email
    if(!organizationId || !userId || !emailId) {
        setError("Please fill the fields")
    }else{
        try {  
            axios.post(`${API_BASE_URL}/login/forgot`, {   
              org_id: organizationId,  
              user_id: userId,   
              email: emailId,
            }) 
            .then((response) => {
                console.log(response)  
              if (response.data.success) {   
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
    }
  };
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f5e9d6]">
      <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-lg">
        <h2 className="text-2xl font-semibold text-center mb-6">
          Forgot Password
        </h2>
        <div className="space-y-4">
          {/* Organization ID */}
          <input
            type="text"
            placeholder="Organization ID"
            value={organizationId}
            onChange={(e) => setOrganizationId(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {/* User ID */}
          <input
            type="text"
            placeholder="User ID"
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          {/* Email ID */}
          <input
            type="email"
            placeholder="Email ID"
            value={emailId}
            onChange={(e) => setEmailId(e.target.value)}
            className="w-full px-4 py-3 bg-gray-800 text-white rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        {error && error == 'Password updated' ? (  
          <div className="text-green-500 mt-4">  
            {error}  
          </div>  
          ) : (  
            <div className="text-red-500 mt-4">  
              {error}  
            </div>  
            )} 
          {/* Get Email Button */}
            <Link to="/">Back to login</Link>
          <button
            onClick={handleGetEmail}
            className="w-full px-4 py-3 bg-[#5d6d5e] text-white rounded-md hover:bg-[#4d5a4e] focus:outline-none"
          >
            Get Email
          </button>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
