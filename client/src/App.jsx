import React from 'react';
import { Route, BrowserRouter, Routes, Link } from 'react-router-dom';
import axios from "axios";
import './App.css'
import Auth from "./components/Auth";
import Layout from "./components/Layout";
import RequireAuth from './components/RequireAuth';
import AddLRN from "./components/AddLRN";
import { isLoggedIn, isLoggedOut, logout } from "./services/auth"
import { API_URL } from "./config/config";

axios.defaults.baseURL = API_URL;

axios.interceptors.request.use((req) => {
  if (isLoggedOut()) { logout(); }
  const idToken = localStorage.getItem('token');
  if (isLoggedIn()) {
    req.headers['Authorization'] = idToken;
    return req;
  } else {
    console.log("id token not present");
    return req;
  }
})

const App = () => {
  return (
    <div>
      <BrowserRouter>
        <Routes>

          <Route path='/admin' element={<Layout/>}>
            <Route path='database/lrn' element={<RequireAuth><AddLRN/></RequireAuth>}>
            </Route>
          </Route>

          <Route path='/auth' element={<Auth/>}/>

          <Route path="/" element={
          <div>
            <Link to='/'>Home</Link><br/>
            <Link to='/auth'>Login/Signup</Link><br/>
            <Link to='/admin/database/lrn'>LRNs</Link><br/>
            Hello World!</div>
    } />
        </Routes>

      </BrowserRouter>
    </div>
  )
}

export default App
