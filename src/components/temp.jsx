import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import Sidebar from "./Sidebar";

function temp() {

  return (
    <div className="flex h-screen" style={{ backgroundColor: "#ECDFCC" }}>
      <div className="w-64  p-4 fixed top-0 left-0 h-screen">
        <Sidebar className="self-end" />
      </div>
      <div className="flex-1 ml-64 p-4">
        <div className="row ml-6 mt-5">
          <h1 style={{ fontSize: "30px" }}>Import</h1>
        </div>
        
      </div>
    </div>
  );
}

export default temp;
