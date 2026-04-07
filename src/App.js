import React from 'react';  
import { BrowserRouter, Route, Routes } from 'react-router-dom';  
import LoginPage from './Login/login';
import './App.css'
import Dashbord from './components/Dashbord';
import UserView from './components/UserView';
import Import from './components/Import';
import ViewImport from './components/ViewImport';
import Customize from './components/Customize';
import ManageEntry from './components/ManageEntry';
import ViewApproved from './components/ViewApproved';
import Export from './components/Export';
import Settings from './components/Settings';
import ForgotPassword from './Login/ForgotPassword';
import ResetPassword from './components/ResetPassword';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route  path ="/" element={<LoginPage/>} ></Route>
        <Route  path ="/dashboard" element={<Dashbord/>} ></Route>
        <Route  path ="/user" element={<UserView/>} ></Route>
        <Route  path ="/import" element={<Import/>} ></Route>
        <Route  path ="/viewimport" element={<ViewImport/>} ></Route>
        <Route  path ="/customize" element={<Customize/>} ></Route>
        <Route  path ="/manageentry" element={<ManageEntry/>} ></Route>
        <Route  path ="/viewapproved" element={<ViewApproved/>} ></Route>
        <Route  path ="/export" element={<Export/>} ></Route>
        <Route  path ="/settings" element={<Settings/>} ></Route>
        <Route  path ="/forgot" element={<ForgotPassword/>} ></Route>
        <Route  path ="/resetpassword" element={<ResetPassword/>} ></Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
