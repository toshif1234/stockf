import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import Sidebar from "./Sidebar";
import { API_BASE_URL } from "../utils/api";

function ResetPassword() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const storedUserData = localStorage.getItem("user_data");
  const userData = JSON.parse(storedUserData);
  const org_id = userData.org_id;
  const user_id = userData.user_id;
  const email = userData.email;
  const [error, setError] = useState(null);

  const handleSubmit = () => {
    if (otp == "" || newPassword == "" || confirmPassword == "") {
      setError("Please Fill the form");
    } else {
      if (confirmPassword != newPassword) {
        setError("Password Doesn't match!!");
      } else {
        axios
          .post(`${API_BASE_URL}/login/resetpassword`, {
            params: {
              org_id: org_id,
              user_id: user_id,
              email: email,
              otp: otp,
              Password: newPassword,
            },
          })
          .then((response) => {
            setError(response.data.message);
            // setError(response)
          })
          .catch((error) => {
            console.error(error);
          });
      }
    }
    // Handle form submission logic here
    console.log("Form Submitted");
  };

  const handleGetOtp = () => {
    // OTP generation logic here
    axios
      .post(`${API_BASE_URL}/login/sendotp`, {
        params: {
          org_id: org_id,
          user_id: user_id,
          email: email,
        },
      })
      .then((response) => {
        console.log(response);
        setError(response.data.message);
      })
      .catch((error) => {
        console.error(error);
      });
    console.log("OTP Sent");
  };
  return (
    <div className="flex h-screen" style={{ backgroundColor: "#ECDFCC" }}>
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      <div
        className={`flex-1 transition-all duration-300 ${
          isSidebarCollapsed ? "ml-20" : "ml-60"
        } p-4`}
      >
        <div className="min-h-screen flex items-center justify-center bg-[#f5e9d6]">
          <div className="w-full max-w-md bg-white p-8 rounded-lg shadow-lg">
            <div
              className="p-6 rounded-lg mt-4"
              style={{ backgroundColor: "#3C3D37" }}
            >
              <div className="flex">
              <h2 className="text-xl mr-5 text-white font-semibold">Change Password</h2>
              <button
                    onClick={handleGetOtp}
                    className=" px-1 py-1 text-white rounded-lg"
                    style={{ backgroundColor: "#697565" }}
                  >
                    Get OTP
                  </button>
              </div>
              <div className="space-y-4 mt-4">
                <div className=" items-center ">
                  <label className="text-sm text-white">OTP</label>
                  <input
                    type="text"
                    className="px-4 py-2 w-full rounded-lg bg-white-700 text-black"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                  />
                 
                </div>

                <div className=" items-center">
                  <label className="text-sm text-white">New Password</label>
                  <input
                    type="password"
                    className="px-4 py-2 w-full rounded-lg bg-white-700 text-black"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </div>

                <div className=" items-center">
                  <label className="text-sm text-white">Confirm Password</label>
                  <input
                    type="password"
                    className="px-4 py-2 w-full rounded-lg bg-black-700 text-black"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                {error && <div className="text-white mt-4">{error}</div>}
                <button
                  onClick={handleSubmit}
                  className="w-full bg-green-600 px-4 py-2 text-white rounded-lg mt-4"
                >
                  Submit
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResetPassword;
