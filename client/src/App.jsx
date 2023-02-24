import React from 'react';
import { Route, BrowserRouter as Router, Routes, Outlet } from 'react-router-dom';
import axios from "axios";
import { isLoggedIn, isLoggedOut, logout } from "./services/auth"
import { API_URL } from "./config/config";
import Auth from "./components/Auth";
import RequireAuth from './components/RequireAuth';
import RequireAdmin from './components/RequireAdmin';
import Layout from "./components/Layout";
import LRN from "./components/LRN";
import Requests from "./components/Requests";
import Dashboard from './components/Dashboard';
import Admin from './components/Admin'
import Nav from './components/Nav';


axios.defaults.baseURL = API_URL;

axios.interceptors.request.use((req) => {
  if (isLoggedOut()) { logout(); }
  const idToken = localStorage.getItem('token');
  if (isLoggedIn()) {
    req.headers['Authorization'] = idToken;
    return req;
  } else {
    return req;
  }
})

const App = () => {
  return (
    <>
    <Nav/>
    <div className="bg-indigo-600 w-full h-screen">
      <Router>
        <Layout>
        <Routes>
          <Route path='/admin' element={<RequireAuth><RequireAdmin><Admin/></RequireAdmin></RequireAuth>}>
            <Route path='database/lrn' element={<LRN/>} />
            <Route path='database/requests' element={<Requests/>} />
          </Route>

          <Route path='/auth' element={<Auth/>}/>

          <Route path="/" element={<Dashboard />} />
        </Routes>
        </Layout>
      </Router>
    </div>
    </>
  )
}

export default App
